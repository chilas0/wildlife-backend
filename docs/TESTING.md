# Pruebas del backend

- `npm test -- --runInBand` ejecuta las pruebas unitarias y las de contrato HTTP con Prisma sustituido.
- `npm run test:e2e -- --runInBand` verifica el arranque de la API con Prisma sustituido y aplica la configuración HTTP de la aplicación.
- `npm run typecheck` comprueba los tipos y `npm run build` compila el backend.
- `npm run test:postgres` requiere un PostgreSQL desechable, con las migraciones aplicadas y una URL que apunte a `127.0.0.1` y a una base `kowo_test_<hex>`. Usa valores exclusivos de prueba y un adaptador de recuperación en memoria. La suite escribe datos. Ejecutarla en una base recién creada para esa ejecución.

Las pruebas de contrato verifican el conjunto exacto de campos para perfil, registro, login, renovación y errores. La prueba de error interno inyecta valores sintéticos y comprueba la salida HTTP y los argumentos registrados por el filtro.

Las pruebas con Prisma sustituido no demuestran la integridad de migraciones ni el comportamiento concurrente de PostgreSQL. Consulta el registro de progreso para conocer la evidencia por fase.

Para verificar el retiro de Wildlife, usar PostgreSQL desechable. Aplicar la cadena hasta recuperación, cargar un evento y una foto sintéticos junto con una cuenta, su empresa, una sesión y un registro de recuperación. Ensayar respaldo y restauración por separado. Aplicar el retiro únicamente en la base de prueba y comprobar que desaparecen las tablas y el enum heredados, que los registros conservados coinciden y que `prisma migrate diff --exit-code` no devuelve diferencias respecto del modelo. Después ejecutar la suite de integración, que cubre los ocho endpoints de autenticación.

Para `remove_legacy_business`, aplicar el historial hasta el retiro de eventos y fotos. Insertar una cuenta vinculada a una empresa con sesión y recuperación sintéticas. Comparar todas las columnas restantes de la cuenta y todas las columnas de la sesión y la recuperación antes y después de aplicar la migración aislada. Confirmar la ausencia de la tabla Business y de `User.businessId` y repetir el diff y la suite de integración.
