# Correo transaccional de KOWO

El módulo de correo brinda un servicio inyectable con un contrato de transporte. La primera integración usa el punto de extensión de recuperación ya existente. El alcance mantiene los contratos HTTP, el esquema Prisma y la versión declarada del paquete.

| Área | Decisión |
| --- | --- |
| Entorno local | Mailpit fijado en Compose, escucha en loopback y captura solamente. |
| Configuración | Activación explícita, remitente y URL confiable, ES/EN, límites de tiempo, TLS obligatorio para producción. |
| Transporte | Nodemailer tras un contrato con envío y comprobación explícita de disponibilidad. |
| Plantillas | Funciones TypeScript compiladas junto con la aplicación. Un layout, dos traducciones y escape de HTML. Para esta cantidad de plantillas, Handlebars añade otra dependencia y manejo de activos sin reducir la complejidad. |
| Autenticación | Reutilizar token criptográfico, hash SHA-256, uso único y revocación. Poner la búsqueda y el envío fuera del tiempo de respuesta. |
| Confiabilidad | Trabajo acotado en memoria sin reintentos automáticos. Evaluar una cola durable y transactional outbox para envíos críticos y múltiples réplicas. El diseño futuro debe resolver cifrado y caducidad del contenido sensible, deduplicación y métricas. |
| Validación | Pruebas de configuración, plantillas, SMTP y autenticación, con PostgreSQL aislado y captura local. |
| Versionamiento | Rama existente `feature/email-service` desde `master`. Aceptación y versionamiento manuales. |
