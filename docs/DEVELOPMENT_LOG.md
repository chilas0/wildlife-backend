# Registro de desarrollo

## 7 de diciembre de 2026

- Fase 01, KOWO-SEC-001. Se conservaron las proyecciones Prisma y los DTO de la implementación existente. Se amplió la suite de autenticación para comprobar la proyección HTTP de una renovación exitosa y el diagnóstico de un fallo interno con datos sintéticos. La suite usa la configuración HTTP de la aplicación.
- Verificación de Fase 01. Jest 18/18, E2E 10/10, chequeo de tipos y compilación correctos.
- AGENTS.md autoriza la ejecución directa y la transición automática entre fases aprobadas. El estado reproducible de cada fase se mantiene en SECURITY_REMEDIATION_PROGRESS.md.
- Fases 02–18. Se verificó la implementación existente con las suites HTTP y PostgreSQL. Se amplió la prueba JWT para emisor y audiencia. La copia aislada instaló con el lockfile y generó Prisma Client 6.19.3. Se ajustó la configuración TypeScript para excluir artefactos locales de la compilación y emitir el punto de entrada usado por `start:prod`. El README ahora describe la instalación de KOWO.
- PostgreSQL 17, únicamente desechable. Cuatro pruebas de integración aprobadas, seis migraciones aplicadas en una base vacía y esquema coincidente. Un segundo ensayo preservó una sesión sintética tras respaldo, restauración y backfill aditivo.
- La auditoría npm pasó de 30 a 23 entradas tras adoptar el lockfile generado con cambios compatibles. La variante de producción identificó cuatro entradas altas asociadas al CLI Prisma. El diagnóstico de arranque usa una instancia directa de ConsoleLogger para registrar el error sanitizado aunque Nest aún no haya habilitado el logger.
- Verificación final desde una copia sin `.env`, dependencias ni cliente generado previos. Instalación desde el lockfile actualizado, generación Prisma, Jest 18/18, E2E 10/10, tipos y compilación correctos. `start:prod` encontró la entrada compilada y terminó con código 1 y un diagnóstico sanitizado al recibir un `NODE_ENV` inválido.
- Entorno local Windows. Se añadieron las configuraciones faltantes de ambiente, puerto y TTL de renovación a `.env`, con 600 segundos exclusivamente para desarrollo. Nest CLI y el perfil de VS Code cargan el archivo. PostgreSQL respondió a consultas de solo lectura y Prisma Client 6.19.3 se generó correctamente. `migrate status` informó pendiente `20261207180000_password_recovery`. El backend arrancó en desarrollo y devolvió 401 para perfil anónimo, 400 para login inválido y 503 para recuperación sin adaptador. Se mantuvo intacta la base local.
- Verificación del ajuste local con Node 24.18.0 y npm 11.16.0. Jest 18/18, E2E 10/10, chequeo de tipos y revisión del diff aprobados. Auditoría de 23 entradas y contraste de versiones parcheadas en SECURITY.md. El lockfile conserva sus versiones.
- Retiro del legado Wildlife. Se eliminaron diez archivos de Events y Photos y sus dos modelos y enum. Se conservaron Business y el historial de migraciones. La base local mantiene cinco migraciones aplicadas con checksums coincidentes y dos pendientes. Las únicas diferencias del modelo son PasswordReset y los tres objetos del legado detallados en DATABASE.md.
- PostgreSQL 17 aislado. Se verificó respaldo y restauración, se aplicó el retiro sobre filas sintéticas, se comprobó ausencia de diferencias de esquema y se conservaron empresa, cuenta, rol, sesión y recuperación. Prisma validate y generate, Jest 16/16, E2E 10/10, PostgreSQL 4/4, tipos y build aprobados. El motor Prisma del workspace estaba cargado por otro proceso Node de Windows, por lo que la generación y las pruebas finales se verificaron en la copia aislada.
- Retiro de Business. Se eliminó el modelo y la relación opcional desde User. La migración se generó sobre el historial aislado de siete migraciones. Tras aplicarla al PostgreSQL desechable, se comprobó igualdad de todos los campos conservados de la cuenta, sesión y recuperación sintéticas. Prisma validate y generate, Jest 16/16, E2E 10/10, PostgreSQL 4/4, tipos y build aprobados en la copia aislada. El workspace volvió a devolver EPERM al sustituir el motor de Prisma. La base local no se utilizó para la prueba.
# Servicio de correo v0.2.0

- En `feature/email-service` se incorporaron MailModule, Nodemailer 10.6.4 y Mailpit 1.34.1. Recuperación conserva sus endpoints y acepta idioma opcional. Las peticiones válidas reciben 202 antes de consultar la cuenta o el transporte. Las plantillas ES/EN producen HTML y texto.
- Verificados Prisma, 26 pruebas unitarias, 10 E2E, 5 de integración con PostgreSQL desechable, SMTP real a Mailpit, tipos, build y arranque compilado con configuración de prueba. La versión del paquete sigue en 0.1.0. El proveedor real y la aceptación manual quedan pendientes.

## 8 de diciembre de 2026 — gestión de usuarios v0.3.0

Implementados los cambios de autenticación, perfil, direcciones y catálogo territorial. La versión de ambos manifiestos sigue en 0.2.0 hasta la aceptación. Consulta [progreso y evidencia](USER_MANAGEMENT_PROGRESS.md) y [corte manual](USER_MANAGEMENT_RELEASE.md).

## Correo localizado · v0.4.0

2026-12-22 · Integración de correo transaccional ES/EN. Paquete y lock sincronizados. Validación local completada con aceptación pendiente. [Informe y evidencias](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md) · [Aceptación](../../kowo-storefront/docs/EMAIL_MANUAL_ACCEPTANCE.md).

## Cierre de correo · 2026-12-22

El propietario comunicó 16 comprobaciones funcionales satisfactorias, migración aplicada en Wildlife local y seed sin errores visibles. E01–E10 sin confirmación individual. Regresión secuencial · 146 pruebas aprobadas, 0 fallidas y 0 omitidas. Además pasaron 10 casos de correo y 70 comprobaciones HTTP del recorrido general. Sin regresiones funcionales detectadas. Backend v0.4.0 · CONDITIONAL GO para cierre en Git sujeto a aceptación explícita del riesgo de dependencias por el propietario. Storefront v0.2.0 · GO para cierre en Git. Evaluación conjunta · CONDITIONAL GO. Sin certificación de producción. [Informe consolidado](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md).
