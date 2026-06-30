## Run it — one command

Open a terminal in the project and run:

```bash
dotnet run --project NetForge.Server
```

That's it. The server is configured with **SpaProxy**, so `dotnet run` automatically launches the React dev
server for you — **no second terminal**. On first run it also creates the SQLite database, applies all
migrations, and seeds a ready-to-use admin account.

When it's up, open the URL it prints and sign in with the seeded admin credentials (shown in the console).

![Global search across your data](../media/screenshots/command-palette.png)

> Frontend and backend hot-reload independently. Stop everything with `Ctrl+C`.
