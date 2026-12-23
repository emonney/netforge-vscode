# Changelog

## 1.6.1

- **Bundled template updated to NetForge 1.6.1.** New projects with the Angular client install on Node 22: `npm install` crashed with the npm version that comes with it.

## 1.6.0

- **Bundled template updated to NetForge 1.6.0.** Every new project now starts with an EF Core migration for the database you pick (SQLite, PostgreSQL or SQL Server), holding exactly the tables it uses, so your first `dotnet ef migrations add` contains only your own change.

## 1.5.0

- **Choose your frontend** — the New Project wizard now offers **React 19 + Vite** or **Angular 22 + Material (MD3)** for Community scaffolds. The ASP.NET Core backend is identical either way; the picker passes `--frontend` to `dotnet new netforge`.

## 1.0.0

First public release.

- Guided, multi-step **New Project** wizard (edition → name → location).
- **Community** projects scaffold locally via `dotnet new` — offline, with automatic .NET SDK detection and
  one-click template install.
- **Pro** routes through the authenticated configurator.
- **NetForge activity-bar view** — a launch pad for new projects, configurator, demo, and docs.
- Themed **Pro showcase** webview with screenshots and the full feature grid.
- **Get Started** walkthrough with the correct one-command run flow.
