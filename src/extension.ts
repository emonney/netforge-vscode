import * as vscode from 'vscode';
import { URLS } from './constants';
import { HomeViewProvider } from './ui/homeView';
import { newProject } from './ui/newProject';
import { showProShowcase } from './ui/proShowcase';

export function activate(context: vscode.ExtensionContext): void {
  const openExternal = (url: string) => vscode.env.openExternal(vscode.Uri.parse(url));

  context.subscriptions.push(
    vscode.commands.registerCommand('netforge.newProject', () => newProject(context)),
    vscode.commands.registerCommand('netforge.whatsInPro', () => showProShowcase(context)),
    vscode.commands.registerCommand('netforge.openConfigurator', () => openExternal(URLS.configurator)),
    vscode.commands.registerCommand('netforge.openDemo', () => openExternal(URLS.demo)),
    vscode.commands.registerCommand('netforge.openDocs', () => openExternal(URLS.docs)),
    vscode.window.registerWebviewViewProvider(
      HomeViewProvider.viewId,
      new HomeViewProvider(context.extensionUri),
    ),
  );
}

export function deactivate(): void {
  /* nothing to clean up */
}
