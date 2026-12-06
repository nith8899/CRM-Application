import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { badgeClass } from '../util';
import { Icon } from './icons';

export const Badge = ({ v, children, plain }) => (v || children ? <span className={`badge ${badgeClass(v ?? children)}${plain ? ' plain' : ''}`}>{children ?? v}</span> : null);

// Loading placeholder: skeleton rows (or KPI cards) instead of a bare "Loading…" line.
export const Skeleton = ({ rows = 6, label = 'Loading…' }) => (
  <div className="skeleton-wrap rows" role="status"><span className="sr-only">{label}</span>
    {Array.from({ length: rows }, (_, i) => <div key={i} className="sk-row"><i className="sk" /><i className="sk" /><i className="sk" /><i className="sk" /></div>)}
  </div>
);
export const Spinner = ({ label = 'Loading…' }) => <div className="card card-b"><Skeleton label={label} /></div>;
export const Empty = ({ icon = 'inbox', title, children, small }) => (
  <div className={`empty${small ? ' small' : ''}`}><Icon name={icon} size={small ? 20 : 24} />{title && <b className="empty-title">{title}</b>}{children && <span>{children}</span>}</div>
);
export const Alert = ({ kind = 'info', icon, children }) => (
  <div className={`alert ${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>
    <Icon name={icon || (kind === 'good' ? 'check' : kind === 'info' ? 'info' : 'alert')} size={16} className="alert-ic" />
    <div className="alert-body">{children}</div>
  </div>
);

export function ErrorBox({ error }) {
  if (!error) return null;
  const d = error.data || {};
  return (
    <Alert kind="bad">
      <b>{error.message}</b>
      {Array.isArray(d.checklist) && <ul>{d.checklist.map((c, i) => <li key={i}>{c}</li>)}</ul>}
      {Array.isArray(d.errors) && <ul>{d.errors.map((c, i) => <li key={i}>{c.field ? `${c.field}: ` : ''}{c.message}</li>)}</ul>}
    </Alert>
  );
}

// Closes a popover on outside click / Escape.
export function usePopover() {
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const click = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const key = (e) => { if (e.key === 'Escape') { setOpen(false); ref.current?.querySelector('button')?.focus(); } };
    document.addEventListener('mousedown', click); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', click); document.removeEventListener('keydown', key); };
  }, [open]);
  return { open, setOpen, ref };
}

// Dropdown menu. items: [{ label, icon, onClick, href(Link via `as`), danger, disabled, hint } | '-' ]
export function MenuButton({ label, icon, items, className = 'btn', align = 'right', caret = true, ariaLabel, render }) {
  const { open, setOpen, ref } = usePopover();
  const list = items.filter(Boolean);
  if (!list.length) return null;
  return (
    <div className="menu-wrap" ref={ref}>
      <button type="button" className={className} aria-expanded={open} aria-haspopup="menu" aria-label={ariaLabel} onClick={() => setOpen(!open)}>
        {icon && <Icon name={icon} size={16} />}{label}{caret && <Icon name="chevronDown" size={16} />}
      </button>
      {open && (
        <div className={`menu dropdown ${align}`} role="menu">
          {list.map((it, i) => (it === '-' ? <hr key={i} /> : render ? render(it, () => setOpen(false), i) : (
            <button key={i} type="button" role="menuitem" className={it.danger ? 'danger' : ''} disabled={it.disabled} onClick={() => { setOpen(false); it.onClick(); }}>
              {it.icon && <Icon name={it.icon} size={16} />}<span className="grow">{it.label}{it.hint && <small>{it.hint}</small>}</span>
            </button>
          )))}
        </div>
      )}
    </div>
  );
}

export function Modal({ title, onClose, children, footer, size = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const onKey = (e) => { if (e.key === 'Escape') onClose && onClose(); };
    document.addEventListener('keydown', onKey);
    const first = ref.current && ref.current.querySelector('input:not([readonly]), select, textarea, button.primary');
    if (first) first.focus();
    return () => { document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && onClose) onClose(); }}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} ref={ref}>
        <div className="modal-h"><h2>{title}</h2><button className="iconbtn ghost" aria-label="Close" onClick={onClose}><Icon name="x" size={18} /></button></div>
        <div className="modal-b">{children}</div>
        {footer && <div className="modal-f">{footer}</div>}
      </div>
    </div>
  );
}

export function PageHead({ title, count, sub, children }) {
  return (
    <header className="page-head">
      <div className="page-head-main"><h1>{title}{count != null && <span className="title-count">{count}</span>}</h1>{sub && <div className="sub">{sub}</div>}</div>
      {children && <div className="row wrap page-actions">{children}</div>}
    </header>
  );
}

// Tabs with an overflow "More (n)" menu once there are more than `max` tabs.
export function Tabs({ tabs, value, onChange, max = 6 }) {
  let shown = tabs.slice(0, max); let rest = tabs.slice(max);
  const active = rest.find((t) => t.key === value);
  if (active) { shown = [...shown.slice(0, max - 1), active]; rest = tabs.filter((t) => !shown.includes(t)); }
  const label = (t) => <>{t.label}{t.count != null && <span className="n">{t.count}</span>}</>;
  return (
    <div className="tabs" role="tablist">
      {shown.map((t) => <button key={t.key} role="tab" aria-selected={value === t.key} className={`tab ${value === t.key ? 'on' : ''}`} onClick={() => onChange(t.key)}>{label(t)}</button>)}
      {rest.length > 0 && <MenuButton className="tab tab-more" label={`More (${rest.length})`} align="left" items={rest.map((t) => ({ label: t.count != null ? `${t.label} (${t.count})` : t.label, onClick: () => onChange(t.key) }))} />}
    </div>
  );
}

export function KV({ items }) {
  return <dl className="kv">{items.filter((i) => i).map((i) => <div key={i.k} className={i.full ? 'full' : ''}><dt className="k">{i.k}</dt><dd className="v">{i.v ?? '—'}</dd></div>)}</dl>;
}

// Titled cards use the reference "tray" look (tinted frame, white body); untitled cards are plain.
export function Card({ title, sub, icon, actions, children, pad = true, className = '' }) {
  if (!title && !actions) return <section className={`card ${className}`}><div className={pad ? 'card-b' : 'card-b flush'}>{children}</div></section>;
  return (
    <section className={`card tray ${className}`}>
      <div className="card-h">
        <div className="card-t">{icon && <Icon name={icon} size={16} />}<div><h3>{title}</h3>{sub && <div className="muted small">{sub}</div>}</div></div>
        <div className="row">{actions}</div>
      </div>
      <div className={pad ? 'card-b' : 'card-b flush'}>{children}</div>
    </section>
  );
}

export function Confirm({ title = 'Please confirm', message, onYes, onNo, yesLabel = 'Confirm', danger }) {
  return <Modal title={title} onClose={onNo} size="narrow" footer={<><button className="btn" onClick={onNo}>Cancel</button><button className={`btn ${danger ? 'danger solid' : 'primary'}`} onClick={onYes}>{yesLabel}</button></>}><p>{message}</p></Modal>;
}

export function useDebounced(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

// Pages can name the last breadcrumb (e.g. a record number) through this context.
export const CrumbCtx = createContext(() => {});
export function useCrumb(label) {
  const set = useContext(CrumbCtx);
  useEffect(() => { set(label || null); return () => set(null); }, [label, set]);
}
