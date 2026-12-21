# Gestión de usuarios v0.3.0

El cambio es aditivo. User gana emailVerifiedAt nullable y relaciones a un perfil opcional, tokens de verificación, auditoría y direcciones. El perfil es obligatorio al registrar y opcional para cuentas anteriores. Los códigos territoriales son cadenas de 1, 3 y 5 dígitos con unicidad global por nivel. Una restricción parcial asegura como máximo una dirección predeterminada. Las escrituras críticas se ordenan mediante bloqueos de la fila User.

Conservar correo exacto, identificadores, roles y hashes. Revocar sesiones previas al verificar una cuenta. Aplicar la migración primero en una base aislada con filas sintéticas. Revisar las migraciones históricas pendientes antes de cualquier despliegue.
