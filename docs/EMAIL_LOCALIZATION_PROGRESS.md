# Seguimiento de correo · desarrollo conjunto

Inicio 01–15 NOT_STARTED. Backend y storefront se identifican por las rutas de cada entrada. Los resultados de validación se consolidan en 13–15.

- 01 COMPLETED · AuthService.register y EmailVerificationService elegían perfil o ES. PasswordRecoveryController admitía locale opcional y el adaptador usaba el valor SMTP predeterminado. BffAuthGateway y publicMutation no enviaban la selección de Language. La plantilla de verificación usaba dos HBS y recuperación generaba HTML separado. Hay PNG oficiales en public/images/brand. Mantener controles en rate-limit.ts, reenvío, tokens, límites de trabajo y transporte.
- 02 COMPLETED · Auth conserva destinatarios y tokens. MailModule compone y envía. EmailTemplateModule consulta y valida. Sin endpoints nuevos. Tienda usa cabecera y parámetro de enlace. Validación en 13–14.
- 03 IN_PROGRESS · Prisma y restricciones PostgreSQL.
- 03 COMPLETED · prisma/schema.prisma usa PreferredLanguage y tres relaciones con borrador inicial. No se vincula autor sin identidad editorial definida. Prisma 6.19.3 validate y generate correctos.
- 04 IN_PROGRESS · 20261222180000_email_template_management añade claves, índice parcial y triggers de transición. Ensayar actualización y base vacía en 13.
- 05 IN_PROGRESS · seed por script ts-node igual que catálogo territorial.
- 05–08 IN_PROGRESS · prisma/seed-email-templates.ts solo crea códigos ausentes. src/email-templates separa lectura, publicación y validación. Seguridad y caducidad requieren redacción aprobada. Sin editor. Ensayos en 13.
- 09–10 IN_PROGRESS · MailModule y SMTP, integrar marca y textos.
- 09–10 IN_PROGRESS · src/mail/security-email.ts, templates/security.hbs y MailModule usan textos comunes y PNG oficial por CID. El TTL y el origen provienen de AppConfig. Build backend inicial correcto.
- 11–12 IN_PROGRESS · BffAuthGateway, publicMutation y controladores Nest seleccionan cabecera, Language interpreta lang en SSR y navegador. No se escribe perfil desde enlaces.
- 13–14 IN_PROGRESS · e2e/real.mjs ahora aplica migraciones y seed. Modo --postgres ensaya actualización, --email para matriz y diseño.

## Cierre técnico · 2026-12-22

Los resultados siguientes sustituyen los estados provisionales. La siguiente actividad de cada fila es la fase consecutiva. El informe consolidado se encuentra en kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md.

|Fase|Estado|Decisión, archivo y resultado|
|---|---|---|
|01|COMPLETED|Revisión de auth, BFF y MailService. Faltaba transmitir el selector.|
|02|COMPLETED|ARCHITECTURE.md separa Auth, catálogo y SMTP. Sin editor público.|
|03|COMPLETED|schema.prisma validado y cliente generado. Autoría editorial aplazada.|
|04|COMPLETED|20261222180000_email_template_management probada en instalación limpia y actualización aislada. Base habitual intacta.|
|05|COMPLETED|seed-email-templates.ts repetible. Omite códigos existentes y conserva revisiones.|
|06|COMPLETED|email-template.service.ts consulta solo publicación. Pruebas de resolución correctas.|
|07|COMPLETED|email-templates.postgres-spec.ts valida concurrencia e inmutabilidad. V2 y respaldo observados en Mailpit.|
|08|COMPLETED|content.spec.ts comprueba variables y rechazo de contenido inválido. Avisos protegidos.|
|09|COMPLETED|security.hbs y logo-dark.png comprobados por CID y en cuatro anchos. Clientes externos pendientes.|
|10|COMPLETED|security-email.ts y mail.transport.ts entregan ambas partes en Mailpit. Sin SMTP externo.|
|11|COMPLETED|bff-auth.gateway.ts y bff-routes.ts propagan el selector. Matriz de perfiles correcta.|
|12|COMPLETED|language.ts y email-language.spec.ts cubren SSR, cookie opuesta y enlaces anteriores.|
|13|COMPLETED|Backend 52 unitarias y contratos, 12 E2E, 12 PostgreSQL. Tienda 26 unitarias, 43 Chromium y 1 BFF. Prettier backend requiere end-of-line auto en 36 archivos previos.|
|14|COMPLETED|real.mjs y email-localization.mjs registran 70 comprobaciones HTTP generales, 10 envíos y 16 capturas. Docker saludable.|
|15|COMPLETED|Versiones, contratos, roadmaps, informe y guía revisados. Siguiente actividad del propietario, aceptación manual E01–E10.|

Estado anterior a la comunicación del propietario · NOT_STARTED. CONDITIONAL GO para esa evaluación. Se conservan aprobaciones previas no afectadas.

## Validación de cierre

Aceptación funcional · COMPLETED. El propietario comunicó 16 comprobaciones funcionales satisfactorias desde el storefront y Mailpit. No se proporcionó una correspondencia individual con E01–E10. Las casillas originales quedan sin atribución de ejecución. El propietario confirmó la aplicación de 20261222180000_email_template_management en Wildlife local y la ejecución de npm run seed:email sin errores visibles. La regresión usa servicios aislados y no inspecciona ni modifica esa base.

Regresión secuencial · 146 pruebas aprobadas, 0 fallidas y 0 omitidas. Además pasaron 10 casos de correo y 70 comprobaciones HTTP del recorrido general. Sin regresiones funcionales detectadas. Backend · npm audit salió con código 1, 20 entradas moderadas y 4 altas, ninguna crítica. Con --omit=dev permanecen 4 altas en prisma, @prisma/config, deepmerge-ts y effect. El registro anterior del 7 de diciembre contabilizaba 19 moderadas y 4 altas. El lock solo cambió de versión raíz. Las entradas incluyen dependientes y no equivalen a fallos independientes. Se mantiene la evaluación previa sobre el CLI y queda pendiente revisar versiones compatibles y el artefacto de despliegue antes de producción. Backend v0.4.0 · CONDITIONAL GO para cierre en Git sujeto a aceptación explícita del riesgo de dependencias por el propietario. Storefront v0.2.0 · GO para cierre en Git. Evaluación conjunta · CONDITIONAL GO. Sin certificación de producción. [Informe consolidado](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md).
