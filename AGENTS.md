# Standalone project architecture
- Deploy the standalone Express project from its root entry and package manifest so Vercel detects the backend and installs its dependencies.
- Generate public assets from an explicit page/media allowlist so server code, SQL and credentials are never served as static downloads.
- Initialize the PostgreSQL pool only on database use so public pages and plan listings remain available before database configuration.
