# Reference UI: crm-admin-portal-web.vercel.app

This is the agreed **target look and feel** for the CRM frontend. It's the same product (same demo users, password
`Crm@Demo2026`, same data model and stage model S01–S11), redesigned. Future UI work in `frontend/` should converge on
it. I reviewed it on 2026-12-06 in a real browser at 1440 px and 390 px.

- Screenshots: `*.png` in this folder.
- Full token set: [`tokens.css`](tokens.css), with light `:root` and `[data-theme="dark"]` captured from the live stylesheet.

## Design system

| Area | Reference |
|---|---|
| **Font** | `Inter Variable`, Inter, **Noto Sans Khmer** (Khmer script support), system UI. Body **13.5 / 20px**. |
| **Type scale** | caption 11.5/16 · meta 12.5/18 · body 13.5/20 · card title 15/22 · page title **24/32** · KPI 26/32 · display 28/36 |
| **Spacing** | 2 · 4 · 6 · 8 · 12 · 16 · 20 · 24 · 32 · 40 (`--sp-1…10`) |
| **Radius** | 4 · 8 · 12 · 16 · pill |
| **Controls** | heights 28 / 34 / 40px. Table rows 46px (compact 32). Header 56px. Nav 256px wide with 34px items. |
| **Shadows** | very soft: `0 1px 2px #1018280a, 0 1px 3px #10182808` for cards. Larger 4/16/64 levels for popovers, drawers and dialogs. |
| **Motion** | 100 / 200 / 300ms. Standard ease `cubic-bezier(.33,0,.67,1)`, decelerate `cubic-bezier(.1,.9,.2,1)`. |
| **Brand** | primary **blue-70 `#2563eb`** (hover `#1d4ed8`, pressed `#1e40af`). Accent **teal-70 `#0f766e`**. |
| **Neutrals** | "paper" scale: canvas `#f4f5f7`, surface `#fff`, subtle `#f0f2f5`, border `#e6e8ec`, text `#14213a`, secondary `#4a5564`. |
| **Status** | good `#0e6b0e`/`#dff6dd` · warn `#8a4b00`/`#fff1e0` · bad `#a4262c`/`#fde7e9` · info `#1d4ed8`/`#eff6ff` |
| **Charts** | `--viz-1…8`: blue `#2f6db5`, gold `#b8860b`, teal `#1e9a8a`, violet `#8b5cb8`, red `#c4314b`, … plus grid, axis and track tokens. |
| **Dark theme** | `[data-theme="dark"]`, "ink" scale (`#0a1420` app, `#111e2d` surface). The focus ring switches to teal. |
| **Tokens** | three layers: primitives (`--blue-*`, `--paper-*`, `--ink-*`) → semantic (`--bg-*`, `--text-*`, `--border-*`, `--action-*`, `--status-*`) → shell and viz (`--shell-nav-*`, `--viz-*`, `--hero-*`). |

## Layout and shell

- The **app frame** is a light-grey canvas. The content sits in a white rounded panel (radius about 16px, 12px inset) next to the sidebar.
- **Sidebar** (light, `--shell-nav-bg` paper-1):
  - The brand block at the top has a "C" logo, "Enterprise CRM" and "Demo environment", plus a collapse toggle.
  - The **HOME** and **SALES** groups are expanded. HOME holds Dashboard, My work, Approvals and Calendar. SALES holds Leads, Accounts, Contacts, Opportunities, Quotations and Forecast.
  - The other groups are **collapsible** with a chevron: Channel · Presales & catalog · Delivery & renewals · Marketing · Activity · Finance · Insights.
  - "Admin & settings" and "My settings" are pinned to the bottom.
  - The **active item** is a solid **teal pill** with white text and icon. Each item has an outline icon.
- **Header** (in the content panel):
  - **Breadcrumb** on the left, for example `Sales › Opportunities`.
  - On the right: global search ("Search deals, accounts, people…") with a **⌘K** hint, a primary **"+ Create ▾"** quick-create menu, a bell, and a user chip (avatar with an online dot, name, role, chevron).
- **Page head**: 24px title with a count pill (`Opportunities 19`) and a muted subtitle line. Actions sit on the right, for example a **List/Board** segmented toggle and the primary "+ New opportunity" button.

## Key screens

- **Login** (`login.png`): split screen.
  - The left panel is a deep-blue gradient with floating glass cards (Pipeline sparkline, a Lead→Opportunity→Quotation→Won checklist, an "Approved" chip) and the headline "Every deal, quote and approval in one place."
  - The right side says "Welcome back", with placeholders like "e.g. jdoe or jdoe@company.com", a **show-password eye**, a full-width 40px Sign in button, and a "Demo accounts" divider with role pills.
- **Dashboard** (`dashboard.png`):
  - Greeting with the time of day ("Good afternoon, System"), the role, and "Updated 03:09 PM", with a Refresh button.
  - A **hero KPI** (solid blue Open pipeline card with a mini bar sparkline and the line "Weighted 1.3M · 46% likely · View pipeline ›").
  - Three KPI cards (Won this quarter with sparkline, Win rate with ring gauge, Commit 2026-Q4), each with a **footer link row** (Closed deals ›, Win / loss report ›, Forecast ›).
  - **Sales performance**: a combo chart (won bars on the left scale, new-pipeline line on the right scale), a 6/12-month segmented control, and summary numbers above it.
  - Right rail:
    - "Needs your attention": accordion rows with counts for Stalled opportunities, Renewals due in 90 days and Deal registrations expiring.
    - "Latest updates" with Today / Yesterday / This week tabs and a search box.
    - My tasks.
  - Below: Latest quotations.
- **List pages** (`opportunities-list.png`):
  - A toolbar with search, **Filter** and **Mine only** on the first row and status chips on the second. A "Data ▾" menu holds export and import.
  - **Row checkboxes** for bulk actions.
  - **Sortable headers** in sentence case with ⇅ icons, not uppercase.
  - Number column in plain text. Name in **bold** and truncated with an ellipsis. Status as a dot badge (`• Open`).
  - **Amount with an inline progress bar** showing probability. Single-line rows, no wrapping.
- **Pipeline board** (`pipeline-board.png`): it shares the "Opportunities" title with a List/Board toggle. Columns show the stage, count and sum. Cards show name, account, amount, date, owner and % (a "stalled" warning chip where it applies).
- **Record page** (`opportunity-detail.png`, `opportunity-risk.png`):
  - Breadcrumb with the record number. Title plus a status dot badge, and a meta line "Opportunity · OPP-… · Owner X".
  - Actions are **Edit · + New quotation · More ▾**, with destructive actions moved into More.
  - A stage stepper with % over the stage name. Completed stages are light blue, the current one is solid blue, and future ones are grey.
  - A **5-cell summary strip**: Amount · Probability · Weighted · Forecast badge · Close date.
  - The next-step primary button ("→ Move to Verbal Commitment"), then "Move to <previous>", then "More ▾".
  - A **risk banner**: an amber alert, "Risk indicators: No decision maker identified".
  - Tabs with counts and an overflow "More (9) ▾". Then a "Details" section card with sentence-case labels in a 3-column grid.
- **Empty states** (`approvals-empty.png`): a centred icon, a bold title ("Nothing is waiting for you") and one helpful sentence.
- **Mobile** (`mobile-dashboard.png`): a hamburger, a search icon, "+ Create", bell and avatar. The KPI cards stack full width, and the hero card is kept.

## Review: strengths and issues found

**Strengths:** a coherent three-layer token system; a calm, professional palette (blue for actions, teal for navigation and accent); a strong information hierarchy (hero KPI, attention list); tables that never wrap and show visual cues (probability bars, dot badges); progressive disclosure (More menus, collapsible nav, tab overflow); quick-create plus ⌘K; Khmer font support; and responsive layout down to 390px.

**Issues to fix when we port it:**
1. **Dark mode doesn't follow the OS setting.** Dark tokens exist under `[data-theme="dark"]`, but with `prefers-color-scheme: dark` the app still renders light. It needs a theme toggle or an OS-preference default.
2. The opportunities table scrolls sideways at 1440px: the Type column is cut off with no visible scroll affordance. Pin the name column, or let users hide columns.
3. Truncated opportunity names ("Renewal: Cisco DNA subscription - …") need a tooltip or `title` attribute.
4. The KPI hint "Nothing won last quarter" wraps under the sparkline. Give it a fixed width or a single line.
5. Two greens compete in the dashboard chart: the Oct bar is blue and the Nov bar is teal for the same "Won" series. It reads as two series. Use one colour per series.
6. The sidebar active colour (teal) differs from the primary action colour (blue). That's intentional, but check the 3:1 non-text contrast of the teal pill's focus state.
7. The stage stepper has 11 equal cells that crowd on laptops. Collapse finished stages into a "✓ 5 done" chip below 1280px.

## Mapping to this codebase (porting checklist)

- Replace the `:root` tokens in `frontend/src/styles.css` with the layered tokens from `tokens.css`. Keep the existing class names and remap them to the semantic tokens.
- Shell (`components/Layout.jsx`):
  - Light sidebar with collapsible groups, a teal active pill, and Admin and My settings pinned to the bottom.
  - Content panel inset with a breadcrumb.
  - A Create menu and ⌘K search.
- Dashboard (`pages/Dashboard.jsx`):
  - A hero KPI card plus KPI cards with footer links.
  - A combo chart.
  - The "Needs your attention" rail, using data already available: stalled opportunities, renewals and expiring deal registrations.
- Lists (`components/entity.jsx`):
  - Row selection.
  - Sentence-case sortable headers.
  - Bold name column with ellipsis.
  - Dot badges.
  - Amount and probability bar.
  - Filter button and Data menu.
- Record page (`pages/EntityPages.jsx`):
  - A summary strip, the risk banner, and a More menu for secondary or destructive actions.
  - Tab overflow and a Details section card.
- Login: the eye toggle, placeholders, and the illustrated left panel.
