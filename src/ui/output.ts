import * as vscode from 'vscode';

let channel: vscode.OutputChannel | undefined;

/** Lazily-created "NetForge" output channel — scaffolding logs land here for diagnostics. */
export function output(): vscode.OutputChannel {
  if (!channel) channel = vscode.window.createOutputChannel('NetForge');
  return channel;
}

export function logBlock(title: string, body: string): void {
  if (!body.trim()) return;
  const ch = output();
  ch.appendLine(`\n── ${title} ──`);
  ch.appendLine(body.trimEnd());
}
