# Arquitectura del backend

AppModule registra configuración y autenticación. PrismaModule exporta un único proveedor y los módulos consumidores lo importan explícitamente. Esto mantiene visible la dependencia y permite sustituir Prisma en pruebas. En producción, la aplicación habilita los hooks de apagado.

El backend y su esquema Prisma prescinden de Events, Photos, EventAccess y Business. La API de KOWO conserva la autenticación de usuarios, sesiones y recuperación sin relación con empresas. Las bases que conservan objetos del legado requieren las migraciones de retiro.

Auth emite JWT vinculados a la sesión. Passport obtiene la identidad y el rol actuales en PostgreSQL, con una consulta indexada por petición autenticada. Revocar vence la sesión de inmediato. Una petición ya autenticada que está en ejecución puede terminar. Los futuros recursos críticos deben verificar sus invariantes dentro de sus propias transacciones.

PasswordRecoveryService depende de un contrato de entrega. El adaptador de pruebas recibe el token en memoria. La aplicación carece de adaptador real configurado por defecto.
