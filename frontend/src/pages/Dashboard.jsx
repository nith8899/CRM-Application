import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import { useAsync, useAuth } from '../state';
import { Badge, Card, Empty, ErrorBox, PageHead, Skeleton } from '../components/ui';
import { fmtCompact, fmtDate, fmtDateTime, fmtMoney } from '../util';
import { Icon } from '../components/icons';

const VIZ = ['var(--viz-1)', 'var(--viz-2)', 'var(--viz-3)', 'var(--viz-4)', 'var(--viz-5)', 'var(--viz-6)', 'var(--viz-7)', 'var(--viz-8)'];
const AXIS = { fontSize: 12, fill: 'var(--viz-axis)' };
const TIP = { contentStyle: { background: 'var(--bg-surface)', border: '1px solid var(--border-default)', borderRadius: 8, fontSize: 12.5 }, cursor: { fill: 'var(--bg-hover)' } };
const MONTH = (m) => new Date(`${m}-01T00:00:00`).toLocaleString(undefined, { month: 'short' });
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

// ---------------------------------------------------------------- top row
function HeroKpi({ k, stages }) {
  const bars = (stages || []).filter((s) => s.count > 0 || s.amount > 0).slice(-10);
  const max = Math.max(1, ...bars.map((s) => s.amount));
  const top = bars.reduce((b, s, i) => (s.amount > (bars[b]?.amount ?? -1) ? i : b), 0);
  const likely = pct(k.weighted, k.pipeline);
  return (
    <Link to="/opportunities" className="hero-kpi" aria-label={`Open pipeline ${fmtCompact(k.pipeline)}, ${k.open_count} open deals. Weighted ${fmtCompact(k.weighted)}. View pipeline`}>
      <div className="hero-h"><span>Open pipeline</span><span className="hero-ic"><Icon name="kanban" size={16} /></span></div>
      <div className="hero-body">
        <div><div className="hero-value">{fmtCompact(k.pipeline)}</div><div className="hero-sub">{k.open_count} open deals · avg {fmtCompact(k.avg_deal)}</div></div>
        <div className="hero-stages" aria-hidden>{bars.map((s, i) => <i key={s.code} className={i === top ? 'top' : ''} style={{ height: `${Math.max(8, (s.amount / max) * 100)}%` }} title={s.name} />)}</div>
      </div>
      <div className="hero-foot"><span>Weighted · {likely} % likely <b>{fmtCompact(k.weighted)}</b></span><span className="hero-go">View pipeline<Icon name="chevronRight" size={16} /></span></div>
    </Link>
  );
}

function Stat({ label, icon, value, cmp, viz, to, foot }) {
  return (
    <section className="stat" aria-label={label}>
      <div className="stat-h"><span>{label}</span><span className="stat-ic"><Icon name={icon} size={16} /></span></div>
      <div className="stat-body">
        <div className="stat-main"><div className="stat-value">{value}</div>{cmp && <div className="stat-cmp"><span>{cmp}</span></div>}</div>
        {viz && <div className="stat-viz" aria-hidden>{viz}</div>}
      </div>
      <Link to={to} className="stat-foot">{foot}<Icon name="chevronRight" size={16} /></Link>
    </section>
  );
}
const MiniBars = ({ values }) => {
  const max = Math.max(1, ...values); const w = 76 / values.length;
  return <svg className="minibars" viewBox="0 0 76 32">{values.map((v, i) => { const h = Math.max(2, (v / max) * 30); return <rect key={i} className={i === values.length - 1 ? 'hi' : ''} x={i * w + 1} y={32 - h} width={w - 3} height={h} rx="1.5" />; })}</svg>;
};
const Ring = ({ value }) => {
  const r = 16; const c = 2 * Math.PI * r;
  return <svg className="ring" viewBox="0 0 40 40"><circle className="ring-bg" cx="20" cy="20" r={r} /><circle className="ring-fg" cx="20" cy="20" r={r} strokeDasharray={`${(c * (value || 0)) / 100} ${c}`} transform="rotate(-90 20 20)" /></svg>;
};

// ---------------------------------------------------------------- main column
function Performance({ monthly }) {
  const [months, setMonths] = useState(6);
  const rows = monthly.slice(-months).map((r) => ({ ...r, label: MONTH(r.month) }));
  const before = monthly.slice(-months * 2, -months);
  const won = rows.reduce((s, r) => s + r.won, 0); const wonBefore = before.reduce((s, r) => s + r.won, 0);
  const created = rows.reduce((s, r) => s + r.created, 0); const createdN = rows.reduce((s, r) => s + r.created_n, 0);
  const cmp = before.length < months ? null : wonBefore ? `${won >= wonBefore ? '+' : ''}${pct(won - wonBefore, wonBefore)} % vs the ${months} months before` : `nothing won in the ${months} months before`;
  return (
    <Card title="Sales performance" sub="Closed-won value and new pipeline created each month (base currency)"
      actions={<div className="seg" role="group" aria-label="Period">{[6, 12].map((m) => <button key={m} type="button" aria-pressed={months === m} onClick={() => setMonths(m)}>{m} months</button>)}</div>}>
      <div className="perf-head">
        <div className="perf-fig"><span>Won</span><b>{fmtMoney(won)}</b>{cmp && <small>{cmp}</small>}</div>
        <div className="perf-fig"><span>New pipeline</span><b>{fmtMoney(created)}</b><small>{createdN} deals created</small></div>
        <ul className="legend" aria-label="Legend"><li><i className="sw won" />Won (left scale)</li><li><i className="sw new" />New pipeline (right scale)</li></ul>
      </div>
      <div className="chart-box perf-chart">
        <ResponsiveContainer>
          <ComposedChart data={rows} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
            <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis yAxisId="won" tickFormatter={fmtCompact} width={44} tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis yAxisId="new" orientation="right" tickFormatter={fmtCompact} width={44} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip {...TIP} formatter={(v, n) => [fmtMoney(v), n === 'won' ? 'Won' : 'New pipeline']} />
            <Bar yAxisId="won" dataKey="won" fill="var(--viz-brand)" radius={[4, 4, 0, 0]} maxBarSize={36} />
            <Line yAxisId="new" dataKey="created" stroke="var(--viz-2)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--viz-2)', strokeWidth: 0 }} activeDot={{ r: 5 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

function LatestQuotes({ rows }) {
  const [q, setQ] = useState(''); const [st, setSt] = useState('');
  const statuses = [...new Set(rows.map((r) => r.status))];
  const s = q.trim().toLowerCase();
  const shown = rows.filter((r) => (!st || r.status === st) && (!s || [r.number, r.account, r.opportunity].some((x) => String(x || '').toLowerCase().includes(s))));
  return (
    <Card title="Latest quotations" sub="Most recently changed quotations you can see" pad={false} actions={<Link to="/quotations" className="small">All quotations</Link>}>
      <div className="mini-toolbar">
        <div className="search-field"><Icon name="search" size={16} /><input type="search" aria-label="Search latest quotations" placeholder="Search number, customer or deal" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select aria-label="Filter by status" value={st} onChange={(e) => setSt(e.target.value)}><option value="">All statuses</option>{statuses.map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      {shown.length ? (
        <div className="table-wrap">
          <table className="t list stack-sm dash-table">
            <thead><tr><th>Quotation</th><th>Customer</th><th>Status</th><th className="num">Total</th><th>Updated</th><th><span className="sr-only">Open</span></th></tr></thead>
            <tbody>{shown.map((r) => (
              <tr key={r.id}>
                <td data-label="Quotation"><Link className="cell-strong" to={`/quotations/${r.id}`}>{r.number}</Link>{r.opportunity && <small className="cell-sub">{r.opportunity}</small>}</td>
                <td className="clip" data-label="Customer" title={r.account}>{r.account || '—'}</td>
                <td data-label="Status"><Badge v={r.status} /></td>
                <td className="num" data-label="Total">{fmtMoney(r.grand_total, r.currency)}</td>
                <td data-label="Updated"><time dateTime={r.modified_at}>{new Date(r.modified_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time></td>
                <td className="act"><Link className="iconbtn ghost" to={`/quotations/${r.id}`} aria-label={`Open ${r.number}`}><Icon name="chevronRight" size={16} /></Link></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <Empty small title={rows.length ? 'No matching quotations' : 'No quotations yet'} />}
    </Card>
  );
}

function ByStage({ rows }) {
  const data = rows.filter((s) => s.count > 0);
  return (
    <Card title="Open pipeline by stage" sub="Amount of open opportunities in each stage (base currency)" actions={<Link to="/pipeline" className="small">Pipeline board</Link>}>
      {data.length ? (
        <div style={{ height: Math.max(160, data.length * 34) }}>
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke="var(--viz-grid)" />
              <XAxis type="number" tickFormatter={fmtCompact} tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={150} tick={AXIS} axisLine={false} tickLine={false} />
              <Tooltip {...TIP} formatter={(v, n, p) => [`${fmtMoney(v)} · ${p.payload.count} deals`, 'Amount']} />
              <Bar dataKey="amount" fill="var(--viz-brand)" radius={[0, 4, 4, 0]} maxBarSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : <Empty small title="No open opportunities" />}
    </Card>
  );
}

const DealList = ({ rows }) => (
  <Card title="Top open deals" actions={<Link to="/opportunities" className="small">All opportunities</Link>}>
    {rows.length ? <ul className="list">{rows.map((d) => (
      <li key={d.id}><div className="row spread">
        <div className="min0"><Link to={`/opportunities/${d.id}`}>{d.name}</Link><div className="muted small">{d.account} · closes {fmtDate(d.close_date)}</div></div>
        <div className="right"><b className="mono">{fmtCompact(d.amount_base)}</b><div className="muted small">{d.probability} %</div></div>
      </div></li>
    ))}</ul> : <Empty small title="No open deals" />}
  </Card>
);

// ---------------------------------------------------------------- side rail
function Attention({ W }) {
  const [open, setOpen] = useState(null);
  const groups = [
    W.stalled && { key: 'stalled', kind: 'bad', icon: 'clock', label: 'Stalled opportunities', all: '/opportunities', rows: W.stalled.map((d) => ({ to: `/opportunities/${d.id}`, t: d.name, s: `No activity since ${fmtDate(d.last_activity)}` })) },
    W.expiring_quotes && { key: 'quotes', kind: 'warn', icon: 'file', label: 'Quotations expiring in 14 days', all: '/quotations', rows: W.expiring_quotes.map((q) => ({ to: `/quotations/${q.id}`, t: q.number, s: `Valid until ${fmtDate(q.valid_until)} · ${fmtMoney(q.grand_total, q.currency)}` })) },
    W.renewals && { key: 'renewals', kind: 'info', icon: 'refresh', label: 'Renewals due in 90 days', all: '/renewals', rows: W.renewals.map((r) => ({ to: `/renewals/${r.id}`, t: r.contract, s: `Due ${fmtDate(r.due_date)}${r.expected_value ? ` · ${fmtCompact(r.expected_value)}` : ''}` })) },
    W.dreg_expiring && { key: 'dreg', kind: 'info', icon: 'handshake', label: 'Deal registrations expiring', all: '/deal_registrations', rows: W.dreg_expiring.map((d) => ({ to: `/deal_registrations/${d.id}`, t: d.number, s: `Protection ends ${fmtDate(d.protection_end)}` })) },
  ].filter((g) => g && g.rows.length);
  const total = groups.reduce((s, g) => s + g.rows.length, 0);
  return (
    <Card title="Needs your attention" sub={total ? `${total} item${total === 1 ? '' : 's'} across ${groups.length} area${groups.length === 1 ? '' : 's'}` : null} pad={false}>
      {groups.length ? (
        <ul className="attn">{groups.map((g) => (
          <li key={g.key} className={open === g.key ? 'open' : ''}>
            <button type="button" className="attn-row" aria-expanded={open === g.key} onClick={() => setOpen(open === g.key ? null : g.key)}>
              <span className={`ai ${g.kind}`}><Icon name={g.icon} size={16} /></span><span className="grow">{g.label}</span><span className="n">{g.rows.length}</span><Icon name="chevronDown" size={16} className="chev" />
            </button>
            {open === g.key && (
              <div className="attn-recs">
                <ul>{g.rows.map((r) => <li key={r.to}><Link to={r.to}>{r.t}</Link><span>{r.s}</span></li>)}</ul>
                <Link to={g.all} className="attn-all">View all<Icon name="chevronRight" size={16} /></Link>
              </div>
            )}
          </li>
        ))}</ul>
      ) : <div className="card-b"><Empty small icon="check" title="All clear">Nothing needs your attention right now.</Empty></div>}
    </Card>
  );
}

const FEED_ICON = { approval_requests: 'approve', opportunities: 'kanban', quotations: 'file', tasks: 'check', claims: 'receipt', meetings: 'calendar', leads: 'magnet' };
const tone = (n) => (/reject|overdue|escalat|fail/i.test(`${n.type} ${n.title}`) ? 'tone-bad' : /expir|remind|due/i.test(`${n.type} ${n.title}`) ? 'tone-warn' : /approv/i.test(`${n.type} ${n.title}`) ? 'tone-info' : '');
function Feed() {
  const [rows, setRows] = useState(null); const [period, setPeriod] = useState('week'); const [q, setQ] = useState('');
  useEffect(() => { api.get('/notifications').then((d) => setRows(d.rows)).catch(() => setRows([])); }, []);
  const shown = useMemo(() => {
    const day = new Date(); day.setHours(0, 0, 0, 0); const t0 = day.getTime();
    const from = period === 'today' ? t0 : period === 'yesterday' ? t0 - 864e5 : t0 - 6 * 864e5; const to = period === 'yesterday' ? t0 : Infinity;
    const s = q.trim().toLowerCase();
    return (rows || []).filter((n) => { const t = new Date(n.created_at).getTime(); return t >= from && t < to && (!s || `${n.title} ${n.body || ''}`.toLowerCase().includes(s)); }).slice(0, 8);
  }, [rows, period, q]);
  const label = { today: 'today', yesterday: 'yesterday', week: 'this week' }[period];
  return (
    <Card title="Latest updates">
      <div className="feed-tabs" role="group" aria-label="Period">{[['today', 'Today'], ['yesterday', 'Yesterday'], ['week', 'This week']].map(([k, l]) => <button key={k} type="button" className={`chip${period === k ? ' on' : ''}`} aria-pressed={period === k} onClick={() => setPeriod(k)}>{l}</button>)}</div>
      <div className="search-field feed-search"><Icon name="search" size={16} /><input type="search" aria-label="Search updates" placeholder="Search updates" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {rows == null ? <Skeleton rows={3} /> : shown.length ? (
        <ul className="feed">{shown.map((n) => {
          const to = n.entity && n.record_id ? (n.entity === 'approval_requests' ? `/approvals/${n.record_id}` : `/${n.entity}/${n.record_id}`) : null;
          return (
            <li key={n.id}>
              <span className={`fi ${tone(n)}`}><Icon name={FEED_ICON[n.entity] || 'bell'} size={16} /></span>
              <div className="ft">{to ? <Link to={to}><b>{n.title}</b></Link> : <b>{n.title}</b>}{n.body && <span title={n.body}>{n.body}</span>}</div>
              <time dateTime={n.created_at} title={fmtDateTime(n.created_at)}>{new Date(n.created_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</time>
            </li>
          );
        })}</ul>
      ) : <Empty small>{q ? 'No updates match your search.' : `Nothing new ${label}.`}</Empty>}
    </Card>
  );
}

const MyTasks = ({ W }) => (
  <Card title="My tasks" sub={`${W.tasks.open} open · ${W.tasks.due_today} due today${W.tasks.overdue ? ` · ${W.tasks.overdue} overdue` : ''}`} actions={<Link to="/my-work" className="small">My work</Link>}>
    {W.my_tasks.length ? <ul className="list">{W.my_tasks.map((t) => (
      <li key={t.id}><div className="row spread"><Link className="min0" to={`/tasks/${t.id}`}>{t.subject}</Link><span className="nowrap small"><Badge v={t.priority} /> <span className={t.due_at && new Date(t.due_at) < new Date() ? 'err' : 'muted'}>{fmtDate(t.due_at)}</span></span></div></li>
    ))}</ul> : <Empty small>No open tasks. You&apos;re clear.</Empty>}
  </Card>
);

const Meetings = ({ rows }) => (
  <Card title="Upcoming meetings" actions={<Link to="/calendar" className="small">Calendar</Link>}>
    {rows.length ? <ul className="list">{rows.map((m) => <li key={m.id}><Link to={`/meetings/${m.id}`}>{m.subject}</Link><div className="muted small">{fmtDateTime(m.start_at)}{m.location ? ` · ${m.location}` : ''}</div></li>)}</ul> : <Empty small>No meetings coming up.</Empty>}
  </Card>
);

function Leads({ rows }) {
  const total = rows.reduce((s, r) => s + r.n, 0);
  return (
    <Card title="Leads by status" actions={<Link to="/leads" className="small">All leads</Link>}>
      {total ? (
        <div className="donut-wrap">
          <div className="donut" role="img" aria-label={`Leads by status: ${rows.map((r) => `${r.status} ${r.n}`).join(', ')}`}>
            <ResponsiveContainer><PieChart><Pie data={rows} dataKey="n" nameKey="status" innerRadius={44} outerRadius={62} paddingAngle={2} stroke="none" isAnimationActive={false}>{rows.map((r, i) => <Cell key={r.status} fill={VIZ[i % VIZ.length]} />)}</Pie><Tooltip {...TIP} /></PieChart></ResponsiveContainer>
            <div className="donut-c"><b>{total}</b><span>leads</span></div>
          </div>
          <ul className="donut-legend">{rows.map((r, i) => <li key={r.status}><i style={{ background: VIZ[i % VIZ.length] }} /><span className="grow">{r.status}</span><b>{r.n}</b><span className="pct">{pct(r.n, total)} %</span></li>)}</ul>
        </div>
      ) : <Empty small>No leads yet.</Empty>}
    </Card>
  );
}

// ---------------------------------------------------------------- page
export default function Dashboard() {
  const { me } = useAuth();
  const [tick, setTick] = useState(0);
  const { data, error, loading } = useAsync(() => api.get('/dashboard'), [tick]);
  const first = (me.name || '').split(' ')[0];
  const updated = data ? new Date(data.generated_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : null;
  const head = (
    <PageHead title={`${greeting()}, ${first}`} sub={[me.job_title || (me.roles || [])[0], updated && `Updated ${updated}`].filter(Boolean).join(' · ')}>
      <button type="button" className="btn" onClick={() => setTick((t) => t + 1)} disabled={loading}><Icon name="refresh" size={16} className={loading ? 'spin-ic' : ''} />Refresh</button>
    </PageHead>
  );
  if (error) return <>{head}<ErrorBox error={error} /></>;
  if (!data) return <>{head}<div className="card card-b"><Skeleton rows={8} /></div></>;
  const W = data.widgets; const k = W.kpis;
  const monthly = W.monthly || [];
  const decided = k ? k.won_count + k.lost_count : 0;
  const sales = !!k;
  return (
    <>
      {head}
      {sales && (
        <section className="dash-top" aria-label="How sales are doing">
          <HeroKpi k={k} stages={W.by_stage} />
          <Stat label="Won this quarter" icon="trend" value={fmtCompact(k.won_qtd)} to="/opportunities" foot="Closed deals"
            cmp={k.won_prev_q ? `${k.won_qtd >= k.won_prev_q ? '+' : ''}${pct(k.won_qtd - k.won_prev_q, k.won_prev_q)} % vs last quarter` : 'Nothing won last quarter'}
            viz={monthly.length ? <MiniBars values={monthly.slice(-6).map((r) => r.won)} /> : null} />
          <Stat label="Win rate" icon="percent" value={k.win_rate != null ? `${Math.round(k.win_rate)}%` : '—'} to="/reports" foot="Win / loss report"
            cmp={decided ? `${k.won_count} won · ${k.lost_count} lost this quarter` : 'No deals decided this quarter'} viz={<Ring value={k.win_rate || 0} />} />
          {W.forecast
            ? <Stat label={`Commit · ${W.forecast.period}`} icon="target" value={fmtCompact(W.forecast.commit)} to="/forecast" foot="Forecast" cmp={`Best case ${fmtCompact(W.forecast.best_case)}`} />
            : <Stat label="My tasks" icon="check" value={W.tasks.open} to="/my-work" foot="My work" cmp={`${W.tasks.due_today} due today · ${W.tasks.overdue} overdue`} />}
        </section>
      )}
      <div className={`dash${sales ? '' : ' single'}`}>
        <div className="dash-main">
          {sales && monthly.length > 0 && <div className="o-perf"><Performance monthly={monthly} /></div>}
          {W.latest_quotes && <div className="o-quotes"><LatestQuotes rows={W.latest_quotes} /></div>}
          {W.by_stage && <div className="o-stage"><ByStage rows={W.by_stage} /></div>}
          {W.top_deals && <div className="o-deals"><DealList rows={W.top_deals} /></div>}
          {!sales && <div className="o-tasks"><MyTasks W={W} /></div>}
        </div>
        <div className="dash-side">
          {sales && <div className="o-attn"><Attention W={W} /></div>}
          <div className="o-feed"><Feed key={tick} /></div>
          {sales && <div className="o-tasks"><MyTasks W={W} /></div>}
          <div className="o-meet"><Meetings rows={W.my_meetings} /></div>
          {W.leads && <div className="o-leads"><Leads rows={W.leads} /></div>}
          {W.my_claims && W.my_claims.length > 0 && (
            <div className="o-claims"><Card title="My claims" actions={<Link to="/claims" className="small">All claims</Link>}>
              <ul className="list">{W.my_claims.map((c, i) => <li key={i}><div className="row spread"><span><Badge v={c.status} /> <Badge v={c.payment_status} /></span><span className="mono">{c.n} · {fmtMoney(c.total)}</span></div></li>)}</ul>
            </Card></div>
          )}
        </div>
      </div>
    </>
  );
}
