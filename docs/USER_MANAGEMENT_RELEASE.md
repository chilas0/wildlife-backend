# Preparación de v0.3.0

## Changelog propuesto

- El registro requiere nombres, teléfono, correo y contraseña. Crea un cliente y su perfil y devuelve el requisito de verificación.
- El login exige una cuenta activa y correo verificado. La validación de JWT y la renovación verifican el estado de la cuenta y la vigencia de la sesión.
- Se añaden verificación, reenvío bilingüe, consulta y edición de perfil, cambio autenticado de contraseña, catálogo territorial y libreta de direcciones.
- Las cuentas antiguas conservan roles, identificadores y datos. Completan su perfil mediante PATCH autenticado después de verificar.

## Corte manual

1. Revisa el historial efectivo con `npx.cmd prisma migrate status`. Sigue el procedimiento de respaldo restaurable de [DATABASE.md](DATABASE.md). El comando deploy aplica **todas** las migraciones pendientes, incluidas las históricas que retiran tablas heredadas. Obtén la aprobación explícita para cualquier histórico destructivo pendiente antes de continuar.
2. Con la conexión autorizada definida en el entorno y los escritores coordinados, ejecuta `npx.cmd prisma migrate deploy` y `npm.cmd run prisma:generate`.
3. Ejecuta `node --env-file=.env -r ts-node/register prisma/seed-locations.ts prisma/data/cr-dta-2026.json` con la conexión revisada. Si se configura la conexión mediante variables de proceso, ejecuta el comando sin `--env-file=.env`.
4. Configura `EMAIL_VERIFICATION_TTL_SECONDS=86400` y `EMAIL_VERIFICATION_URL=http://localhost:4200/verify-email` para desarrollo. Producción exige una URL HTTPS confiable. Completa las variables SMTP existentes. Levanta Mailpit con `docker compose -f compose.mail.yaml up -d --wait` y el backend con `npm.cmd run start:dev`. Para probar compilación y arranque usa `npm.cmd run build` y `node --env-file=.env dist/main.js`.
5. Ejecuta la [aceptación de Postman](USER_MANAGEMENT_POSTMAN.md) y la suite automatizada en una base aislada. Verifica SPF, DKIM y DMARC cuando se apruebe SMTP de producción. La página futura de verificación necesita un POST explícito, debe evitar referencias a terceros y debe retirar el token de la URL tras capturarlo.
6. Tras aprobar la aceptación, actualizar manualmente la versión de ambos manifiestos, aprobar el changelog y realizar el versionamiento mediante el flujo Git del propietario.

## Cuentas anteriores

El cliente activo pide verificación en `POST /auth/email/resend` con el correo registrado exacto. Una vez verificado puede iniciar sesión y completar firstName, lastName y phone juntos. Las cuentas anteriores muestran un perfil incompleto hasta que envían esos datos. Recuperar contraseña mantiene separado el estado de verificación.

Para ADMIN con acceso al buzón se puede usar el mismo flujo. Como procedimiento excepcional, un operador autorizado con acceso de escritura a la base confirma por un canal independiente el control del correo y la identidad del titular. Registra la evidencia en un caso interno con acceso restringido. Ejecuta para una cuenta individual y con la URL aprobada en el entorno:

```powershell
node -r ts-node/register scripts/verify-existing-admin.ts --user-id 42 --email admin.fixture@example.test --operator operador-autorizado --ticket SOP-123 --confirm-verified
```

Usa el identificador de la identidad operativa autenticada y el número del caso. El CLI requiere coincidencia exacta de ID y correo, rol ADMIN, cuenta activa y verificación pendiente. Mantiene el rol, vence las sesiones, revoca los enlaces y registra la operación en EmailVerificationAudit dentro de la misma transacción. Restringe distribución y credenciales del CLI al operador. Conserva la trazabilidad del acceso a la base para corroborar la identidad declarada por el operador. No copies secretos ni el contenido del correo al ticket.

## Controles operativos pendientes

La aceptación requiere validar SMTP y el flujo del enlace en el entorno de destino. Acordar retención de tokens expirados, límites compartidos de IP antes de escalar réplicas y la operación de soporte para cambio de correo o desactivación. Los pedidos futuros deben guardar una copia independiente de la dirección de entrega.
