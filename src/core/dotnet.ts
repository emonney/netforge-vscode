// Thin wrappers around the `dotnet` CLI — SDK detection, template install, and scaffolding.
// Everything here is pure async/exec; the UI layer owns progress, prompts, and error presentation.

import { execFile } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { MIN_DOTNET_MAJOR, TEMPLATE_PACKAGE_ID, TEMPLATE_SHORT_NAME } from '../constants';

export interface ExecResult {
  code: number;
  stdout: string;
  stderr: string;
}

/** Run a `dotnet` subcommand, capturing output. Never rejects on a non-zero exit — inspect `code`. */
export function runDotnet(args: string[], cwd?: string): Promise<ExecResult> {
  return new Promise((resolve) => {
    execFile(
      'dotnet',
      args,
      { cwd, maxBuffer: 32 * 1024 * 1024, windowsHide: true },
      (err, stdout, stderr) => {
        const code = err && typeof (err as NodeJS.ErrnoException).code === 'number'
          ? ((err as unknown as { code: number }).code)
          : err
          ? 1
          : 0;
        // ENOENT (dotnet not on PATH) surfaces as a string code; treat as a special sentinel.
        const enoent = (err as NodeJS.ErrnoException | null)?.code === 'ENOENT';
        resolve({ code: enoent ? -1 : code, stdout: stdout ?? '', stderr: stderr ?? '' });
      },
    );
  });
}

export interface DotnetInfo {
  installed: boolean;
  /** Major version of the active SDK, or null if it couldn't be parsed. */
  major: number | null;
  /** Raw `dotnet --version` output, for diagnostics. */
  version: string;
}

/** Probe for the .NET SDK and its major version. */
export async function probeDotnet(): Promise<DotnetInfo> {
  const res = await runDotnet(['--version']);
  if (res.code === -1) return { installed: false, major: null, version: '' };
  const version = res.stdout.trim();
  const major = Number.parseInt(version.split('.')[0] ?? '', 10);
  return { installed: res.code === 0, major: Number.isNaN(major) ? null : major, version };
}

export function meetsMinimumSdk(info: DotnetInfo): boolean {
  return info.installed && info.major !== null && info.major >= MIN_DOTNET_MAJOR;
}

/** True if the `netforge` template short name is already installed. */
export async function isTemplateInstalled(): Promise<boolean> {
  const res = await runDotnet(['new', 'list', TEMPLATE_SHORT_NAME]);
  if (res.code !== 0) return false;
  // `dotnet new list <name>` prints a table when matched, "No templates installed…" otherwise.
  return /\b(netforge)\b/i.test(res.stdout) && !/no templates/i.test(res.stdout);
}

/** Locate the version-matched NetForge.Templates.*.nupkg bundled under the extension, if present. */
export function findBundledTemplate(templatesDir: string): string | undefined {
  try {
    const f = fs.readdirSync(templatesDir).find((n) => /^NetForge\.Templates\..+\.nupkg$/i.test(n));
    return f ? path.join(templatesDir, f) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Install the Community template. A bundled .nupkg takes the place of every copy that's there, so the offline,
 * version-matched template is the one used. Installing it on top (which --force allows) adds a second entry for
 * the same package, and with two of them every `dotnet new netforge` fails, in a terminal as well.
 */
export async function installTemplate(source?: string): Promise<ExecResult> {
  if (!source) return runDotnet(['new', 'install', TEMPLATE_PACKAGE_ID]);

  for (let i = 0; i < 20; i++) {
    const removed = await runDotnet(['new', 'uninstall', TEMPLATE_PACKAGE_ID]);
    if (removed.code !== 0) break; // none left
  }
  return runDotnet(['new', 'install', source]);
}

/** Community scaffold choices passed through to the `dotnet new netforge` flags. */
export interface ScaffoldOptions {
  frontend?: string;
  database?: string;
  brandTheme?: string;
  brandColor?: string;
}

/** Scaffold a project into `targetDir` (which dotnet creates). */
export function scaffold(name: string, targetDir: string, opts: ScaffoldOptions = {}): Promise<ExecResult> {
  const args = ['new', TEMPLATE_SHORT_NAME, '--name', name, '--output', targetDir];
  // React is the template default, so only pass the flag for the non-default (Angular) choice.
  if (opts.frontend && opts.frontend !== 'react') args.push('--frontend', opts.frontend);
  if (opts.database) args.push('--database', opts.database);
  if (opts.brandTheme?.trim()) args.push('--brandTheme', opts.brandTheme.trim());
  if (opts.brandColor?.trim()) args.push('--brandColor', opts.brandColor.trim());
  return runDotnet(args);
}
