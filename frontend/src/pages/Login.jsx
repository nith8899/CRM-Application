import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../state';
import { Alert } from '../components/ui';
import { Icon } from '../components/icons';

const POINTS = [['shield', 'Role-based access', 'Scope, field-level security and state locks enforced on the server.'], ['approve', 'Governed approvals', 'Margin, deal registration, claims and targets routed by rule.'], ['history', 'Complete audit trail', 'Every change recorded in an append-only log.']];

const DEMO = [['admin', 'Administrator'], ['sd', 'Sales Director'], ['cm.kh', 'Country Mgr'], ['sm.kh', 'Sales Manager'], ['se1', 'Sales Exec'], ['pse1', 'Presales'], ['sop1', 'Sales Ops'], ['fin1', 'Finance'], ['finv1', 'Fin. Verifier'], ['pay1', 'Payments'], ['cpm1', 'Channel Mgr'], ['mkt1', 'Marketing'], ['aud1', 'Auditor'], ['ext1', 'Partner (ext)']];

export default function Login() {
  const { login } = useAuth(); const nav = useNavigate();
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(null); try { await login(u, p); nav('/'); } catch (ex) { setErr(ex.message); } finally { setBusy(false); } };
  return (
    <div className="login">
      <aside className="login-side" aria-hidden>
        <div className="brand"><span className="logo"><svg width="18" height="18" viewBox="0 0 32 32"><path d="M7 23V9l9 9 9-9v14" stroke="currentColor" strokeWidth="3.2" fill="none" strokeLinejoin="round" strokeLinecap="round" /></svg></span><span>Enterprise CRM<small>Sales & operations</small></span></div>
        <div className="login-pitch">
          <h2>One place for pipeline, quotations, approvals and partners.</h2>
          <ul>{POINTS.map(([i, t, d]) => <li key={t}><span className="pt-ico"><Icon name={i} size={18} /></span><div><b>{t}</b><div>{d}</div></div></li>)}</ul>
        </div>
        <div className="login-foot">Multi-country · Multi-currency · Audited</div>
      </aside>
      <main className="login-main">
        <form className="box stack" onSubmit={submit}>
          <div><h1>Sign in</h1><div className="muted">Use your CRM account to continue.</div></div>
          {err && <Alert kind="bad">{err}</Alert>}
          <label className="f">Login or email<input type="text" autoFocus autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} required /></label>
          <label className="f">Password<input type="password" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} required /></label>
          <button className="btn primary lg" disabled={busy}>{busy ? <><span className="spin" aria-hidden />Signing in…</> : 'Sign in'}</button>
          <div className="demo">
            <div className="muted small">Demo environment — choose a role to fill the form (password <b>Crm@Demo2026</b>):</div>
            <div className="demo-users">{DEMO.map(([l, n]) => <button type="button" key={l} className={u === l ? 'on' : ''} onClick={() => { setU(l); setP('Crm@Demo2026'); }} title={l}>{n}</button>)}</div>
          </div>
        </form>
      </main>
    </div>
  );
}
