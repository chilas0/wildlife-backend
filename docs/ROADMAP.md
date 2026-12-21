# Roadmap de estabilización

1. Revisar el respaldo y aprobar el retiro físico de Wildlife en cada base que conserve sus tablas. Para entornos aún anteriores al hash de sesiones, usar el procedimiento separado de reconciliación de [DATABASE.md](DATABASE.md).
2. Resolver avisos residuales de dependencias. Separar los de ejecución de los de herramientas y evaluar actualizaciones mayores con sus cambios incompatibles.
3. Definir TTL por ambiente, TLS y el borde de red, distribución del rate limiting y monitoreo.
4. Aceptar el flujo local de recuperación por Mailpit. Antes de producción, aprobar el proveedor SMTP y el dominio remitente, definir retención y observabilidad, y evaluar entrega durable. Revisar enumeración del registro y normalización de correos con datos históricos.
5. Validar el despliegue de KOWO en staging y retomar la arquitectura comercial en su propia fase.

## v0.3.0

Gestión de usuarios y direcciones en aceptación. Consulta [lista de corte](USER_MANAGEMENT_RELEASE.md) y [progreso verificable](USER_MANAGEMENT_PROGRESS.md). El catálogo de productos y checkout quedan para fases posteriores.
