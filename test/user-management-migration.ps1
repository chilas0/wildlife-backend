param([Parameter(Mandatory)][ValidateRange(1024,65535)][int]$Port)
$ErrorActionPreference = 'Stop'

function Assert-Success {
  if ($LASTEXITCODE -ne 0) { throw 'Migration experiment failed.' }
}

$id = [guid]::NewGuid().ToString('N')
$db = "kowo_test_$id"
$work = Join-Path '.tmp' $db
$historical = Join-Path $work 'migrations'
New-Item -ItemType Directory -Path $historical | Out-Null
Copy-Item prisma/schema.prisma $work
Get-ChildItem -LiteralPath prisma/migrations |
  Where-Object Name -ne '20261208120000_user_management' |
  Copy-Item -Destination $historical -Recurse

$client = @('-X', '-w', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', "$Port", '-U', 'kowo_fixture')
& psql @client -d postgres -c "CREATE DATABASE $db"
Assert-Success
$previous = $env:DATABASE_URL
$env:DATABASE_URL = "postgresql://kowo_fixture@127.0.0.1:${Port}/$db"

try {
  npx.cmd --no-install prisma migrate deploy --schema "$work/schema.prisma"
  Assert-Success
  @'
INSERT INTO "User" ("email", "password", "role", "updatedAt")
VALUES ('legacy-admin@example.test', 'synthetic-hash', 'ADMIN', '2026-12-01');
INSERT INTO "AuthSession" ("userId", "refreshTokenHash", "expiresAt")
SELECT "id", repeat('b', 64), '2099-01-01' FROM "User";
INSERT INTO "PasswordReset" ("userId", "tokenHash", "expiresAt")
SELECT "id", repeat('c', 64), '2099-01-01' FROM "User";
'@ | & psql @client -d $db
  Assert-Success
  npx.cmd --no-install prisma migrate deploy
  Assert-Success
  @'
DO $check$
BEGIN
  IF (SELECT count(*) FROM "User" u JOIN "AuthSession" s ON s."userId" = u."id"
      JOIN "PasswordReset" r ON r."userId" = u."id"
      WHERE u."id" = 1 AND u."email" = 'legacy-admin@example.test'
      AND u."role" = 'ADMIN' AND u."password" = 'synthetic-hash'
      AND u."emailVerifiedAt" IS NULL AND s."refreshTokenHash" = repeat('b', 64)
      AND r."tokenHash" = repeat('c', 64)
      AND s."expiresAt" = '2099-01-01' AND r."expiresAt" = '2099-01-01') <> 1
      OR EXISTS (SELECT 1 FROM "UserProfile") THEN
    RAISE EXCEPTION 'Legacy authentication state was not preserved';
  END IF;
END;
$check$;
'@ | & psql @client -d $db
  Assert-Success
  node -r ts-node/register scripts/verify-existing-admin.ts --user-id 1 --email legacy-admin@example.test --operator test-operator --ticket TEST-030 --confirm-verified
  Assert-Success
  @'
DO $check$
BEGIN
  IF (SELECT count(*) FROM "User" u JOIN "AuthSession" s ON s."userId" = u."id"
      JOIN "EmailVerificationAudit" a ON a."userId" = u."id"
      WHERE u."id" = 1 AND u."role" = 'ADMIN'
      AND u."emailVerifiedAt" = a."verifiedAt" AND a."ticket" = 'TEST-030'
      AND a."operator" = 'test-operator' AND s."expiresAt" <= CURRENT_TIMESTAMP AT TIME ZONE 'UTC') <> 1 THEN
    RAISE EXCEPTION 'Administrator audit or session revocation failed';
  END IF;
END;
$check$;
'@ | & psql @client -d $db
  Assert-Success
  Write-Output "Legacy migration and verification passed in $db."
} finally {
  $env:DATABASE_URL = $previous
}
