BEGIN;
-- CreateEnum
CREATE TYPE "EmailTemplateStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "EmailTemplate" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(64) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(400) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmailTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailTemplateVersion" (
    "id" SERIAL NOT NULL,
    "templateId" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "EmailTemplateStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "publishedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3),

    CONSTRAINT "EmailTemplateVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmailTemplateTranslation" (
    "id" SERIAL NOT NULL,
    "versionId" INTEGER NOT NULL,
    "language" "PreferredLanguage" NOT NULL,
    "subject" VARCHAR(160) NOT NULL,
    "preheader" VARCHAR(200) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "greeting" VARCHAR(100) NOT NULL,
    "genericGreeting" VARCHAR(80) NOT NULL,
    "body" VARCHAR(1200) NOT NULL,
    "buttonText" VARCHAR(80) NOT NULL,
    "expirationText" VARCHAR(240) NOT NULL,
    "fallbackLinkText" VARCHAR(240) NOT NULL,
    "securityNotice" VARCHAR(400) NOT NULL,

    CONSTRAINT "EmailTemplateTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EmailTemplate_code_key" ON "EmailTemplate"("code");

-- CreateIndex
CREATE UNIQUE INDEX "EmailTemplateVersion_templateId_version_key" ON "EmailTemplateVersion"("templateId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "EmailTemplateTranslation_versionId_language_key" ON "EmailTemplateTranslation"("versionId", "language");

-- AddForeignKey
ALTER TABLE "EmailTemplateVersion" ADD CONSTRAINT "EmailTemplateVersion_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "EmailTemplate"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmailTemplateTranslation" ADD CONSTRAINT "EmailTemplateTranslation_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "EmailTemplateVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


CREATE UNIQUE INDEX "EmailTemplateVersion_one_published"
    ON "EmailTemplateVersion" ("templateId") WHERE status = 'PUBLISHED';

ALTER TABLE "EmailTemplateVersion" ADD CONSTRAINT "version_lifecycle" CHECK (
  version > 0 AND (
    (status = 'DRAFT' AND "publishedAt" IS NULL AND "archivedAt" IS NULL) OR
    (status = 'PUBLISHED' AND "publishedAt" IS NOT NULL AND "archivedAt" IS NULL) OR
    (status = 'ARCHIVED' AND "publishedAt" IS NOT NULL AND "archivedAt" IS NOT NULL)
  )
);
ALTER TABLE "EmailTemplateTranslation" ADD CONSTRAINT "required_email_fields" CHECK (
  btrim(subject) <> '' AND subject !~ '[[:cntrl:]]' AND btrim(preheader) <> ''
  AND btrim(title) <> '' AND btrim(greeting) <> '' AND btrim("genericGreeting") <> ''
  AND btrim(body) <> '' AND btrim("buttonText") <> '' AND btrim("expirationText") <> ''
  AND btrim("fallbackLinkText") <> '' AND btrim("securityNotice") <> ''
);

CREATE FUNCTION kowo_check_email_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'DRAFT' THEN RAISE EXCEPTION 'Create a draft first'; END IF;
  ELSIF OLD.status = 'ARCHIVED' OR NEW."templateId" <> OLD."templateId"
     OR NEW.version <> OLD.version OR NEW.id <> OLD.id
     OR (OLD.status = 'PUBLISHED' AND (NEW.status <> 'ARCHIVED' OR NEW."publishedAt" IS DISTINCT FROM OLD."publishedAt"))
     OR (OLD.status = 'DRAFT' AND NEW.status = 'ARCHIVED') THEN
    RAISE EXCEPTION 'Invalid email version transition';
  END IF;
  IF NEW.status = 'PUBLISHED' AND
    (SELECT count(*) FROM "EmailTemplateTranslation" WHERE "versionId" = NEW.id AND language IN ('ES','EN')) <> 2 THEN
    RAISE EXCEPTION 'Incomplete translation pair';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_email_version BEFORE INSERT OR UPDATE ON "EmailTemplateVersion"
FOR EACH ROW EXECUTE FUNCTION kowo_check_email_version();

CREATE FUNCTION kowo_check_email_draft() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_id INTEGER;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW."versionId" <> OLD."versionId" THEN
    RAISE EXCEPTION 'Cannot move translations';
  END IF;
  target_id := CASE WHEN TG_OP = 'DELETE' THEN OLD."versionId" ELSE NEW."versionId" END;
  PERFORM 1 FROM "EmailTemplateVersion" WHERE id = target_id AND status = 'DRAFT' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'A draft is required'; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER check_email_draft BEFORE INSERT OR UPDATE OR DELETE ON "EmailTemplateTranslation"
FOR EACH ROW EXECUTE FUNCTION kowo_check_email_draft();
COMMIT;
