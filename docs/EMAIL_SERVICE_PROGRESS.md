# Progreso del servicio de correo

| Fase | Estado y evidencia |
| --- | --- |
| 01. Auditoría | `feature/email-service` apuntaba al mismo commit que `master`, árbol limpio. Node 24.18.0, npm 11.16.0, Nest 11, Prisma 6.19.3. Consulta local de migraciones devolvió 0. |
| 02. Infraestructura | `compose.mail.yaml` fija Mailpit v1.34.1 y publica SMTP/UI en loopback. Health check y acceso desde Windows verificados. La primera prueba con red interna impidió la publicación en Docker Desktop. Se usó la red estándar de Compose con puertos de loopback y sin relay ni forwarding. |
| 03. Configuración | `src/config/mail.config.ts`, `AppConfig` y `.env.example` integrados. TLS, credenciales y HTTPS requeridos para correo en producción. |
| 04. MailModule | Módulo y contrato inyectables disponibles en `src/mail`. |
| 05. SMTP | Nodemailer 10.6.4 fijado, timeouts, verificación de conectividad explícita y errores sanitizados. |
| 06. Plantillas | Layout y plantilla HTML/texto compilados desde TypeScript. |
| 07. Idiomas | ES y EN. `locale` opcional por solicitud y un valor predeterminado validado. |
| 08. Integración | Auth conecta el adaptador real y conserva el hashing y consumo atómico. El procesamiento de búsqueda y envío es asíncrono y acotado. |
| 09. Seguridad | Protecciones de TLS, remitente, encabezados y URL. Pendiente operación durable, alertas y políticas de producción. |
| 10. Testing | Prisma validate y generate correctos. 26 unitarias, 10 E2E y 5 de integración con PostgreSQL aislado. La última suite incluyó entrega SMTP real a Mailpit y uso único del token. Typecheck, build y arranque del artefacto compilado con configuración de prueba verificados. |
| 11. Pruebas manuales | Guía de aceptación en TESTING.md. El flujo se ejecutó de forma automatizada, sin usar la interfaz de Postman. |
| 12. Documentación | Documentos técnicos y OpenAPI actualizados. |
| 13. Versión | Paquete permanece en 0.1.0. Aceptación y etiquetas manuales pendientes. |

## Correo localizado · v0.4.0

La composición vigente usa security.hbs compartido, PNG CID y texto plano. Sustituye las composiciones separadas de la etapa anterior. [Informe y evidencias](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md) · [Aceptación](../../kowo-storefront/docs/EMAIL_MANUAL_ACCEPTANCE.md).
