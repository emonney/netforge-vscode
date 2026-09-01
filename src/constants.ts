// Single source of truth for the URLs, package ids, and marketing copy the extension references.

export const URLS = {
  configurator: 'https://netforge.ebenmonney.com',
  // The configurator deep-linked to its configure pane rather than its AI pitch — what every
  // "open the configurator" affordance points at. `configurator` stays the bare base for query building.
  configure: 'https://netforge.ebenmonney.com/#configure',
  demo: 'https://netforge-react.ebenmonney.com',
  docs: 'https://docs.netforge.ebenmonney.com',
  pricing: 'https://netforge.ebenmonney.com/pricing',
  aiBuild: 'https://netforge.ebenmonney.com/ai',
  dotnetDownload: 'https://dotnet.microsoft.com/download/dotnet/10.0',
} as const;

/** The free, MIT template on nuget.org — `dotnet new install` target for the Community edition. */
export const TEMPLATE_PACKAGE_ID = 'NetForge.Templates';

/** The `dotnet new` short name the template package registers. */
export const TEMPLATE_SHORT_NAME = 'netforge';

/** Minimum .NET SDK the template targets. */
export const MIN_DOTNET_MAJOR = 10;

/** Community scaffold pickers — mirror the free template's --frontend / --database / --brandTheme choices (Catalog.cs). */
export const FRONTENDS: readonly { value: string; label: string; description: string; detail: string }[] = [
  { value: 'react', label: 'React', description: 'React 19 + Vite', detail: 'React 19, Vite, Tailwind v4, shadcn/ui. The default flavour.' },
  { value: 'angular', label: 'Angular', description: 'Angular 22 + Material', detail: 'Angular 22 with Angular Material (Material Design 3). Same ASP.NET Core backend.' },
];

export const DATABASES: readonly { value: string; label: string; description: string; detail: string }[] = [
  { value: 'sqlite', label: 'SQLite', description: 'Recommended default', detail: 'Zero-setup file database; ships EF migrations. Great for dev and small production.' },
  { value: 'postgres', label: 'PostgreSQL', description: 'Recommended for production', detail: 'Ships a docker-compose.yml for local dev.' },
  { value: 'sqlserver', label: 'SQL Server', description: 'Enterprise', detail: 'Ships a docker-compose.yml for local dev.' },
];

export const THEMES: readonly { value: string; label: string; description: string }[] = [
  { value: '', label: 'Default', description: 'The built-in NetForge theme' },
  { value: 'zinc', label: 'Zinc', description: 'Neutral, understated' },
  { value: 'ocean', label: 'Ocean', description: 'Cool blues' },
  { value: 'forest', label: 'Forest', description: 'Calm greens' },
  { value: 'sunset', label: 'Sunset', description: 'Warm oranges' },
];

/** The Pro subsystems — drives the showcase grid (icon is a VS Code codicon id). */
export interface ProFeature {
  readonly icon: string;
  readonly title: string;
  readonly blurb: string;
}

export const PRO_FEATURES: readonly ProFeature[] = [
  { icon: 'organization', title: 'Multi-tenancy', blurb: 'Tenants, members, invitations, per-tenant branding & roles.' },
  { icon: 'history', title: 'Audit trail', blurb: 'EF change-tracking interceptor, admin log, per-entity timeline.' },
  { icon: 'dashboard', title: 'Widget dashboard', blurb: 'Drag/resize grid, saved per-user layouts, charts.' },
  { icon: 'search', title: 'Global ⌘K search', blurb: 'Command palette with provider fan-out across your data.' },
  { icon: 'bell', title: 'Notifications & real-time', blurb: 'In-app SignalR bell, retention, email delivery.' },
  { icon: 'plug', title: 'Outgoing webhooks', blurb: 'HMAC-signed delivery, retries, subscriptions admin UI.' },
  { icon: 'shield', title: '2FA · OAuth · sessions', blurb: 'Advanced auth, account linking, per-device sessions, bearer mode.' },
  { icon: 'cloud-upload', title: 'File uploads', blurb: 'Avatars, blob storage, Magick.NET image processing.' },
  { icon: 'table', title: 'Export & import', blurb: 'CSV / Excel / PDF export plus CSV / XLSX import.' },
  { icon: 'server-process', title: 'Background jobs', blurb: 'Hangfire job server, recurring jobs, dashboard.' },
  { icon: 'rocket', title: 'PWA · tour · changelog', blurb: 'Installable app shell, onboarding tour, in-app what’s-new.' },
  { icon: 'package', title: 'Sales demo domain', blurb: 'A complete vertical — catalog, orders, invoices, import/export.' },
] as const;

/** Screenshots bundled under media/screenshots and shown in the Pro showcase + home view. */
export const SHOWCASE_SHOTS: readonly { file: string; caption: string }[] = [
  { file: 'dashboard-light.png', caption: 'Widget dashboard — drag, resize, save layouts' },
  { file: 'dashboard-dark.png', caption: 'First-class dark mode on every screen' },
  { file: 'command-palette.png', caption: 'Global ⌘K search across your data' },
  { file: 'products-desktop.png', caption: 'DataGrid — filter, sort, page, export' },
  { file: 'settings.png', caption: 'Registry-driven settings & theming' },
] as const;
