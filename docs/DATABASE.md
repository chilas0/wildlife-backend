# Migraciones y datos

## Inventario de cambios

Las cuatro migraciones heredadas versionadas incluyen la creación de usuarios y sesiones, roles y empresas, eventos y fotos, y la eliminación histórica de Event.date. Se preservó el SQL histórico. La migración local 20261029051124_hash_refresh_tokens elimina la columna del token anterior y solo puede crear el hash obligatorio si no hay filas. Su presencia en disco no indica que se haya aplicado.

20261207180000_password_recovery añade PasswordReset con una fila por cuenta, hash único, vencimiento y fecha de uso. No toca registros existentes. Las sesiones reutilizan expiresAt para revocación y no se eliminan. Una futura política de auditoría puede justificar un campo independiente para distinguir revocación de expiración.

## Corte para una base con datos

1. Consultar con acceso autorizado el estado de _prisma_migrations, los checksums, el esquema efectivo y conteos sin exportar tokens. Comprobar si permanece el campo Event.date. Conservar un respaldo cifrado y validar su restauración aislada.
2. Si el cambio de hash nunca se aplicó en un entorno compartido, preparar un reemplazo aditivo revisado. Agregar el hash nullable, rellenar con SHA-256 sobre el texto UTF-8 del token, comprobar cobertura y unicidad, cambiar los escritores y exigir la nueva columna. Durante el corte, bloquear escrituras o usar despliegue compatible por etapas. Eliminar el token en claro solo tras aprobación y comprobación del corte. Alternativamente, invalidar deliberadamente las sesiones y coordinar el nuevo inicio de sesión si se autoriza esa decisión.
3. Si el cambio ya se aplicó, preservar su checksum. Para una aplicación fallida, inspeccionar la transacción y el esquema restaurado antes de conciliar el historial. La elección de pasos depende de la evidencia de cada entorno.
4. Usar una copia con filas de sesiones para probar la transición y otra base vacía para comprobar la cadena completa. Después de aceptar escrituras nuevas, conciliar cambios antes de restaurar una copia anterior.

No usar migrate reset ni db push para reconciliar la migración. No aplicar la cadena directamente a una base poblada con el SQL local actual.

## Ensayo aislado

El 7 de diciembre de 2026 se aplicaron las seis migraciones a un PostgreSQL 17 desechable vacío. `prisma migrate status` confirmó el historial al día y `prisma migrate diff` no encontró diferencias con el esquema efectivo.

En un segundo contenedor desechable se aplicaron las cuatro migraciones previas al cambio de hash. Se insertó una cuenta y una sesión sintéticas, se hizo un respaldo con `pg_dump` y se restauró con `pg_restore` en otra base del mismo contenedor. El ensayo aditivo añadió la columna nullable, rellenó con `encode(sha256(convert_to("refreshToken", 'UTF8')), 'hex')`, creó el índice único e impuso `NOT NULL`. Se verificaron la conservación de la sesión y la correspondencia del hash. El ensayo preservó ambas columnas y no modificó el historial del repositorio. Sigue pendiente conciliar los entornos existentes y diseñar el corte de sus escritores según sus checksums y datos efectivos.

## Estado observado en el entorno local de Windows

La comprobación de solo lectura del 7 de diciembre de 2026 confirmó la conexión y la presencia de `User`, `AuthSession` y `_prisma_migrations`. Prisma identificó `20261207180000_password_recovery` como pendiente. El esquema consultado todavía carece de `PasswordReset`. El backend puede arrancar con la recuperación deshabilitada. El flujo que usa esa tabla se verifica con una base desechable preparada para integración.
