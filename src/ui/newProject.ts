import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { DATABASES, FRONTENDS, THEMES, URLS } from '../constants';
import {
  findBundledTemplate,
  installTemplate,
  isTemplateInstalled,
  meetsMinimumSdk,
  probeDotnet,
  scaffold,
} from '../core/dotnet';
import { MultiStepInput } from './multiStepInput';
import { logBlock, output } from './output';
import { showProShowcase } from './proShowcase';

type Edition = 'community' | 'pro';

interface State {
  edition?: Edition;
  name?: string;
  frontend?: string;
  database?: string;
  brandTheme?: string;
  brandColor?: string;
  completed?: boolean;
}

const TITLE = 'Create a NetForge project';
/** Angular has no theme step: the curated themes are the React client's. */
const totalSteps = (state: State) => (state.frontend === 'angular' ? 5 : 6);
const NAME_RE = /^[A-Za-z][A-Za-z0-9_]{0,49}$/;
// Loose CSS-colour check: hex, an rgb()/hsl() function, or a named colour. Blank = the theme default.
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const CSS_COLOR_RE = /^(#[0-9a-fA-F]{3,8}|(rgb|rgba|hsl|hsla)\(.+\)|[a-zA-Z]+)$/;

/** Entry point for the `netforge.newProject` command. */
export async function newProject(context: vscode.ExtensionContext): Promise<void> {
  const state: State = {};
  await MultiStepInput.run((input) => pickEdition(input, state));

  if (!state.edition) return; // cancelled
  if (state.edition === 'pro') return handlePro(context, state.name);
  if (!state.completed || !state.name) return; // cancelled before finishing the wizard

  const target = await pickLocation(state.name);
  if (!target) return;
  await createCommunityProject(context, state, target);
}

async function pickEdition(input: MultiStepInput, state: State) {
  const items: (vscode.QuickPickItem & { edition: Edition })[] = [
    {
      edition: 'community',
      label: '$(verified) Community',
      description: 'Free & open-source (MIT)',
      detail: 'Auth, RBAC, an admin area, theming, and a polished UI — scaffolded locally on your machine.',
    },
    {
      edition: 'pro',
      label: '$(star-full) Pro',
      description: 'Paid license',
      detail: 'Adds multi-tenancy, audit, dashboards, webhooks, search and more — made in the web configurator.',
    },
  ];
  const pick = await input.showQuickPick({
    title: TITLE,
    step: 1,
    totalSteps: totalSteps(state),
    placeholder: 'Choose an edition',
    items,
    activeItem: items.find((i) => i.edition === state.edition),
  });
  state.edition = pick.edition;
  if (pick.edition === 'community') return (i: MultiStepInput) => inputName(i, state);
  return undefined;
}

async function inputName(input: MultiStepInput, state: State) {
  const typed = await input.showInputBox({
    title: TITLE,
    step: 2,
    totalSteps: totalSteps(state),
    value: state.name ?? 'MyApp',
    prompt: 'Used for the solution, the root namespace, and the folder name.',
    placeholder: 'MyApp',
    validate: async (v) =>
      NAME_RE.test(v.trim())
        ? undefined
        : 'Start with a letter; letters, digits, and underscores only (max 50).',
  });
  state.name = typed.trim();
  return (i: MultiStepInput) => pickFrontend(i, state);
}

async function pickFrontend(input: MultiStepInput, state: State) {
  const items = FRONTENDS.map((f) => ({
    label: f.label,
    description: f.description,
    detail: f.detail,
    value: f.value,
  }));
  const pick = await input.showQuickPick({
    title: TITLE,
    step: 3,
    totalSteps: totalSteps(state),
    placeholder: 'Choose a frontend stack (same ASP.NET Core backend either way)',
    items,
    activeItem: items.find((i) => i.value === (state.frontend ?? 'react')),
  });
  state.frontend = pick.value;
  return (i: MultiStepInput) => pickDatabase(i, state);
}

async function pickDatabase(input: MultiStepInput, state: State) {
  const items = DATABASES.map((d) => ({
    label: d.label,
    description: d.description,
    detail: d.detail,
    value: d.value,
  }));
  const pick = await input.showQuickPick({
    title: TITLE,
    step: 4,
    totalSteps: totalSteps(state),
    placeholder: 'Choose a database (changing it later takes some work)',
    items,
    activeItem: items.find((i) => i.value === (state.database ?? 'sqlite')),
  });
  state.database = pick.value;
  if (state.frontend !== 'angular') return (i: MultiStepInput) => pickTheme(i, state);
  state.brandTheme = undefined;
  return (i: MultiStepInput) => inputBrandColor(i, state);
}

async function pickTheme(input: MultiStepInput, state: State) {
  const items = THEMES.map((t) => ({ label: t.label, description: t.description, value: t.value }));
  const pick = await input.showQuickPick({
    title: TITLE,
    step: 5,
    totalSteps: totalSteps(state),
    placeholder: 'Choose a starting theme',
    items,
    activeItem: items.find((i) => i.value === (state.brandTheme ?? '')),
  });
  state.brandTheme = pick.value;
  return (i: MultiStepInput) => inputBrandColor(i, state);
}

async function inputBrandColor(input: MultiStepInput, state: State) {
  const angular = state.frontend === 'angular';
  state.brandColor = await input.showInputBox({
    title: TITLE,
    step: totalSteps(state),
    totalSteps: totalSteps(state),
    value: state.brandColor ?? '',
    prompt: `Optional accent colour — ${angular ? 'six hex digits' : 'any CSS colour'} (e.g. #4f46e5). Leave blank for the default.`,
    placeholder: '#4f46e5',
    validate: async (v) => {
      const t = v.trim();
      return t === '' || (angular ? HEX_RE : CSS_COLOR_RE).test(t) ? undefined : 'Enter a colour like #4f46e5, or leave it blank.';
    },
  });
  state.completed = true;
}

async function pickLocation(name: string): Promise<string | undefined> {
  const picked = await vscode.window.showOpenDialog({
    title: `Choose where to create "${name}"`,
    canSelectFolders: true,
    canSelectFiles: false,
    canSelectMany: false,
    openLabel: 'Create here',
  });
  if (!picked || picked.length === 0) return undefined;

  const target = path.join(picked[0].fsPath, name);
  if (fs.existsSync(target) && fs.readdirSync(target).length > 0) {
    await vscode.window.showErrorMessage(
      `"${target}" already exists and isn't empty. Choose another location or remove it first.`,
    );
    return undefined;
  }
  return target;
}

async function createCommunityProject(
  context: vscode.ExtensionContext,
  state: State,
  target: string,
): Promise<void> {
  const name = state.name!;
  const info = await probeDotnet();
  if (!info.installed) {
    const choice = await vscode.window.showErrorMessage(
      'The .NET SDK isn’t on your PATH. NetForge needs the .NET 10 SDK to scaffold locally — or you can generate the project on the web instead.',
      'Install .NET 10',
      'Use the web configurator',
    );
    if (choice === 'Install .NET 10') vscode.env.openExternal(vscode.Uri.parse(URLS.dotnetDownload));
    else if (choice === 'Use the web configurator') vscode.env.openExternal(vscode.Uri.parse(configuratorUrl('basic', name)));
    return;
  }
  if (!meetsMinimumSdk(info)) {
    const choice = await vscode.window.showWarningMessage(
      `NetForge targets the .NET 10 SDK, but ${info.version || 'an older version'} is active. Continue anyway?`,
      'Install .NET 10',
      'Continue anyway',
    );
    if (choice === 'Install .NET 10') {
      vscode.env.openExternal(vscode.Uri.parse(URLS.dotnetDownload));
      return;
    }
    if (choice !== 'Continue anyway') return;
  }

  const ok = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Notification, title: `Creating ${name}…`, cancellable: false },
    async (progress) => {
      // Prefer the bundled, version-matched .nupkg (offline + guarantees the flags the wizard passes
      // exist); install it authoritatively every run. Fall back to nuget.org only if none is bundled.
      const bundled = findBundledTemplate(path.join(context.extensionPath, 'templates'));
      if (bundled || !(await isTemplateInstalled())) {
        progress.report({ message: bundled ? 'Preparing the NetForge template…' : 'Installing the NetForge template…' });
        const install = await installTemplate(bundled);
        logBlock(
          bundled ? `dotnet new install ${path.basename(bundled)}` : 'dotnet new install NetForge.Templates',
          install.stdout + install.stderr,
        );
        if (install.code !== 0) {
          showFailure('Couldn’t install the NetForge template.', install.stderr || install.stdout);
          return false;
        }
      }

      progress.report({ message: 'Scaffolding the project…' });
      const result = await scaffold(name, target, {
        frontend: state.frontend,
        database: state.database,
        brandTheme: state.brandTheme,
        brandColor: state.brandColor,
      });
      logBlock(
        `dotnet new netforge --name ${name} --frontend ${state.frontend ?? 'react'} --database ${state.database ?? 'sqlite'}`,
        result.stdout + result.stderr,
      );
      if (result.code !== 0) {
        showFailure('Couldn’t scaffold the project.', result.stderr || result.stdout);
        return false;
      }
      return true;
    },
  );
  if (!ok) return;

  const uri = vscode.Uri.file(target);
  const choice = await vscode.window.showInformationMessage(
    `NetForge Community project "${name}" is ready.`,
    'Open',
    'Add to Workspace',
    'What’s in Pro?',
  );
  if (choice === 'Open') {
    await vscode.commands.executeCommand('vscode.openFolder', uri, { forceNewWindow: false });
  } else if (choice === 'Add to Workspace') {
    vscode.workspace.updateWorkspaceFolders(vscode.workspace.workspaceFolders?.length ?? 0, 0, { uri });
  } else if (choice === 'What’s in Pro?') {
    showProShowcase(context);
  }
}

function showFailure(summary: string, detail: string): void {
  logBlock('error', detail);
  output().show(true);
  vscode.window
    .showErrorMessage(`${summary} You can generate the project on the web instead.`, 'Open configurator', 'Show log')
    .then((c) => {
      if (c === 'Open configurator') vscode.env.openExternal(vscode.Uri.parse(URLS.configure));
      else if (c === 'Show log') output().show(true);
    });
}

/** Build a configurator deep link that preselects the edition and (if known) the project name. */
function configuratorUrl(edition: 'pro' | 'basic', name?: string): string {
  const params = new URLSearchParams({ edition });
  if (name?.trim()) params.set('name', name.trim());
  return `${URLS.configurator}?${params.toString()}#configure`;
}

/** Pro is a paid license — its source can't ship locally, so route through the authenticated configurator. */
async function handlePro(context: vscode.ExtensionContext, name?: string): Promise<void> {
  const choice = await vscode.window.showInformationMessage(
    'You make a Pro project in the web configurator: pick your modules, sign in, and download the source. It needs a Pro license.',
    { modal: false },
    'Open configurator',
    'What’s in Pro?',
  );
  if (choice === 'Open configurator') {
    vscode.env.openExternal(vscode.Uri.parse(configuratorUrl('pro', name)));
  } else if (choice === 'What’s in Pro?') {
    showProShowcase(context);
  }
}
