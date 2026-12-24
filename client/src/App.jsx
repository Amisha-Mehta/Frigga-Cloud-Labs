import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertCircle, ArrowDown, ArrowUpRight, Bell, Check, ChevronDown, CircleHelp, Cloud, Command, ExternalLink, Filter, Gauge, LayoutDashboard, LifeBuoy, Plus, Search, Settings2, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '';
const demoIncidents = [
  { _id: 'demo-1', title: 'Elevated API latency in us-east-1', service: 'Public API', severity: 'Critical', status: 'Investigating', owner: 'Amisha Mehta', summary: 'Requests are taking longer than usual in the primary region. The team is reviewing database connection saturation.', updatedAt: new Date(Date.now() - 1000 * 60 * 8).toISOString(), updates: [{ message: 'On-call has been paged. Initial traces point to the connection pool.', at: new Date(Date.now() - 1000 * 60 * 8).toISOString() }] },
  { _id: 'demo-2', title: 'Worker queue processing delays', service: 'Event Pipeline', severity: 'High', status: 'Identified', owner: 'Rohan Das', summary: 'Background jobs are falling behind after a deployment. A rollback is in progress.', updatedAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(), updates: [] },
  { _id: 'demo-3', title: 'Intermittent dashboard sign-in failures', service: 'Identity', severity: 'Medium', status: 'Monitoring', owner: 'Priya Nair', summary: 'Some users received an authorization error when signing in. A configuration fix has been deployed.', updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), updates: [] },
  { _id: 'demo-4', title: 'Object storage replication lag', service: 'Object Storage', severity: 'Low', status: 'Resolved', owner: 'Arjun Rao', summary: 'Replication recovered after a temporary network interruption between availability zones.', updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 9).toISOString(), updates: [] }
];

async function request(path, options) {
  const response = await fetch(`${API}/api${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Request failed');
  return body.data;
}
const timeAgo = date => {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
};

function App() {
  const [incidents, setIncidents] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All incidents');
  const [severityFilter, setSeverityFilter] = useState('All severity');
  const [modal, setModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState('');

  const refresh = async () => {
    setLoading(true);
    try { setIncidents(await request('/incidents')); setConnected(true); setError(''); }
    catch { setConnected(false); setIncidents(demoIncidents); setError('MongoDB unavailable — showing sample incidents. Start the API and MongoDB to save changes.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { refresh(); }, []);

  const visible = useMemo(() => incidents.filter(item => {
    const term = search.trim().toLowerCase();
    return (!term || `${item.title} ${item.service} ${item.owner}`.toLowerCase().includes(term)) &&
      (statusFilter === 'All incidents' || item.status === statusFilter) &&
      (severityFilter === 'All severity' || item.severity === severityFilter);
  }), [incidents, search, statusFilter, severityFilter]);
  const active = incidents.filter(item => item.status !== 'Resolved').length;
  const critical = incidents.filter(item => item.severity === 'Critical' && item.status !== 'Resolved').length;
  const resolved = incidents.filter(item => item.status === 'Resolved').length;

  const saveIncident = async form => {
    if (connected) {
      try {
        const saved = await request('/incidents', { method: 'POST', body: JSON.stringify(form) });
        setIncidents(current => [saved, ...current]);
        setModal(false); setToast('Incident created');
      } catch (e) { setToast(e.message); }
    } else setToast('Connect MongoDB to save new incidents');
    window.setTimeout(() => setToast(''), 3200);
  };
  const updateStatus = async (item, status) => {
    if (!connected) return setToast('Connect MongoDB to update incidents');
    try {
      const saved = await request(`/incidents/${item._id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setIncidents(list => list.map(row => row._id === saved._id ? saved : row));
      if (selected?._id === saved._id) setSelected(saved);
      setToast(`Moved to ${status}`);
    } catch (e) { setToast(e.message); }
    window.setTimeout(() => setToast(''), 3200);
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#top"><span className="brand-mark"><Activity size={19} strokeWidth={2.4} /></span><span>cloud<span className="brand-pulse">pulse</span><small>OPS WORKSPACE</small></span></a>
      <div className="workspace-switch"><div className="workspace-icon">F</div><div><b>Frigga Cloud</b><small>Engineering workspace</small></div><ChevronDown size={15} /></div>
      <div className="nav-label">WORKSPACE</div>
      <nav><a className="nav-item active" href="#incidents"><LayoutDashboard size={17} />Overview<span className="nav-active-dot" /></a><a className="nav-item" href="#incidents" onClick={() => setStatusFilter('All incidents')}><AlertCircle size={17} />Incidents<span className="nav-count">{active}</span></a><a className="nav-item" href="#services"><Cloud size={17} />Services</a><a className="nav-item" href="#uptime"><Gauge size={17} />Uptime</a></nav>
      <div className="nav-label nav-label-spaced">MANAGE</div>
      <nav><a className="nav-item" href="#settings"><Settings2 size={17} />Settings</a><a className="nav-item" href="#help"><CircleHelp size={17} />Help center</a></nav>
      <div className="sidebar-bottom"><div className="plan-card"><div className="plan-glyph"><ShieldCheck size={17} /></div><div><b>All systems monitored</b><small>Last checked just now</small></div><span className="pulse-dot" /></div><div className="profile"><div className="avatar">AM</div><div><b>Amisha Mehta</b><small>Workspace admin</small></div><MoreDots /></div></div>
    </aside>
    <main className="main" id="top">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <b>Overview</b></div><div className="top-actions"><div className="live-chip"><i className={connected ? 'live-dot' : 'live-dot offline'} />{connected ? 'Live' : 'Demo mode'}</div><button className="icon-button" aria-label="Notifications"><Bell size={18} /><i className="notification-dot" /></button><div className="top-avatar">AM</div></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" />THURSDAY, DECEMBER 24, 2026</div><h1>Good morning, Amisha <span className="wave">✳</span></h1><p>Here’s what’s happening across your cloud services.</p></div><button className="primary-button" onClick={() => setModal(true)}><Plus size={17} />Create incident</button></div>
        {error && <div className="demo-notice"><span><AlertCircle size={16} /></span><p>{error}</p><button onClick={refresh}>Retry connection <ArrowUpRight size={14} /></button></div>}
        <section className="metrics" aria-label="Incident summary">
          <Metric label="Active incidents" value={active} icon={<Activity size={17} />} trend="Needs attention" tone="blue" />
          <Metric label="Critical incidents" value={critical} icon={<AlertCircle size={17} />} trend={critical ? 'Response in progress' : 'All clear'} tone="red" />
          <Metric label="Resolved today" value={resolved} icon={<Check size={17} />} trend="Nice work, team" tone="green" />
          <Metric label="Services monitored" value="12" icon={<Cloud size={17} />} trend="99.98% uptime" tone="purple" />
        </section>
        <section className="section-head" id="incidents"><div><div className="section-title-row"><h2>Incident overview</h2><span className="section-count">{visible.length}</span></div><p>Track, triage, and resolve service disruptions.</p></div><button className="secondary-button" onClick={() => setToast('Showing the latest incident activity')}><SlidersHorizontal size={15} />Activity log</button></section>
        <section className="incident-panel">
          <div className="table-toolbar"><div className="search-wrap"><Search size={16} /><input aria-label="Search incidents" placeholder="Search incidents or services…" value={search} onChange={event => setSearch(event.target.value)} /><kbd><Command size={10} /> K</kbd></div><div className="filters"><Filter size={15} /><select aria-label="Filter by status" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>{['All incidents', 'Investigating', 'Identified', 'Monitoring', 'Resolved'].map(x => <option key={x}>{x}</option>)}</select><span className="filter-divider" /><select aria-label="Filter by severity" value={severityFilter} onChange={event => setSeverityFilter(event.target.value)}>{['All severity', 'Critical', 'High', 'Medium', 'Low'].map(x => <option key={x}>{x}</option>)}</select><button className="filter-more" aria-label="More filters"><ChevronDown size={15} /></button></div></div>
          <div className="table-scroll"><table><thead><tr><th className="incident-col">INCIDENT</th><th>SEVERITY</th><th>STATUS</th><th>OWNER</th><th>LAST UPDATED</th><th></th></tr></thead><tbody>{loading ? <tr><td colSpan="6" className="empty-state">Loading incidents…</td></tr> : visible.map(item => <tr key={item._id} onClick={() => setSelected(item)}><td><div className="incident-name"><span className={`incident-indicator ${item.severity.toLowerCase()}`} /><div><b>{item.title}</b><small>{item.service} <span>·</span> INC-{String(item._id).slice(-4).toUpperCase()}</small></div></div></td><td><span className={`severity-pill ${item.severity.toLowerCase()}`}><i />{item.severity}</span></td><td><Status status={item.status} /></td><td><div className="owner"><span className={`owner-avatar color-${item.owner.length % 4}`}>{item.owner.split(' ').map(x => x[0]).slice(0, 2).join('')}</span>{item.owner}</div></td><td className="updated-cell">{timeAgo(item.updatedAt)}</td><td><button className="row-more" aria-label={`Open ${item.title}`} onClick={event => { event.stopPropagation(); setSelected(item); }}><ArrowUpRight size={16} /></button></td></tr>)}{!loading && visible.length === 0 && <tr><td colSpan="6" className="empty-state">No incidents match these filters. Try adjusting your search.</td></tr>}</tbody></table></div>
          <div className="table-footer"><span>Showing <b>{visible.length}</b> of <b>{incidents.length}</b> incidents</span><div className="pagination"><button disabled aria-label="Previous page"><ArrowDown size={14} className="rotate" /></button><button className="page-current">1</button><button disabled>2</button><button disabled aria-label="Next page"><ArrowDown size={14} className="flip" /></button></div><button className="view-all" onClick={() => { setStatusFilter('All incidents'); setSeverityFilter('All severity'); setSearch(''); }}>View all incidents <ArrowUpRight size={14} /></button></div>
        </section>
        <section className="lower-grid"><div className="lower-card service-card" id="services"><div className="lower-title"><div><span className="mini-icon blue-icon"><Cloud size={15} /></span><h3>Service health</h3></div><button aria-label="Open service health"><ArrowUpRight size={15} /></button></div><div className="health-summary"><div><b>All systems operational</b><small>Across 12 monitored services</small></div><span className="health-check"><Check size={15} /></span></div><div className="service-bars">{[['API Gateway', 96], ['Event Pipeline', 75], ['Identity', 87], ['Object Storage', 100], ['Dashboard', 100]].map(([label, value]) => <div className="service-row" key={label}><span>{label}</span><div className="bar"><i style={{ width: `${value}%` }} className={value < 80 ? 'bar-watch' : ''} /></div><b>{value}%</b></div>)}</div><div className="card-foot"><span>Last 24 hours</span><button>View services <ArrowUpRight size={13} /></button></div></div>
          <div className="lower-card activity-card"><div className="lower-title"><div><span className="mini-icon violet-icon"><Activity size={15} /></span><h3>Recent activity</h3></div><button aria-label="Open activity log"><ArrowUpRight size={15} /></button></div><div className="activity-list">{incidents.slice(0, 3).map((item, index) => <div className="activity-event" key={item._id}><span className={`activity-node node-${index}`}><Activity size={12} /></span><div><p><b>{item.owner.split(' ')[0]}</b> updated <a onClick={() => setSelected(item)}>{item.service}</a></p><small>{item.status === 'Resolved' ? 'Marked incident as resolved' : `${item.status} · ${item.title}`}</small><time>{timeAgo(item.updatedAt)}</time></div></div>)}{incidents.length === 0 && <p className="empty-activity">New activity will show up here.</p>}</div><div className="card-foot"><span>Updates from your team</span><button>Full activity log <ArrowUpRight size={13} /></button></div></div></section>
        <footer className="footer"><span>CloudPulse <b>·</b> Built for calm, clear incident response.</span><span><a href="#help">Documentation <ExternalLink size={12} /></a><a href="#help">Status <span className="tiny-green" /></a></span></footer>
      </div>
    </main>
    {modal && <IncidentModal onClose={() => setModal(false)} onSave={saveIncident} />}
    {selected && <IncidentDetail item={incidents.find(row => row._id === selected._id) || selected} onClose={() => setSelected(null)} onStatus={status => updateStatus(selected, status)} connected={connected} />}
    {toast && <div className="toast"><Check size={16} />{toast}</div>}
  </div>;
}

function Metric({ label, value, icon, trend, tone }) { return <article className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className={`metric-trend ${tone}`}><span className="trend-arrow">{tone === 'red' ? <ArrowUpRight size={13} /> : <ArrowDown size={12} />}</span>{trend}</div><div className={`metric-spark ${tone}`}><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d={tone === 'red' ? 'M0 22 C12 20 15 23 26 17 S42 18 49 12 S61 14 69 11 S80 18 88 7 S94 9 100 4' : 'M0 20 C12 21 17 16 25 19 S36 9 45 14 S58 8 66 12 S76 7 84 10 S92 4 100 6'} /></svg></div></article>; }
function Status({ status }) { return <span className={`status-pill ${status.toLowerCase()}`}><i />{status}</span>; }
function MoreDots() { return <span className="more-dots">···</span>; }

function IncidentModal({ onClose, onSave }) {
  const [form, setForm] = useState({ title: '', service: '', severity: 'Medium', owner: 'Amisha Mehta', summary: '' });
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async event => { event.preventDefault(); setInvalid(true); if (form.title.trim().length < 4 || form.summary.trim().length < 10 || !form.service.trim() || !form.owner.trim()) return; setBusy(true); await onSave(form); setBusy(false); };
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><form className="modal" onSubmit={submit}><div className="modal-head"><div><div className="modal-kicker">INCIDENT MANAGEMENT</div><h2>Create an incident</h2><p>Give your team the context they need to respond.</p></div><button type="button" className="close-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div><label>Incident title<input autoFocus name="title" placeholder="e.g. Elevated API latency in us-east-1" value={form.title} onChange={change} maxLength="100" required minLength="4" /><small>Use a clear, specific description.</small></label><div className="form-row"><label>Service<input name="service" placeholder="e.g. Public API" value={form.service} onChange={change} required maxLength="80" /></label><label>Severity<select name="severity" value={form.severity} onChange={change}>{['Critical', 'High', 'Medium', 'Low'].map(x => <option key={x}>{x}</option>)}</select></label></div><label>Incident owner<input name="owner" placeholder="Name of the responder" value={form.owner} onChange={change} required maxLength="60" /></label><label>What’s happening?<textarea name="summary" placeholder="Describe the impact and what the team knows so far…" value={form.summary} onChange={change} rows="4" required minLength="10" maxLength="1000" /><small>{form.summary.length}/1000 characters</small></label>{invalid && form.summary.trim().length > 0 && form.summary.trim().length < 10 && <p className="field-error">Summary must be at least 10 characters.</p>}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={busy}>{busy ? 'Creating…' : <><Plus size={16} />Create incident</>}</button></div></form></div>;
}

function IncidentDetail({ item, onClose, onStatus, connected }) {
  return <div className="detail-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><aside className="detail-drawer"><div className="drawer-head"><span className="drawer-label">INCIDENT DETAILS</span><button className="close-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div><div className="drawer-content"><span className={`severity-pill ${item.severity.toLowerCase()}`}><i />{item.severity} severity</span><h2>{item.title}</h2><div className="detail-meta"><span><Cloud size={14} />{item.service}</span><span>Created {timeAgo(item.createdAt || item.updatedAt)}</span></div><div className="detail-block"><label>STATUS</label><div className="status-control"><Status status={item.status} /><select aria-label="Update incident status" value={item.status} disabled={!connected} onChange={event => onStatus(event.target.value)}>{['Investigating', 'Identified', 'Monitoring', 'Resolved'].map(x => <option key={x}>{x}</option>)}</select><ChevronDown size={14} /></div></div><div className="detail-block"><label>INCIDENT OWNER</label><div className="owner detail-owner"><span className="owner-avatar color-1">{item.owner.split(' ').map(x => x[0]).slice(0, 2).join('')}</span>{item.owner}</div></div><div className="detail-block"><label>SUMMARY</label><p className="detail-summary">{item.summary}</p></div><div className="timeline"><div className="timeline-title">Activity timeline <span>{item.updates?.length || 1} updates</span></div>{(item.updates?.length ? item.updates : [{ message: 'Incident created and assigned to ' + item.owner, at: item.createdAt || item.updatedAt }]).map((update, i) => <div className="timeline-row" key={i}><span className="timeline-icon"><Activity size={13} /></span><div><p>{update.message}</p><small>{timeAgo(update.at)}</small></div></div>)}<div className="timeline-row"><span className="timeline-icon initial"><Plus size={13} /></span><div><p>Incident opened</p><small>{timeAgo(item.createdAt || item.updatedAt)} · {item.owner}</small></div></div></div></div><div className="drawer-foot"><button className="secondary-button" onClick={onClose}>Close</button>{item.status !== 'Resolved' && <button className="primary-button" disabled={!connected} onClick={() => onStatus('Resolved')}><Check size={16} />Resolve incident</button>}</div></aside></div>;
}

export default App;
