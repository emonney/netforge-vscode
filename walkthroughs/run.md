# Run it

NetForge builds and runs on the first try.

```bash
# Backend + DB (SQLite by default — zero setup)
cd NetForge.Server
dotnet run

# Frontend (second terminal)
cd netforge.client
npm install
npm run dev
```

Sign in with the seeded admin (see `appsettings.Development.json`). PostgreSQL and SQL Server are
first-class for production — flip one connection string.
