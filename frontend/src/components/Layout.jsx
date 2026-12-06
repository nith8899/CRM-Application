import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../state';
import { initials, fmtDateTime } from '../util';
import { CrumbCtx, Empty, MenuButton, usePopover, useDebounced } from './ui';
import { Icon } from './icons';
import { FormModal } from './entity';

const COST_ROLES = ['ROL-ADM', 'ROL-FIN', 'ROL-SOP', 'ROL-PRC', 'ROL-CM', 'ROL-SD', 'ROL-SM', 'ROL-AUD', 'ROL-ROE'];

// Work navigation (reference layout: Home and Sales open, the rest collapsible).
const NAV = [
  { group: 'Home', items: [{ to: '/', label: 'Dashboard', icon: 'home', mod: 'M01', end: true }, { to: '/my-work', label: 'My work', icon: 'list', mod: 'M30' }, { to: '/approvals', label: 'Approvals', icon: 'approve', mod: 'M15', badge: true }, { to: '/calendar', label: 'Calendar', icon: 'calendar', mod: 'M31' }] },
  { group: 'Sales', items: [{ to: '/leads', label: 'Leads', icon: 'magnet', mod: 'M02' }, { to: '/accounts', label: 'Accounts', icon: 'building', mod: 'M03' }, { to: '/contacts', label: 'Contacts', icon: 'contact', mod: 'M04' }, { to: '/opportunities', label: 'Opportunities', icon: 'handshake', mod: 'M08', also: ['/pipeline'] }, { to: '/quotations', label: 'Quotations', icon: 'file', mod: 'M13' }, { to: '/forecast', label: 'Forecast', icon: 'trend', mod: 'M18' }] },
  { group: 'Channel', items: [{ to: '/partners', label: 'Partners', icon: 'handshake', mod: 'M05' }, { to: '/deal_registrations', label: 'Deal registrations', icon: 'shield', mod: 'M09' }, { to: '/vendors', label: 'Vendors', icon: 'factory', mod: 'M06' }] },
  { group: 'Presales & catalog', items: [{ to: '/tech_requirements', label: 'Requirements', icon: 'clipboard', mod: 'M12' }, { to: '/solution_configs', label: 'Solutions & BOM', icon: 'layers', mod: 'M12' }, { to: '/products', label: 'Products', icon: 'box', mod: 'M07' }, { to: '/price_records', label: 'Price lists', icon: 'tag', mod: 'M14' }, { to: '/cost_records', label: 'Vendor costs', icon: 'coins', mod: 'M14', needs: 'cost' }] },
  { group: 'Delivery & renewals', items: [{ to: '/projects', label: 'Projects', icon: 'folder', mod: 'M16' }, { to: '/contracts', label: 'Contracts & renewals', icon: 'refresh', mod: 'M19', also: ['/renewals'] }] },
  { group: 'Marketing', items: [{ to: '/campaigns', label: 'Campaigns', icon: 'megaphone', mod: 'M02' }, { to: '/events', label: 'Events', icon: 'ticket', mod: 'M34' }] },
  { group: 'Activity', items: [{ to: '/tasks', label: 'Tasks', icon: 'check', mod: 'M30' }, { to: '/activities', label: 'Activities', icon: 'activity', mod: 'M10' }, { to: '/meetings', label: 'Meetings', icon: 'users', mod: 'M11' }, { to: '/activity_reports', label: 'Activity reports', icon: 'report', mod: 'M29' }] },
  { group: 'Finance', items: [{ to: '/claims', label: 'Claims', icon: 'receipt', mod: 'M35' }, { to: '/payments', label: 'Reimbursements', icon: 'wallet', mod: 'M35', roles: ['ROL-PAY', 'ROL-FIN', 'ROL-ADM', 'ROL-FINV'] }, { to: '/sales_targets', label: 'Targets', icon: 'target', mod: 'M17' }, { to: '/commission', label: 'Commission', icon: 'percent', mod: 'M17' }] },
  { group: 'Insights', items: [{ to: '/reports', label: 'Reports', icon: 'report', mod: 'M22' }, { to: '/analytics', label: 'Activity analytics', icon: 'pie', mod: 'M29' }, { to: '/org-chart', label: 'Org chart', icon: 'network', mod: 'M33' }] },
];
// Admin & settings get their own navigation with a way back to work.
const ADMIN_NAV = [
  { group: 'Overview', items: [{ to: '/admin', label: 'Admin overview', icon: 'dashboard', mod: 'M24', roles: ['ROL-ADM'], end: true }] },
  { group: 'People & access', items: [{ to: '/users', label: 'Users', icon: 'users', mod: 'M24' }, { to: '/admin/permissions', label: 'Roles & permissions', icon: 'key', mod: 'M24', roles: ['ROL-ADM', 'ROL-AUD'] }, { to: '/org', label: 'Organisation', icon: 'network', mod: 'M24' }] },
  { group: 'Data', items: [{ to: '/picklists', label: 'Picklists', icon: 'list', mod: 'M24' }, { to: '/stage_definitions', label: 'Pipeline stages', icon: 'kanban', mod: 'M24' }, { to: '/exchange_rates', label: 'FX & tax', icon: 'globe', mod: 'M24', also: ['/tax_rates'] }, { to: '/import_jobs', label: 'Import history', icon: 'upload', mod: 'M23' }, { to: '/admin/data-quality', label: 'Data quality', icon: 'sparkle', mod: 'M24' }] },
  { group: 'Automation', items: [{ to: '/approval_processes', label: 'Workflows', icon: 'flow', mod: 'M15', roles: ['ROL-ADM', 'ROL-WFA'] }, { to: '/integrations', label: 'Integrations', icon: 'plug', mod: 'M25' }] },
  { group: 'Security', items: [{ to: '/admin/audit', label: 'Audit log', icon: 'history', mod: 'M26' }] },
  { group: 'System', items: [{ to: '/settings/app', label: 'Configuration', icon: 'sliders', mod: 'M32' }] },
];
const ADMIN_PATHS = ADMIN_NAV.flatMap((g) => g.items.flatMap((i) => [i.to, ...(i.also || [])])).concat(['/integrations/logs', '/org_units', '/teams', '/branches', '/business_units']);
const isAdminPath = (p) => p !== '/' && ADMIN_PATHS.some((a) => p === a || p.startsWith(`${a}/`));
const matches = (item, path) => [item.to, ...(item.also || [])].some((t) => (t === '/' ? path === '/' : path === t || path.startsWith(`${t}/`)));

const CREATE = [
  { entity: 'leads', label: 'Lead', icon: 'magnet', mod: 'M02' }, { entity: 'accounts', label: 'Account', icon: 'building', mod: 'M03' }, { entity: 'contacts', label: 'Contact', icon: 'contact', mod: 'M04' },
  { entity: 'opportunities', label: 'Opportunity', icon: 'handshake', mod: 'M08' }, '-', { entity: 'tasks', label: 'Task', icon: 'check', mod: 'M30' }, { entity: 'activities', label: 'Activity', icon: 'activity', mod: 'M10' },
  { entity: 'meetings', label: 'Meeting', icon: 'users', mod: 'M11' }, { entity: 'claims', label: 'Expense claim', icon: 'receipt', mod: 'M35' },
];

const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } } };

function GlobalSearch() {
  const [q, setQ] = useState(''); const dq = useDebounced(q, 250); const [res, setRes] = useState([]); const [open, setOpen] = useState(false); const [phone, setPhone] = useState(false);
  const box = useRef(null); const input = useRef(null); const nav = useNavigate();
  useEffect(() => { if (dq.length < 2) { setRes([]); return; } api.get(`/search?q=${encodeURIComponent(dq)}`).then(setRes).catch(() => setRes([])); }, [dq]);
  useEffect(() => {
    const h = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPhone(true); input.current?.focus(); input.current?.select(); } };
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, []);
  const go = (r) => { setOpen(false); setQ(''); setPhone(false); nav(`/${r.entity}/${r.id}`); };
  return (
    <div className={`search header-search${phone ? ' phone-open' : ''}`} role="search" ref={box}>
      <button type="button" className="iconbtn search-toggle" aria-label="Search" aria-expanded={phone} onClick={() => { setPhone(true); setTimeout(() => input.current?.focus(), 0); }}><Icon name="search" /></button>
      <div className="search-box">
        <Icon name="search" size={16} className="ico" />
        <input ref={input} type="search" placeholder="Search deals, accounts, people…" aria-label="Search the CRM (Command K)" value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (e.key === 'Escape') { setOpen(false); setPhone(false); e.target.blur(); } if (e.key === 'Enter' && res[0]) go(res[0]); }} />
        <kbd>⌘K</kbd>
        <button type="button" className="iconbtn ghost search-close" aria-label="Close search" onClick={() => { setPhone(false); setOpen(false); }}><Icon name="x" size={16} /></button>
      </div>
      {open && q.length >= 2 && (
        <div className="search-results">
          {res.length === 0 && <Empty small icon="search">No matches for “{q}”</Empty>}
          {res.map((r) => <a key={`${r.entity}${r.id}`} href={`/${r.entity}/${r.id}`} onClick={(e) => { e.preventDefault(); go(r); }}><span className="badge plain">{r.type}</span><span className="grow">{r.label}</span><span className="muted small">{r.number || ''}</span></a>)}
        </div>
      )}
    </div>
  );
}

function Bell() {
  const { open, setOpen, ref } = usePopover(); const [d, setD] = useState({ rows: [], unread: 0 }); const nav = useNavigate();
  const load = () => api.get('/notifications').then(setD).catch(() => {});
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, []);
  const go = async (n) => { await api.post('/notifications/read', { ids: [n.id] }); setOpen(false); load(); if (n.entity && n.record_id) nav(n.entity === 'approval_requests' ? `/approvals/${n.record_id}` : `/${n.entity}/${n.record_id}`); };
  return (
    <div className="menu-wrap" ref={ref}>
      <button className="iconbtn" aria-label={`Notifications, ${d.unread} unread`} aria-expanded={open} onClick={() => { setOpen(!open); load(); }}><Icon name="bell" />{d.unread > 0 && <span className="dot">{d.unread > 99 ? '99+' : d.unread}</span>}</button>
      {open && (
        <div className="menu notif-menu" role="menu">
          <div className="row spread menu-head"><b>Notifications</b>{d.unread > 0 && <button className="btn sm ghost" onClick={async () => { await api.post('/notifications/read', { all: true }); load(); }}>Mark all read</button>}</div>
          <hr />
          {d.rows.length === 0 && <Empty small icon="bell">You're all caught up.</Empty>}
          {d.rows.slice(0, 25).map((n) => <button key={n.id} className="menu-item" role="menuitem" onClick={() => go(n)} style={{ alignItems: 'flex-start', opacity: n.read_at ? 0.65 : 1 }}><span className={`ndot${n.read_at ? '' : ' on'}`} /><span className="grow"><span style={{ fontWeight: n.read_at ? 400 : 600, display: 'block' }}>{n.title}</span>{n.body && <span className="muted small" style={{ display: 'block' }}>{n.body}</span>}<span className="muted small">{fmtDateTime(n.created_at)}</span></span></button>)}
        </div>
      )}
    </div>
  );
}

function ThemeSeg() {
  const { me, refresh } = useAuth(); const cur = (me.settings && me.settings.theme) || '';
  const set = async (t) => { if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; try { await api.put('/me/settings', { theme: t }); await refresh(); } catch { /* keep the local choice */ } };
  return (
    <div className="menu-theme"><span>Theme</span>
      <div className="seg" role="group" aria-label="Theme">{[['', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => <button key={l} type="button" aria-pressed={cur === v} onClick={() => set(v)}>{l}</button>)}</div>
    </div>
  );
}

function Account() {
  const { me, logout, hasRole } = useAuth(); const { open, setOpen, ref } = usePopover(); const nav = useNavigate();
  const role = me.job_title || (me.roles || []).filter((r) => r !== 'ROL-EMP' && r !== 'ROL-DM')[0] || '';
  return (
    <div className="account" ref={ref}>
      <button className="account-btn" aria-label={`Account menu for ${me.name}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="avatar">{initials(me.name)}<i className="presence" /></span>
        <span className="who hide-sm"><b>{me.name}</b><small>{role}</small></span>
        <Icon name="chevronDown" size={16} className="hide-sm" />
      </button>
      {open && (
        <div className="menu account-menu" role="menu">
          <div className="menu-head"><b>{me.name}</b><div className="muted small">{me.email || role}</div><div className="muted small">{me.roles.filter((r) => r !== 'ROL-EMP' && r !== 'ROL-DM').join(' · ')}</div></div>
          <hr />
          <Link to="/settings/me" role="menuitem" onClick={() => setOpen(false)}><Icon name="settings" size={16} />My settings</Link>
          <Link to="/settings/me#delegation" role="menuitem" onClick={() => setOpen(false)}><Icon name="approve" size={16} />Approval delegation</Link>
          {hasRole('ROL-ADM') && <Link to="/admin" role="menuitem" onClick={() => setOpen(false)}><Icon name="sliders" size={16} />Admin & settings</Link>}
          <hr /><ThemeSeg /><hr />
          <button role="menuitem" onClick={async () => { await logout(); nav('/login'); }}><Icon name="logout" size={16} />Sign out</button>
        </div>
      )}
    </div>
  );
}

function NavSection({ g, items, path, pending, collapsedNav }) {
  const key = `crm.nav.${g.group}`; const hasActive = items.some((i) => matches(i, path));
  const [open, setOpen] = useState(() => store.get(key, ['Home', 'Sales', 'Overview', 'People & access', 'Data', 'Automation', 'Security', 'System'].includes(g.group)));
  const shown = open || hasActive || collapsedNav;
  return (
    <div className="nav-sec">
      <button type="button" className="nav-group" aria-expanded={shown} onClick={() => { setOpen(!shown); store.set(key, !shown); }}>{g.group}<Icon name="chevronDown" size={14} /></button>
      <div hidden={!shown}>
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} title={collapsedNav ? i.label : undefined} className={() => `nav-link${matches(i, path) ? ' active' : ''}`} aria-current={matches(i, path) ? 'page' : undefined}>
            <Icon name={i.icon} size={18} /><span className="nav-label">{i.label}</span>{i.badge && pending > 0 && <span className="count">{pending}</span>}
          </NavLink>
        ))}
      </div>
    </div>
  );
}

export default function Layout() {
  const { me, can, hasRole } = useAuth(); const loc = useLocation(); const nav = useNavigate();
  const [open, setOpen] = useState(false); const [pending, setPending] = useState(0); const [create, setCreate] = useState(null);
  const [collapsed, setCollapsed] = useState(() => store.get('crm.nav.collapsed', false));
  const [crumb, setCrumbState] = useState(null); const setCrumb = useCallback((v) => setCrumbState(v), []);
  const path = loc.pathname; const admin = isAdminPath(path);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { if (!can('M15', 'V')) return undefined; const f = () => api.get('/approvals/count').then((r) => setPending(r.pending)).catch(() => {}); f(); const t = setInterval(f, 60000); return () => clearInterval(t); }, [can, path]);
  const theme = (me.settings && me.settings.theme) || '';
  useEffect(() => { if (theme === 'dark' || theme === 'light') document.documentElement.dataset.theme = theme; else delete document.documentElement.dataset.theme; }, [theme]);

  const visible = (i) => can(i.mod, 'V') && (!i.roles || hasRole(...i.roles)) && !(i.needs === 'cost' && !hasRole(...COST_ROLES));
  const groups = (admin ? ADMIN_NAV : NAV).map((g) => ({ g, items: g.items.filter(visible) })).filter((x) => x.items.length);
  const adminEntry = [...ADMIN_NAV.flatMap((g) => g.items)].find(visible);

  // Breadcrumb: group › page (› record)
  const crumbs = useMemo(() => {
    for (const g of [...NAV, ...ADMIN_NAV]) for (const i of g.items) {
      if (!matches(i, path)) continue;
      const exact = [i.to, ...(i.also || [])].includes(path);
      if (path === '/pipeline') return [{ label: 'Sales' }, { label: 'Opportunities', to: '/opportunities' }, { label: 'Board' }];
      return exact ? [{ label: g.group, to: g.items[0].to !== i.to ? g.items[0].to : undefined }, { label: i.label }] : [{ label: i.label, to: i.to }, { label: crumb || `#${path.split('/').pop()}` }];
    }
    if (path.startsWith('/settings/me')) return [{ label: 'Home', to: '/' }, { label: 'My settings' }];
    const seg = path.split('/').filter(Boolean);
    return seg.length > 1 ? [{ label: seg[0].replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), to: `/${seg[0]}` }, { label: crumb || `#${seg[1]}` }] : [{ label: (seg[0] || 'Home').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()) }];
  }, [path, crumb]);

  const createItems = CREATE.map((c) => (c === '-' ? c : can(c.mod, 'C') ? { label: c.label, icon: c.icon, onClick: () => setCreate(c) } : null)).filter(Boolean).filter((c, i, a) => c !== '-' || (i > 0 && i < a.length - 1));

  return (
    <CrumbCtx.Provider value={setCrumb}>
      <div className={`app${collapsed ? ' nav-collapsed' : ''}`}>
        <a href="#main" className="skip-link">Skip to content</a>
        <aside className={`sidebar${open ? ' open' : ''}`}>
          <div className="brand-row">
            <Link to="/" className="brand" aria-label="Enterprise CRM home"><span className="logo">C</span><span className="brand-text"><b>Enterprise CRM</b><small>Demo environment</small></span></Link>
            <button className="iconbtn ghost collapse-btn" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={collapsed} onClick={() => { setCollapsed(!collapsed); store.set('crm.nav.collapsed', !collapsed); }}><Icon name="sidebar" size={18} /></button>
          </div>
          <nav className="nav-scroll" aria-label={admin ? 'Admin and settings' : 'Main navigation'}>
            {admin && <Link to="/" className="nav-back"><Icon name="arrowLeft" size={16} /><span className="nav-label">Back to work</span></Link>}
            {groups.map(({ g, items }) => <NavSection key={g.group} g={g} items={items} path={path} pending={pending} collapsedNav={collapsed} />)}
          </nav>
          <div className="sidebar-foot">
            {!admin && adminEntry && <NavLink to={adminEntry.to} className="nav-link" title={collapsed ? 'Admin & settings' : undefined}><Icon name="settings" size={18} /><span className="nav-label">Admin & settings</span></NavLink>}
            <NavLink to="/settings/me" className="nav-link" title={collapsed ? 'My settings' : undefined}><Icon name="contact" size={18} /><span className="nav-label">My settings</span></NavLink>
          </div>
        </aside>
        {open && <div className="scrim" onClick={() => setOpen(false)} aria-hidden />}
        <div className="main">
          <header className="panel-head">
            <button className="iconbtn menu-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="menu" /></button>
            <nav className="crumbs" aria-label="Breadcrumb"><ol>
              {crumbs.map((c, i) => <li key={i}>{i === crumbs.length - 1 ? <span aria-current="page">{c.label}</span> : c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}{i < crumbs.length - 1 && <Icon name="chevronRight" size={14} />}</li>)}
            </ol></nav>
            <div className="grow" />
            <GlobalSearch />
            {createItems.length > 0 && <div className="create-menu"><MenuButton className="btn primary sm" icon="plus" label="Create" items={createItems} /></div>}
            <Bell />
            <Account />
          </header>
          <main className="content" id="main">
            {me.must_change_password && <div className="alert warn" style={{ marginBottom: 16 }}><div className="alert-body"><b>Please change your temporary password.</b> <Link to="/settings/me">Open my settings</Link></div></div>}
            <Outlet />
          </main>
        </div>
        {create && <FormModal entity={create.entity} onClose={() => setCreate(null)} onSaved={(r) => { setCreate(null); nav(`/${create.entity}/${r.id}`); }} />}
      </div>
    </CrumbCtx.Provider>
  );
}
