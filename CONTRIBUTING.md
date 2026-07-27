# Contributing Guidelines

Thank you for contributing to the **Edge-Optimized Crowd Dynamics Monitor** project!

## Pull Request Process

1. Fork the repository and create a descriptive feature branch (`feat/subnet-enhancements` or `fix/auth-boundary`).
2. Ensure strict TypeScript compilation with `npx tsc --noEmit`.
3. Verify zero sensitive files (`.env`, credentials, secret keys) are committed.
4. Use standard Conventional Commits format (`feat:`, `fix:`, `docs:`, `refactor:`).
5. Submit your Pull Request against the `main` branch.

## Code Standards
- All code must pass strict TypeScript type checks.
- Handle state safely with defensive fallbacks `(array || [])`.
- Preserve UI accessibility and dark-mode styling tokens.
