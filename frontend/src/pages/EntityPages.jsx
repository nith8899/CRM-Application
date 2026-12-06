import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth, useMeta, useToast } from '../state';
import { fmtDate, fmtDateTime, fmtMoney, fmtCompact, today, plusDays } from '../util';
import { Alert, Badge, Card, Confirm, ErrorBox, KV, MenuButton, Modal, PageHead, Spinner, Tabs, useCrumb } from '../components/ui';
import { ActionDialog, DocumentsPanel, EntityTable, FormModal, HistoryPanel, SharePanel, renderValue, visibleActions } from '../components/entity';
import { FieldInput } from '../components/fields';
import { Icon } from '../components/icons';

// List / Board switch shared by the opportunity list and the pipeline board.
export function ViewSwitch({ current }) {
  return (
    <div className="segmented" role="group" aria-label="View">
      <Link to="/opportunities" className={current === 'list' ? 'on' : ''} aria-current={current === 'list' ? 'page' : undefined}><Icon name="rows" size={16} />List</Link>
      <Link to="/pipeline" className={current === 'board' ? 'on' : ''} aria-current={current === 'board' ? 'page' : undefined}><Icon name="board" size={16} />Board</Link>
    </div>
  );
}

// ------------------------------------------------------------------------ list
export function EntityListPage() {
  const { entity } = useParams();
  const { meta, error } = useMeta(entity); const nav = useNavigate(); const [show, setShow] = useState(false); const [total, setTotal] = useState(null);
  useEffect(() => { setTotal(null); }, [entity]);
  if (error) return <ErrorBox error={error} />; if (!meta) return <Spinner />;
  const quote = entity === 'quotations';
  const canNew = meta.perms.C && (!meta.system || quote);
  return (
    <>
      <PageHead title={meta.plural} count={total} sub={meta.system && !quote ? 'Records of this type are created by workflows.' : undefined}>
        {entity === 'opportunities' && <ViewSwitch current="list" />}
        {canNew && <button className="btn primary" onClick={() => setShow(true)}><Icon name="plus" size={16} />New {meta.label.toLowerCase()}</button>}
      </PageHead>
      <EntityTable key={entity} entity={entity} onTotal={setTotal} />
      {show && (quote ? <CreateQuotationModal onClose={() => setShow(false)} /> : <FormModal entity={entity} onClose={() => setShow(false)} onSaved={(r) => nav(`/${entity}/${r.id}`)} />)}
    </>
  );
}

export function CreateQuotationModal({ opportunity, onClose }) {
  const nav = useNavigate(); const toast = useToast();
  const [opp, setOpp] = useState(opportunity ? opportunity.id : null); const [label, setLabel] = useState(opportunity ? opportunity.name : ''); const [ccy, setCcy] = useState(opportunity?.currency || 'USD'); const [cfg, setCfg] = useState(null); const [cfgLabel, setCfgLabel] = useState('');
  const [opt, setOpt] = useState(''); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); setErr(null); try { const r = await api.post('/quotations/create', { opportunity_id: opp, currency: ccy, option_label: opt || undefined, config_id: cfg || undefined }); toast(`Quotation ${r.number} created`, 'success'); nav(`/quotations/${r.id}`); onClose(); } catch (e) { setErr(e); } finally { setBusy(false); } };
  return (
    <Modal title="New quotation" size="narrow" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!opp || busy} onClick={go}>{busy ? 'Creating…' : 'Create quotation'}</button></>}>
      <div className="stack">
        <FieldInput field={{ name: 'o', label: 'Opportunity', type: 'ref', ref: 'opportunities', req: true }} value={opp} labelValue={label} readOnly={!!opportunity} onChange={(n, v, l) => { setOpp(v); setLabel(l); }} />
        <label className="f">Currency<select value={ccy} onChange={(e) => setCcy(e.target.value)}>{['USD', 'KHR', 'VND', 'THB', 'SGD', 'EUR'].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="f">Option label (optional)<input type="text" value={opt} onChange={(e) => setOpt(e.target.value)} placeholder="e.g. Option A - Dell" /></label>
        {opp && <FieldInput field={{ name: 'c', label: 'Start from validated BOM (optional)', type: 'ref', ref: 'solution_configs' }} value={cfg} labelValue={cfgLabel} onChange={(n, v, l) => { setCfg(v); setCfgLabel(l); }} />}
        <ErrorBox error={err} />
      </div>
    </Modal>
  );
}

// ----------------------------------------------------------------------- detail
const SKIP = new Set(['version', 'created_by', 'modified_by', 'deleted_by']);

export function EntityDetailPage() {
  const { entity, id } = useParams();
  if (entity === 'quotations') return <Navigate to={`/quotations/${id}`} replace />;
  if (entity === 'claims') return <Navigate to={`/claims/${id}`} replace />;
  if (entity === 'approval_requests') return <Navigate to={`/approvals/${id}`} replace />;
  return <Detail key={`${entity}/${id}`} entity={entity} id={id} />;
}

function Detail({ entity, id }) {
  const { meta, error: me } = useMeta(entity); const { can } = useAuth(); const nav = useNavigate(); const toast = useToast();
  const [rec, setRec] = useState(null); const [err, setErr] = useState(null); const [tab, setTab] = useState('details'); const [edit, setEdit] = useState(false); const [act, setAct] = useState(null); const [del, setDel] = useState(false); const [addChild, setAddChild] = useState(null); const [key, setKey] = useState(0);
  const load = useCallback(() => api.get(`/e/${entity}/${id}`).then((r) => { setRec(r); setErr(null); }).catch(setErr), [entity, id]);
  useEffect(() => { load(); }, [load]);
  const crumbTitle = rec && meta ? (rec.number || (rec[meta.title] != null && meta.title !== 'id' ? String(rec[meta.title]) : null)) : null;
  useCrumb(crumbTitle);
  if (me || err) return <ErrorBox error={me || err} />;
  if (!meta || !rec) return <Spinner />;
  const title = rec[meta.title] != null && meta.title !== 'id' ? String(rec[meta.title]) : rec.number || `${meta.label} #${rec.id}`;
  const status = meta.statusField ? rec[meta.statusField] : null;
  const fields = meta.fields.filter((f) => !f.hide && !SKIP.has(f.name) && f.name !== meta.title);
  const children = meta.children || [];
  const tabs = [{ key: 'details', label: 'Overview' }, ...children.map((c) => ({ key: `c:${c.entity}`, label: c.label, count: rec._counts?.[c.entity] })), ...(can('M20', 'V') ? [{ key: 'docs', label: 'Documents' }] : []), { key: 'history', label: 'History' }, ...(meta.perms.H ? [{ key: 'share', label: 'Sharing' }] : [])];
  if (entity === 'approval_processes') tabs.splice(1, 0, { key: 'rules', label: 'Rules & simulation' });
  if (entity === 'users') tabs.splice(1, 0, { key: 'roles', label: 'Roles & access' });
  if (entity === 'deal_registrations' && rec.conflict_status !== 'None') tabs.splice(1, 0, { key: 'conflicts', label: 'Conflict case' });
  if (entity === 'meetings') tabs.splice(1, 0, { key: 'avail', label: 'Availability' });
  const childTab = tab.startsWith('c:') ? children.find((c) => `c:${c.entity}` === tab) : null;
  const actions = visibleActions(entity, meta, rec);

  const afterChange = () => { load(); setKey((k) => k + 1); };
  const sections = []; let cur = null;
  for (const f of fields) { const s = f.section || ''; if (!cur || cur.s !== s) { cur = { s, items: [] }; sections.push(cur); } cur.items.push(f); }
  const canQuote = entity === 'opportunities' && can('M13', 'C') && rec.status === 'Open';
  // Up to one workflow action is shown as a button; the rest (and Delete) live in "More".
  const inline = actions.length === 1 && !canQuote ? actions : [];
  const more = [...actions.filter((a) => !inline.includes(a)).map((a) => ({ label: a.label, onClick: () => setAct(a) })), ...(rec._can?.delete && !meta.system ? ['-', { label: `Delete ${meta.label.toLowerCase()}`, icon: 'trash', danger: true, onClick: () => setDel(true) }] : [])].filter((x, i, arr) => x !== '-' || i > 0);

  return (
    <>
      <PageHead title={<>{title} {status && <Badge v={status} />}</>} sub={<>{meta.label}{rec.number && rec.number !== title ? <> · <span className="mono">{rec.number}</span></> : null}{rec.owner_id__label ? <> · Owner <Link to={`/users/${rec.owner_id}`}>{rec.owner_id__label}</Link></> : null}{rec._lock?.locked === true ? <> · <Badge v="Blocked"><Icon name="lock" size={12} />{rec._lock.message}</Badge></> : null}</>}>
        <div className="row wrap action-bar">
          {rec._can?.edit && <button className="btn secondary" type="button" onClick={() => setEdit(true)}><Icon name="edit" size={16} />Edit</button>}
          {canQuote && <button className="btn secondary" type="button" onClick={() => setAddChild({ entity: 'quotations', quote: true })}><Icon name="plus" size={16} />New quotation</button>}
          {inline.map((a) => <button key={a.key} className="btn secondary" type="button" onClick={() => setAct(a)}>{a.label}</button>)}
          {more.length > 0 && <MenuButton label="More" items={more} />}
        </div>
      </PageHead>

      {entity === 'opportunities' && <OpportunityPanel rec={rec} reload={afterChange} />}
      {entity === 'leads' && rec.status !== 'Converted' && rec.status !== 'Disqualified' && <Alert kind="info">Lead score <b>{rec.score}</b>/100. Qualify the lead against BANT-T criteria, then convert it to an account, contact and opportunity.</Alert>}
      {entity === 'leads' && rec.status === 'Converted' && <Alert kind="good">Converted → {rec.converted_account_id && <Link to={`/accounts/${rec.converted_account_id}`}>Account</Link>} {rec.converted_opportunity_id && <>· <Link to={`/opportunities/${rec.converted_opportunity_id}`}>Opportunity</Link></>}. Converted leads are read-only.</Alert>}
      <div style={{ height: 16 }} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === 'details' && (
        <div className="stack">
          {sections.map((s, i) => (
            <Card key={i} title={s.s || 'Details'}>
              <dl className="kv">{s.items.map((f) => <div key={f.name} className={['longtext', 'json'].includes(f.type) ? 'full' : ''}><dt className="k">{f.label}</dt><dd className="v">{renderValue(f, rec, meta)}</dd></div>)}</dl>
            </Card>
          ))}
          {entity === 'accounts' && rec._360 && <Account360 rec={rec} />}
          {entity === 'partners' && rec._performance && <Card title="Partner performance"><div className="grid g3"><div><div className="muted small">Opportunities</div><b style={{ fontSize: 20 }}>{rec._performance.opportunities}</b></div><div><div className="muted small">Won value</div><b style={{ fontSize: 20 }}>{fmtMoney(rec._performance.won)}</b></div><div><div className="muted small">Open pipeline</div><b style={{ fontSize: 20 }}>{fmtMoney(rec._performance.open_pipeline)}</b></div></div></Card>}
          {entity === 'events' && rec._roi && <EventPanel rec={rec} reload={afterChange} />}
          {entity === 'contracts' && <Alert kind="info">Renewal opportunities are created automatically when the contract is within the renewal lead window, or manually from the renewal record.</Alert>}
          <div className="muted small">Created {fmtDateTime(rec.created_at)} · Modified {fmtDateTime(rec.modified_at)} · Version {rec.version}</div>
        </div>
      )}
      {tab === 'rules' && <RulesEditor rec={rec} reload={load} />}
      {tab === 'roles' && <UserRoles rec={rec} reload={load} />}
      {tab === 'conflicts' && <Conflicts rec={rec} />}
      {tab === 'avail' && <Availability rec={rec} />}
      {childTab && <EntityTable entity={childTab.entity} filters={{ [childTab.fk]: id }} embedded refreshKey={key} onNew={() => setAddChild(childTab)} />}
      {tab === 'docs' && <Card title="Documents"><DocumentsPanel entity={entity} recordId={id} canUpload={can('M20', 'C')} /></Card>}
      {tab === 'history' && <Card title="Change history"><HistoryPanel entity={entity} recordId={id} /></Card>}
      {tab === 'share' && <Card title="Sharing"><SharePanel entity={entity} recordId={id} /></Card>}

      {edit && <FormModal entity={entity} record={rec} onClose={() => setEdit(false)} onSaved={afterChange} />}
      {act && <ActionDialog entity={entity} recordId={id} action={act} onClose={() => setAct(null)} onDone={(r) => { if (r && r.opportunity_id && act.key === 'create_opportunity') nav(`/opportunities/${r.opportunity_id}`); else if (act.key === 'convert' && r?.opportunity_id) nav(`/opportunities/${r.opportunity_id}`); else if (act.key === 'new_version' && r?.id) nav(`/${entity}/${r.id}`); else afterChange(); }} />}
      {del && <Confirm danger title={`Delete ${meta.label.toLowerCase()}?`} message="This record will be soft-deleted and removed from lists. The deletion is audited." yesLabel="Delete" onNo={() => setDel(false)} onYes={async () => { try { await api.del(`/e/${entity}/${id}`); toast('Deleted', 'success'); nav(`/${entity}`); } catch (e) { toast(e.message, 'error'); setDel(false); } }} />}
      {addChild && (addChild.quote ? <CreateQuotationModal opportunity={rec} onClose={() => setAddChild(null)} /> : <FormModal entity={addChild.entity} defaults={{ [addChild.fk]: Number(id), [`${addChild.fk}`]: Number(id) }} onClose={() => setAddChild(null)} onSaved={afterChange} />)}
    </>
  );
}

// ------------------------------------------------------------- opportunity panel
function OpportunityPanel({ rec, reload }) {
  const { can } = useAuth(); const toast = useToast();
  const [dlg, setDlg] = useState(null); const [act, setAct] = useState(null); const [ai, setAi] = useState(null); const [aiBusy, setAiBusy] = useState(false);
  const stages = rec._stages || []; const idx = stages.findIndex((s) => s.code === rec.stage);
  const open = rec.status === 'Open'; const mgr = rec._is_manager;
  const next = (rec._next || []).map((c) => stages.find((s) => s.code === c)).filter(Boolean);
  const moves = next.filter((s) => !['S11', 'S12', 'S13'].includes(s.code));
  // One primary "next stage" button (the nearest stage ahead); any other allowed jumps go into More.
  const ahead = moves.filter((s) => stages.indexOf(s) > idx).sort((a, b) => stages.indexOf(a) - stages.indexOf(b));
  const primary = ahead[0] || null;
  const flags = rec.risk_flags || [];
  const runAi = async (kind) => { setAiBusy(true); try { setAi(await api.get(`/ai/opportunity/${rec.id}/${kind}`)); } catch (e) { toast(e.message, 'error'); } finally { setAiBusy(false); } };
  const prev = open && mgr && idx > 0 ? stages[idx - 1] : null;
  const jumps = moves.filter((s) => s !== primary && s.code !== prev?.code);
  const more = [
    ...(open ? jumps.map((s) => ({ label: `${stages.indexOf(s) > idx ? 'Skip' : 'Move back'} to ${s.name}`, icon: stages.indexOf(s) > idx ? 'arrowRight' : 'arrowLeft', onClick: () => setDlg({ ...s, backwards: stages.indexOf(s) < idx }) })) : []),
    open && jumps.length > 0 && '-',
    open && rec.stage === 'S10' && primary && { label: 'Mark won', icon: 'check', onClick: () => setDlg({ code: 'S11', name: 'Closed Won' }) },
    open && next.some((s) => s.code === 'S13') && { label: 'Put on hold', icon: 'clock', onClick: () => setDlg(next.find((s) => s.code === 'S13')) },
    open && { label: 'Override probability…', icon: 'percent', onClick: () => setAct({ key: 'set_probability', label: 'Override probability' }) },
    open && { label: 'Forecast category…', icon: 'trend', onClick: () => setAct({ key: 'set_forecast_category', label: 'Forecast category' }) },
    open && can('M28', 'U') && '-',
    open && can('M28', 'U') && { label: 'AI summary', icon: 'sparkle', disabled: aiBusy, onClick: () => runAi('summary') },
    open && can('M28', 'U') && { label: 'Suggested next actions', icon: 'sparkle', disabled: aiBusy, onClick: () => runAi('next-actions') },
    open && '-',
    open && next.some((s) => s.code === 'S12') && { label: 'Mark lost', danger: true, onClick: () => setDlg(next.find((s) => s.code === 'S12')) },
    open && { label: 'Cancel deal', icon: 'x', danger: true, onClick: () => setAct({ key: 'cancel', label: 'Cancel opportunity', prompt: 'reason' }) },
  ].filter(Boolean);
  return (
    <div className="stack">
      <section className="card tray">
        <div className="card-b">
          <div className="stages" role="list" aria-label="Pipeline stages">
            {stages.filter((s) => !['S12', 'S13'].includes(s.code)).map((s, i) => <div key={s.code} role="listitem" title={`${s.code} · ${s.name}`} aria-current={s.code === rec.stage ? 'step' : undefined} className={`stage ${s.code === rec.stage ? 'cur' : (i < idx && s.code !== 'S11') || rec.status === 'Won' ? 'done' : ''}`}><b>{s.probability} %</b>{s.name}</div>)}
          </div>
          <dl className="summary-strip">
            <div><dt>Amount</dt><dd><span className="mono">{fmtMoney(rec.amount, rec.currency)}</span></dd></div>
            <div><dt>Probability</dt><dd>{rec.probability} %{rec.prob_overridden ? <span className="muted small"> (override)</span> : ''}</dd></div>
            <div><dt>Weighted</dt><dd><span className="mono">{fmtMoney(rec.weighted_amount)}</span></dd></div>
            <div><dt>Forecast</dt><dd><Badge v={rec.forecast_category} /></dd></div>
            <div><dt>{rec.status === 'On hold' ? 'Review by' : 'Close date'}</dt><dd>{fmtDate(rec.status === 'On hold' ? rec.review_date : rec.close_date)}</dd></div>
          </dl>
          <div className="row wrap action-bar">
            {open && primary && <button type="button" className="btn primary" onClick={() => setDlg(primary)}><Icon name="arrowRight" size={16} />Move to {primary.name}</button>}
            {open && !primary && rec.stage === 'S10' && <button type="button" className="btn primary" onClick={() => setDlg({ code: 'S11', name: 'Closed Won' })}><Icon name="check" size={16} />Mark won</button>}
            {prev && <button type="button" className="btn" onClick={() => setDlg({ code: prev.code, name: prev.name, backwards: true })}>Move to {prev.name}</button>}
            {rec.status === 'On hold' && <button type="button" className="btn primary" onClick={() => setAct({ key: 'resume', label: 'Resume from hold' })}>Resume</button>}
            {['Won', 'Lost', 'Cancelled'].includes(rec.status) && <button type="button" className="btn" onClick={() => setAct({ key: 'reopen', label: 'Reopen' })}>Reopen</button>}
            {more.length > 0 && <MenuButton label="More" items={more} align="left" />}
          </div>
        </div>
      </section>
      {flags.length > 0 && <Alert kind="warn"><b>Risk indicators:</b> {flags.map((f) => f.label).join(' · ')}</Alert>}
      {open && rec._stage_checklist?.length > 0 && <Alert kind="info"><b>To leave “{stages[idx]?.name}” you still need:</b><ul>{rec._stage_checklist.map((c, i) => <li key={i}>{c}</li>)}</ul></Alert>}
      {ai && <Alert kind="info" icon="sparkle"><div className="small">{ai.notice}</div>{ai.text && <p style={{ margin: '6px 0 0' }}>{ai.text}</p>}{ai.actions && <ul>{ai.actions.map((a, i) => <li key={i}><Badge v={a.priority} /> {a.action}</li>)}</ul>}</Alert>}
      {dlg && <StageDialog rec={rec} target={dlg} onClose={() => setDlg(null)} onDone={reload} />}
      {act && <ActionDialog entity="opportunities" recordId={rec.id} action={act} onClose={() => setAct(null)} onDone={reload} />}
    </div>
  );
}

function StageDialog({ rec, target, onClose, onDone }) {
  const [v, setV] = useState({ review_date: plusDays(30), po_date: today() }); const [err, setErr] = useState(null); const [busy, setBusy] = useState(false); const toast = useToast(); const [override, setOverride] = useState(false);
  const { meta } = useMeta('opportunities');
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const go = async () => {
    setBusy(true); setErr(null);
    try { await api.post(`/e/opportunities/${rec.id}/actions/change_stage`, { to: target.code, ...v, override: override || undefined }); toast(`Moved to ${target.name}`, 'success'); onDone(); onClose(); }
    catch (e) { setErr(e); } finally { setBusy(false); }
  };
  const lossReasons = (meta?.fields.find((f) => f.name === 'loss_reason')?.options) || [];
  return (
    <Modal title={`${target.backwards ? 'Move back to' : 'Move to'} ${target.code} — ${target.name}`} size="narrow" onClose={onClose} footer={<><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={busy} onClick={go}>{busy ? 'Working…' : 'Confirm'}</button></>}>
      <div className="stack">
        {target.code === 'S11' && <><label className="f">Customer PO number<input type="text" value={v.po_number || ''} onChange={set('po_number')} /></label><label className="f">PO date<input type="date" value={v.po_date} onChange={set('po_date')} /></label>
          <label className="check" style={{ paddingTop: 0 }}><input type="checkbox" checked={!!v.no_quotation_exception} onChange={set('no_quotation_exception')} />No-quotation exception (Services only, manager)</label><label className="f">Lessons learned<textarea value={v.lessons_learned || ''} onChange={set('lessons_learned')} /></label>
          <Alert kind="info">Closed Won needs an <b>accepted quotation version</b> and a PO reference. It locks commercial fields and queues the ERP order handover.</Alert></>}
        {target.code === 'S12' && <><label className="f">Loss reason *<select value={v.loss_reason || ''} onChange={set('loss_reason')}><option value="">Select…</option>{lossReasons.map((o) => <option key={o}>{o}</option>)}</select></label>
          <label className="f">Competitor{v.loss_reason === 'Competitor' ? ' *' : ''}<input type="text" value={v.loss_competitor || ''} onChange={set('loss_competitor')} /></label><label className="f">Lessons learned<textarea value={v.lessons_learned || ''} onChange={set('lessons_learned')} /></label></>}
        {target.code === 'S13' && <><label className="f">Hold reason *<input type="text" value={v.hold_reason || ''} onChange={set('hold_reason')} /></label><label className="f">Review date * (within 90 days)<input type="date" value={v.review_date} onChange={set('review_date')} /></label></>}
        {!['S11', 'S12', 'S13'].includes(target.code) && <label className="f">Comment / reason{target.backwards ? ' (required for backwards move)' : ' (optional)'}<input type="text" value={v.reason || ''} onChange={set('reason')} /></label>}
        <ErrorBox error={err} />
        {err?.data?.can_override && <label className="check" style={{ paddingTop: 0 }}><input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />Manager override of stage criteria (reason required above)</label>}
      </div>
    </Modal>
  );
}

function Account360({ rec }) {
  const d = rec._360;
  return (
    <Card title="Account 360°">
      <div className="grid g3"><div><div className="muted small">Open opportunities</div><b style={{ fontSize: 20 }}>{d.open_opportunities}</b></div><div><div className="muted small">Open pipeline</div><b style={{ fontSize: 20 }}>{fmtMoney(d.open_pipeline)}</b></div><div><div className="muted small">Won to date</div><b style={{ fontSize: 20 }}>{fmtMoney(d.won_total)}</b></div></div>
      {d.subsidiaries.length > 0 && <div style={{ marginTop: 12 }}><div className="muted small">Subsidiaries</div>{d.subsidiaries.map((s) => <Link key={s.id} to={`/accounts/${s.id}`} style={{ marginRight: 12 }}>{s.legal_name}</Link>)}</div>}
      {rec.credit_blocked && <Alert kind="bad">Credit blocked in ERP — quotations cannot be issued without Finance release.</Alert>}
    </Card>
  );
}

function EventPanel({ rec, reload }) {
  const { me } = useAuth(); const toast = useToast(); const r = rec._roi; const [dietary, setDietary] = useState('');
  return (
    <Card title="Event results & ROI">
      <div className="grid g4"><div><div className="muted small">Budget (base)</div><b style={{ fontSize: 20 }}>{fmtMoney(r.budget)}</b></div><div><div className="muted small">Actual cost (approved claims)</div><b style={{ fontSize: 20 }}>{fmtMoney(r.actual_cost)}</b></div><div><div className="muted small">Registered / attended</div><b style={{ fontSize: 20 }}>{rec.registered_count} / {rec.attended_count}</b></div><div><div className="muted small">Leads · pipeline influenced</div><b style={{ fontSize: 20 }}>{rec.leads_generated} · {fmtCompact(rec.pipeline_influenced)}</b></div></div>
      {rec.status === 'Open for registration' && (
        <div className="row" style={{ marginTop: 14 }}><input type="text" placeholder="Dietary / accessibility needs (optional)" value={dietary} onChange={(e) => setDietary(e.target.value)} style={{ maxWidth: 320 }} /><button className="btn primary" onClick={async () => { try { const x = await api.post(`/events/${rec.id}/register`, { dietary }); toast(`You are ${x.status.toLowerCase()}`, 'success'); reload(); } catch (e) { toast(e.message, 'error'); } }}>Register myself</button></div>
      )}
    </Card>
  );
}

// ------------------------------------------------------------ admin-ish panels
function RulesEditor({ rec, reload }) {
  const [text, setText] = useState(JSON.stringify(rec.rules, null, 2)); const [err, setErr] = useState(null); const [sim, setSim] = useState('{\n  "gm_pct": 8,\n  "max_discount_pct": 12,\n  "amount_base": 120000,\n  "payment_terms_nonstandard": false\n}'); const [res, setRes] = useState(null); const toast = useToast();
  const editable = rec.status === 'Draft' && rec._can?.edit;
  const save = async () => { try { await api.put(`/e/approval_processes/${rec.id}`, { rules: JSON.parse(text), version: rec.version }); toast('Rules saved', 'success'); reload(); setErr(null); } catch (e) { setErr(e); } };
  const run = async () => { try { setRes(await api.post('/approvals-workflow/simulate', { type: rec.process_type, snapshot: JSON.parse(sim) })); setErr(null); } catch (e) { setErr(e); } };
  return (
    <div className="grid g2">
      <Card title="Rules (conditions → approval steps)" actions={editable && <button className="btn primary sm" onClick={save}>Save draft</button>}>
        {!editable && <Alert kind="info">Only <b>Draft</b> versions can be edited. Use “Create new version”, edit it, then “Activate version” (the previous version is retired).</Alert>}
        <textarea style={{ minHeight: 360, fontFamily: 'ui-monospace, monospace', fontSize: 12 }} value={text} readOnly={!editable} onChange={(e) => setText(e.target.value)} />
        <div className="help">Condition ops: &lt; &lt;= &gt; &gt;= = != in true. Values may reference settings, e.g. <code>"@margin_floor_standard"</code>. Step kinds: manager (level), authority, role (country_scoped), user. Steps with the same <code>seq</code> run in parallel.</div>
        <ErrorBox error={err} />
      </Card>
      <Card title="Simulate" actions={<button className="btn sm" onClick={run}>Evaluate against ACTIVE version</button>}>
        <textarea style={{ minHeight: 140, fontFamily: 'ui-monospace, monospace', fontSize: 12 }} value={sim} onChange={(e) => setSim(e.target.value)} />
        {res && <div style={{ marginTop: 10 }}>{res.required ? <Alert kind="warn"><b>Approval required</b> ({res.process?.name} v{res.process?.version})<ul>{res.rules.map((r) => <li key={r}>{r}</li>)}</ul><div className="small">Steps: {res.steps.map((s) => `${s.seq || 1}: ${s.label || s.role || s.kind}`).join(' → ')}</div></Alert> : <Alert kind="good">No approval required — auto-approved.</Alert>}</div>}
      </Card>
    </div>
  );
}

function UserRoles({ rec, reload }) {
  const [all, setAll] = useState([]); const [mine, setMine] = useState([]); const [err, setErr] = useState(null); const toast = useToast();
  useEffect(() => { Promise.all([api.get('/admin/roles'), api.get(`/admin/users/${rec.id}/roles`)]).then(([a, m]) => { setAll(a); setMine(m); }).catch(setErr); }, [rec.id]);
  const toggle = (c) => setMine((m) => (m.includes(c) ? m.filter((x) => x !== c) : [...m, c]));
  const save = async () => { try { await api.put(`/admin/users/${rec.id}/roles`, { roles: mine }); toast('Roles saved — the user must sign in again', 'success'); setErr(null); } catch (e) { setErr(e); } };
  return (
    <Card title="Roles" actions={<><button className="btn sm" onClick={async () => { await api.post(`/admin/users/${rec.id}/unlock`); toast('Account unlocked', 'success'); }}>Unlock account</button><button className="btn primary sm" onClick={save}>Save roles</button></>}>
      <ErrorBox error={err} />
      <div className="grid g3">{all.filter((r) => !['ROL-EMP', 'ROL-DM'].includes(r.code)).map((r) => <label key={r.code} className="row" style={{ alignItems: 'flex-start' }}><input type="checkbox" checked={mine.includes(r.code)} onChange={() => toggle(r.code)} /><span><b>{r.name}</b><div className="muted small">{r.code} — {r.description}</div></span></label>)}</div>
      <div className="help" style={{ marginTop: 10 }}>ROL-EMP is granted to every internal user and ROL-DM to anyone with direct reports. Separation-of-duty conflicts (e.g. Payment Officer + Finance Verifier) are rejected.</div>
    </Card>
  );
}

function Conflicts({ rec }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { api.get(`/e/deal_registrations/${rec.id}/conflicts`).then(setRows).catch(() => setRows([])); }, [rec.id]);
  if (!rows) return <Spinner />;
  return <Card title="Competing registrations (same customer + vendor)"><table className="t"><thead><tr><th>Number</th><th>Partner</th><th>Owner</th><th>Status</th><th className="num">Value</th><th>Protection ends</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td><Link to={`/deal_registrations/${r.id}`}>{r.number}</Link></td><td>{r.partner_name || '—'}</td><td>{r.owner_name}</td><td><Badge v={r.status} /></td><td className="num">{fmtMoney(r.deal_value, r.currency)}</td><td>{fmtDate(r.protection_end)}</td></tr>)}</tbody></table>{rec.conflict_decision && <Alert kind="info">Decision: {rec.conflict_decision}</Alert>}</Card>;
}

function Availability({ rec }) {
  const [rows, setRows] = useState(null); const [res, setRes] = useState(null);
  useEffect(() => { api.get(`/e/meeting_participants?f_meeting_id=${rec.id}&size=100`).then((d) => setRows(d.rows)).catch(() => setRows([])); }, [rec.id]);
  const check = async () => { const ids = rows.map((r) => r.user_id).filter(Boolean); setRes(await api.post('/calendar/availability', { user_ids: ids, start: rec.start_at, end: rec.end_at, exclude_meeting_id: rec.id })); };
  if (!rows) return <Spinner />;
  return (
    <Card title="Attendee availability" actions={<button className="btn primary sm" onClick={check}>Check availability for this slot</button>}>
      <p className="muted small">Availability comes from CRM meetings. People who do not share their calendar are shown as <b>unknown</b> — never assumed free.</p>
      {res && <>{res.holidays.length > 0 && <Alert kind="warn">Non-working day in this period: {res.holidays.join(', ')}</Alert>}<table className="t"><thead><tr><th>Attendee</th><th>Status</th><th>Conflicts</th></tr></thead><tbody>{res.users.map((u) => <tr key={u.id}><td>{u.name}</td><td><Badge v={u.status === 'free' ? 'Active' : u.status === 'busy' ? 'Rejected' : 'Pending'}>{u.status}</Badge></td><td>{u.conflicts.map((c, i) => <div key={i} className="small">{c.subject} ({fmtDateTime(c.start)})</div>)}</td></tr>)}</tbody></table></>}
    </Card>
  );
}
