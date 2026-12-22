# Seguridad de KOWO

Auditoría de estabilización del 7 de diciembre de 2026. Los hallazgos del código se refieren a esta rama. Los despliegues previos requieren comprobación independiente.

| Hallazgo | Tipo y severidad | Causa y evidencia | Corrección, comprobación y estado |
| --- | --- | --- | --- |
| KOWO-SEC-001 | Seguridad, crítica | La estrategia JWT devolvía un usuario Prisma y el controller serializaba el principal. | Proyecciones y DTO explícitos en estrategia, controller y servicio. `src/auth/auth.spec.ts` comprueba los contratos HTTP de perfil, registro, login y renovación, así como la redacción de errores y diagnósticos internos. **VERIFIED** en este código. Si una versión anterior se desplegó, queda determinar alcance y retención de respuestas. |
| KOWO-SEC-002 | Seguridad, alta | Cuenta desactivada aceptada por la estrategia, sin vínculo a sesión. | **VERIFIED**. JWT HS256 con sujeto, expiración y sesión. Las pruebas HTTP cubren firma, claims, emisor y audiencia. PostgreSQL aporta el estado y rol vigentes. Los JWT previos sin sesión requieren renovación o nuevo inicio de sesión. |
| KOWO-SEC-003 | Seguridad, crítica | Escritura heredada permitida a cualquier cuenta y lecturas sin aplicar todas las restricciones. | **VERIFIED** para el backend. Events y Photos se retiraron del código y del esquema Prisma. E2E confirmó la ausencia de rutas. El retiro físico, ensayado en PostgreSQL aislado, requiere aprobación por entorno. Revisar despliegues heredados por separado. |
| KOWO-INF-004 | Infraestructura, alta | Import de un cliente generado ignorado y Prisma Client tratado como dependencia de desarrollo. | **VERIFIED**. Import retirado, instalación limpia, generación explícita, CLI y cliente 6.19.3 y TypeScript estricto. |
| KOWO-DB-005 | Integridad, crítica | La migración local de hash descarta refreshToken y añade una columna obligatoria que falla con filas. | Se preservó el archivo previo y se documentó una ruta aditiva. **OPEN** para bases pobladas hasta conciliar el historial y aprobar el corte. Véase DATABASE.md. |
| KOWO-INF-006 | Infraestructura, media | Declaraciones independientes de PrismaService. | **VERIFIED**. PrismaModule importado de forma explícita. Proveedor compartido y ciclo de vida comprobado al abrir y cerrar la aplicación en la suite PostgreSQL. |
| KOWO-SEC-007 | Seguridad, alta | Configuración de autenticación dispersa y sin comprobaciones. | Validación al inicio de puerto, JWT, TTL, PostgreSQL y CORS. Pruebas de configuración inválida. **VERIFIED** para las variables comprobadas. |
| KOWO-SEC-008 | Seguridad, alta | Renovación sin ruta pública, con rotación parcial y sin revocación. | **VERIFIED**. PostgreSQL comprueba rotación única concurrente y revocación individual y global, incluso en carrera con renovación. La comprobación de sesión invalida el JWT en la próxima autenticación. |
| KOWO-SEC-010 | Seguridad, alta | RolesGuard suponía un principal presente. | **VERIFIED**. Pruebas de 401 sin identidad, 403 con rol insuficiente y actualización de rol en PostgreSQL. El registro fuerza CLIENT y E2E rechaza campos de rol enviados por el cliente. |
| KOWO-SEC-011 | Seguridad, media | Entradas sin límites y una consulta previa de unicidad expuesta a carreras. | Validación de tipos, longitudes y 72 bytes UTF-8 de bcrypt. Unicidad impuesta por PostgreSQL y error genérico. **MITIGATED**. La diferencia 201/409 aún permite enumerar registro. Se conserva la igualdad exacta de email hasta reconciliar cuentas históricas. |
| KOWO-SEC-012 | Seguridad, alta | Ausencia de cuotas de autenticación. | Ventanas fijas por dirección de conexión y operación, límite general y memoria acotada. **MITIGATED**. Coordinar límites distribuidos en el borde o un almacén compartido antes de ampliar réplicas. No se bloquea una cuenta completa por intentos de terceros. |
| KOWO-SEC-013 | Funcionalidad y seguridad, alta | Sin recuperación. | **MITIGATED**. PostgreSQL verifica uso único concurrente y revocación tras el cambio. E2E confirma el 503 por defecto. Los tiempos de respuesta, la entrega durable y el manejo operacional requieren validación al conectar un adaptador autorizado. |
| KOWO-SEC-014 | Seguridad, alta | Sin encabezados de defensa, CORS explícito ni límite específico. | **VERIFIED** para Helmet, CORS y tamaños cubiertos por E2E. La configuración también aplica no-store a autenticación y descarta cabeceras reenviadas. TLS en el borde queda por verificar en staging. |
| KOWO-SEC-015 | Seguridad, media | Contratos de error heterogéneos y riesgo de detalles internos. | **VERIFIED**. La prueba de fallo interno comprueba el contrato público y el diagnóstico por categoría y correlación ante un error con valores sensibles sintéticos. |
| KOWO-DEP-016 | Dependencias, alta | npm audit registró 30 entradas antes de la actualización compatible. | **MITIGATED**. El lockfile compatible reduce el total a 23 entradas, 19 moderadas y 4 altas. `npm audit --omit=dev` identifica cuatro entradas altas ligadas al CLI Prisma por el peer opcional de Prisma Client. Persisten dependencias de herramientas de desarrollo que npm propone resolver con cambios mayores, sujetos a revisión y autorización. |
| KOWO-TECH-017 | Deuda técnica, baja | Plantilla raíz y referencias accidentales a artefactos locales. | **MITIGATED**. README de KOWO, chequeo estricto y compilación limitada a las fuentes. El código legado y la columna física createAt se conservan. |
| KOWO-INF-018 | Infraestructura, media | La compilación local incorporaba fuentes generadas fuera de `src` y podía emitir la entrada en `dist/src/main.js`. Además, el logger deshabilitado ocultaba algunos errores de configuración al arrancar. | **FIXED**. Entrada estable en `dist/main.js` y diagnóstico sanitizado con ConsoleLogger incluso antes de habilitar el logger de Nest. |

## Decisiones operativas

- Usar una clave JWT exclusiva de KOWO. Evaluar issuer y audience al compartir emisor, credenciales o consumidores. El contrato actual exige firma HS256, expiración, usuario y sesión, y la clave debe ser aleatoria y secreta.
- Un refresh token antiguo falla después de rotar. No se guardan token previo ni familias. El vencimiento absoluto limita su uso y evita extensiones indefinidas. Una revocación concurrente puede invalidar un JWT recién emitido, que fallará en su siguiente validación.
- El límite local usa la conexión TCP. Detrás de proxy, una cuota por instancia compartirá la dirección del proxy hasta desplegar controles en el borde. Evaluar CIDR confiables, identidad cliente y almacenamiento distribuido antes de cambiar trust proxy.
- Para Angular SSR, evaluar cookies HttpOnly, Secure y SameSite en un BFF, con defensa CSRF y sin cachear datos personales. El contrato actual usa Bearer y entrega el refresh token al consumidor autorizado. Evitar guardar tokens persistentes en localStorage.
- Asignar roles fuera del registro público. La autorización por propiedad se implementará con cada recurso comercial usando la identidad estable del principal.

## Entrega de recuperación por correo

- El 202 se emite antes de buscar la cuenta o contactar SMTP. Una dirección desconocida, una cuenta inactiva y un fallo posterior de SMTP tienen el mismo contrato HTTP. La capacidad global del proceso y la carga agregada siguen siendo observables. El rate limiting de recuperación permanece activo y el trabajo en curso está limitado.
- El enlace se construye con `PASSWORD_RESET_URL`, con HTTPS obligatorio en producción. El token viaja en el correo y se guarda solo como SHA-256 en PostgreSQL. El storefront deberá usar `Referrer-Policy: no-referrer` y evitar incluir esa URL en registros o analítica.
- El correo escapa atributos HTML dinámicos y valida remitente, destinatario y encabezados. Nodemailer deshabilita acceso a archivos y URL del mensaje, exige certificados válidos y usa TLS 1.2 como mínimo. Los fallos HTTP conservan el contrato genérico y los mensajes de diagnóstico omiten detalles del proveedor.
- Mailpit es exclusivo de loopback en desarrollo. Antes de habilitar SMTP real, validar identidad del remitente, SPF, DKIM, DMARC, alertas, límites de entrega y retención. No existe un endpoint genérico de envío.

## Diagnóstico del lockfile en Windows

El 7 de diciembre de 2026, `npm audit --json` contabilizó **23 entradas** (19 moderadas y 4 altas) y `npm audit --omit=dev --json` contabilizó **4 altas**. Esas entradas incluyen paquetes ascendentes marcados por dependencia. Los siete avisos de origen del informe completo se detallan abajo. Los rangos se contrastaron con GitHub Advisory Database. En el caso de la cancelación de `glob`, GitHub documenta también una rama 14 afectada que el informe de este lockfile no muestra.

| Paquete transitivo | Versión en el lockfile | Rango afectado | Primera versión corregida publicada | Aviso |
| --- | --- | --- | --- | --- |
| `deepmerge-ts` | 7.1.5 | <8.0.0 | 8.0.0 | [CVE-2026-40345 · GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx) |
| `effect` | 3.21.0 | ≤3.22.0 | 3.22.1 | [CVE-2026-121707 · GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) |
| `glob` | 10.5.0 y 13.0.6 | ≥9.0.0 y <13.0.7, y 14.0.0–14.0.1 | 13.0.7 o 14.0.2 según la rama | [CVE-2026-118773 · GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) |
| `glob` | 13.0.6 | 13.0.5–14.0.5 | 14.0.6 | [CVE-2026-137196 · GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) |
| `glob` | 10.5.0 y 13.0.6 | ≤14.0.5 | 14.0.6 | [CVE-2026-144291 · GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| `minimatch` | 9.0.9 y 10.2.6 | ≥7.0.0 y <11.0.1 | 11.0.1 | [CVE-2026-118764 · GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) |
| `minimatch` | 9.0.9 y 10.2.6 | 7.4.0–11.0.7 | 11.0.8 | [CVE-2026-140006 · GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |

### Las 23 entradas y su alcance

| Grupo | Dependencias directas | Entradas transitivas notificadas | Alcance observado |
| --- | --- | --- | --- |
| Prisma (4 altas) | `prisma@6.19.3`, declarada para desarrollo. `@prisma/client@6.19.3` es de ejecución y declara el CLI como peer opcional. | `@prisma/config@6.19.3`, `deepmerge-ts@7.1.5`, `effect@3.21.0`. | Las cuatro aparecen en el árbol que analiza `--omit=dev`. Son rutas de configuración del CLI. El servidor importa Prisma Client para consultas. La revisión estática no encontró rutas HTTP que invoquen el CLI ni que usen las API afectadas con entrada externa. El riesgo residual se concentra en herramientas y en cualquier artefacto de producción que incluya y ejecute el CLI. |
| Nest CLI y bibliotecas compartidas (3 moderadas) | `@nestjs/cli@11.0.24` en desarrollo. | `glob` 10.5.0/13.0.6 y `minimatch` 9.0.9/10.2.6. | Afectan recorrido de archivos, exclusiones de patrones y consumo de recursos durante compilación, pruebas y cobertura. Quedaron fuera del resultado `--omit=dev`. |
| Jest e Istanbul (16 moderadas) | `jest@30.5.2` en desarrollo. | `@jest/core`, `@jest/expect`, `@jest/globals`, `@jest/reporters`, `@jest/transform`, `babel-jest`, `jest-circus`, `jest-cli`, `jest-config`, `jest-resolve-dependencies`, `jest-runner`, `jest-runtime` y `jest-snapshot`, todos en 30.5.2. Además `babel-plugin-istanbul@8.0.2` y `test-exclude@7.0.2`. | Marcas heredadas de `glob` y `minimatch`, incluidos los caminos de cobertura y de descubrimiento de archivos. Quedaron fuera del resultado `--omit=dev`. |

### Compatibilidad de las correcciones

- Resolver los tres avisos de `glob` requiere 14.0.6 o una versión posterior que conserve los parches. Resolver ambos avisos de `minimatch` requiere 11.0.8 o posterior. Los rangos actuales de Nest CLI, Jest y `test-exclude` no absorben esas dos versiones de forma conjunta. npm propone Nest CLI 12.0.15 para su rama. Su manifiesto retira la dependencia directa de `glob`, fija `minimatch@11.0.9` e incluye TypeScript `~6.0.2`, mientras KOWO compila con 5.9.3. Validar compilación, vigilancia y depuración en Windows antes de aprobar ese cambio. Jest 30.5.2 era la versión publicada por defecto al consultar npm. `test-exclude@8.0.0` aún declara `glob ^13.0.6` y `minimatch ^10.2.2`. Un cambio de rama debe probar descubrimiento de tests y cobertura con `ts-jest`, cuyo peer actual admite Jest 29 y 30.
- Prisma 6.19.3 fija `deepmerge-ts@7.1.5` y `effect@3.21.0`. npm propone Prisma 7.10.1. El manifiesto de `@prisma/config@7.10.1` fija `deepmerge-ts@8.0.2`, que corrige el primero, y `effect@3.20.0`, todavía afectado por su aviso. Una actualización debe verificarse contra ambos avisos y un nuevo audit. Prisma 7 exige revisar CLI y Client juntos, el adaptador PostgreSQL, ESM, generación, configuración explícita y comportamiento del pool y TLS. [Guía oficial de actualización de Prisma 7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7)
- La prioridad para producción es comprobar qué paquetes contiene el artefacto de despliegue y separar el uso del CLI para generación y migraciones del proceso que sirve HTTP. La presencia en el lockfile es evidencia de una dependencia. Para determinar exposición remota hace falta además un camino desde una entrada externa hasta la API afectada.

## Gestión de usuarios v0.3.0

El correo verificado se exige en login, renovación y validación de sesión. La verificación revoca las sesiones previas. La libreta delimita consultas y escrituras por el usuario autenticado. Consulta [controles y riesgo residual de reenvío](USER_MANAGEMENT_ARCHITECTURE.md) y [procedimiento de operador](USER_MANAGEMENT_RELEASE.md).

## Correo localizado · v0.4.0

La publicación valida ambas traducciones. Solo se interpola texto permitido y escapado. La plantilla no controla URL, destinatario ni TTL. Persisten los límites locales y el riesgo de saturación SMTP distribuida. Evitar registrar enlaces y contenido de mensajes. [Informe y evidencias](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md) · [Aceptación](../../kowo-storefront/docs/EMAIL_MANUAL_ACCEPTANCE.md).

## Validación de cierre de correo · 2026-12-22

Backend · npm audit salió con código 1, 20 entradas moderadas y 4 altas, ninguna crítica. Con --omit=dev permanecen 4 altas en prisma, @prisma/config, deepmerge-ts y effect. El registro anterior del 7 de diciembre contabilizaba 19 moderadas y 4 altas. El lock solo cambió de versión raíz. Las entradas incluyen dependientes y no equivalen a fallos independientes. Se mantiene la evaluación previa sobre el CLI y queda pendiente revisar versiones compatibles y el artefacto de despliegue antes de producción. Se mantienen pendientes la protección avanzada contra saturación y la validación en clientes reales de correo. [Informe consolidado](../../kowo-storefront/docs/EMAIL_LOCALIZATION_REPORT.md).
