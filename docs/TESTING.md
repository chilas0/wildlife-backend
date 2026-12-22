# Pruebas del backend

## Aceptación local del correo de recuperación

1. Desde la raíz, ejecuta `docker compose -f compose.mail.yaml up -d --wait`. SMTP escucha en `127.0.0.1:1025` y el buzón web en `http://127.0.0.1:8025`. Compose no configura relay ni forwarding.
2. Usa una base de desarrollo desechable con el historial Prisma aplicado. Conserva tu configuración existente y define localmente `MAIL_ENABLED=true`, `MAIL_HOST=127.0.0.1`, `MAIL_PORT=1025`, `MAIL_SECURE=false`, `MAIL_REQUIRE_TLS=false`, `MAIL_FROM_ADDRESS=no-reply@kowo.test`, `PASSWORD_RESET_TTL_SECONDS=600` y `PASSWORD_RESET_URL=http://localhost:4200/reset-password`. Inicia Nest con `npm.cmd run start:dev`.
3. En Postman usa `http://localhost:3000`. Sigue el registro y verificación de [Postman](USER_MANAGEMENT_POSTMAN.md), y entra con `POST /auth/login`, usando un correo de prueba como `recuperacion@example.test` y una contraseña creada para esta prueba. Guarda el access token y refresh token iniciales como variables privadas de la sesión de Postman.
4. Envía `POST /auth/password/forgot` con JSON `{"email":"recuperacion@example.test","locale":"es"}`. Espera 202 vacío. Abre Mailpit y copia el valor de `token` del enlace de recuperación. El storefront es opcional para esta prueba.
5. Envía `POST /auth/password/reset` con JSON `{"token":"{{reset_token}}","password":"{{new_test_password}}"}`, usando una contraseña nueva de prueba. Espera 204. Repite el mismo reset y espera 400.
6. Repite login con la contraseña anterior (401) y con la nueva (201). Usa el Bearer inicial en `GET /auth/me` (401) y el refresh token inicial en `POST /auth/refresh` (401). Verifica el nuevo Bearer con `GET /auth/me` (200).
7. Para automatizar el trayecto SMTP real, apunta `TEST_MAILPIT_URL` a Mailpit, habilita el correo de prueba y ejecuta `npm.cmd run test:postgres` con una base aislada. Sin esa variable, Jest omite el caso SMTP y ejecuta la integración con adaptador en memoria.

- `npm test -- --runInBand` ejecuta las pruebas unitarias y las de contrato HTTP con Prisma sustituido.
- `npm run test:e2e -- --runInBand` verifica el arranque de la API con Prisma sustituido y aplica la configuración HTTP de la aplicación.
- `npm run typecheck` comprueba los tipos y `npm run build` compila el backend.
- `npm run test:postgres` requiere un PostgreSQL desechable, con las migraciones aplicadas y una URL que apunte a `127.0.0.1` y a una base `kowo_test_<hex>`. Usa valores exclusivos de prueba y un adaptador de recuperación en memoria. La suite escribe datos. Ejecutarla en una base recién creada para esa ejecución.

Las pruebas de contrato verifican el conjunto exacto de campos para perfil, registro, login, renovación y errores. La prueba de error interno inyecta valores sintéticos y comprueba la salida HTTP y los argumentos registrados por el filtro.

Las pruebas con Prisma sustituido no demuestran la integridad de migraciones ni el comportamiento concurrente de PostgreSQL. Consulta el registro de progreso para conocer la evidencia por fase.

Para verificar el retiro de Wildlife, usar PostgreSQL desechable. Aplicar la cadena hasta recuperación, cargar un evento y una foto sintéticos junto con una cuenta, su empresa, una sesión y un registro de recuperación. Ensayar respaldo y restauración por separado. Aplicar el retiro únicamente en la base de prueba y comprobar que desaparecen las tablas y el enum heredados, que los registros conservados coinciden y que `prisma migrate diff --exit-code` no devuelve diferencias respecto del modelo. Después ejecutar la suite de integración, que cubre los ocho endpoints de autenticación.

Para `remove_legacy_business`, aplicar el historial hasta el retiro de eventos y fotos. Insertar una cuenta vinculada a una empresa con sesión y recuperación sintéticas. Comparar todas las columnas restantes de la cuenta y todas las columnas de la sesión y la recuperación antes y después de aplicar la migración aislada. Confirmar la ausencia de la tabla Business y de `User.businessId` y repetir el diff y la suite de integración.

## Gestión de usuarios v0.3.0

Carga el catálogo DTA en la base desechable antes de ejecutar test:postgres. Las suites PostgreSQL de usuarios cubren validación de sesiones anteriores, consumo de tokens, perfiles históricos, recuperación, cambio de contraseña, propiedad y concurrencia de direcciones, catálogo y reenvío con MailService simulado. El caso Mailpit valida recuperación y verificación con SMTP real cuando TEST_MAILPIT_URL está configurada.

Para ensayar migración con datos previos, inicia una instancia desechable local, agrega psql al PATH y ejecuta test/user-management-migration.ps1 con -Port y el puerto exclusivo de esa instancia. El script crea una base nueva kowo_test_<hex> con el rol de fixture kowo_fixture, aplica el historial anterior, añade un administrador, una sesión y un registro de recuperación sintéticos y verifica su conservación tras aplicar la nueva migración. También ensaya el CLI y comprueba su auditoría.

## Correo localizado · v0.4.0

Desde kowo-storefront con ambos builds actuales, Docker Linux, Chromium y puerto 4394 libre, ejecutar por separado node e2e/real.mjs --postgres, node e2e/real.mjs --email y node e2e/real.mjs. Cada ejecución prepara servicios desechables. El primer modo verifica la actualización y el segundo genera capturas locales redactadas. [Informe y evidencias](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md) · [Aceptación](../../kowo-storefront/docs/EMAIL_MANUAL_ACCEPTANCE.md).
