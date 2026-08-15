import * as vscode from 'vscode';
import { PRO_FEATURES, SHOWCASE_SHOTS, URLS } from '../constants';

let panel: vscode.WebviewPanel | undefined;

/** Opens (or reveals) the themed "What's in Pro?" showcase webview. */
export function showProShowcase(context: vscode.ExtensionContext): void {
  if (panel) {
    panel.reveal(vscode.ViewColumn.Active);
    return;
  }
  panel = vscode.window.createWebviewPanel('netforge.pro', 'NetForge Pro', vscode.ViewColumn.Active, {
    enableScripts: true,
    retainContextWhenHidden: true,
    localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')],
  });
  panel.iconPath = vscode.Uri.joinPath(context.extensionUri, 'media', 'icon.png');
  panel.onDidDispose(() => (panel = undefined), null, context.subscriptions);

  panel.webview.onDidReceiveMessage((msg: { type: string; url?: string }) => {
    if (msg.type === 'newProject') vscode.commands.executeCommand('netforge.newProject');
    else if (msg.type === 'open' && msg.url) vscode.env.openExternal(vscode.Uri.parse(msg.url));
  });

  panel.webview.html = render(panel.webview, context.extensionUri);
}

function render(webview: vscode.Webview, extensionUri: vscode.Uri): string {
  const nonce = makeNonce();
  const shotUri = (file: string) =>
    webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, 'media', 'screenshots', file));

  const gallery = SHOWCASE_SHOTS.map(
    (s) => `<figure>
        <img src="${shotUri(s.file)}" alt="${escapeHtml(s.caption)}" loading="lazy" />
        <figcaption>${escapeHtml(s.caption)}</figcaption>
      </figure>`,
  ).join('');

  const features = PRO_FEATURES.map(
    (f) => `<li>
        <span class="dot"></span>
        <div><strong>${escapeHtml(f.title)}</strong><span>${escapeHtml(f.blurb)}</span></div>
      </li>`,
  ).join('');

  return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https: data:; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root { color-scheme: light dark; }
  * { box-sizing: border-box; }
  body {
    font-family: var(--vscode-font-family);
    color: var(--vscode-foreground);
    background: var(--vscode-editor-background);
    margin: 0; padding: 0 20px 48px;
    line-height: 1.5;
  }
  .wrap { max-width: 920px; margin: 0 auto; }
  .badge {
    display: inline-flex; align-items: center; gap: 8px;
    margin-top: 32px; padding: 4px 12px; border-radius: 999px;
    font-size: .72rem; letter-spacing: .12em; text-transform: uppercase; font-weight: 700;
    background: var(--vscode-badge-background); color: var(--vscode-badge-foreground);
  }
  h1 { font-size: 2.1rem; line-height: 1.15; margin: 16px 0 10px; max-width: 16ch; }
  .lede { font-size: 1.05rem; opacity: .85; max-width: 58ch; margin: 0 0 22px; }
  .cta { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 8px; }
  button {
    font-family: inherit; font-size: .9rem; font-weight: 600; cursor: pointer;
    padding: 9px 16px; border-radius: 6px; border: 1px solid transparent;
  }
  button.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); }
  button.primary:hover { background: var(--vscode-button-hoverBackground); }
  button.ghost {
    background: transparent; color: var(--vscode-foreground);
    border-color: var(--vscode-button-border, var(--vscode-panel-border));
  }
  button.ghost:hover { background: var(--vscode-toolbar-hoverBackground); }
  h2 { font-size: 1.15rem; margin: 40px 0 16px; }
  .gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
  figure { margin: 0; }
  figure img {
    width: 100%; border-radius: 10px; display: block;
    border: 1px solid var(--vscode-panel-border);
    box-shadow: 0 6px 24px rgba(0,0,0,.18);
  }
  figcaption { font-size: .82rem; opacity: .72; margin-top: 8px; }
  ul.features { list-style: none; padding: 0; margin: 0;
    display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px 28px; }
  ul.features li { display: flex; gap: 11px; align-items: flex-start; }
  .dot { width: 8px; height: 8px; border-radius: 50%; margin-top: 7px; flex: none;
    background: var(--vscode-textLink-foreground); }
  ul.features div { display: flex; flex-direction: column; }
  ul.features strong { font-weight: 600; }
  ul.features span:not(.dot) { opacity: .72; font-size: .85rem; }
  .foot { margin: 44px 0 0; padding-top: 20px; border-top: 1px solid var(--vscode-panel-border);
    opacity: .8; font-size: .86rem; }
  .foot a { color: var(--vscode-textLink-foreground); text-decoration: none; cursor: pointer; }
</style>
</head>
<body>
<div class="wrap">
  <span class="badge">◆ NetForge Pro</span>
  <h1>Build the whole back-office, not just the login page.</h1>
  <p class="lede">You're building on the free, MIT-licensed Community core. Pro adds the subsystems every
    line-of-business app eventually needs — already wired, tested, and beautiful in light and dark. Get Pro
    with a plan, or have AI build the whole app for you — a real senior developer backs every build.</p>
  <div class="cta">
    <button class="primary" data-open="${URLS.pricing}">Get Pro</button>
    <button class="ghost" data-open="${URLS.aiBuild}">Have AI build it</button>
    <button class="ghost" data-open="${URLS.demo}">Try the live demo</button>
    <button class="ghost" data-open="${URLS.configurator}">Open the configurator</button>
    <button class="ghost" id="startCommunity">Start a free Community project</button>
  </div>

  <h2>See it running</h2>
  <div class="gallery">${gallery}</div>

  <h2>What Pro unlocks</h2>
  <ul class="features">${features}</ul>

  <p class="foot">The Community edition stays free &amp; MIT, forever. Pro is a paid plan on the
    <a data-open="${URLS.configurator}">configurator</a> — and includes the offline CLI and the private
    template feed. No lock-in: you download a standard app and host it anywhere. Questions?
    <a data-open="${URLS.docs}">Read the docs</a>.</p>
</div>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  document.querySelectorAll('[data-open]').forEach((el) =>
    el.addEventListener('click', () => vscode.postMessage({ type: 'open', url: el.getAttribute('data-open') })));
  document.getElementById('startCommunity').addEventListener('click', () =>
    vscode.postMessage({ type: 'newProject' }));
</script>
</body>
</html>`;
}

function makeNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < 32; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string,
  );
}
