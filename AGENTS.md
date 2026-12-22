# KOWÖ FOTOARTE — Backend

**Al iniciar cada sesión consulta expresamente [WEB/AGENTS-general.md](../AGENTS-general.md) y después este archivo.** Aplica la política permanente de [GitHub Actions y CI/CD](../AGENTS-general.md#github-actions-y-cicd). Resuelve el enlace desde la raíz de wildlife-backend. La carga automática del padre no está garantizada. Aplica el protocolo general de recuperación, calidad, autorizaciones y cierre.

## Mapa de contexto

- Usa [README](README.md) para el contexto y [arquitectura](docs/ARCHITECTURE.md) para las decisiones actuales mientras falten PROJECT_CONTEXT.md y ARCHITECTURE_DECISIONS.md. Para usuarios consulta también [arquitectura de usuarios](docs/USER_MANAGEMENT_ARCHITECTURE.md).
- Revisa la [hoja de ruta](docs/ROADMAP.md), el progreso pertinente de [usuarios](docs/USER_MANAGEMENT_PROGRESS.md), [correo](docs/EMAIL_SERVICE_PROGRESS.md) o [seguridad](docs/SECURITY_REMEDIATION_PROGRESS.md) y las últimas entradas del [registro](docs/DEVELOPMENT_LOG.md).
- Mientras falte BUSINESS_RULES.md, contrasta las reglas con los [contratos](docs/API_CONTRACTS.md), el [plan de usuarios](docs/USER_MANAGEMENT_PLAN.md) y la [guía de aceptación](docs/USER_MANAGEMENT_RELEASE.md). No deduzcas requisitos de módulos heredados.

## Arquitectura y contratos

- Mantén el monolito modular con Node.js, NestJS, TypeScript estricto, Prisma ORM y PostgreSQL. Usa inyección de dependencias, responsabilidades por módulo y proveedores explícitos. Reutiliza PrismaModule y aísla la lógica de negocio de SMTP y otros proveedores externos.
- Conserva la API REST. Revisa controladores, DTO, validaciones, transformaciones, guards y consumidores antes de cambiar contratos. Valida tipos, límites y campos permitidos en la entrada. Mantén códigos HTTP, respuestas y errores seguros y coherentes con [Swagger/OpenAPI](docs/auth.openapi.json) y los contratos publicados.
- Valida la configuración de entorno. Aplica límites de solicitudes donde corresponda. Gestiona errores sin exponer detalles internos ni permitir enumeración mediante mensajes de autenticación o recuperación.

## Identidad, sesiones y usuarios

- Sigue la [guía de seguridad](docs/SECURITY.md). Usa bcrypt para contraseñas, JWT vinculados a sesión y Passport. Comprueba identidad, rol vigente, actividad, sesión, autorización y propiedad del recurso en el servidor. Conserva la revocación y comprueba las invariantes críticas dentro de la transacción.
- Guarda solo hashes SHA-256 de los refresh tokens en persistencia y rótalos atómicamente. Protege los valores de recuperación y verificación, su caducidad y uso único.
- La actividad de la cuenta y la verificación del correo son independientes. El login requiere ambas. Conserva el cambio de correo y las solicitudes de desactivación exclusivamente por soporte.
- Usa el [catálogo territorial oficial](docs/LOCATIONS_CATALOG.md). Verifica titularidad, máximo de diez direcciones y una única predeterminada cuando existan direcciones. La primera queda predeterminada.
- Usa Mailpit en desarrollo y adaptadores aislados en pruebas. Una respuesta de aceptación del servicio no confirma entrega. Sigue el procedimiento de operador de la guía de aceptación.

## Datos e integraciones

- Sigue el [procedimiento de base de datos](docs/DATABASE.md). Explica los cambios de esquema, evalúa impacto, respaldo y recuperación antes de aplicar migraciones Prisma. Requieren autorización expresa el reset, el borrado de datos, modificar migraciones ya aplicadas y ejecutar migraciones sobre bases no aisladas.
- Preserva integridad referencial, restricciones e índices adecuados. Usa transacciones para operaciones críticas y controla concurrencia. Para dinero usa Decimal, nunca Float.
- Cuando se autorice trabajo comercial, calcula precios, totales y existencias en servidor. Evita inventario negativo y sobreventa concurrente. Conserva el histórico de pedidos, limita acceso por titular y protege el seguimiento de invitados.
- Requiere aprobación explícita para integraciones reales de pago, facturación electrónica o Hacienda. No almacenes datos brutos de tarjetas. Procesa pagos de forma segura e idempotente, sin duplicados. Limita dobles de pago a desarrollo y pruebas. Nunca simules cobros exitosos en producción.

## Verificación y seguimiento

Consulta [pruebas](docs/TESTING.md) y los scripts instalados. Para cambios de código ejecuta tipos, build, pruebas Jest unitarias, integración con PostgreSQL aislado y E2E según el alcance. Distingue transporte simulado de SMTP a Mailpit. Mantén al día el progreso de remediación tras cada fase o cambio de seguridad significativo. La autonomía general sustituye las antiguas pausas de aprobación por fase dentro del alcance autorizado.
