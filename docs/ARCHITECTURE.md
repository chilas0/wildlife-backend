# Arquitectura del backend

AppModule registra configuración y autenticación. PrismaModule exporta un único proveedor y los módulos consumidores lo importan explícitamente. Esto mantiene visible la dependencia y permite sustituir Prisma en pruebas. En producción, la aplicación habilita los hooks de apagado.

Events y Photos se conservan fuera del arranque público. EventAccess, los modelos y las fotografías siguen en el esquema legado. Cualquier despliegue anterior del legado se inventaría por separado.

Auth emite JWT vinculados a la sesión. Passport obtiene la identidad y el rol actuales en PostgreSQL, con una consulta indexada por petición autenticada. Revocar vence la sesión de inmediato. Una petición ya autenticada que está en ejecución puede terminar. Los futuros recursos críticos deben verificar sus invariantes dentro de sus propias transacciones.

PasswordRecoveryService depende de un contrato de entrega. El adaptador de pruebas recibe el token en memoria. La aplicación carece de adaptador real configurado por defecto.
