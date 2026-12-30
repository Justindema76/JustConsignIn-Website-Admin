import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Inbox, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AdminAuthContext';
import { usePhoneDetail } from '../../hooks/usePhoneDetail';
import DemoList from './DemoList';
import DemoPage from './DemoPage';
import { isIn, personOf, statusLabel, statusOf } from './demoSteps';
import { saveDraft } from './drafts';
import '../shop-emails/shopEmails.css';
import './demoPage.css';
import {
  checkDemoRequestReplies,
  deleteDemoRequest,
  loadDemoRequestEmails,
  loadDemoRequests,
  updateDemoRequest,
} from './demoRequests.service';

const formOf = request => ({ next: request?.next_step || '', due: request?.follow_up_due || '' });

export default function DemoRequestsAdmin() {
  const { accessToken } = useAuth();
  const [requests, setRequests] = useState([]);
  const { openId, open, close } = usePhoneDetail({ always: true });
  const [view, setView] = useState({ step: 'all', search: '' });
  const [form, setForm] = useState(formOf(null));
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [emails, setEmails] = useState([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [mailChecks, setMailChecks] = useState(0);

  const refresh = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError('');
    try {
      setRequests(await loadDemoRequests(accessToken));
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

  const selected = requests.find(request => request.id === openId) || null;
  const dirty = Boolean(selected) && Object.entries(formOf(selected)).some(([key, value]) => value !== form[key]);

  useEffect(() => { setForm(formOf(selected)); }, [selected?.id, selected?.next_step, selected?.follow_up_due]);

  // Coming back from someone who moved: stay on a list they are in.
  useEffect(() => { if (selected) setView(now => (now.search || isIn(selected, now.step) ? now : { step: statusOf(selected), search: '' })); }, [selected?.id, selected?.status]);

  useEffect(() => {
    setScheduleOpen(false);
    if (openId) setSuccess('');
  }, [openId]);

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

  // Moving to another step keeps whatever is typed beside it.
  const save = async status => {
    if (!selected || !accessToken) return;
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateDemoRequest(accessToken, { id: selected.id, status: status || statusOf(selected), nextStep: form.next, followUpDue: form.due });
      setRequests(rows => rows.map(row => row.id === updated.id ? updated : row));
      setSuccess(status ? `Moved to ${statusLabel(updated)}.` : 'Saved.');
    } catch (err) {
      setError(err.message || 'Unable to save demo request.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSent = payload => {
    if (payload?.email) setEmails(current => [payload.email, ...current.filter(item => item.id !== payload.email.id)]);
    if (payload?.request && selected) {
      setRequests(rows => rows.map(row => row.id === selected.id ? { ...row, ...payload.request } : row));
    }
    setSuccess(`Email sent to ${selected?.email || 'customer'}.`);
  };

  const handleScheduled = payload => {
    if (payload?.request && selected) {
      setRequests(rows => rows.map(row => row.id === selected.id ? { ...row, ...payload.request } : row));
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
    if (!selected || !accessToken || busy) return;
    const label = selected.business_name || `${personOf(selected)}` || 'this request';
    const confirmed = window.confirm(`Permanently delete ${label}?\n\nThis also deletes the emails, replies and notes saved on this demo request. This cannot be undone.`);
    if (!confirmed) return;

    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await deleteDemoRequest(accessToken, selected.id);
      saveDraft(selected.id, {});
      setRequests(rows => rows.filter(row => row.id !== selected.id));
      setEmails([]);
      setScheduleOpen(false);
      close();
      setSuccess('Demo request deleted.');
    } catch (err) {
      setError(err?.message || 'Unable to delete demo request.');
    } finally {
      setBusy(false);
    }
  };

  const backToList = () => { if (!dirty || window.confirm('Leave without saving your changes?')) close(); };

  return <div className={`shop-emails demo-leads${selected ? ' phone-detail' : ''}`}>
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Leads</p>
        <h1>Asked for a demo</h1>
        <p>People who filled in the free demo form on justconsignin.com. Reply to them first.</p>
      </div>
      <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> Refresh</button>
    </div>

    {error && <div className="site-admin-alert error" role="alert">{error}</div>}
    {success && <div className="site-admin-alert success" role="status">{success}</div>}

    {selected ? <>
      <button className="site-admin-back" type="button" onClick={backToList}><ChevronLeft size={18}/> Everyone who asked</button>
      <DemoPage
        request={selected} accessToken={accessToken} form={form} setField={(key, value) => setForm(now => ({ ...now, [key]: value }))} dirty={dirty} busy={busy}
        scheduling={scheduleOpen} setScheduling={setScheduleOpen} onSave={() => save()} onMove={save} onDelete={remove} onScheduled={handleScheduled}
        conversation={{ emails: requestEmails, emailsLoading, onEmailSent: handleEmailSent, onRepliesSeen: markRepliesSeen, onRepliesFound: refreshQuietly }}/>
    </> : <>
      {loading && !requests.length ? <div className="site-admin-card site-admin-empty large"><p>Loading demo requests…</p></div>
        : !requests.length ? <div className="site-admin-card site-admin-empty large"><Inbox size={28}/><h2>No demo requests yet</h2><p>When someone fills in the free demo form, they show up here.</p></div>
        : <DemoList requests={requests} view={view} setView={setView} onOpen={open}/>}
      <Link className="jci-list jci-row jci-quiet-link" to="/admin/beta-partners"><span className="jci-row-text"><strong>Beta testers</strong><small>Shops that sign up to test the app</small></span><ChevronRight size={18} className="jci-row-go"/></Link>
    </>}
  </div>;
}
