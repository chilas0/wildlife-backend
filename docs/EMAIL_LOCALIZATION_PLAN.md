# Plan de correos localizados · backend 0.4.0 y tienda 0.2.0

Una implementación conjunta en 15 fases. La bitácora [de progreso](EMAIL_LOCALIZATION_PROGRESS.md) registra decisiones, rutas, evidencia y límites por fase. Cada paso da paso al siguiente número. El cierre requiere aceptación del propietario.

1. Auditar correo, flujos, identidad y controles.
2. Separar autenticación, resolución de texto y entrega SMTP.
3. Modelar plantilla, versión y traducción.
4. Ensayar migración limpia y actualización sin afectar bases habituales.
5. Probar seed repetible y conservador.
6. Encapsular lecturas en EmailTemplateModule.
7. Publicar atómicamente y resolver con respaldo localizado.
8. Validar campos y sustituciones permitidas.
9. Construir layout común y logotipo CID.
10. Integrar HTML y texto en MailModule.
11. Llevar el idioma activo hasta Nest.
12. Abrir enlaces localizados sin persistir tokens.
13. Verificar unidades, restricciones y regresiones.
14. Comprobar PostgreSQL, Mailpit, Chromium y diseño aislados.
15. Documentar resultados y preparar aceptación.

La migración añade tres tablas y estados. Antes de aplicarla fuera del ensayo, revisar historial, respaldo y restauración. Ante fallo revertir la transacción o aplicar una corrección hacia delante. No borrar tablas ni historial.
