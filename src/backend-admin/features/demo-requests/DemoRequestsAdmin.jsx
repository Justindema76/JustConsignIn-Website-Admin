import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, ChevronLeft, ChevronRight, Inbox, Phone, RefreshCw, Search, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AdminAuthContext';
import DemoRequestConversation from './components/DemoRequestConversation';
import { saveDraft } from './drafts';
import DemoRequestScheduler from './components/DemoRequestScheduler';
import { usePhoneDetail } from '../../hooks/usePhoneDetail';
import { isFollowUpDue } from './conversation';
import './demoPage.css';
import {
  checkDemoRequestReplies,
  deleteDemoRequest,
  loadDemoRequestEmails,
  loadDemoRequests,
  updateDemoRequest,
} from './demoRequests.service';

const STATUS_OPTIONS = [
  ['new', 'New'],
  ['contacted', 'Contacted'],
  ['scheduled', 'Scheduled'],
  ['completed', 'Completed'],
  ['archived', 'Archived'],
];

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function statusLabel(status) {
  return STATUS_OPTIONS.find(([key]) => key === status)?.[1] || status || 'New';
}

export default function DemoRequestsAdmin() {
  const { accessToken } = useAuth();
  const [requests, setRequests] = useState([]);
  const { phone, openId, linkedId, open, close } = usePhoneDetail();
  const [selectedId, setSelectedId] = useState(linkedId);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [draftStatus, setDraftStatus] = useState('new');
  const [draftNext, setDraftNext] = useState('');
  const [draftDue, setDraftDue] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [emails, setEmails] = useState([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [mailChecks, setMailChecks] = useState(0);

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError('');
    try {
      const rows = await loadDemoRequests(accessToken);
      setRequests(rows);
      setSelectedId(current => current && rows.some(row => row.id === current) ? current : (rows[0]?.id || ''));
    } catch (err) {
      setError(err.message || 'Unable to load demo requests.');
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => { refresh(); }, [refresh]);

  const refreshQuietly = useCallback(() => {
    loadDemoRequests(accessToken).then(setRequests).catch(() => {});
    setMailChecks(count => count + 1);
  }, [accessToken]);

  // Look for new mail once the list is up. The page only reloads if there is any.
  useEffect(() => {
    if (!accessToken) return;
    checkDemoRequestReplies(accessToken)
      .then(({ inbox }) => { if (inbox?.saved || inbox?.savedSent) refreshQuietly(); })
      .catch(() => {});
  }, [accessToken, refreshQuietly]);

  const markRepliesSeen = useCallback(id => {
    setRequests(rows => rows.some(row => row.id === id && row.reply_unseen) ? rows.map(row => row.id === id ? { ...row, reply_unseen: false } : row) : rows);
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return requests.filter(request => {
      if (statusFilter === 'active' && request.status === 'archived') return false;
      if (statusFilter !== 'all' && statusFilter !== 'active' && request.status !== statusFilter) return false;
      if (!needle) return true;
      return [request.first_name, request.last_name, request.business_name, request.email, request.phone, request.shopify_status, request.interest, request.message]
        .filter(Boolean).join(' ').toLowerCase().includes(needle);
    });
  }, [requests, query, statusFilter]);

  const selected = phone ? requests.find(request => request.id === openId) || null : requests.find(request => request.id === selectedId) || filtered[0] || null;

  useEffect(() => {
    if (!selected) {
      setEmails([]);
      return;
    }
    setSelectedId(selected.id);
    setDraftStatus(selected.status || 'new');
    setDraftNext(selected.next_step || '');
    setDraftDue(selected.follow_up_due || '');
  }, [selected?.id, selected?.status, selected?.next_step, selected?.follow_up_due]);

  useEffect(() => {
    setSuccess('');
    setScheduleOpen(false);
  }, [selected?.id]);

  const refreshEmails = useCallback(async requestId => {
    if (!accessToken || !requestId) {
      setEmails([]);
      return;
    }
    setEmailsLoading(true);
    try {
      const rows = await loadDemoRequestEmails(accessToken, requestId);
      setEmails(rows);
    } catch (err) {
      setError(err?.message || 'Unable to load email history.');
    } finally {
      setEmailsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    if (selected?.id) refreshEmails(selected.id);
    else setEmails([]);
  }, [selected?.id, refreshEmails, mailChecks]);

  // Never show one person's emails under another while the next set loads.
  const requestEmails = useMemo(() => emails.filter(email => email.demo_request_id === selected?.id), [emails, selected?.id]);

  const counts = useMemo(() => ({
    total: requests.length,
    new: requests.filter(request => request.status === 'new').length,
    active: requests.filter(request => !['completed', 'archived'].includes(request.status)).length,
    completed: requests.filter(request => request.status === 'completed').length,
  }), [requests]);

  const save = async () => {
    if (!selected || !accessToken) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateDemoRequest(accessToken, {
        id: selected.id,
        status: draftStatus,
        nextStep: draftNext,
        followUpDue: draftDue,
      });
      setRequests(rows => rows.map(row => row.id === updated.id ? updated : row));
      setSuccess('Follow-up saved.');
    } catch (err) {
      setError(err.message || 'Unable to save demo request.');
    } finally {
      setSaving(false);
    }
  };

  const handleEmailSent = payload => {
    if (payload?.email) setEmails(current => [payload.email, ...current.filter(item => item.id !== payload.email.id)]);
    if (payload?.request && selected) {
      setRequests(rows => rows.map(row => row.id === selected.id ? { ...row, ...payload.request } : row));
      setDraftStatus(payload.request.status || draftStatus);
    }
    setSuccess(`Email sent to ${selected?.email || 'customer'}.`);
  };

  const handleScheduled = payload => {
    if (payload?.request && selected) {
      setRequests(rows => rows.map(row => row.id === selected.id ? { ...row, ...payload.request } : row));
      setDraftStatus(payload.request.status || 'scheduled');
    }
    if (payload?.email) setEmails(current => [payload.email, ...current.filter(item => item.id !== payload.email.id)]);
    setScheduleOpen(false);
    if (payload?.emailSent === false) {
      setSuccess('Demo schedule saved.');
      setError(payload.warning || 'The schedule was saved, but the confirmation email could not be sent.');
    } else {
      setError('');
      setSuccess(`Demo scheduled and calendar invite sent to ${selected?.email || 'customer'}.`);
    }
  };

  const remove = async () => {
    if (!selected || !accessToken || deleting) return;
    const label = selected.business_name || `${selected.first_name || ''} ${selected.last_name || ''}`.trim() || 'this request';
    const confirmed = window.confirm(`Permanently delete ${label}?\n\nThis also deletes the emails, replies and notes saved on this demo request. This cannot be undone.`);
    if (!confirmed) return;

    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await deleteDemoRequest(accessToken, selected.id);
      saveDraft(selected.id, {});
      const remaining = requests.filter(row => row.id !== selected.id);
      setRequests(remaining);
      setSelectedId(remaining[0]?.id || '');
      setEmails([]);
      setScheduleOpen(false);
      setSuccess('Demo request deleted.');
      if (phone) close();
    } catch (err) {
      setError(err?.message || 'Unable to delete demo request.');
    } finally {
      setDeleting(false);
    }
  };

  return <div className={phone && selected ? 'phone-detail' : undefined}>
    {phone && selected && <button className="site-admin-back" type="button" onClick={close}><ChevronLeft size={18}/> All demo requests</button>}
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Leads</p>
        <h1>Asked for a demo</h1>
        <p>People who filled in the free demo form on justconsignin.com. Reply to them first.</p>
      </div>
      <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> Refresh</button>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {success && <div className="site-admin-alert success">{success}</div>}

    <div className="demo-request-stats">
      <div className="site-admin-card"><span>New</span><strong>{counts.new}</strong></div>
      <div className="site-admin-card"><span>Active</span><strong>{counts.active}</strong></div>
      <div className="site-admin-card"><span>Completed</span><strong>{counts.completed}</strong></div>
      <div className="site-admin-card"><span>Total</span><strong>{counts.total}</strong></div>
    </div>

    <div className="site-admin-toolbar demo-request-toolbar">
      <label className="site-admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name, store, email, phone or message" /></label>
      <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filter demo requests by status">
        <option value="active">Active</option>
        <option value="all">All</option>
        {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>

    {loading && !requests.length ? <div className="site-admin-card site-admin-empty large"><p>Loading demo requests…</p></div> : requests.length === 0 ? <div className="site-admin-card site-admin-empty large"><Inbox size={28}/><h2>No demo requests yet</h2><p>When someone submits the Request a Free Demo form, the request will appear here.</p></div> : <div className="demo-page">
      <section className="site-admin-card demo-request-list demo-page-list" aria-label="Demo request list">
        {filtered.length === 0 ? <div className="site-admin-empty">No requests match this filter.</div> : filtered.map(request => <button key={request.id} type="button" className={`demo-request-row${request.id === selected?.id ? ' selected' : ''}`} onClick={() => { setSelectedId(request.id); open(request.id); }}>
          <div className="demo-request-row-main">
            <strong>{request.business_name}</strong>
            <span>{request.first_name} {request.last_name}</span>
            <small>{request.next_step ? `Next: ${request.next_step}` : request.email}</small>
          </div>
          <div className="demo-request-row-meta">
            {request.reply_unseen ? <span className="demo-request-flag reply">Replied</span> : isFollowUpDue(request) && <span className="demo-request-flag due">Follow-up due</span>}
            <span className={`demo-request-status ${request.status || 'new'}`}>{statusLabel(request.status)}</span>
            <small>{formatDate(request.created_at)}</small>
          </div>
        </button>)}
      </section>

      {(!phone || selected) && <section className="site-admin-card demo-request-detail">
        {!selected ? <div className="site-admin-empty">Choose a request.</div> : <>
          <div className="demo-page-head">
            <div className="demo-page-who"><h2>{selected.business_name}</h2><span className={`demo-request-status ${selected.status || 'new'}`}>{statusLabel(selected.status)}</span><p>{selected.first_name} {selected.last_name}</p></div>
            <div className="demo-page-actions">
              <button className="site-admin-btn secondary" type="button" onClick={() => { setScheduleOpen(open => !open); }}><CalendarClock size={14}/> {scheduleOpen ? 'Close Schedule' : selected.scheduled_at ? 'Reschedule Demo' : 'Schedule Demo'}</button>
              {selected.phone && <a className="site-admin-btn secondary" href={`tel:${selected.phone}`}><Phone size={14}/> Call</a>}
              <button className="site-admin-btn danger" type="button" onClick={remove} disabled={deleting}><Trash2 size={14}/> {deleting ? 'Deleting…' : 'Delete'}</button>
            </div>
          </div>

          {scheduleOpen && <DemoRequestScheduler request={selected} accessToken={accessToken} onCancel={() => setScheduleOpen(false)} onScheduled={handleScheduled} />}

          {selected.scheduled_at && <div className="demo-request-schedule-summary">
            <strong><CalendarClock size={14}/> Scheduled demo</strong>
            <span>{formatDate(selected.scheduled_at)} · {selected.scheduled_duration_minutes || 30} minutes</span>
            <span>Timezone: {selected.scheduled_timezone || 'America/Toronto'}</span>
            {selected.scheduled_location && <span>Meeting: {/^(https?:\/\/)/i.test(selected.scheduled_location) ? <a href={selected.scheduled_location} target="_blank" rel="noreferrer">{selected.scheduled_location}</a> : selected.scheduled_location}</span>}
            {selected.scheduled_notes && <span>Customer note: {selected.scheduled_notes}</span>}
          </div>}

          <div className="demo-page-cols">
          <DemoRequestConversation key={selected.id} request={selected} accessToken={accessToken} emails={requestEmails} emailsLoading={emailsLoading} onEmailSent={handleEmailSent} onRepliesSeen={markRepliesSeen} onRepliesFound={refreshQuietly} />

          <aside className="demo-page-side">
          <section className="demo-follow-up">
            <h3>Follow-up</h3>
            <div className="demo-follow-up-fields">
              <label>Status<select value={draftStatus} onChange={event => setDraftStatus(event.target.value)}>{STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label>Next step<input value={draftNext} maxLength="300" onChange={event => setDraftNext(event.target.value)} placeholder="Call, send demo times…" /></label>
              <label>Due<input type="date" value={draftDue} onChange={event => setDraftDue(event.target.value)} /></label>
              <button className="site-admin-btn" type="button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </div>
          </section>

          <section className="demo-request-info"><h3>Request details</h3>
          <dl className="demo-request-details">
            <div><dt>Email</dt><dd>{selected.email}</dd></div>
            <div><dt>Phone</dt><dd>{selected.phone || '—'}</dd></div>
            <div><dt>Submitted</dt><dd>{formatDate(selected.created_at)}</dd></div>
            <div><dt>Shopify</dt><dd>{selected.shopify_status || '—'}</dd></div>
            <div className="wide"><dt>What they want to see</dt><dd>{selected.interest || '—'}</dd></div>
            <div><dt>Source page</dt><dd>{selected.source_path || '—'}</dd></div>
            <div><dt>Campaign</dt><dd>{selected.utm_campaign || selected.utm_source || 'Direct / unknown'}</dd></div>
          </dl>
          </section>
          </aside>
          </div>
        </>}
      </section>}
    </div>}
    <Link className="jci-list jci-row jci-quiet-link" to="/admin/beta-partners"><span className="jci-row-text"><strong>Beta testers</strong><small>Shops that sign up to test the app</small></span><ChevronRight size={18} className="jci-row-go"/></Link>
  </div>;
}
