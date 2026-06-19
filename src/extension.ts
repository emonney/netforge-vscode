import * as vscode from 'vscode';
import * as https from 'https';
import * as path from 'path';
import AdmZip from 'adm-zip';

const CONFIGURATOR = 'https://netforge.ebenmonney.com';
const DEMO_URL = 'https://demo.netforge.ebenmonney.com';
const SPONSOR_URL = 'https://github.com/sponsors/emonney';

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand('netforge.newProject', () => newProject(context)),
    vscode.commands.registerCommand('netforge.upgradeToPro', () => showProPanel(context)),
    vscode.commands.registerCommand('netforge.openConfigurator', () =>
      vscode.env.openExternal(vscode.Uri.parse(CONFIGURATOR)),
    ),
  );
}

export function deactivate() {}

async function newProject(context: vscode.ExtensionContext): Promise<void> {
  const name = await vscode.window.showInputBox({
    title: 'NetForge — project name',
    prompt: 'Used for the solution, namespaces, and the folder.',
    value: 'MyApp',
    validateInput: (v) =>
      /^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(v.trim())
        ? null
        : 'Start with a letter; letters, digits, or underscores only (max 50).',
  });
  if (!name) return;

  const edition = await vscode.window.showQuickPick(
    [
      { label: '$(check) Basic', description: 'Free & MIT — auth, RBAC, admin, theming', value: 'basic' },
      { label: '$(star-full) Pro', description: 'Everything — needs a GitHub Sponsors subscription', value: 'pro' },
    ],
    { title: 'NetForge — edition', placeHolder: 'Pick an edition' },
  );
  if (!edition) return;

  // Pro is sponsor-gated, so it's downloaded from the configurator after signing in with GitHub.
  if (edition.value === 'pro') {
    const choice = await vscode.window.showInformationMessage(
      'Pro starters are downloaded from the configurator after signing in with GitHub Sponsors. Open it now?',
      'Open configurator',
      'What Pro adds',
    );
    if (choice === 'Open configurator') vscode.env.openExternal(vscode.Uri.parse(CONFIGURATOR));
    else if (choice === 'What Pro adds') showProPanel(context);
    return;
  }

  const brandColor = await vscode.window.showInputBox({
    title: 'NetForge — brand colour (optional)',
    prompt: 'Any CSS colour, e.g. #4f46e5. Leave blank for the default theme; change it later in /admin/appearance.',
    placeHolder: '#4f46e5',
    validateInput: (v) =>
      !v.trim() || (v.length <= 64 && /^[#a-zA-Z0-9(),.%/\s-]+$/.test(v))
        ? null
        : 'Enter a single CSS colour value.',
  });
  if (brandColor === undefined) return; // cancelled (empty string is allowed = default)

  const folders = await vscode.window.showOpenDialog({
    title: 'Choose where to create the project',
    canSelectFolders: true,
    canSelectFiles: false,
    canSelectMany: false,
    openLabel: 'Create here',
  });
  if (!folders || folders.length === 0) return;
  const parent = folders[0].fsPath;
  const target = path.join(parent, name.trim());

  await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: `Creating ${name.trim()}…`, cancellable: false },
    async (progress) => {
      try {
        progress.report({ message: 'Downloading from the configurator…' });
        const zip = await postZip(`${CONFIGURATOR}/api/configurator/generate`, {
          name: name.trim(),
          tier: 'basic',
          features: {},
          brandColor: brandColor.trim() || null,
        });

        progress.report({ message: 'Extracting…' });
        new AdmZip(zip).extractAllTo(parent, /* overwrite */ true); // the zip root is the project folder

        const open = await vscode.window.showInformationMessage(
          `NetForge Basic project "${name.trim()}" is ready.`,
          'Open project',
          'What Pro adds',
        );
        if (open === 'Open project') {
          await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.file(target), {
            forceNewWindow: false,
          });
        } else if (open === 'What Pro adds') {
          showProPanel(context);
        }
      } catch (err) {
        vscode.window.showErrorMessage(
          `Couldn't create the project: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    },
  );
}

/** POST JSON and resolve the response body as a Buffer (the generated .zip). */
function postZip(url: string, body: unknown): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const data = Buffer.from(JSON.stringify(body));
    const u = new URL(url);
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': data.length },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) resolve(buf);
          else {
            let detail = `HTTP ${res.statusCode}`;
            try {
              detail = JSON.parse(buf.toString()).detail ?? detail;
            } catch {
              /* non-JSON */
            }
            reject(new Error(detail));
          }
        });
      },
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

let proPanel: vscode.WebviewPanel | undefined;

function showProPanel(context: vscode.ExtensionContext): void {
  if (proPanel) {
    proPanel.reveal();
    return;
  }
  proPanel = vscode.window.createWebviewPanel('netforgePro', 'NetForge Pro', vscode.ViewColumn.Active, {
    enableScripts: false,
  });
  proPanel.onDidDispose(() => (proPanel = undefined), null, context.subscriptions);
  proPanel.webview.html = proHtml();
}

function proHtml(): string {
  const pro = [
    ['Multi-tenancy', 'Tenants, members, invitations, per-tenant branding'],
    ['Audit trail', 'EF interceptor + read UI + per-entity timeline'],
    ['Widget dashboard', 'Drag/resize grid, saved layouts, charts'],
    ['Global ⌘K search', 'Provider fan-out across your data'],
    ['Notifications + real-time', 'SignalR bell + email'],
    ['Outgoing webhooks', 'Signed delivery, retries, admin UI'],
    ['2FA · OAuth · sessions', 'Advanced auth, device sessions, bearer mode'],
    ['File uploads', 'Avatars, blob storage, image processing'],
    ['CSV / Excel / PDF', 'Tabular export + import'],
    ['Background jobs', 'Hangfire dashboard'],
    ['PWA · tour · changelog', 'Installable, onboarding, what’s-new'],
    ['Sales demo domain', 'Catalog, orders, invoices, import/export'],
  ]
    .map(
      ([t, d]) =>
        `<li><span class="dot"></span><div><strong>${t}</strong><span>${d}</span></div></li>`,
    )
    .join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); padding: 0 8px; }
    .hero { text-align: center; padding: 28px 0 8px; }
    h1 { font-size: 1.7rem; margin: 0 0 6px; }
    .sub { opacity: .8; max-width: 560px; margin: 0 auto 18px; line-height: 1.5; }
    .cta { display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-bottom: 26px; }
    a.btn { text-decoration:none; padding: 9px 16px; border-radius: 6px; font-weight: 600; font-size: .9rem; }
    a.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
    a.ghost { border: 1px solid var(--vscode-panel-border); color: var(--vscode-foreground); }
    ul { list-style:none; padding:0; max-width: 620px; margin: 0 auto; display:grid; grid-template-columns: 1fr 1fr; gap: 12px 20px; }
    li { display:flex; gap:10px; align-items:flex-start; }
    .dot { width:8px; height:8px; border-radius:50%; background: var(--vscode-textLink-foreground); margin-top:6px; flex:none; }
    li div { display:flex; flex-direction:column; }
    li span { opacity:.75; font-size:.82rem; }
    .foot { text-align:center; opacity:.7; font-size:.82rem; margin: 28px 0; }
  </style></head><body>
    <div class="hero">
      <h1>Unlock NetForge Pro</h1>
      <p class="sub">You're building on the free MIT core. Pro adds the premium subsystems — any GitHub Sponsors amount unlocks the full feature set and the offline CLI.</p>
      <div class="cta">
        <a class="btn primary" href="${SPONSOR_URL}">💜 Sponsor &amp; unlock Pro</a>
        <a class="btn ghost" href="${DEMO_URL}">▶ Try the live demo</a>
        <a class="btn ghost" href="${CONFIGURATOR}">⚙ Open the configurator</a>
      </div>
    </div>
    <ul>${pro}</ul>
    <p class="foot">The Basic core stays free &amp; MIT, forever.</p>
  </body></html>`;
}
