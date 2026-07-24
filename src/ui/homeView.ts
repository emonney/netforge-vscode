import * as vscode from 'vscode';
import { URLS } from '../constants';

/** The webview that backs the NetForge activity-bar container — a compact, themed launch pad. */
export class HomeViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewId = 'netforge.home';

  constructor(private readonly extensionUri: vscode.Uri) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media')],
    };
    view.webview.onDidReceiveMessage((msg: { type: string; url?: string; command?: string }) => {
      if (msg.type === 'command' && msg.command) vscode.commands.executeCommand(msg.command);
      else if (msg.type === 'open' && msg.url) vscode.env.openExternal(vscode.Uri.parse(msg.url));
    });
    view.webview.html = this.render(view.webview);
  }

  private render(webview: vscode.Webview): string {
    const nonce = makeNonce();
    const logo = webview.asWebviewUri(vscode.Uri.joinPath(this.extensionUri, 'media', 'icon.png'));
    return /* html */ `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource}; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';" />
<style>
  * { box-sizing: border-box; }
  body { font-family: var(--vscode-font-family); color: var(--vscode-foreground); padding: 14px 12px; }
  .head { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
  .head img { width: 28px; height: 28px; border-radius: 6px; }
  .head b { font-size: .98rem; }
  p.sub { opacity: .72; font-size: .82rem; margin: 0 0 14px; }
  button { width: 100%; text-align: left; font-family: inherit; font-size: .86rem; cursor: pointer;
    padding: 8px 10px; margin-bottom: 7px; border-radius: 6px; border: 1px solid transparent;
    display: flex; align-items: center; gap: 8px; }
  button.primary { background: var(--vscode-button-background); color: var(--vscode-button-foreground); font-weight: 600; }
  button.primary:hover { background: var(--vscode-button-hoverBackground); }
  button.item { background: var(--vscode-list-hoverBackground, transparent); color: var(--vscode-foreground);
    border-color: var(--vscode-panel-border); }
  button.item:hover { background: var(--vscode-toolbar-hoverBackground); }
  .sep { height: 1px; background: var(--vscode-panel-border); margin: 12px 2px; opacity: .8; }
  .links { display: flex; flex-direction: column; }
  .ico { width: 16px; text-align: center; opacity: .9; }
</style>
</head>
<body>
  <div class="head"><img src="${logo}" alt="" /><b>NetForge</b></div>
  <p class="sub">A production-shaped ASP.NET Core 10 + React 19 or Angular 22 starter.</p>

  <button class="primary" data-cmd="netforge.newProject"><span class="ico">＋</span>New Project…</button>
  <button class="item" data-cmd="netforge.whatsInPro"><span class="ico">★</span>What's in Pro?</button>

  <div class="sep"></div>
  <div class="links">
    <button class="item" data-open="${URLS.configurator}"><span class="ico">⚙</span>Open the configurator</button>
    <button class="item" data-open="${URLS.demo}"><span class="ico">▶</span>Live demo</button>
    <button class="item" data-open="${URLS.docs}"><span class="ico">📘</span>Documentation</button>
  </div>
<script nonce="${nonce}">
  const vscode = acquireVsCodeApi();
  document.querySelectorAll('[data-cmd]').forEach((el) =>
    el.addEventListener('click', () => vscode.postMessage({ type: 'command', command: el.getAttribute('data-cmd') })));
  document.querySelectorAll('[data-open]').forEach((el) =>
    el.addEventListener('click', () => vscode.postMessage({ type: 'open', url: el.getAttribute('data-open') })));
</script>
</body>
</html>`;
  }
}

function makeNonce(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < 32; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}
