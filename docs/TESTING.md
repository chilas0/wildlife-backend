# Pruebas del backend

- `npm test -- --runInBand` ejecuta las pruebas unitarias y las de contrato HTTP con Prisma sustituido.
- `npm run test:e2e -- --runInBand` verifica el arranque de la API con Prisma sustituido y aplica la configuración HTTP de la aplicación.
- `npm run typecheck` comprueba los tipos y `npm run build` compila el backend.
- `npm run test:postgres` requiere un PostgreSQL desechable, con las migraciones aplicadas y una URL que apunte a `127.0.0.1` y a una base `kowo_test_<hex>`. Usa valores exclusivos de prueba y un adaptador de recuperación en memoria. La suite escribe datos. Ejecutarla en una base recién creada para esa ejecución.

Las pruebas de contrato verifican el conjunto exacto de campos para perfil, registro, login, renovación y errores. La prueba de error interno inyecta valores sintéticos y comprueba la salida HTTP y los argumentos registrados por el filtro.

Las pruebas con Prisma sustituido no demuestran la integridad de migraciones ni el comportamiento concurrente de PostgreSQL. Consulta el registro de progreso para conocer la evidencia por fase.
