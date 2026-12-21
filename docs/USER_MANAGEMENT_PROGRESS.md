# Progreso v0.3.0

| Fase | Estado y evidencia |
| --- | --- |
| 01 Auditoría | Rama feature/user-management limpia al inicio, HEAD y master en ca7e3c9. Node 24.18.0, Nest 11.2.12, Prisma 6.19.3, TypeScript 5.9.3, Jest 30.5.2, bcrypt 6.0.0 y Nodemailer 10.6.4. Antes de cambios, 26 pruebas unitarias y de contrato y 10 E2E aprobadas. El correo era único con coincidencia exacta. Handlebars 4.7.10 solo estaba instalado transitivamente. |
| 02 Modelo | Prisma amplió User y añadió UserProfile, EmailVerificationToken, EmailVerificationAudit, Province, Canton, District y UserAddress. Se documentaron enums, relaciones e índice parcial. |
| 03 Migración | 20261208120000_user_management generada y aplicada de forma aislada. El historial completo pasó en PostgreSQL 16.11 vacío. Una segunda base verificó que las filas legadas, los vínculos, el rol y los hashes permanecen. El ensayo del CLI conservó el rol y registró la auditoría y la revocación. |
| 04 Registro | DTO y contrato actualizados. Una escritura Prisma anidada crea usuario, perfil y token. Una prueba con PostgreSQL y SMTP simulado verifica la persistencia al fallar el correo y que dos usuarios puedan compartir teléfono. |
| 05 Verificación | POST explícito, SHA-256, vencimiento, rechazo de tokens usados y revocados, consumo concurrente y expiración de sesiones anteriores. Validado mediante pruebas de integración. |
| 06 Reenvío | POST 202 genérico, cuota IP y cuota PostgreSQL por cuenta. Probados el reemplazo concurrente, la revocación del enlace y el límite por IP. |
| 07 Correo | Reutiliza MailModule y layout. Handlebars 4.7.10 declarado dependencia directa. Las plantillas ES y EN pasan pruebas de renderizado y están en dist. La entrega SMTP real en español e inglés pasó en Mailpit v1.34.1. |
| 08 Sesiones | Login, refresh y JWT obedecen el estado de cuenta y verificación. El algoritmo, TTL y contrato de /auth/me se conservan. La recuperación sigue separada. |
| 09 Perfil | UsersModule implementa GET y PATCH. El perfil legado requiere datos completos al crearlo. Proyección explícita. |
| 10 Contraseña | La escritura condicionada al hash y sesión vigentes comparte orden de bloqueo con login y recuperación. Prueba concurrente verifica revocación e invalidación. |
| 11 Territorio | Catálogo completo, 7 provincias, 84 cantones y 494 distritos. DTA 2026 con Duacarí documentado desde DTA oficial. La extracción es reproducible. Dos cargas consecutivas pasaron en la misma base. |
| 12 Direcciones | Seis rutas protegidas. Límite de 10, índice parcial, primera predeterminada y elección por ID después de borrarla. Probadas concurrencia y propiedad. |
| 13 Seguridad | Se revisaron proyecciones, SQL parametrizado, validación, cache-control, CORS y logs. La auditoría npm de ejecución registró cuatro avisos altos en la cadena existente de Prisma; Handlebars no figura en esos avisos. |
| 14 Verificación | Suites unitarias, E2E y PostgreSQL, validación de Prisma, typecheck, build y arranque. Los resultados y limitaciones se detallan abajo. |
| 15 Postman | Guía de 23 pasos, JSON, variables privadas y respuestas esperadas en USER_MANAGEMENT_POSTMAN.md. Ejecución manual pendiente. |
| 16 Documentación | OpenAPI actualizado. Se registraron arquitectura, decisiones, seguridad, catálogo, operación y pruebas en docs. |
| 17 Release | Changelog y lista de corte listos. Los manifiestos permanecen en 0.2.0. La prueba automatizada de SMTP pasó. La aceptación manual en Postman precede al versionamiento. |

## Resultados y bloqueos

- El binario nativo de Mailpit fue bloqueado por la política de aplicaciones de Windows. Docker Engine respondió fuera del sandbox y el Compose con puertos aislados permitió completar las pruebas SMTP reales. La suite también ejercitó el fallo SMTP con MailService simulado.
- Prisma generate completó con un esquema equivalente y salida temporal aislada. Windows devolvió EPERM al intentar reemplazar la DLL en el cliente predeterminado. La integración y el artefacto compilado usaron el cliente local actualizado y el motor Prisma 6.19.3.
- El artefacto compilado arrancó con PostgreSQL 16.11 aislado. GET /locations/provinces devolvió HTTP 200 y siete provincias.
- El reenvío permite que una solicitud anónima invalide un enlace previo tras el intervalo documentado. La cuota por IP es por instancia. El registro conserva el riesgo de enumeración del 409 histórico.
- La migración aditiva queda preparada para ejecución manual. El historial pendiente de cada entorno requiere revisión previa. La base de desarrollo y el archivo .env se conservaron.
- Documentos principales [contratos](API_CONTRACTS.md), [arquitectura](USER_MANAGEMENT_ARCHITECTURE.md), [datos](LOCATIONS_CATALOG.md), [pruebas](TESTING.md), [Postman](USER_MANAGEMENT_POSTMAN.md) y [corte](USER_MANAGEMENT_RELEASE.md).

## Comprobaciones registradas

- 41 pruebas unitarias y de contrato. 12 E2E con Prisma sustituido. 10 pruebas con PostgreSQL real. Incluyen el caso con Mailpit para recuperación y verificación ES/EN, y el caso de fallo de entrega y reenvío con MailService simulado.
- Prisma validate, typecheck, build y git diff --check pasaron. El historial desechable quedó al día y migrate diff devolvió cero diferencias representables por Prisma. El índice parcial se verificó en integración mediante un intento de insertar una segunda predeterminada.
- La validación manual disponible es la guía de Postman. El release queda pendiente de la aceptación operativa.
