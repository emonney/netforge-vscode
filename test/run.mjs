// Builds the .vsix, as a release does, and tests what is in it.
//
//   npm test                      reads the .vsix: its files, pages, links and choices
//   npm run test:vscode           uses it in a real VS Code, from each kind of template store, one after the other
//   npm run test:vscode -- fresh  only that one (fresh, updated or broken); they can run side by side
//
// Everything stays in .vscode-test/: the VS Code it downloads, its settings, the template stores and the projects.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { runTests } from '@vscode/test-electron';
import esbuild from 'esbuild';

const root = resolve(import.meta.dirname, '..');
const [kind, ...stores] = process.argv.slice(2);
const out = join(root, '.vscode-test', [kind, ...stores].join('-'));
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const vsix = join(out, 'netforge.vsix');
const vsce = createRequire(import.meta.url).resolve('@vscode/vsce/vsce');
if (spawnSync(process.execPath, [vsce, 'package', '--no-dependencies', '--out', vsix], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] }).status !== 0) process.exit(1);

const bundle = (entry, outfile) =>
  esbuild.build({ entryPoints: [join(root, 'test', entry)], bundle: true, format: 'cjs', platform: 'node', external: ['vscode'], outfile, logLevel: 'warning' });

if (kind === 'package') {
  await bundle('package.test.ts', join(out, 'package.test.js'));
  const { status } = spawnSync(process.execPath, ['--test', '--test-reporter=spec', join(out, 'package.test.js')], { cwd: root, stdio: 'inherit', env: { ...process.env, NETFORGE_VSIX: vsix } });
  process.exit(status ?? 1);
}

// The .vsix unpacked, with the tests beside it: what runs is what people install.
await bundle('zip.ts', join(out, 'zip.js'));
const { readZip } = createRequire(import.meta.url)(join(out, 'zip.js'));
const extension = join(out, 'extension');
for (const [name, data] of readZip(vsix)) {
  if (!name.startsWith('extension/')) continue;
  mkdirSync(dirname(join(out, name)), { recursive: true });
  writeFileSync(join(out, name), data);
}
await bundle('vscode.test.ts', join(extension, 'test/index.js'));

// What people had before, for the stores that aren't fresh. Once for all of them, and again when the network fails.
const older = join(out, 'NetForge.Templates.1.6.3.nupkg');
for (let tries = 1; !existsSync(older); tries++) {
  try {
    const answer = await fetch('https://api.nuget.org/v3-flatcontainer/netforge.templates/1.6.3/netforge.templates.1.6.3.nupkg');
    if (!answer.ok) throw new Error(`nuget.org answers ${answer.status}`);
    writeFileSync(older, Buffer.from(await answer.arrayBuffer()));
  } catch (error) {
    if (tries === 5) throw error;
    await new Promise((resolve) => setTimeout(resolve, tries * 3000));
  }
}

let failed = false;
for (const store of stores.length ? stores : ['fresh', 'updated', 'broken']) {
  // A short path: VS Code's socket and an Angular project's files have to fit in it.
  const work = mkdtempSync(join(tmpdir(), 'nfv-'));
  console.log(`\n== VS Code, starting from a ${store} template store`);
  try {
    await runTests({
      cachePath: join(root, '.vscode-test/versions'),
      extensionDevelopmentPath: extension,
      extensionTestsPath: join(extension, 'test/index.js'),
      launchArgs: ['--disable-extensions', '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', `--user-data-dir=${join(work, 'data')}`, `--extensions-dir=${join(work, 'extensions')}`],
      extensionTestsEnv: {
        NETFORGE_STORE: store,
        NETFORGE_OLDER: older,
        NETFORGE_WORK: work,
        DOTNET_CLI_HOME: join(work, 'store'),
        DOTNET_ADD_GLOBAL_TOOLS_TO_PATH: 'false', // or .NET adds each new home to the user's PATH in Windows, for good
        DOTNET_CLI_UI_LANGUAGE: 'en',
        DOTNET_CLI_TELEMETRY_OPTOUT: '1',
        DOTNET_GENERATE_ASPNET_CERTIFICATE: 'false',
        DOTNET_NOLOGO: '1',
      },
    });
  } catch (error) {
    failed = true;
    console.error(String(error));
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
process.exit(failed ? 1 : 0);
