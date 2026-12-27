// Runs inside VS Code, in the extension's own folder, so `vscode` here is the object the extension uses.
// Each run is one starting point (NETFORGE_STORE) for the person's template store:
//   fresh    dotnet has no NetForge template yet
//   updated  the last versions' extension or a terminal left 1.6.3 there
//   broken   1.6.3 left two entries, with which every `dotnet new netforge` fails

import * as assert from 'assert/strict';
import { execFile } from 'child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

const work = process.env.NETFORGE_WORK!;
const start = process.env.NETFORGE_STORE as 'fresh' | 'updated' | 'broken';
const extension = vscode.extensions.all.find((e) => e.packageJSON.name === 'netforge')!;
const tests: [string, () => Promise<void>][] = [];
const test = (name: string, run: () => Promise<void>) => tests.push([name, run]);

/** VS Code calls this, and fails the run if it throws. */
export async function run(): Promise<void> {
  await prepareStore();
  let failed = 0;
  for (const [name, body] of tests) {
    const began = Date.now();
    try {
      await body();
      console.log(`ok   ${name} (${Math.round((Date.now() - began) / 1000)}s)`);
    } catch (error) {
      failed++;
      console.log(`FAIL ${name}\n${error instanceof Error ? error.stack : error}`);
    }
  }
  if (failed) throw new Error(`${failed} of ${tests.length} failed, starting from a ${start} store`);
}

// --- What the person sees and does. ---

/** What the extension told the person, and where it sent them. */
const said: string[] = [];
const opened: string[] = [];
let folder = '';
let shown: (input: vscode.QuickPick<vscode.QuickPickItem> | vscode.InputBox) => void = () => {};

for (const kind of ['showInformationMessage', 'showWarningMessage', 'showErrorMessage'] as const) {
  (vscode.window as Record<string, unknown>)[kind] = async (message: string) => void said.push(`${kind}: ${message}`);
}
(vscode.window as Record<string, unknown>).showOpenDialog = async () => [vscode.Uri.file(folder)];
(vscode.env as Record<string, unknown>).openExternal = async (uri: vscode.Uri) => !!opened.push(uri.toString(true));
for (const kind of ['createQuickPick', 'createInputBox'] as const) {
  const create = vscode.window[kind] as () => vscode.InputBox;
  (vscode.window as Record<string, unknown>)[kind] = () => {
    const input = create();
    const show = input.show.bind(input);
    input.show = () => { show(); shown(input); };
    return input;
  };
}

/** Goes through the wizard: an answer for each question, by the words in its placeholder. */
async function createProject(answers: [question: RegExp, answer: string][], parent: string): Promise<string[]> {
  mkdirSync(folder = path.join(work, start, parent), { recursive: true });
  said.length = 0;
  const waiting: (vscode.QuickPick<vscode.QuickPickItem> | vscode.InputBox)[] = [];
  let arrived = () => {};
  shown = (input) => { waiting.push(input); arrived(); };

  let done = false;
  const wizard = Promise.resolve(vscode.commands.executeCommand('netforge.newProject')).finally(() => { done = true; arrived(); });
  for (const [question, answer] of answers) {
    while (!waiting.length && !done) await new Promise<void>((resolve) => { arrived = resolve; });
    const input = waiting.shift();
    assert.ok(input, `the wizard ended before it asked ${question}: ${said.join(' | ')}`);
    assert.match(input.placeholder ?? '', question);
    if ('items' in input) {
      const index = input.items.findIndex((item) => item.label.includes(answer));
      assert.ok(index >= 0, `'${answer}' isn't offered: ${input.items.map((i) => i.label).join(', ')}`);
      for (let i = 0; input.activeItems[0] !== input.items[index]; i++) {
        assert.ok(i < 50, `can't get to '${answer}' with the arrow keys`);
        await nextChange(input, () => vscode.commands.executeCommand('workbench.action.quickOpenSelectNext'));
      }
    } else {
      input.value = answer;
    }
    await vscode.commands.executeCommand('workbench.action.acceptSelectedQuickOpenItem');
  }
  await wizard;
  return [...said];
}

/** Presses a key in the list and waits until the list has moved. */
async function nextChange(input: vscode.QuickPick<vscode.QuickPickItem>, press: () => Thenable<unknown>) {
  const moved = new Promise<void>((resolve) => { const once = input.onDidChangeActive(() => { once.dispose(); resolve(); }); });
  await press();
  await moved;
}

// --- The person's template store: DOTNET_CLI_HOME, a folder of its own for every run. ---

function dotnet(...args: string[]): Promise<{ code: number; words: string }> {
  return new Promise((resolve) => execFile('dotnet', args, { windowsHide: true }, (error, out, err) => resolve({ code: error ? 1 : 0, words: out + err })));
}

function entries(): string[] {
  const file = path.join(process.env.DOTNET_CLI_HOME!, '.templateengine/packages.json');
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8')).Packages
    .map((p: { Details: { PackageId: string; Version: string } }) => p.Details).filter((d: { PackageId: string }) => d.PackageId === 'NetForge.Templates').map((d: { Version: string }) => d.Version);
}

async function prepareStore() {
  assert.deepEqual(entries(), [], 'the store should be empty at the start');
  if (start === 'fresh') return;
  const old = path.join(work, 'NetForge.Templates.1.6.3.nupkg');
  const answer = await fetch('https://api.nuget.org/v3-flatcontainer/netforge.templates/1.6.3/netforge.templates.1.6.3.nupkg');
  assert.ok(answer.ok, `nuget.org answers ${answer.status}`);
  writeFileSync(old, Buffer.from(await answer.arrayBuffer()));
  // What the extension did in 1.6.3, once for every project.
  for (let i = 0; i < (start === 'broken' ? 2 : 1); i++) await dotnet('new', 'install', old, '--force');
  assert.deepEqual(entries(), start === 'broken' ? ['1.6.3', '1.6.3'] : ['1.6.3']);
}

// --- The tests, in the order a person would do these things. ---

const version: string = extension.packageJSON.version;

test('every command of the package is there', async () => {
  await extension.activate();
  const known = await vscode.commands.getCommands(true);
  for (const { command } of extension.packageJSON.contributes.commands) assert.ok(known.includes(command), `${command} isn't registered`);
});

test('the first project, with React', () => create('My_Shop', 'React', [[/theme/, 'Ocean']], 'first', (root) => {
  const brand = readFileSync(path.join(root, 'my_shop.client/src/lib/brand.ts'), 'utf8');
  assert.match(brand, /#6d28d9/);
  assert.match(brand, /'ocean'/);
}));

test('the second project, with Angular', () => create('SecondApp', 'Angular', [], 'second', (root) => {
  assert.match(readFileSync(path.join(root, 'secondapp.angular.client/src/app/core/theme/brand.ts'), 'utf8'), /#6d28d9/);
}));

test('after that, `dotnet new netforge` works in a terminal too', async () => {
  const { code, words } = await dotnet('new', 'netforge', '-n', 'Third', '-o', path.join(work, start, 'Third'), '--dry-run');
  assert.equal(code, 0, words);
});

test('a folder that has something in it is left alone', async () => {
  const messages = await createProject([[/edition/, 'Community'], [/MyApp/, 'My_Shop'], [/frontend/, 'React'], [/database/, 'SQLite'], [/theme/, 'Default'], [/#/, '']], 'first');
  assert.equal(messages.length, 1);
  assert.match(messages[0], /showErrorMessage: .*isn't empty/);
});

test('the links open the pages they name', async () => {
  for (const command of ['netforge.openConfigurator', 'netforge.openDemo', 'netforge.openDocs']) await vscode.commands.executeCommand(command);
  assert.equal(opened.length, 3);
  for (const url of opened) assert.match(url, /^https:\/\/([\w-]+\.)?ebenmonney\.com\//);
});

test("What's in Pro? and the view in the activity bar open", async () => {
  const tab = new Promise<void>((resolve) => vscode.window.tabGroups.onDidChangeTabs(() => {
    if (vscode.window.tabGroups.all.some((g) => g.tabs.some((t) => t.label === 'NetForge Pro'))) resolve();
  }));
  await vscode.commands.executeCommand('netforge.whatsInPro');
  await tab;
  await vscode.commands.executeCommand('netforge.home.focus');
});

/** The name is typed with a space after it, as a pasted one often has. */
async function create(name: string, frontend: 'React' | 'Angular', more: [RegExp, string][], parent: string, check: (root: string) => void) {
  const messages = await createProject([[/edition/, 'Community'], [/MyApp/, `${name} `], [/frontend/, frontend], [/database/, 'SQLite'], ...more, [/#/, '#6d28d9']], parent);
  assert.deepEqual(messages, [`showInformationMessage: NetForge Community project "${name}" is ready.`]);
  const root = path.join(folder, name);
  const clients = readdirSync(root).filter((f) => f.endsWith('.client'));
  assert.deepEqual(clients, [`${name.toLowerCase()}${frontend === 'Angular' ? '.angular' : ''}.client`]);
  assert.ok(existsSync(path.join(root, `${name}.Server/${name}.Server.csproj`)), 'the README and the walkthrough tell people to run this project');
  assert.deepEqual(entries(), [version], 'the store should have one entry, the version that came with the extension');
  check(root);
}
