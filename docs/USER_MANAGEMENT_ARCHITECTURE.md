# Arquitectura de usuarios v0.3.0

```mermaid
erDiagram
    User ||--o| UserProfile : tiene
    User ||--o{ AuthSession : inicia
    User ||--o| PasswordReset : solicita
    User ||--o{ EmailVerificationToken : recibe
    User ||--o| EmailVerificationAudit : registra
    User ||--o{ UserAddress : guarda
    Province ||--o{ Canton : contiene
    Canton ||--o{ District : contiene
    District ||--o{ UserAddress : ubica
```

```mermaid
sequenceDiagram
    participant Client as Cliente
    participant Auth as AuthModule
    participant DB as PostgreSQL
    participant Mail as MailModule
    Client->>Auth: POST /auth/register
    Auth->>DB: Inserta User, UserProfile y hash de token
    DB-->>Auth: Confirma
    Auth->>Mail: Intenta entrega ES o EN
    Auth-->>Client: 201 EMAIL_VERIFICATION_REQUIRED
    Client->>Auth: POST /auth/email/verify
    Auth->>DB: Bloquea User, consume token y revoca enlaces y sesiones
    Auth-->>Client: 200 EMAIL_VERIFIED_SUCCESSFULLY
    Client->>Auth: POST /auth/login
    Auth->>DB: Comprueba credenciales y estado, crea sesión
    Auth-->>Client: 201 con JWT y refresh token
```

AuthModule controla credenciales y verificación. MailModule comparte transporte y layout con recuperación. UsersModule gestiona perfil, contraseña y direcciones. LocationsModule lee el catálogo. La migración `20261208120000_user_management` añade enums, tablas, claves foráneas e índices. `emailVerifiedAt` queda nulo en cuentas anteriores. Prisma 6 usa SQL explícito para el índice parcial `UserAddress_one_default_per_user`.

El bloqueo de User serializa consumo y reenvío, cambios de contraseña e inicio de sesión, creación de perfil y mutaciones de direcciones. La contraseña se compara y se hashea antes de abrir la transacción. La escritura verifica el hash original y una sesión vigente. Tras cambiarla, se invalidan recuperación y sesiones en la transacción. La renovación usa la actualización condicional existente. El inicio de sesión comprueba verificación después de validar credenciales. Al verificar se vencen las sesiones previas para impedir que se reactiven. La primera dirección siempre es predeterminada. Al eliminar la predeterminada se elige el menor ID restante. El límite de diez y la existencia de una predeterminada se preservan en las transacciones del API. El índice también impide dos predeterminadas desde escritores externos.

La cuota de reenvío por cuenta es una emisión por minuto en PostgreSQL. Por IP se aplica la cuota existente en memoria. La respuesta 202 se devuelve antes de consultar la cuenta. Una persona que conozca el correo puede invalidar el enlace pendiente una vez por minuto. La cuenta conserva la posibilidad de pedir otro enlace y el bloqueo es temporal. Si SMTP falla, el 201 de registro sigue indicando que falta la verificación. El correo exacto mantiene la unicidad existente y el 409 de duplicado sigue permitiendo inferir que hay un registro para esa grafía. La verificación y los reset tokens viven en tablas independientes y guardan solo hashes. La API envía no-store en autenticación y datos del usuario.

Consulta [catálogo](LOCATIONS_CATALOG.md), [aceptación](USER_MANAGEMENT_POSTMAN.md) y [corte](USER_MANAGEMENT_RELEASE.md).
