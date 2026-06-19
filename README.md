# NetForge for VS Code

Scaffold a **production-shaped ASP.NET Core 10 + React 19** app in seconds — auth, RBAC, an admin console,
settings, theming, i18n, and a genuinely polished UI in light and dark. **Free & MIT.**

## Features

- **NetForge: New Project** — a quick wizard (name → edition → brand colour) that downloads the free
  **Basic** starter straight into VS Code and opens it. No template install, no setup.
- **Brand colour** — pick your accent up front; it themes the whole app (change it later in `/admin/appearance`).
- **NetForge: Upgrade to Pro** — see exactly what the Pro edition adds.
- **Get started walkthrough** — create → run → unlock Pro.

## Usage

1. `Ctrl/Cmd+Shift+P` → **NetForge: New Project**
2. Enter a name, choose **Basic**, optionally pick a brand colour, and select a folder.
3. The project downloads and opens — then:
   ```bash
   cd NetForge.Server && dotnet run      # backend (SQLite by default)
   cd netforge.client && npm install && npm run dev   # frontend
   ```

## Basic vs Pro

**Basic** (free, MIT): auth · RBAC · admin · settings · appearance/theming · i18n + RTL · dark mode · health.

**Pro** adds: multi-tenancy · audit trail · widget dashboard · global ⌘K search · notifications + real-time ·
outgoing webhooks · 2FA/OAuth/sessions · file uploads · CSV/Excel/PDF · background jobs · PWA/tour/changelog ·
a full Sales demo domain.

Any [GitHub Sponsors](https://github.com/sponsors/emonney) amount unlocks Pro and the offline CLI.
[Configure your starter](https://netforge.ebenmonney.com) · [Live demo](https://demo.netforge.ebenmonney.com)

## Requirements

The generated project needs the **.NET 10 SDK** and **Node.js** to build and run.

## License

MIT.
