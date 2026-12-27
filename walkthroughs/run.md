## Run it — one command

Open a terminal in the project and run this, with your project's name for `MyApp`:

```bash
dotnet run --project MyApp.Server
```

That's it. The server is configured with **SpaProxy**, so `dotnet run` installs the client's
packages the first time and starts it for you — **no second terminal**. On first run it also creates the
database, applies all migrations, and seeds a ready-to-use admin account.

When it's up, open the URL it prints and sign in with the seeded admin account; its e-mail address and
password are in the project's `README.md`.

![Global search across your data](../media/screenshots/command-palette.png)

> The client reloads as you edit it. It needs **Node.js**: 22.12 or newer for React, 22.22 or newer for Angular.
