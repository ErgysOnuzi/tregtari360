# Self-hosted deployment

Intended URL: https://tregtari360.ergys.dev (not yet deployed).

## Coolify
For PostgreSQL/Supabase, first follow [SUPABASE.md](SUPABASE.md).

1. Add a new application from the GitHub repository ErgysOnuzi/tregtari360, branch main, using Docker Compose and /compose.yaml.
2. Assign https://tregtari360.ergys.dev to the marketplace service, internal port 3000. Do not publish port 3000 directly to the internet.
3. Keep the marketplace_data volume persistent across redeployments. Do not remove the volume on updates.
4. Enable HTTPS and redirect HTTP to HTTPS. The reverse proxy must preserve the public Host header. COOKIE_SECURE=1 is required.
5. Deploy one replica only. Check health and logs; verify HTTPS /api/health, registration, login and all four workflows. Use test accounts and clean up test data before commercial launch.

## Direct Docker Compose
Run docker compose up -d --build from the repository. The container exposes port 3000 only inside the Docker network. Connect an existing HTTPS reverse proxy to the service network, preserve the Host header and route only the intended domain. If using a host-based proxy instead, explicitly bind a free loopback port with a separate compose override and point the proxy to that port. Never expose the database file or run docker compose down -v.

## Backups
Use SQLite's online backup mechanism, store backups outside the container and test restoring them. Do not copy a live WAL database file in isolation. Configure monitoring and off-host backup retention before launch.

Moderation is implemented. Email verification and password recovery require email provider configuration. Payment processing and public-launch compliance need separate setup.
