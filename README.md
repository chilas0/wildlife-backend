# KOWÖ Fotoarte · Backend

API de autenticación y base técnica de KOWO. Consulta la arquitectura, los contratos y el estado de la remediación en `docs/`.

## Inicio local en Windows

Ejecuta estos comandos en PowerShell desde la raíz del repositorio. Usa Node.js 24.x y una instancia local de PostgreSQL.

```powershell
node --version
npm.cmd ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
# Completa las variables obligatorias en .env antes de continuar.
npm.cmd run prisma:generate
& .\node_modules\.bin\prisma.cmd migrate status
npm.cmd run start:dev
```

- Conserva el `.env` existente. Se requieren `DATABASE_URL`, `JWT_SECRET` de al menos 32 bytes UTF-8 tras recortar espacios, `JWT_EXPIRES_IN` y `REFRESH_TOKEN_TTL_SECONDS`. Ambos TTL son enteros positivos en segundos. El ejemplo de 600 segundos es una configuración local de desarrollo.
- `start:dev`, `start:debug` y la configuración **Debug NestJS (Windows)** de VS Code cargan `.env`. Si PowerShell o VS Code ya tienen una variable definida en el entorno, comprueba ese valor al diagnosticar diferencias de configuración. Si Prisma informa `EPERM` sobre el motor de Windows al regenerar, cierra los procesos de desarrollo que estén usando Prisma Client y vuelve a ejecutar la generación.
- `migrate status` consulta el estado y devuelve código 1 si hay migraciones pendientes. Consulta [Migraciones y datos](docs/DATABASE.md) antes de aplicar cambios de esquema.
- Usa `http://localhost:3000` como URL base en Postman si conservas el puerto predeterminado. Una petición `GET /auth/me` sin token debe devolver 401. Usa las rutas de [autenticación](docs/API_CONTRACTS.md) para el resto de las pruebas. Usa una base desechable para los flujos que escriben datos.

Para compilar usa `npm.cmd run build`. Para ejecutar la salida local con las variables de `.env` usa `node --env-file=.env dist/main.js`. El script `start:prod` utiliza las variables suministradas por el entorno de despliegue.

## Documentación

- [Arquitectura](docs/ARCHITECTURE.md)
- [Contratos HTTP](docs/API_CONTRACTS.md)
- [Migraciones y datos](docs/DATABASE.md)
- [Pruebas](docs/TESTING.md)
- [Progreso de remediación](docs/SECURITY_REMEDIATION_PROGRESS.md)
- [Plan del servicio de correo](docs/EMAIL_SERVICE_PLAN.md)
- [Progreso del servicio de correo](docs/EMAIL_SERVICE_PROGRESS.md)

## Correo local

Ejecuta `docker compose -f compose.mail.yaml up -d --wait`. En tu configuración local, activa `MAIL_ENABLED=true`, define `PASSWORD_RESET_TTL_SECONDS` y conserva los valores de Mailpit de `.env.example`. Inicia el backend con `npm.cmd run start:dev` y abre `http://127.0.0.1:8025`. La guía [TESTING.md](docs/TESTING.md) incluye la secuencia de Postman y la comprobación de sesión revocada.

## Gestión de usuarios v0.3.0

La rama implementa registro con perfil, verificación obligatoria, catálogo oficial de Costa Rica y libreta de direcciones. Consulta [contratos](docs/API_CONTRACTS.md), [Postman](docs/USER_MANAGEMENT_POSTMAN.md) y [migración y seeder](docs/USER_MANAGEMENT_RELEASE.md).
