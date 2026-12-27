// Reads the .vsix as VS Code and the Marketplace do: what is in it, and whether its pages say what it does.
// Run it with `npm test`, which builds the .vsix first.

import * as assert from 'assert/strict';
import { readFileSync, readdirSync } from 'fs';
import { posix } from 'path';
import { test } from 'node:test';
import { DATABASES, FRONTENDS, MIN_DOTNET_MAJOR, SHOWCASE_SHOTS, TEMPLATE_PACKAGE_ID, TEMPLATE_SHORT_NAME, THEMES, URLS } from '../src/constants';
import { readZip } from './zip';

const vsix = readZip(process.env.NETFORGE_VSIX!);
const text = (name: string) => {
  const file = vsix.get(`extension/${name}`);
  assert.ok(file, `${name} isn't in the .vsix`);
  return file.toString('utf8');
};
const manifest = JSON.parse(text('package.json'));
const templateFile = `templates/${TEMPLATE_PACKAGE_ID}.${manifest.version}.nupkg`;
const pages = [...vsix.keys()].filter((name) => /^extension\/(?!templates\/).*\.md$/i.test(name)).map((name) => name.slice('extension/'.length));
/** Every text a person sees, with the file it stands in. */
const words = [...pages.map((page) => ({ page, words: text(page) })), { page: 'package.json', words: JSON.stringify(manifest, null, 1) }];

test('the .vsix holds what the extension needs, and nothing else', () => {
  const expected = [
    '[Content_Types].xml', 'extension.vsixmanifest',
    ...['package.json', 'readme.md', 'changelog.md', 'LICENSE.txt', 'dist/extension.js', 'media/icon.png', 'media/netforge.svg', templateFile].map((f) => `extension/${f}`),
    ...SHOWCASE_SHOTS.map((shot) => `extension/media/screenshots/${shot.file}`),
    ...manifest.contributes.walkthroughs.flatMap((w: Walkthrough) => w.steps.map((step) => `extension/${step.media.markdown}`)),
  ];
  assert.deepEqual([...vsix.keys()].sort(), [...new Set(expected)].sort());
});

test('it starts from a file that is there', () => {
  assert.ok(vsix.has(`extension/${posix.normalize(manifest.main)}`), `main is ${manifest.main}`);
});

test('the bundled template takes every choice the wizard offers', () => {
  const template = JSON.parse(readZipBuffer(templateFile).get('content/.template.config/template.json')!.toString('utf8').replace(/^\uFEFF/, ''));
  assert.equal(template.shortName, TEMPLATE_SHORT_NAME);
  const choices = (name: string) => template.symbols[name].choices.map((c: { choice: string }) => c.choice);
  for (const { value } of FRONTENDS) assert.ok(choices('frontend').includes(value), `the template has no frontend '${value}'`);
  for (const { value } of DATABASES) assert.ok(choices('database').includes(value), `the template has no database '${value}'`);
  for (const { value } of THEMES.filter((t) => t.value)) assert.ok(choices('brandTheme').includes(value), `the template has no theme '${value}'`);
  assert.ok(template.symbols.brandColor, 'the template takes no accent colour');
});

test('the newest entry of the changelog is this version', () => {
  assert.equal(/^## (\S+)/m.exec(text('changelog.md'))?.[1], manifest.version);
});

test('the pages name commands that exist', () => {
  const commands: { command: string; title: string; category: string }[] = manifest.contributes.commands;
  const titles = commands.map((c) => `${c.category}: ${c.title}`);
  for (const { page, words: all } of words) {
    for (const [, id] of all.matchAll(/command:([\w.]+)/g)) assert.ok(commands.some((c) => c.command === id), `${page} has a button for ${id}`);
    for (const [, title] of all.matchAll(/\*\*(NetForge: [^*]+)\*\*/g)) assert.ok(titles.includes(title), `${page} names the command '${title}'; there are: ${titles.join(', ')}`);
  }
});

test('the pages say how to start a project the wizard creates', () => {
  const runs = words.flatMap(({ page, words: all }) => [...all.matchAll(/dotnet run[^\n`]*/g)].map(([command]) => ({ page, command })));
  assert.ok(runs.length >= 2, 'README.md and the walkthrough should both say it');
  const server = [...readZipBuffer(templateFile).keys()].find((name) => /^content\/[^/]+\.Server\/[^/]+\.csproj$/.test(name))!;
  const project = posix.basename(posix.dirname(server)).replace('NetForge', 'MyApp'); // the wizard's suggested name
  for (const { page, command } of runs.filter((r) => r.command !== 'dotnet run')) {
    assert.equal(command.trim(), `dotnet run --project ${project}`, `${page} has a command that can't be pasted`);
  }
});

test('the pages ask for the software a project needs', async () => {
  const template = readZipBuffer(templateFile);
  const framework = /<TargetFramework>net(\d+)\./.exec([...template].find(([name]) => /\.Server\/[^/]+\.csproj$/.test(name))![1].toString('utf8'))?.[1];
  assert.equal(framework, String(MIN_DOTNET_MAJOR));
  // Each client's build tool says which Node.js 22 it takes: "^20.19.0 || >=22.12.0".
  const node = async (client: string, tool: string) => {
    const packages = JSON.parse(template.get(`content/${client}/package.json`)!.toString('utf8')).devDependencies;
    const answer = await fetch(`https://registry.npmjs.org/${tool}/${packages[tool].replace(/^[~^]/, '')}`);
    const engines: string = (await answer.json() as { engines: { node: string } }).engines.node;
    return /\b22\.\d+/.exec(engines)?.[0] ?? engines;
  };
  const wanted = `${await node('netforge.client', 'vite')} or newer for React, ${await node('netforge.angular.client', '@angular/cli')} or newer for Angular`;
  for (const { page, words: all } of words) {
    for (const [, major] of all.matchAll(/\.NET (\d+) SDK/g)) assert.equal(major, framework, `${page} asks for the .NET ${major} SDK`);
    for (const [, versions] of all.matchAll(/Node\.js\S*:? (\d[^.]*\.\d+ or newer for React, [^.]*\.\d+ or newer for Angular)/g)) assert.equal(versions, wanted, `${page} asks for other Node.js versions`);
  }
  assert.ok(text('readme.md').includes(wanted), `README.md should ask for Node.js ${wanted}`);
});

test('no page offers what we do not: an AI builder, or a price that can change', () => {
  for (const { page, words: all } of words) {
    for (const pattern of [/\bAI[ -]build(?:er|s|ing)?\b/i, /\bAI (?:plans?|credits?)\b/i, /\bdescribe your (?:app|idea)\b/i, /[$€£]\s?\d/]) {
      assert.doesNotMatch(all, pattern, page);
    }
  }
});

test('every link answers and every picture is there', async () => {
  const links = new Map<string, string>(Object.entries(URLS).map(([name, url]) => [url, `constants.ts (${name})`]));
  const own = /^https:\/\/raw\.githubusercontent\.com\/emonney\/netforge-vscode\/HEAD\//;
  for (const { page, words: all } of words) {
    for (const [, target] of all.matchAll(/(?:\]\(|src=")([^)\s"]+)/g)) {
      if (target.startsWith('command:')) continue;
      // Our own pictures: the ones of this version, which are on GitHub once it's pushed.
      if (own.test(target)) assert.ok(vsix.has(`extension/${target.replace(own, '')}`), `${page} shows ${target}, which isn't in this version`);
      else if (/^https?:/.test(target)) links.set(target, page);
      else assert.ok(vsix.has(`extension/${posix.join(posix.dirname(page), target)}`), `${page} shows ${target}, which isn't there`);
    }
  }
  const gone = await Promise.all([...links].map(async ([url, page]) => {
    try {
      const answer = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0 (link check)' } });
      await answer.body?.cancel();
      // 401, 403 and 429 keep robots out: the page is there. A site that's down right now says nothing about its page.
      return answer.ok || [401, 403, 429].includes(answer.status) || answer.status >= 500 ? [] : [`${page}: ${url} answers ${answer.status}`];
    } catch (error) {
      return (error as { cause?: { code?: string } }).cause?.code === 'ENOTFOUND' ? [`${page}: ${url} has no server`] : [];
    }
  }));
  assert.deepEqual(gone.flat(), []);
});

interface Walkthrough { steps: { media: { markdown: string } }[] }

function readZipBuffer(name: string): Map<string, Buffer> {
  assert.ok(vsix.has(`extension/${name}`), `${name} isn't in the .vsix; there are: ${readdirSync('templates').join(', ')}`);
  assert.deepEqual(readFileSync(name), vsix.get(`extension/${name}`));
  return readZip(name);
}
