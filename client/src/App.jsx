import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertCircle, ArrowDown, ArrowDownUp, ArrowRight, ArrowUpRight,
  Bell, BookOpen, Check, ChevronDown, CircleHelp, Clock3, Cloud, Command,
  ExternalLink, Filter, Gauge, LayoutDashboard, LifeBuoy, ListFilter, Plus,
  RefreshCw, Search, Server, Settings2, ShieldCheck, SlidersHorizontal,
  Sparkles, X
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '';
const STATUSES = ['Investigating', 'Identified', 'Monitoring', 'Resolved'];
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const PAGE_SIZE = 7;

async function request(path, options) {
  const response = await fetch(`${API}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `Request failed (${response.status})`);
  return body.data;
}

function timeAgo(value) {
  if (!value) return 'just now';
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  return `${Math.floor(minutes / 1440)} days ago`;
}

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

function App() {
  const [now, setNow] = useState(() => new Date());
  const [incidents, setIncidents] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All statuses');
  const [severity, setSeverity] = useState('All severities');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [activeView, setActiveView] = useState('Overview');
  const [modal, setModal] = useState('');
  const [selected, setSelected] = useState(null);
  const [toast, setToast] = useState(null);
  const [toastTimer, setToastTimer] = useState(null);
  const [menu, setMenu] = useState('');
  const [userName, setUserName] = useState(() => localStorage.getItem('cloudpulse-user') || 'Amisha Mehta');
  const searchRef = useRef(null);

  const notify = useCallback((message, kind = 'success') => {
    setToast({ message, kind });
    if (toastTimer) window.clearTimeout(toastTimer);
    setToastTimer(window.setTimeout(() => setToast(null), 3500));
  }, [toastTimer]);

  const refresh = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const items = await request('/incidents');
      setIncidents(items || []);
      setConnected(true);
      setError('');
    } catch (err) {
      setConnected(false);
      setError(err.message || 'Could not load incidents. Check the API connection.');
    } finally {
      if (!quiet) setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = window.setInterval(() => refresh(true), 30000);
    return () => window.clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const clock = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const handleShortcut = event => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') {
        setModal(''); setSelected(null); setMenu('');
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const results = incidents.filter(item => {
      const matchesText = !term || `${item.title} ${item.service} ${item.owner} ${item.summary}`.toLowerCase().includes(term);
      return matchesText && (status === 'All statuses' || item.status === status) &&
        (severity === 'All severities' || item.severity === severity);
    });
    return results.sort((a, b) => {
      if (sort === 'oldest') return new Date(a.updatedAt) - new Date(b.updatedAt);
      if (sort === 'severity') return SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity);
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
  }, [incidents, query, status, severity, sort]);

  useEffect(() => setPage(1), [query, status, severity, sort]);

  const active = incidents.filter(item => item.status !== 'Resolved');
  const critical = active.filter(item => item.severity === 'Critical').length;
  const resolvedToday = incidents.filter(item => item.status === 'Resolved' && sameDay(item.updatedAt || item.createdAt || Date.now(), Date.now())).length;
  const servicesCount = new Set(incidents.map(item => item.service).filter(Boolean)).size || 0;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const navigate = (view, target) => {
    setActiveView(view);
    setMenu('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const createIncident = async form => {
    try {
      const saved = await request('/incidents', { method: 'POST', body: JSON.stringify(form) });
      setIncidents(current => [saved, ...current]);
      setModal('');
      notify('Incident created and added to the response queue.');
      return true;
    } catch (err) {
      notify(err.message, 'error');
      return false;
    }
  };

  const updateStatus = async (item, nextStatus) => {
    if (nextStatus === item.status) return;
    try {
      const saved = await request(`/incidents/${item._id}`, { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
      let latest = saved;
      try {
        latest = await request(`/incidents/${item._id}/updates`, { method: 'POST', body: JSON.stringify({ message: `Status changed from ${item.status} to ${nextStatus}.` }) });
      } catch { /* Keep the successful status change if the timeline note cannot be added. */ }
      setIncidents(current => current.map(row => row._id === latest._id ? latest : row));
      setSelected(latest);
      notify(`Incident moved to ${nextStatus}.`);
    } catch (err) { notify(err.message, 'error'); }
  };

  const addUpdate = async (item, message) => {
    try {
      const saved = await request(`/incidents/${item._id}/updates`, { method: 'POST', body: JSON.stringify({ message }) });
      setIncidents(current => current.map(row => row._id === saved._id ? saved : row));
      setSelected(saved);
      notify('Update added to the incident timeline.');
      return true;
    } catch (err) { notify(err.message, 'error'); return false; }
  };

  const saveSettings = name => {
    const cleanName = name.trim() || 'Amisha Mehta';
    setUserName(cleanName);
    localStorage.setItem('cloudpulse-user', cleanName);
    setModal('');
    notify('Your workspace profile was updated.');
  };

  const dateLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata' }).format(now).toUpperCase();
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(now));
  const greeting = hour < 5 || hour >= 21 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return <div className="app-shell" onClick={() => menu && setMenu('')}>
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate('Overview', 'top')} aria-label="CloudPulse overview">
        <span className="brand-mark"><Activity size={19} strokeWidth={2.5} /></span>
        <span className="brand-copy">cloud<span>pulse</span><small>INCIDENT RESPONSE</small></span>
      </button>
      <button className="workspace-switch" onClick={event => { event.stopPropagation(); setMenu(menu === 'workspace' ? '' : 'workspace'); }}>
        <span className="workspace-icon">F</span><span className="workspace-copy"><b>Frigga Cloud</b><small>Engineering workspace</small></span><ChevronDown size={15} />
      </button>
      {menu === 'workspace' && <div className="sidebar-popover workspace-popover"><small>ACTIVE WORKSPACE</small><b><span className="workspace-icon tiny">F</span> Frigga Cloud</b><button onClick={() => { setModal('settings'); setMenu(''); }}>Workspace preferences <ArrowRight size={14} /></button></div>}
      <div className="nav-label">WORKSPACE</div>
      <nav className="side-nav" aria-label="Workspace navigation">
        <NavButton label="Overview" icon={<LayoutDashboard size={17} />} active={activeView === 'Overview'} onClick={() => navigate('Overview', 'top')} />
        <NavButton label="Incidents" icon={<AlertCircle size={17} />} active={activeView === 'Incidents'} count={active.length} onClick={() => navigate('Incidents', 'incidents')} />
        <NavButton label="Services" icon={<Cloud size={17} />} active={activeView === 'Services'} onClick={() => navigate('Services', 'services')} />
        <NavButton label="Analytics" icon={<Gauge size={17} />} active={activeView === 'Analytics'} onClick={() => navigate('Analytics', 'analytics')} />
      </nav>
      <div className="nav-label nav-label-spaced">PREFERENCES</div>
      <nav className="side-nav">
        <NavButton label="Settings" icon={<Settings2 size={17} />} onClick={() => setModal('settings')} />
        <NavButton label="Help center" icon={<CircleHelp size={17} />} onClick={() => setModal('help')} />
      </nav>
      <div className="sidebar-bottom">
        <div className={`connection-card ${connected ? 'connected' : 'disconnected'}`}><span className="connection-icon">{connected ? <ShieldCheck size={16} /> : <AlertCircle size={16} />}</span><div><b>{connected ? 'Database connected' : 'Connection needed'}</b><small>{connected ? 'Changes are being saved' : 'Check API and database'}</small></div><span className="connection-dot" /></div>
        <button className="profile-button" onClick={() => setModal('settings')}><span className="avatar">{initials(userName)}</span><span className="profile-copy"><b>{userName}</b><small>Workspace profile</small></span><span className="profile-dots">•••</span></button>
      </div>
    </aside>

    <main className="main" id="top">
      <header className="topbar">
        <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><b>{activeView}</b></div>
        <div className="top-actions">
          <button className="sync-button" onClick={() => refresh()} disabled={loading} title="Refresh incidents"><RefreshCw size={14} className={loading ? 'spin' : ''} /><span>{loading ? 'Syncing' : 'Sync'}</span></button>
          <span className={`live-chip ${connected ? 'is-live' : 'is-offline'}`}><i />{connected ? 'Live data' : 'API offline'}</span>
          <div className="menu-anchor"><button className="icon-button notification-button" aria-label="Notifications" onClick={event => { event.stopPropagation(); setMenu(menu === 'notifications' ? '' : 'notifications'); }}><Bell size={18} />{active.length > 0 && <i className="notification-dot" />}</button>
            {menu === 'notifications' && <div className="top-popover notification-popover" onClick={event => event.stopPropagation()}><div className="popover-head"><div><b>Attention needed</b><small>{active.length} open incidents</small></div><span className="popover-count">{active.length}</span></div>{active.slice(0, 4).map(item => <button className="notification-item" key={item._id} onClick={() => { setSelected(item); setMenu(''); }}><span className={`severity-mark ${item.severity.toLowerCase()}`} /><span><b>{item.title}</b><small>{item.service} · {item.status} · {timeAgo(item.updatedAt)}</small></span><ArrowUpRight size={14} /></button>)}{!active.length && <p className="popover-empty">You’re all caught up. No open incidents.</p>}<button className="popover-link" onClick={() => navigate('Incidents', 'incidents')}>Review incident queue <ArrowRight size={14} /></button></div>}
          </div>
          <button className="top-avatar" onClick={() => setModal('settings')} title="Profile settings">{initials(userName)}</button>
        </div>
      </header>

      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" />{activeView === 'Overview' ? dateLabel : 'CLOUDPULSE WORKSPACE'}</div><h1>{activeView === 'Overview' ? <>{greeting}, {userName.split(' ')[0]} <span className="wave">✳</span></> : activeView}</h1><p>{activeView === 'Overview' ? 'Here’s your incident response at a glance.' : pageDescription(activeView)}</p></div>{(activeView === 'Overview' || activeView === 'Incidents') && <button className="primary-button" onClick={() => setModal('create')}><Plus size={17} />Create incident</button>}</div>
        {!connected && <div className="connection-banner"><span className="banner-icon"><AlertCircle size={17} /></span><div><b>Live data isn’t available right now</b><p>{error || 'Check that the API is running and MongoDB is connected.'}</p></div><button className="banner-action" onClick={() => refresh()}><RefreshCw size={14} />Try again</button></div>}

        {activeView === 'Overview' && <>
        <section className="metrics" aria-label="Incident summary">
          <Metric label="Open incidents" value={active.length} icon={<Activity size={17} />} note="Across all services" tone="blue" onClick={() => { setStatus('All statuses'); setSeverity('All severities'); setQuery(''); navigate('Incidents', 'incidents'); }} />
          <Metric label="Critical priority" value={critical} icon={<AlertCircle size={17} />} note={critical ? 'Needs immediate attention' : 'No critical incidents'} tone="red" onClick={() => { setStatus('All statuses'); setSeverity('Critical'); setQuery(''); navigate('Incidents', 'incidents'); }} />
          <Metric label="Resolved today" value={resolvedToday} icon={<Check size={17} />} note="Closed by your team" tone="green" onClick={() => { setStatus('Resolved'); setSeverity('All severities'); setQuery(''); navigate('Incidents', 'incidents'); }} />
          <Metric label="Services affected" value={new Set(active.map(item => item.service)).size} icon={<Cloud size={17} />} note={`${servicesCount} services in your queue`} tone="purple" onClick={() => navigate('Services', 'services')} />
        </section>
        <section className="dashboard-welcome"><div className="dashboard-welcome-copy"><span className="welcome-icon"><Sparkles size={17} /></span><div><b>Your response room is ready</b><p>Review the latest work here, then open Incidents, Services, or Analytics for the full view.</p></div></div><button className="secondary-button" onClick={() => navigate('Incidents', 'incidents')}>Open incident queue <ArrowRight size={14} /></button></section>
        <section className="dashboard-activity"><div className="section-head"><div><span className="section-kicker">LATEST UPDATES</span><h2>Recent incident activity</h2><p>New status changes and responder notes.</p></div><button className="secondary-button" onClick={() => setModal('activity')}>View activity <ArrowRight size={14} /></button></div><ActivityList incidents={incidents} onSelect={item => setSelected(item)} /></section>
        </>}

        {activeView === 'Incidents' && <>
        <section className="section-head" id="incidents"><div><div className="section-title-row"><span className="section-kicker">RESPONSE QUEUE</span><span className="section-count">{filtered.length}</span></div><h2>Incident overview</h2><p>Stay on top of active work and keep every response moving.</p></div><div className="section-actions"><span className="updated-label"><span className={connected ? 'tiny-green' : 'tiny-amber'} />{connected ? 'Synced just now' : 'Showing last loaded data'}</span><button className="secondary-button" onClick={() => setModal('activity')}><Activity size={15} />Activity log</button></div></section>

        <section className="incident-panel">
          <div className="table-toolbar"><label className="search-wrap"><Search size={16} /><input ref={searchRef} aria-label="Search incidents" placeholder="Search incidents, services, owners…" value={query} onChange={event => setQuery(event.target.value)} /><kbd><Command size={10} /> K</kbd>{query && <button className="clear-search" aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button>}</label>
            <div className="filters"><Filter size={15} /><select aria-label="Filter by status" value={status} onChange={event => setStatus(event.target.value)}><option>All statuses</option>{STATUSES.map(item => <option key={item}>{item}</option>)}</select><span className="filter-divider" /><select aria-label="Filter by severity" value={severity} onChange={event => setSeverity(event.target.value)}><option>All severities</option>{SEVERITIES.map(item => <option key={item}>{item}</option>)}</select><div className="menu-anchor"><button className={`filter-more ${menu === 'sort' ? 'active' : ''}`} aria-label="Sort and filter options" onClick={event => { event.stopPropagation(); setMenu(menu === 'sort' ? '' : 'sort'); }}><SlidersHorizontal size={15} /></button>{menu === 'sort' && <div className="sort-menu" onClick={event => event.stopPropagation()}><span>SORT BY</span><button className={sort === 'newest' ? 'selected' : ''} onClick={() => { setSort('newest'); setMenu(''); }}>Recently updated {sort === 'newest' && <Check size={14} />}</button><button className={sort === 'oldest' ? 'selected' : ''} onClick={() => { setSort('oldest'); setMenu(''); }}>Oldest updated {sort === 'oldest' && <Check size={14} />}</button><button className={sort === 'severity' ? 'selected' : ''} onClick={() => { setSort('severity'); setMenu(''); }}>Highest severity {sort === 'severity' && <Check size={14} />}</button><div className="sort-divider" /><button onClick={() => { setQuery(''); setStatus('All statuses'); setSeverity('All severities'); setSort('newest'); setMenu(''); }}>Reset all filters <X size={14} /></button></div>}</div></div>
          </div>
          <div className="table-scroll"><table><thead><tr><th className="incident-col">INCIDENT</th><th>PRIORITY</th><th>STATUS</th><th>OWNER</th><th>LAST UPDATED</th><th aria-label="Open incident" /></tr></thead><tbody>
            {loading && incidents.length === 0 ? <tr><td colSpan="6" className="empty-state"><span className="loading-ring" />Loading incidents…</td></tr> : pageItems.map(item => <tr key={item._id} onClick={() => setSelected(item)} tabIndex="0" onKeyDown={event => event.key === 'Enter' && setSelected(item)}>
              <td><div className="incident-name"><span className={`incident-indicator ${item.severity.toLowerCase()}`} /><div><b>{item.title}</b><small>{item.service}<span>·</span>{incidentCode(item._id)}</small></div></div></td><td><Severity severity={item.severity} /></td><td><Status status={item.status} /></td><td><div className="owner"><span className={`owner-avatar color-${item.owner.length % 4}`}>{initials(item.owner)}</span>{item.owner}</div></td><td className="updated-cell"><Clock3 size={13} />{timeAgo(item.updatedAt)}</td><td><button className="row-open" aria-label={`Open ${item.title}`} onClick={event => { event.stopPropagation(); setSelected(item); }}><ArrowUpRight size={16} /></button></td>
            </tr>)}
            {!loading && !pageItems.length && <tr><td colSpan="6" className="empty-state"><span className="empty-icon"><Search size={20} /></span><b>No incidents found</b><span>Try changing your search or filters.</span>{(query || status !== 'All statuses' || severity !== 'All severities') && <button onClick={() => { setQuery(''); setStatus('All statuses'); setSeverity('All severities'); }}>Clear filters</button>}</td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>Showing <b>{filtered.length ? (page - 1) * PAGE_SIZE + 1 : 0}–{Math.min(page * PAGE_SIZE, filtered.length)}</b> of <b>{filtered.length}</b> incidents</span><div className="pagination"><button disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} aria-label="Previous page"><ArrowDown size={14} className="rotate" /></button><span>Page <b>{page}</b> of <b>{totalPages}</b></span><button disabled={page >= totalPages} onClick={() => setPage(value => Math.min(totalPages, value + 1))} aria-label="Next page"><ArrowDown size={14} className="flip" /></button></div><button className="view-all" onClick={() => { setQuery(''); setStatus('All statuses'); setSeverity('All severities'); setSort('newest'); setPage(1); }}>Clear filters <X size={14} /></button></div>
        </section>
        </>}

        {activeView === 'Services' && <ServicesPage incidents={incidents} active={active} critical={critical} onOpenIncidents={service => { setQuery(service || ''); setStatus('All statuses'); setSeverity('All severities'); navigate('Incidents', 'incidents'); }} />}
        {activeView === 'Analytics' && <AnalyticsPage incidents={incidents} active={active} resolvedToday={resolvedToday} onHelp={() => setModal('help')} />}

        <footer className="footer"><span>CloudPulse <b>·</b> Calm, clear incident response.</span><span><button onClick={() => setModal('help')}>Documentation <ExternalLink size={12} /></button><button onClick={() => refresh()}><span className={connected ? 'tiny-green' : 'tiny-amber'} />System status</button></span></footer>
      </div>
    </main>

    {modal === 'create' && <CreateIncident onClose={() => setModal('')} onSave={createIncident} />}
    {modal === 'settings' && <SettingsModal name={userName} connected={connected} onClose={() => setModal('')} onSave={saveSettings} />}
    {modal === 'help' && <HelpModal onClose={() => setModal('')} />}
    {modal === 'activity' && <ActivityModal incidents={incidents} onClose={() => setModal('')} onSelect={item => { setSelected(item); setModal(''); }} />}
    {selected && <IncidentDetail item={incidents.find(row => row._id === selected._id) || selected} connected={connected} onClose={() => setSelected(null)} onStatus={next => updateStatus(incidents.find(row => row._id === selected._id) || selected, next)} onAddUpdate={message => addUpdate(incidents.find(row => row._id === selected._id) || selected, message)} />}
    {toast && <div className={`toast ${toast.kind}`} role="status"><span>{toast.kind === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}</span>{toast.message}<button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={15} /></button></div>}
  </div>;
}

export default App;

function initials(name = '') { return name.split(/\s+/).filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase() || 'AM'; }
function incidentCode(id) { return `INC-${String(id || '').slice(-5).toUpperCase()}`; }
function NavButton({ label, icon, active, count, onClick }) { return <button className={`nav-item ${active ? 'active' : ''}`} aria-label={label} title={label} onClick={onClick}>{icon}<span>{label}</span>{count > 0 && <span className="nav-count">{count}</span>}{active && <i className="nav-active-dot" />}</button>; }
function Severity({ severity }) { return <span className={`severity-pill ${severity.toLowerCase()}`}><i />{severity}</span>; }
function Status({ status }) { return <span className={`status-pill ${status.toLowerCase()}`}><i />{status}</span>; }
function Metric({ label, value, icon, note, tone, onClick }) { return <button className={`metric-card ${tone}`} onClick={onClick}><span className={`metric-icon ${tone}`}>{icon}</span><span className="metric-label">{label}</span><b className="metric-value">{value}</b><span className="metric-note">{note}</span><span className={`metric-spark ${tone}`}><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d={tone === 'red' ? 'M0 23 C15 20 20 25 34 16 S50 19 64 11 S79 17 100 4' : 'M0 22 C15 24 21 15 34 19 S50 10 64 14 S82 6 100 8'} /></svg></span><ArrowUpRight className="metric-open" size={14} /></button>; }

function serviceRows(incidents) {
  const counts = new Map();
  incidents.filter(item => item.status !== 'Resolved').forEach(item => counts.set(item.service, (counts.get(item.service) || 0) + 1));
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, open]) => ({ name, open, health: open > 1 ? 76 : 91 }));
}

function ActivityList({ incidents, onSelect }) {
  const rows = incidents.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 4);
  if (!rows.length) return <div className="activity-empty"><Activity size={18} /><span>No incident activity yet.</span><small>Create an incident to start a response timeline.</small></div>;
  return <div className="activity-list">{rows.map((item, index) => {
    const lastUpdate = item.updates?.[item.updates.length - 1];
    return <button className="activity-event" key={item._id} onClick={() => onSelect(item)}><span className={`activity-node node-${index % 3}`}><Activity size={12} /></span><span className="activity-copy"><b>{item.owner}</b><span>{lastUpdate?.message || `${item.status} · ${item.title}`}</span><small>{item.service} · {timeAgo(lastUpdate?.at || item.updatedAt)}</small></span><ArrowUpRight size={14} /></button>;
  })}</div>;
}

function pageDescription(view) {
  return {
    Incidents: 'Search, triage, and update every active response.',
    Services: 'See which services are involved in the current incident queue.',
    Analytics: 'Understand incident volume, priority, and resolution status.'
  }[view] || 'Cloud operations workspace';
}

function ServicesPage({ incidents, active, critical, onOpenIncidents }) {
  const services = [...new Set(incidents.map(item => item.service).filter(Boolean))].sort().map(name => {
    const records = incidents.filter(item => item.service === name);
    const open = records.filter(item => item.status !== 'Resolved');
    return { name, total: records.length, open: open.length, critical: open.filter(item => item.severity === 'Critical').length, latest: records.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0] };
  });
  return <div className="page-stack">
    <section className="page-summary-row"><InfoCard label="Services with incidents" value={services.length} note="Based on saved incident records" icon={<Cloud size={18} />} tone="blue" /><InfoCard label="Currently affected" value={services.filter(item => item.open).length} note="At least one open incident" icon={<Activity size={18} />} tone="purple" /><InfoCard label="Critical response" value={critical} note={`${active.length} open incidents total`} icon={<AlertCircle size={18} />} tone="red" /></section>
    <section className="page-section"><div className="page-section-heading"><div><span className="section-kicker">SERVICE DIRECTORY</span><h2>Services in the response queue</h2><p>Status here is derived from incidents in CloudPulse. This app does not collect live infrastructure health.</p></div><span className="section-count">{services.length} services</span></div>
      {services.length ? <div className="service-directory">{services.map(service => <article className="directory-card" key={service.name}><div className="directory-card-head"><span className={`directory-icon ${service.open ? 'has-open' : ''}`}><Server size={19} /></span><span className={`directory-status ${service.open ? 'status-warning' : 'status-healthy'}`}><i />{service.open ? 'Incident open' : 'Resolved'}</span></div><h3>{service.name}</h3><p>{service.total} incident record{service.total === 1 ? '' : 's'} · {service.open} open</p><div className="directory-metric"><span>Priority</span>{service.critical ? <Severity severity="Critical" /> : service.open ? <span className="normal-priority">Response in progress</span> : <span className="normal-priority">No active incidents</span>}</div><div className="directory-foot"><span>Last updated {timeAgo(service.latest?.updatedAt)}</span><button onClick={() => onOpenIncidents(service.name)}>View incidents <ArrowRight size={14} /></button></div></article>)}</div> : <div className="page-empty"><Cloud size={24} /><b>No service records yet</b><p>Create an incident and add a service to see it listed here.</p><button className="primary-button" onClick={() => onOpenIncidents('')}>Browse incidents</button></div>}
    </section>
  </div>;
}

function AnalyticsPage({ incidents, active, resolvedToday, onHelp }) {
  const statusRows = STATUSES.map(name => ({ name, count: incidents.filter(item => item.status === name).length }));
  const severityRows = SEVERITIES.map(name => ({ name, count: incidents.filter(item => item.severity === name).length }));
  const maxStatus = Math.max(...statusRows.map(row => row.count), 1);
  const maxSeverity = Math.max(...severityRows.map(row => row.count), 1);
  const trend = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() - (6 - index));
    const count = incidents.filter(item => item.createdAt && new Date(item.createdAt).toDateString() === date.toDateString()).length;
    return { day: date.toLocaleDateString('en-US', { weekday: 'short' }), count };
  });
  const peak = Math.max(...trend.map(item => item.count), 1);
  const resolved = incidents.filter(item => item.status === 'Resolved').length;
  return <div className="page-stack" id="analytics">
    <section className="page-summary-row"><InfoCard label="Incident records" value={incidents.length} note="Saved in this workspace" icon={<Activity size={18} />} tone="blue" /><InfoCard label="Open right now" value={active.length} note="Not yet resolved" icon={<AlertCircle size={18} />} tone="red" /><InfoCard label="Resolved today" value={resolvedToday} note={`${resolved} resolved in total`} icon={<Check size={18} />} tone="green" /></section>
    <section className="page-section"><div className="page-section-heading"><div><span className="section-kicker">INCIDENT ANALYTICS</span><h2>Response patterns</h2><p>Counts are calculated from the incident records stored in this workspace.</p></div><button className="secondary-button" onClick={onHelp}><CircleHelp size={15} />About these metrics</button></div>
      <div className="analytics-grid"><article className="analytics-card trend-card"><div className="analytics-card-title"><div><h3>Incidents created</h3><p>Daily count · last 7 days</p></div><span className="mini-icon blue-icon"><ArrowDownUp size={16} /></span></div><div className="trend-chart">{trend.map(item => <div className="trend-column" key={item.day} title={`${item.count} incidents on ${item.day}`}><b>{item.count}</b><div className="trend-track"><i style={{ height: `${Math.max(7, (item.count / peak) * 100)}%` }} /></div><span>{item.day}</span></div>)}</div><p className="chart-note">This chart uses each incident’s creation date. It does not represent service uptime.</p></article>
        <article className="analytics-card"><div className="analytics-card-title"><div><h3>By status</h3><p>Current workflow stage</p></div><span className="mini-icon violet-icon"><ListFilter size={16} /></span></div><Distribution rows={statusRows} max={maxStatus} kind="status" /></article>
        <article className="analytics-card"><div className="analytics-card-title"><div><h3>By priority</h3><p>Incident severity mix</p></div><span className="mini-icon red-icon"><AlertCircle size={16} /></span></div><Distribution rows={severityRows} max={maxSeverity} kind="severity" /></article>
        <article className="analytics-card telemetry-card"><div className="telemetry-icon"><Gauge size={20} /></div><h3>Uptime monitoring isn’t connected</h3><p>CloudPulse currently tracks incident workflows. It has no infrastructure monitoring source, so uptime percentages would be misleading.</p><button onClick={onHelp}>See project limitations <ArrowRight size={14} /></button></article>
      </div>
    </section>
  </div>;
}

function InfoCard({ label, value, note, icon, tone }) { return <article className="info-card"><span className={`info-card-icon ${tone}`}>{icon}</span><div><span>{label}</span><b>{value}</b><small>{note}</small></div></article>; }
function Distribution({ rows, max, kind }) { return <div className="distribution-list">{rows.map(row => <div className="distribution-row" key={row.name}><div><span>{row.name}</span><b>{row.count}</b></div><div className="distribution-track"><i className={`${kind} ${row.name.toLowerCase()}`} style={{ width: `${row.count ? Math.max(4, (row.count / max) * 100) : 0}%` }} /></div></div>)}</div>; }

function CreateIncident({ onClose, onSave }) {
  const [form, setForm] = useState({ title: '', service: '', severity: 'Medium', owner: localStorage.getItem('cloudpulse-user') || 'Amisha Mehta', summary: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = event => setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async event => {
    event.preventDefault(); setError('');
    if (form.title.trim().length < 4) return setError('Use at least 4 characters for the incident title.');
    if (!form.service.trim()) return setError('Enter the affected service.');
    if (!form.owner.trim()) return setError('Enter an incident owner.');
    if (form.summary.trim().length < 10) return setError('Add at least 10 characters of useful incident context.');
    setBusy(true); const saved = await onSave({ ...form, title: form.title.trim(), service: form.service.trim(), owner: form.owner.trim(), summary: form.summary.trim() }); setBusy(false);
    if (!saved) setError('The incident could not be saved. Check the error message and try again.');
  };
  return <ModalFrame onClose={onClose} labelledBy="create-title"><form className="modal-card" onSubmit={submit}><ModalHeader eyebrow="NEW RESPONSE" title="Create an incident" subtitle="Give responders a clear starting point." onClose={onClose} id="create-title" /><div className="modal-body"><label>Incident title<input autoFocus name="title" placeholder="e.g. Elevated API latency in us-east-1" value={form.title} onChange={change} maxLength="100" minLength="4" required /><small>Specific titles help your team scan the queue.</small></label><div className="form-row"><label>Affected service<input name="service" placeholder="e.g. Public API" value={form.service} onChange={change} maxLength="80" required /></label><label>Priority<select name="severity" value={form.severity} onChange={change}>{SEVERITIES.map(item => <option key={item}>{item}</option>)}</select></label></div><label>Owner<input name="owner" placeholder="Responder name" value={form.owner} onChange={change} maxLength="60" required /></label><label>Summary<textarea name="summary" placeholder="What is impacted? What do you know so far?" value={form.summary} onChange={change} rows="4" minLength="10" maxLength="1000" required /><small>{form.summary.length}/1000 characters · minimum 10</small></label>{error && <p className="form-error"><AlertCircle size={15} />{error}</p>}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? <><span className="button-spinner" />Saving…</> : <><Plus size={16} />Create incident</>}</button></div></form></ModalFrame>;
}

function IncidentDetail({ item, connected, onClose, onStatus, onAddUpdate }) {
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const updates = item.updates || [];
  const submit = async event => { event.preventDefault(); if (note.trim().length < 3) return; setSaving(true); const ok = await onAddUpdate(note.trim()); if (ok) setNote(''); setSaving(false); };
  return <div className="drawer-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><aside className="detail-drawer" role="dialog" aria-modal="true" aria-label="Incident details"><div className="drawer-head"><div><span className="drawer-label">INCIDENT DETAILS</span><small>{incidentCode(item._id)}</small></div><button className="close-button" onClick={onClose} aria-label="Close details"><X size={18} /></button></div><div className="drawer-content"><div className="drawer-status-row"><Severity severity={item.severity} /><span className="drawer-updated"><Clock3 size={13} />{timeAgo(item.updatedAt)}</span></div><h2>{item.title}</h2><div className="detail-meta"><span><Cloud size={14} />{item.service}</span><span>Opened {timeAgo(item.createdAt || item.updatedAt)}</span></div><div className="detail-block"><label>STATUS</label><div className="status-select-wrap"><Status status={item.status} /><select aria-label="Update incident status" value={item.status} disabled={!connected} onChange={event => onStatus(event.target.value)}>{STATUSES.map(value => <option key={value}>{value}</option>)}</select><ChevronDown size={14} /></div></div><div className="detail-block"><label>INCIDENT OWNER</label><div className="owner detail-owner"><span className="owner-avatar color-1">{initials(item.owner)}</span>{item.owner}</div></div><div className="detail-block"><label>SUMMARY</label><p className="detail-summary">{item.summary}</p></div><div className="timeline"><div className="timeline-title">Activity timeline <span>{updates.length + 1} events</span></div><div className="timeline-row"><span className="timeline-icon initial"><Plus size={13} /></span><div><p>Incident opened by {item.owner}</p><small>{timeAgo(item.createdAt || item.updatedAt)}</small></div></div>{updates.slice().reverse().map((update, index) => <div className="timeline-row" key={`${update.at}-${index}`}><span className="timeline-icon"><Activity size={13} /></span><div><p>{update.message}</p><small>{timeAgo(update.at)}</small></div></div>)}</div><form className="update-form" onSubmit={submit}><label htmlFor="incident-update">Add a timeline update</label><textarea id="incident-update" value={note} onChange={event => setNote(event.target.value)} rows="3" maxLength="500" placeholder="Share a finding or next step…" disabled={!connected} /><div><small>{note.length}/500 · at least 3 characters</small><button className="primary-button" disabled={!connected || saving || note.trim().length < 3}>{saving ? 'Adding…' : <><Plus size={14} />Add update</>}</button></div></form></div><div className="drawer-foot"><button className="secondary-button" onClick={onClose}>Close</button>{item.status !== 'Resolved' && <button className="primary-button" disabled={!connected} onClick={() => onStatus('Resolved')}><Check size={16} />Resolve incident</button>}</div></aside></div>;
}

function ModalFrame({ children, onClose, labelledBy }) { return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><div role="dialog" aria-modal="true" aria-labelledby={labelledBy}>{children}</div></div>; }
function ModalHeader({ eyebrow, title, subtitle, onClose, id }) { return <div className="modal-head"><div><span className="modal-kicker">{eyebrow}</span><h2 id={id}>{title}</h2><p>{subtitle}</p></div><button type="button" className="close-button" onClick={onClose} aria-label="Close dialog"><X size={18} /></button></div>; }

function SettingsModal({ name, connected, onClose, onSave }) {
  const [draft, setDraft] = useState(name);
  return <ModalFrame onClose={onClose} labelledBy="settings-title"><form className="modal-card settings-card" onSubmit={event => { event.preventDefault(); onSave(draft); }}><ModalHeader eyebrow="WORKSPACE PREFERENCES" title="Profile settings" subtitle="Personalize how your name appears in incident records." onClose={onClose} id="settings-title" /><div className="modal-body"><label>Display name<input autoFocus value={draft} onChange={event => setDraft(event.target.value)} maxLength="60" required /></label><div className={`settings-note ${connected ? '' : 'settings-offline'}`}><ShieldCheck size={17} /><span><b>{connected ? 'Database connected' : 'API connection unavailable'}</b><small>{connected ? 'Incident changes are saved to the configured database.' : 'Changes cannot be saved until the API and database reconnect.'}</small></span></div><p className="settings-help">This profile name is stored in this browser only. It is used as the default owner when you create an incident.</p></div><div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button"><Check size={15} />Save profile</button></div></form></ModalFrame>;
}

function HelpModal({ onClose }) { return <ModalFrame onClose={onClose} labelledBy="help-title"><div className="modal-card"><ModalHeader eyebrow="CLOUDPULSE GUIDE" title="A calmer response workflow" subtitle="Use the workspace to keep the response clear and moving." onClose={onClose} id="help-title" /><div className="help-list"><HelpRow icon={<Search size={17} />} title="Find an incident" text="Search by incident, service, owner, or summary. Use status and priority filters to narrow the response queue." /><HelpRow icon={<Activity size={17} />} title="Keep the timeline current" text="Open an incident, change its status, and add findings or next steps to its activity timeline." /><HelpRow icon={<ShieldCheck size={17} />} title="Confirm changes are saved" text="The Live data badge means the API is connected. Refresh the page to confirm MongoDB-backed changes persist." /></div><div className="modal-actions"><button className="primary-button" onClick={onClose}>Got it</button></div></div></ModalFrame>; }
function HelpRow({ icon, title, text }) { return <div className="help-row"><span>{icon}</span><div><b>{title}</b><p>{text}</p></div></div>; }

function ActivityModal({ incidents, onClose, onSelect }) {
  const rows = incidents.slice().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  return <ModalFrame onClose={onClose} labelledBy="activity-title"><div className="modal-card activity-modal"><ModalHeader eyebrow="TEAM ACTIVITY" title="Incident activity" subtitle="Recent changes across the response queue." onClose={onClose} id="activity-title" /><div className="full-activity-list">{rows.length ? rows.map(item => <button key={item._id} className="full-activity-item" onClick={() => onSelect(item)}><span className={`severity-mark ${item.severity.toLowerCase()}`} /><span><b>{item.title}</b><small>{item.owner} · {item.service} · {item.status}</small></span><time>{timeAgo(item.updatedAt)}</time><ArrowUpRight size={15} /></button>) : <div className="activity-empty"><Activity size={18} /><span>No activity yet.</span><small>New incident work will appear here.</small></div>}</div><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Close</button></div></div></ModalFrame>;
}
