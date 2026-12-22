# Arquitectura del backend

AppModule registra configuración y autenticación. PrismaModule exporta un único proveedor y los módulos consumidores lo importan explícitamente. Esto mantiene visible la dependencia y permite sustituir Prisma en pruebas. En producción, la aplicación habilita los hooks de apagado.

El backend y su esquema Prisma prescinden de Events, Photos, EventAccess y Business. La API de KOWO conserva la autenticación de usuarios, sesiones y recuperación sin relación con empresas. Las bases que conservan objetos del legado requieren las migraciones de retiro.

Auth emite JWT vinculados a la sesión. Passport obtiene la identidad y el rol actuales en PostgreSQL, con una consulta indexada por petición autenticada. Revocar vence la sesión de inmediato. Una petición ya autenticada que está en ejecución puede terminar. Los futuros recursos críticos deben verificar sus invariantes dentro de sus propias transacciones.

PasswordRecoveryService depende de un contrato de entrega. Auth conecta ese contrato con MailModule, que exporta MailService y encapsula Nodemailer detrás de un transporte inyectable. Las plantillas son funciones TypeScript compiladas en la aplicación. El adaptador SMTP se habilita por configuración. El adaptador de pruebas en memoria se conserva para aislar el ciclo de credenciales de fallos de transporte.

La solicitud de recuperación reserva una plaza en un grupo de hasta 32 trabajos por proceso y devuelve 202 vacío antes de buscar la cuenta. La persistencia del hash precede al envío. Si el proceso se interrumpe, puede perder trabajo aceptado. El envío no tiene reintentos automáticos. La futura entrega durable debe evaluar una cola con transactional outbox, deduplicación y protección de secretos de recuperación.

## Gestión de usuarios v0.3.0

Consulta [arquitectura y diagramas](USER_MANAGEMENT_ARCHITECTURE.md) para dependencias entre módulos, bloqueos y el flujo de verificación.

## Correo localizado · v0.4.0

Angular captura el idioma antes de solicitar CSRF. El BFF normaliza la cabecera. Nest conserva tokens y destinos en Auth, resuelve contenido publicado mediante EmailTemplateModule y delega composición y SMTP en MailModule. La base almacena texto y el backend controla HTML, enlaces y recursos. [Informe y evidencias](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md) · [Aceptación](../../kowo-storefront/docs/EMAIL_MANUAL_ACCEPTANCE.md).
