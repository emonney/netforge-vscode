# Changelog

## 1.6.7

- **Bundled template updated to NetForge 1.6.7.** Pages fit the screen with long names too, on a phone and on a desktop. Angular's fonts and icons come with the app. The guides in a new project are about the front end and the database you picked.
- A space typed after the project's name is left out. Before, it became part of the project's name and folder.

## 1.6.6

- **Bundled template updated to NetForge 1.6.6**, with fixes to sign-in, account security, and running behind a proxy.
- You can sign in to a project with an underscore in its name, and an Angular project has a guide for AI assistants about its own client.
- Every project after the first is created too. The wizard keeps one copy of the template; before, each project added another, and from the second one on `dotnet new` stopped with an error.
- Angular projects start in the accent colour you choose. Until now only React ones did. The wizard asks for a theme only for React, which is where the themes are.
- The guides now say which Node.js you need, where to find the first admin account, and how you get Pro.

## 1.6.3

- **Bundled template updated to NetForge 1.6.3.**

## 1.6.2

- **Bundled template updated to NetForge 1.6.2.**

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
