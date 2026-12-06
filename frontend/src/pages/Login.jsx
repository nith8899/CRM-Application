import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../state';
import { Alert } from '../components/ui';
import { Icon } from '../components/icons';

const DEMO = [['admin', 'Administrator'], ['sd', 'Sales Director'], ['cm.kh', 'Country Mgr'], ['sm.kh', 'Sales Manager'], ['se1', 'Sales Exec'], ['pse1', 'Presales'], ['sop1', 'Sales Ops'], ['fin1', 'Finance'], ['finv1', 'Fin. Verifier'], ['pay1', 'Payments'], ['cpm1', 'Channel Mgr'], ['mkt1', 'Marketing'], ['aud1', 'Auditor'], ['ext1', 'Partner (ext)']];
const STAGES = [['Lead', 'done'], ['Opportunity', 'done'], ['Quotation', 'now'], ['Won', '']];

// Decorative product glimpse for the brand panel (hidden from assistive tech).
function Glimpse() {
  const pts = [[0, 62], [40, 54], [80, 58], [120, 40], [160, 44], [200, 26], [240, 18]];
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
  return (
    <div className="glimpse" aria-hidden>
      <div className="g-card g-chart">
        <div className="g-head"><Icon name="trend" size={16} />Pipeline</div>
        <svg viewBox="0 0 240 84" preserveAspectRatio="none">
          <defs><linearGradient id="g-fill" x1="0" x2="0" y1="0" y2="1"><stop className="g-stop" offset="0" stopOpacity=".45" /><stop className="g-stop" offset="1" stopOpacity="0" /></linearGradient></defs>
          <path d={`${line} L240 84 L0 84 Z`} fill="url(#g-fill)" />
          <path className="g-line" d={line} fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <circle className="g-dot" cx="236" cy="19" r="4" />
        </svg>
      </div>
      <div className="g-card g-stages">
        <ol>{STAGES.map(([s, c]) => <li key={s} className={c}><span className="g-mark">{c === 'done' && <Icon name="check" size={12} />}</span>{s}</li>)}</ol>
      </div>
      <div className="g-card g-quote"><span className="g-ic"><Icon name="file" size={16} /></span><span className="g-lines"><i /><i /></span><span className="g-pill">Approved</span></div>
      <span className="g-chip c1" /><span className="g-chip c2" />
    </div>
  );
}

export default function Login() {
  const { login } = useAuth(); const nav = useNavigate();
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [show, setShow] = useState(false);
  const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(null); try { await login(u, p); nav('/'); } catch (ex) { setErr(ex.message); } finally { setBusy(false); } };
  return (
    <div className="login">
      <section className="hero" aria-label="About Enterprise CRM">
        <div className="brand"><span className="logo">C</span><span className="brand-text"><b>Enterprise CRM</b><small>Demo environment</small></span></div>
        <Glimpse />
        <div className="hero-copy">
          <p className="hero-title">Every deal, quote and approval in one place.</p>
          <p>Pipeline, quotations, claims and approvals for the sales, presales and finance teams across Cambodia and Vietnam.</p>
        </div>
      </section>
      <main className="side">
        <form className="box" onSubmit={submit}>
          <div className="box-head"><h1>Welcome back</h1><p>Sign in with your company login or email.</p></div>
          {err && <Alert kind="bad">{err}</Alert>}
          <label className="f">Login or email<input type="text" autoFocus autoComplete="username" placeholder="e.g. jdoe or jdoe@company.com" value={u} onChange={(e) => setU(e.target.value)} required /></label>
          <label className="f">Password
            <span className="pw">
              <input type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={p} onChange={(e) => setP(e.target.value)} required />
              <button type="button" className="pw-toggle" aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} onClick={() => setShow(!show)}><Icon name={show ? 'eyeOff' : 'eye'} size={16} /></button>
            </span>
          </label>
          <button className="btn primary" disabled={busy}>{busy ? <><span className="spin" aria-hidden />Signing in…</> : 'Sign in'}</button>
          <div className="demo">
            <div className="demo-rule"><span>Demo accounts</span></div>
            <p className="demo-note">Pick a role to fill in its login. The password is <b>Crm@Demo2026</b>.</p>
            <div className="demo-users">{DEMO.map(([l, n]) => <button type="button" key={l} className={u === l ? 'on' : ''} aria-pressed={u === l} aria-label={`Use the ${n} demo login (${l})`} onClick={() => { setU(l); setP('Crm@Demo2026'); }}>{n}</button>)}</div>
          </div>
        </form>
      </main>
    </div>
  );
}
