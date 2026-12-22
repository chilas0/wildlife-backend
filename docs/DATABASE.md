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

## Reconciliación local del 7 de diciembre de 2026

La inspección se realizó en una transacción de solo lectura, seguida de `prisma migrate status` y una comparación entre el esquema efectivo y el modelo Prisma. Los cinco checksums aplicados coinciden byte a byte con los archivos. La tabla de migraciones no registra intentos fallidos ni revertidos en esas cinco entradas.

| Migración | Estado local |
| --- | --- |
| `20260105214740_auth_refactor` | Aplicada. |
| `20260512173750_add_roles` | Aplicada. |
| `20260520230746_add_events_photos` | Aplicada. |
| `20260521000733_before_models` | Aplicada. La columna histórica `Event.date` ya fue retirada. |
| `20261029051124_hash_refresh_tokens` | Aplicada. `refreshTokenHash` es obligatorio y único. La columna antigua `refreshToken` ya no existe en esta base. No debe ejecutarse nuevamente. |
| `20261207180000_password_recovery` | Pendiente. Crea `PasswordReset`, sus cuatro columnas, la PK `userId`, el índice único del hash y la FK a `User` con borrado en cascada. |
| `20261207235900_remove_wildlife_events_photos` | Propuesta pendiente de autorización local. Retira `Event`, `Photo` y `EventAccess`. |
| `20261208000000_remove_legacy_business` | Pendiente en local. Retira la FK y columna `User.businessId` y la tabla `Business`. Su ejecución local queda a cargo del operador. |

En la inspección previa al retiro de Business, Prisma no detectó diferencias adicionales en los objetos conservados. `User.email` y `AuthSession.refreshTokenHash` tienen índices únicos. `AuthSession.userId` referencia a `User` con borrado en cascada. Se mantienen `Role` con los tres valores actuales y `AuthSession.expiresAt` obligatorio, usado por renovación y revocación. La API no consume Business ni `User.businessId`.

### Impacto del SQL propuesto

| Objeto retirado | Columnas u objetos dependientes | Filas observadas |
| --- | --- | --- |
| `Event` | `id`, `title`, `slug`, `description`, `access`, `isPublished`, `createdAt`, `isActive`; PK, índice único de slug y secuencia. | 3 |
| `Photo` | `id`, `title`, `imageUrl`, `thumbnailUrl`, `price`, `isPublished`, `createdAt`, `eventId`; PK, FK hacia `Event` y secuencia. | 0 |
| `EventAccess` | Enum `FREE`, `PAID`, `PRIVATE`. | No aplica |
| `Business` y asociación opcional desde `User` | `Business.id`, `name`, `slug`, `createdAt`, PK, índice único y secuencia. En `User`, FK `User_businessId_fkey` y columna `businessId`. | 0 empresas en la inspección anterior. Recontar empresas y usuarios vinculados inmediatamente antes del corte. |

El recuento previo arrojó 5 usuarios, 9 sesiones (8 vigentes al consultar) y 0 empresas. El DDL no cambia usuarios, roles, sesiones, hashes ni vencimientos. Tampoco borra archivos de almacenamiento. Repetir los conteos con los escritores detenidos antes de autorizar y ejecutar el corte. El archivo de retiro usa una transacción y evita `CASCADE` en los `DROP` para que dependencias no previstas provoquen un fallo antes de completar la eliminación.

Aplicar por orden de historial tras autorización. SQL exacto en [creación de PasswordReset](../prisma/migrations/20261207180000_password_recovery/migration.sql), [retiro de eventos y fotos](../prisma/migrations/20261207235900_remove_wildlife_events_photos/migration.sql) y [retiro de Business](../prisma/migrations/20261208000000_remove_legacy_business/migration.sql). El retiro de Business elimina valores de asociación, pero conserva todas las filas de usuarios, sesiones y recuperación. Prisma puede registrar las tres migraciones durante el despliegue aprobado. Ejecutar DDL directamente dejaría el historial fuera de sincronía.

### Respaldo y recuperación del corte

1. Confirmar la base y el esquema de destino, pausar escritores y repetir conteos e historial. Crear un respaldo completo en formato personalizado con `pg_dump --format=custom --file=<archivo-restringido> --dbname=<base>`. Usar la configuración de conexión de PostgreSQL sin escribir credenciales en la línea de comandos. El respaldo contiene datos de autenticación y debe mantenerse cifrado y con acceso restringido.
2. Validar `pg_restore --list <archivo>`. Restaurar a una base separada y vacía con `pg_restore --exit-on-error --dbname=<base-de-restauracion> <archivo>`. Comparar el historial, esquema y conteos de las tablas y sesiones antes de aprobar el corte.
3. Si falla el retiro, mantener detenidos los escritores. El DDL transaccional revierte el retiro. Inspeccionar el esquema real y la entrada de Prisma antes de resolver la migración fallida o reintentar. La migración previa de recuperación puede haber quedado aplicada.
4. Si hay que revertir un retiro ya confirmado, restaurar el respaldo completo a otra base, verificar los datos y el historial y cambiar la conexión junto con la versión compatible del backend. Si se reabrieron escrituras, conciliar los cambios posteriores al respaldo antes de cambiar de base.

## Gestión de usuarios v0.3.0

La migración 20261208120000_user_management añade verificación, perfil opcional histórico, auditoría, catálogo y direcciones. Conserva los datos de autenticación y añade un índice único parcial para la dirección predeterminada. Consulta [diagrama y restricciones](USER_MANAGEMENT_ARCHITECTURE.md), [catálogo](LOCATIONS_CATALOG.md) y [corte manual](USER_MANAGEMENT_RELEASE.md).

## Correo localizado · v0.4.0

20261222180000_email_template_management agrega EmailTemplate 1:N EmailTemplateVersion 1:N EmailTemplateTranslation. Claves únicas por código, número dentro de plantilla e idioma dentro de versión. Índice parcial para una publicación como máximo. Los triggers protegen transiciones e inmutabilidad. Aplicar mediante migrate deploy tras revisar historial y respaldo, luego npm.cmd run seed:email. La semilla omite códigos existentes, incluso parciales. Revisarlos y publicar un borrador válido. Conservar el historial ante fallos. [Informe y evidencias](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md) · [Aceptación](../../kowo-storefront/docs/EMAIL_MANUAL_ACCEPTANCE.md).
