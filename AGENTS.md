# KOWO — Agent Instructions

## Project overview

KOWO (KOWÖ Fotoarte) is a bilingual e-commerce platform focused on nature-inspired souvenirs and fine art wildlife photography.

The project replaces the original Wildlife Backend business model.

The platform will consist of:

- KOWO Backend.
- KOWO Storefront.
- KOWO Backoffice (future development phase).

The storefront is the current development priority.

## Technology stack

### Backend

- Node.js.
- NestJS.
- TypeScript.
- PostgreSQL.
- Prisma ORM.
- REST API.
- JWT authentication.
- Passport.
- bcrypt.
- Swagger / OpenAPI.
- Jest.

### Frontend

- Angular.
- Angular SSR.
- TypeScript.
- SCSS.
- Angular Signals.
- Responsive design.
- Internationalization.
- Playwright.

### Infrastructure

- Git.
- GitHub.
- Docker.
- GitHub Actions.

Verify installed versions and compatibility before introducing or upgrading dependencies.

## Architecture principles

- Use a modular monolith architecture.
- Follow SOLID principles.
- Apply separation of concerns.
- Prefer simple, maintainable solutions.
- Avoid premature optimization.
- Avoid unnecessary abstractions.
- Keep business logic independent of external providers.
- Design modules with clear responsibilities.
- Use dependency injection.
- Reuse existing functionality only after validating its quality and compatibility with the new business model.

## Development rules

- Communicate and explain technical decisions in Spanish.
- Write source code, identifiers and technical naming in English.
- Inspect existing code before making changes.
- Work incrementally.
- Avoid using the any type.
- Use strict TypeScript configurations.
- Avoid duplicated business logic.
- Follow consistent naming conventions.
- Validate all external inputs.
- Add automated tests for new functionality.
- Verify compilation and tests after changes.
- Document relevant architectural decisions.
- Do not implement functionality outside the approved scope.

## Security rules

- Never expose passwords, password hashes or secrets.
- Never commit credentials or environment files.
- Hash passwords using bcrypt.
- Store refresh tokens as SHA-256 hashes.
- Rotate refresh tokens atomically.
- Use generic authentication error messages.
- Validate user status.
- Enforce authentication and authorization.
- Never trust prices, totals or inventory quantities supplied by the frontend.
- Prevent unauthorized access to customer orders.
- Protect guest order tracking using secure access mechanisms.
- Apply rate limiting where appropriate.
- Validate environment configuration.
- Never store raw credit card information.
- Prevent duplicate payment processing.
- Use secure and idempotent transaction processing.

## Database rules

- Use Prisma migrations.
- Never reset the database without explicit approval.
- Never delete existing data without explicit approval.
- Explain schema changes before implementation.
- Preserve referential integrity.
- Use transactions for critical business operations.
- Use Decimal instead of Float for monetary values.
- Preserve historical order information.
- Prevent negative inventory.
- Prevent overselling under concurrent requests.
- Use appropriate database constraints and indexes.
- Evaluate migration impact before execution.

## Frontend rules

- Follow a mobile-first responsive approach.
- Support Spanish and English from the beginning.
- Support CRC and USD independently of the selected language.
- Centralize design tokens.
- Use reusable components.
- Follow accessibility best practices.
- Optimize images and loading performance.
- Implement SEO-friendly product and gallery pages.
- Avoid generic dashboard-style designs in the public storefront.
- Do not expose administrative functionality in the storefront.

## Design identity

Brand: KOWÖ Fotoarte.

Visual direction: natural, minimalist and premium.

Typography:

- Cormorant Garamond for headings and editorial content.
- Montserrat for body text, navigation, forms and buttons.

Colors:

- Brand olive gold: #A5A04D
- Forest green: #283B30
- Ivory: #F5F3EB
- Charcoal: #171B19
- Natural sand: #D8D1C1
- White: #FFFFFF

Use the original logo when available. Until then, use a temporary typographic brand representation without claiming it is the official logo.

The souvenir section should use light and natural backgrounds.

The photography gallery should use an elegant, immersive visual presentation with dark backgrounds.

## External integrations

Payment providers and electronic invoicing providers have not been selected.

Do not implement real external payment integrations or Hacienda integrations until explicitly approved.

Mock payment providers must be restricted to development and testing environments.

Never simulate successful real payments in production.

## Documentation rules

Maintain project documentation inside the docs directory.

Read relevant documentation before implementing functionality.

Update documentation whenever approved requirements, architecture or business rules change.

Do not silently modify confirmed business requirements.

Record unresolved decisions and technical blockers.

## Git rules

- Review git status before making changes.
- Do not overwrite unrelated changes.
- Do not commit or push without approval.
- Do not rename repositories without approval.
- Do not delete legacy modules without approval.

## Autonomous development workflow

The agent is authorized to autonomously implement approved development tasks.

For each authorized task:

1. Read AGENTS.md and relevant documentation, then inspect the implementation.
2. Identify the problem and its root cause.
3. Select a technically justified solution.
4. Implement it directly.
5. Create or update automated tests.
6. Run the relevant tests.
7. Investigate and fix errors automatically.
8. Verify type checking and compilation.
9. Review the Git diff for security issues and regressions.
10. Update project documentation.
11. Record results, remaining risks and blockers in the relevant project log.
12. Continue automatically with the next authorized task.

Do not stop after presenting recommendations or implementation plans.

Do not request approval for routine changes or transitions between authorized phases. This supersedes the per-phase approval gates in the original security remediation brief. Keep the security remediation progress log current after each phase and significant change.

Prefer direct implementation over theoretical explanations.

Work incrementally and verify each implementation before continuing.

Explicit approval is required only for:

- Destructive database operations.
- Deletion of existing business data.
- Modification of previously applied migrations.
- Execution of migrations against non-isolated databases.
- Major dependency upgrades.
- Changes to technical decisions expressly reserved for approval.
- Changes to confirmed business requirements.
- Introduction of paid external services.
- Git commits and pushes.
- Changes outside the approved project scope.

If a task is blocked, document the blocker and continue with other independent tasks whenever possible.
