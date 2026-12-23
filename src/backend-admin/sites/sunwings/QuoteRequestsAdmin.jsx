import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronRight, Eye, EyeOff, Mail, Phone, RefreshCw, Search, Send, Trash2, Workflow, X } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/AdminAuthContext';
import { deleteSunwingsQuote, loadSunwingsQuotes, updateSunwingsQuote } from './sunwingsAdminService';
import { autoCommissionRate, commissionFor, money } from './commission';
import { BranchChip } from './BranchChip';
import QuoteThread from './QuoteThread';
import '../../styles/serviceRequests.css';
import './sunwingsJobs.css';
import './quoteRequests.css';

const STATUS_OPTIONS = [
  ['new', 'New'],
  ['reviewing', 'Reviewing'],
  ['forwarded', 'Sent to Marius'],
  ['marius_working', 'Marius getting details'],
  ['priced', 'Priced by Marius'],
  ['needs_quote', 'Needs Quote'],
  ['contacted', 'Contacted'],
  ['quote_sent', 'Quote Sent'],
  ['accepted', 'Accepted'],
  ['booked', 'Booked'],
  ['complete', 'Complete'],
  ['declined', 'Declined'],
  ['cancelled', 'Cancelled'],
];

// The main path a job takes. Any step can be clicked, so steps can be skipped.
const JOB_STEPS = [
  ['new', 'New', 'Came in'],
  ['forwarded', 'Sent to Marius', 'Forwarded'],
  ['marius_working', 'Getting details', 'Marius & customer'],
  ['priced', 'Priced', 'Marius gave a price'],
  ['quote_sent', 'Quote sent', 'Customer has price'],
  ['booked', 'Booked', 'Date set'],
  ['complete', 'Complete', 'Job done'],
  ['declined', 'Declined', 'No job'],
];

const MARIUS_STATUS_LABEL = { reviewing: 'Looking at it', priced: 'Priced', booked: 'Booked', complete: 'Complete', cant_do: 'Can’t do it' };

const PRIORITY_OPTIONS = [
  ['low', 'Low'],
  ['normal', 'Normal'],
  ['high', 'High'],
];

// Intercity = pickup and drop-off are in different areas. Priority = an intercity job worth
// $800 or more (final price, else Marius's price, else the quoted price). Small jobs still show.
const AREAS = [
  ['Toronto & GTA', /\b(toronto|north york|scarborough|etobicoke|east york|york|mississauga|brampton|vaughan|woodbridge|concord|maple|markham|richmond hill|thornhill|stouffville|pickering|ajax|whitby|oshawa|newmarket|aurora|king city)\b/i, /^M/i],
  ['Hamilton & Halton', /\b(hamilton|stoney creek|ancaster|dundas|waterdown|binbrook|flamborough|burlington|oakville|milton|georgetown)\b/i, /^L8/i],
  ['Niagara', /\b(st\.? catharines|niagara|welland|grimsby|thorold|fort erie|lincoln|beamsville|pelham|port colborne|smithville)\b/i, /^L2/i],
  ['Waterloo & Guelph', /\b(waterloo|kitchener|cambridge|guelph)\b/i, null],
  ['London', /\blondon\b/i, null],
];
const PRIORITY_VALUE = 800;

function areaOf(...parts) {
  const text = parts.filter(Boolean).join(' ');
  const postal = parts.map(part => String(part || '').trim()).find(part => /^[A-Z]\d[A-Z]/i.test(part)) || '';
  const match = AREAS.find(([, words]) => words.test(text)) || AREAS.find(([, , codes]) => codes && postal && codes.test(postal));
  return match ? match[0] : '';
}

function jobFlags(row) {
  if (!row || row.request_type === 'contact') return { intercity: false, priority: false };
  const from = areaOf(row.pickup_city, row.move_from, row.pickup_postal_code);
  const to = areaOf(row.dropoff_city, row.move_to, row.dropoff_postal_code);
  const intercity = Boolean(from && to && from !== to);
  const value = Math.max(...[row.final_price, row.partner_price, row.quote_amount].map(Number).filter(Number.isFinite), 0);
  return { intercity, priority: intercity && value >= PRIORITY_VALUE, from, to };
}

function JobFlags({ row }) {
  const flags = jobFlags(row);
  if (!flags.intercity) return null;
  return <>
    <span className="job-chip intercity" title={`${flags.from} → ${flags.to}`}>Intercity</span>
    {flags.priority ? <span className="job-chip priority-lead">Priority</span> : null}
  </>;
}

// Quotes = still waiting for the customer to say yes. Jobs = accepted or booked. Closed = done or dead.
const QUOTE_STATUSES = new Set(['new', 'reviewing', 'forwarded', 'marius_working', 'priced', 'needs_quote', 'contacted', 'quote_sent']);
const JOB_STATUSES = new Set(['accepted', 'booked']);
const CLOSED_STATUSES = new Set(['complete', 'declined', 'cancelled']);

function rowPrice(row) {
  for (const value of [row.final_price, row.partner_price, row.quote_amount]) {
    if (value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
}

function statusLabel(value) {
  return STATUS_OPTIONS.find(([key]) => key === value)?.[1] || value || 'New';
}

function requestTypeLabel(value) {
  if (value === 'quick_quote') return 'Quick Quote';
  if (value === 'contact') return 'Contact';
  return 'Full Quote';
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
}

function shortDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
}

function dateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function yesNo(value) {
  if (value == null) return 'Not specified';
  return value ? 'Yes' : 'No';
}

function referralSourceFromMessage(message) {
  const match = String(message || '').match(/(?:^|\n)How did you hear about us\?\s*([^\n]+)/i);
  return match?.[1]?.trim() || '';
}

function messageWithoutReferral(message) {
  return String(message || '').replace(/(?:^|\n\n)How did you hear about us\?\s*[^\n]*/i, '').trim();
}

function routeSummary(request) {
  const pickup = [request.pickup_city, request.pickup_postal_code].filter(Boolean).join(' ');
  const dropoff = [request.dropoff_city, request.dropoff_postal_code].filter(Boolean).join(' ');
  return [pickup || request.move_from, dropoff || request.move_to].filter(Boolean).join(' → ') || '—';
}

// Build the email from an allowlist of job fields only. Never include customer contact or private notes.
function externalQuoteMailto(request) {
  const pickup = [request.pickup_address, request.pickup_city, request.pickup_postal_code].filter(Boolean).join(', ') || request.move_from || 'Not specified';
  const dropoff = [request.dropoff_address, request.dropoff_city, request.dropoff_postal_code].filter(Boolean).join(', ') || request.move_to || 'Not specified';
  const lines = [
    'QUOTE REQUEST',
    '',
    'Service: ' + (request.service || 'Not specified'),
    'Moving Date: ' + (request.preferred_date || 'Not specified'),
    'Preferred Time: ' + (request.preferred_time || 'Flexible'),
    'Move / Job Size: ' + (request.move_size || 'Not specified'),
    '',
    'PICKUP',
    pickup,
    'Elevator: ' + yesNo(request.pickup_elevator),
    'Stairs: ' + yesNo(request.pickup_stairs),
    '',
    'DROP-OFF',
    dropoff,
    'Elevator: ' + yesNo(request.dropoff_elevator),
    'Stairs: ' + yesNo(request.dropoff_stairs),
    '',
    'ITEM LIST',
    request.item_list || 'Not specified',
    '',
    'ADDITIONAL DETAILS',
    request.message || 'None',
  ];
  const subject = 'Moving Quote Request - ' + (request.preferred_date || 'Date TBD');
  return 'mailto:?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
}

export default function QuoteRequestsAdmin() {
  const { accessToken, user } = useAuth();
  // Editors (Marius) only get jobs Justin sent them; the server enforces this too.
  const isOwner = !user?.role || user.role === 'owner';
  const [requests, setRequests] = useState([]);
  const [searchParams] = useSearchParams();
  // The Job Calendar links here with ?id= to open that job.
  const [selectedId, setSelectedId] = useState(() => searchParams.get('id') || '');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('show') || 'quotes');
  const navigate = useNavigate();
  const [serviceFilter, setServiceFilter] = useState('all');
  const [requestTypeFilter, setRequestTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [draftStatus, setDraftStatus] = useState('new');
  const [draftPriority, setDraftPriority] = useState('normal');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftQuoteNumber, setDraftQuoteNumber] = useState('');
  const [draftQuoteAmount, setDraftQuoteAmount] = useState('');
  const [draftNextAction, setDraftNextAction] = useState('');
  const [draftNextActionDueAt, setDraftNextActionDueAt] = useState('');
  const [draftPartnerPrice, setDraftPartnerPrice] = useState('');
  const [draftFinalPrice, setDraftFinalPrice] = useState('');
  const [draftRateMode, setDraftRateMode] = useState('auto');
  const [draftCustomRate, setDraftCustomRate] = useState('');
  const [draftCommissionStatus, setDraftCommissionStatus] = useState('owed');
  const [draftPaidAt, setDraftPaidAt] = useState('');
  const [draftPaidMethod, setDraftPaidMethod] = useState('');

  const selected = requests.find(item => item.id === selectedId) || null;

  async function refresh() {
    if (!accessToken) return;
    setLoading(true);
    setError('');
    try {
      setRequests(await loadSunwingsQuotes(accessToken));
    } catch (err) {
      setError(err?.message || 'Unable to load quote requests.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); }, [accessToken]);

  useEffect(() => {
    if (!selected) return;
    setDraftStatus(selected.status || 'new');
    setDraftPriority(selected.priority || 'normal');
    setDraftNotes(selected.admin_notes || '');
    setDraftQuoteNumber(selected.quote_number || '');
    setDraftQuoteAmount(selected.quote_amount == null ? '' : String(selected.quote_amount));
    setDraftNextAction(selected.next_action || '');
    setDraftNextActionDueAt(dateInput(selected.next_action_due_at));
    setDraftPartnerPrice(selected.partner_price == null ? '' : String(selected.partner_price));
    setDraftFinalPrice(selected.final_price == null ? '' : String(selected.final_price));
    const rate = selected.commission_rate == null ? null : Number(selected.commission_rate);
    setDraftRateMode(rate == null ? 'auto' : rate === 10 ? '10' : rate === 20 ? '20' : 'custom');
    setDraftCustomRate(rate == null ? '' : String(rate));
    setDraftCommissionStatus(selected.commission_status || 'owed');
    setDraftPaidAt(selected.commission_paid_at || '');
    setDraftPaidMethod(selected.commission_paid_method || '');
    setSuccess('');
    // Opening a job Marius updated clears its "Marius updated" alert.
    if (selected.partner_update_unseen) {
      updateSunwingsQuote(accessToken, { id: selected.id, markPartnerSeen: true })
        .then(updated => updated && setRequests(rows => rows.map(row => row.id === updated.id ? updated : row)))
        .catch(() => {});
    }
  }, [selected?.id]);

  // Sending a quote (or a reply) from the conversation changes the job on the server. Copy those
  // changes into the form too, so "Save changes" can't put the old status and price back.
  function threadUpdated(updated) {
    const before = selected;
    setRequests(rows => rows.map(row => row.id === updated.id ? { ...row, ...updated } : row));
    if (!before || before.id !== updated.id) return;
    const text = value => (value == null ? '' : String(value));
    if (updated.status !== before.status) setDraftStatus(updated.status || 'new');
    if (text(updated.quote_amount) !== text(before.quote_amount)) setDraftQuoteAmount(text(updated.quote_amount));
    if (text(updated.partner_price) !== text(before.partner_price)) setDraftPartnerPrice(text(updated.partner_price));
  }

  const draftRate = draftRateMode === 'auto' ? '' : draftRateMode === 'custom' ? draftCustomRate : draftRateMode;
  const draftCommission = commissionFor({
    final_price: draftFinalPrice, partner_price: draftPartnerPrice, quote_amount: draftQuoteAmount,
    commission_rate: draftRate, commission_status: draftCommissionStatus,
  });

  // Saves one change right away (forwarding, sharing contact) without touching other unsaved edits.
  async function quickUpdate(changes, message) {
    if (!selected || !accessToken) return;
    setSaving(true); setError(''); setSuccess('');
    try {
      const updated = await updateSunwingsQuote(accessToken, { id: selected.id, ...changes });
      if (updated) {
        setRequests(rows => rows.map(row => row.id === updated.id ? updated : row));
        if (changes.forward) setDraftStatus(updated.status || draftStatus);
      }
      setSuccess(message);
    } catch (err) {
      setError(err?.message || 'Unable to update quote request.');
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!selectedId) return undefined;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = event => {
      if (event.key === 'Escape') setSelectedId('');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedId]);

  const services = useMemo(() => [...new Set(requests.map(item => item.service).filter(Boolean))].sort(), [requests]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return requests.filter(request => {
      const status = request.status || 'new';
      if (statusFilter === 'quotes' && !QUOTE_STATUSES.has(status)) return false;
      if (statusFilter === 'jobs' && !JOB_STATUSES.has(status)) return false;
      if (statusFilter === 'closed' && !CLOSED_STATUSES.has(status)) return false;
      if (!['quotes', 'jobs', 'closed', 'all'].includes(statusFilter) && status !== statusFilter) return false;
      if (serviceFilter !== 'all' && request.service !== serviceFilter) return false;
      if (requestTypeFilter !== 'all' && (request.request_type || 'quote') !== requestTypeFilter) return false;
      if (!needle) return true;
      return [
        request.name, request.email, request.phone, request.service,
        request.pickup_address, request.pickup_city, request.pickup_postal_code,
        request.dropoff_address, request.dropoff_city, request.dropoff_postal_code,
        request.item_list, request.message, request.admin_notes, request.quote_number,
      ].filter(Boolean).join(' ').toLowerCase().includes(needle);
    });
  }, [requests, query, statusFilter, serviceFilter, requestTypeFilter]);

  const counts = useMemo(() => ({
    new: requests.filter(item => (item.status || 'new') === 'new').length,
    open: requests.filter(item => QUOTE_STATUSES.has(item.status || 'new')).length,
    sent: requests.filter(item => item.status === 'quote_sent').length,
    jobs: requests.filter(item => JOB_STATUSES.has(item.status)).length,
  }), [requests]);

  // The Marius/commission columns exist only after the 20261103 database setup has run.
  const hasWorkflow = Boolean(selected && Object.prototype.hasOwnProperty.call(selected, 'forwarded_at'));

  async function save() {
    if (!selected || !accessToken) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateSunwingsQuote(accessToken, {
        id: selected.id,
        status: draftStatus,
        priority: draftPriority,
        ...(isOwner ? { adminNotes: draftNotes } : {}),
        quoteNumber: draftQuoteNumber,
        quoteAmount: draftQuoteAmount,
        nextAction: draftNextAction,
        nextActionDueAt: draftNextActionDueAt,
        ...(hasWorkflow && !isOwner ? { partnerPrice: draftPartnerPrice, finalPrice: draftFinalPrice } : {}),
        ...(hasWorkflow && isOwner ? {
          partnerPrice: draftPartnerPrice,
          finalPrice: draftFinalPrice,
          commissionRate: draftRate,
          commissionStatus: draftCommissionStatus,
          commissionPaidAt: draftCommissionStatus === 'paid' ? draftPaidAt : '',
          commissionPaidMethod: draftCommissionStatus === 'paid' ? draftPaidMethod : '',
        } : {}),
      });
      if (updated) setRequests(rows => rows.map(row => row.id === updated.id ? updated : row));
      setSuccess('Quote request updated.');
    } catch (err) {
      setError(err?.message || 'Unable to save quote request.');
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!selected || deleting) return;
    if (!window.confirm(`Permanently delete the quote request from ${selected.name}? This cannot be undone.`)) return;
    setDeleting(true);
    setError('');
    try {
      await deleteSunwingsQuote(accessToken, selected.id);
      setRequests(rows => rows.filter(row => row.id !== selected.id));
      setSelectedId('');
      setSuccess('Quote request deleted.');
    } catch (err) {
      setError(err?.message || 'Unable to delete quote request.');
    } finally {
      setDeleting(false);
    }
  }

  return <div className="service-request-page">
    <div className="site-admin-page-head">
      <div>
        <p className="site-admin-eyebrow">Quotes</p>
        <h1>Quotes</h1>
        <p>{isOwner ? 'Track Sunwings enquiries from the website through review, quote, acceptance and booking.' : 'Every quote request, with the customer’s full details. Update the step and your price as the job goes.'}</p>
      </div>
      <div className="quote-head-actions">
        <Link className="site-admin-btn" to="/admin/sunwings/calendar"><CalendarDays size={15}/> Jobs calendar</Link>
        <button className="site-admin-btn secondary" type="button" onClick={refresh} disabled={loading}><RefreshCw size={15}/> Refresh</button>
      </div>
    </div>

    {error && <div className="site-admin-alert error">{error}</div>}
    {success && !selected && <div className="site-admin-alert success">{success}</div>}

    <div className="qr-stats">
      <button type="button" className={`qr-stat${counts.new ? ' attn' : ''}${statusFilter === 'new' ? ' on' : ''}`} onClick={() => setStatusFilter('new')}><b>{counts.new}</b><span>New</span></button>
      <button type="button" className={`qr-stat${statusFilter === 'quotes' ? ' on' : ''}`} onClick={() => setStatusFilter('quotes')}><b>{counts.open}</b><span>Open quotes</span></button>
      <button type="button" className={`qr-stat${statusFilter === 'quote_sent' ? ' on' : ''}`} onClick={() => setStatusFilter('quote_sent')}><b>{counts.sent}</b><span>Quote sent</span></button>
      <button type="button" className="qr-stat jobs" onClick={() => navigate('/admin/sunwings/calendar')}><b>{counts.jobs}</b><span>Jobs →</span></button>
    </div>

    <div className="site-admin-toolbar demo-request-toolbar service-request-toolbar">
      <label className="site-admin-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search customer, route, service or quote" /></label>
      <select value={requestTypeFilter} onChange={event => setRequestTypeFilter(event.target.value)} aria-label="Filter by form type">
        <option value="all">All forms</option>
        <option value="quote">Full Quote</option>
        <option value="quick_quote">Quick Quote</option>
        <option value="contact">Contact</option>
      </select>
      <select value={serviceFilter} onChange={event => setServiceFilter(event.target.value)} aria-label="Filter by service">
        <option value="all">All services</option>
        {services.map(service => <option value={service} key={service}>{service}</option>)}
      </select>
      <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} aria-label="Filter by status">
        <option value="quotes">Open quotes</option>
        <option value="jobs">Jobs (accepted &amp; booked)</option>
        <option value="closed">Closed (done, declined)</option>
        <option value="all">Everything</option>
        {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>

    {loading ? <div className="site-admin-card site-admin-empty large"><p>Loading quote requests…</p></div> :
      requests.length === 0 ? <div className="site-admin-card site-admin-empty large"><Workflow size={30}/><h2>{isOwner ? 'No requests yet' : 'No jobs yet'}</h2><p>{isOwner ? 'Full Quote, Quick Quote and Contact submissions will all appear here.' : 'New quote requests show up here as soon as they come in.'}</p></div> :
      <section className="qr-list" aria-label="Quotes">
        <div className="qr-head"><span>Customer</span><span>Job</span><span>Route</span><span>Status</span><span className="num">Price</span><span>Received</span></div>
        {filtered.length === 0 ? <div className="qr-empty">{statusFilter === 'quotes' ? 'No open quotes. New requests show up here.' : 'Nothing matches these filters.'}</div> :
          filtered.map(request => {
            const price = rowPrice(request);
            return <button key={request.id} type="button" className={`qr-row s-${request.status || 'new'}`} onClick={() => setSelectedId(request.id)}>
              <span className="qr-who"><b>{request.name}</b><small>{request.email || request.phone}</small></span>
              <span className="qr-job"><b>{request.request_type === 'contact' ? 'Contact message' : (request.service || 'Not specified')}</b><small>{requestTypeLabel(request.request_type)}</small></span>
              <span className="qr-route">{request.request_type === 'contact' ? '—' : routeSummary(request)}<JobFlags row={request}/>{isOwner ? <BranchChip row={request}/> : null}</span>
              <span className="qr-status"><span className={`qr-pill ${request.status || 'new'}`}>{statusLabel(request.status)}</span>{isOwner && request.customer_reply_unseen ? <span className="qr-replied">Customer replied</span> : null}</span>
              <span className="qr-price num">{price == null ? '—' : money(price)}</span>
              <span className="qr-date">{shortDate(request.created_at)}</span>
              <ChevronRight className="qr-chev" size={18}/>
            </button>;
          })}
      </section>
    }

    {selected && <>
      <div className="service-request-drawer-overlay" onClick={() => setSelectedId('')} />
      <aside className="service-request-drawer" role="dialog" aria-modal="true" aria-label={`Quote request from ${selected.name}`}>
        <header className="service-request-drawer-head">
          <div>
            <p className="site-admin-eyebrow">{requestTypeLabel(selected.request_type)}{selected.request_type === 'contact' ? '' : selected.service ? ` · ${selected.service}` : ''}</p>
            <div className="service-request-drawer-title">
              <h2>{selected.name}</h2>
              <span className={`demo-request-status ${selected.status || 'new'}`}>{statusLabel(selected.status)}</span>
              <JobFlags row={selected}/>
              {isOwner ? <BranchChip row={selected}/> : null}
            </div>
            <p>{formatDate(selected.created_at)} · {routeSummary(selected)}</p>
            {selected.lead_source ? <p className="job-lead-source">Came from: {selected.lead_source}</p> : null}
          </div>
          <button className="service-request-drawer-close" type="button" onClick={() => setSelectedId('')} aria-label="Close quote request"><X size={20}/></button>
        </header>

        <div className="service-request-drawer-body">
          {success && <div className="site-admin-alert success">{success}</div>}
          {error && <div className="site-admin-alert error">{error}</div>}

          <div className="service-request-quick-actions">
            {selected.email && <button className="site-admin-btn" type="button" onClick={() => document.getElementById('quote-conversation')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><Mail size={14}/> Email Customer</button>}
            {selected.phone && <a className="site-admin-btn secondary" href={`tel:${selected.phone}`}><Phone size={14}/> Call Customer</a>}
            {selected.request_type !== 'contact' && <a className="site-admin-btn secondary" href={externalQuoteMailto(selected)}><Mail size={14}/> Email job details</a>}
          </div>

          <section className="service-request-drawer-section primary-section">
            <p className="site-admin-eyebrow">Where is this job?</p>
            <div className="job-steps">
              {JOB_STEPS.map(([value, label, hint]) => {
                const currentIndex = JOB_STEPS.findIndex(([key]) => key === draftStatus);
                const index = JOB_STEPS.findIndex(([key]) => key === value);
                const done = draftStatus !== 'declined' && value !== 'declined' && currentIndex > index;
                // Once the job has really gone to Marius, his step stays green with the date.
                const sent = value === 'forwarded' && Boolean(selected.forwarded_at);
                return <button type="button" key={value} className={`job-step ${draftStatus === value ? 'current' : ''} ${done || sent ? 'done' : ''} ${sent ? 'sent' : ''}`} onClick={() => setDraftStatus(value)}>
                  <b>{label}</b><small>{sent ? `Sent ${new Date(selected.forwarded_at).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' })}` : hint}</small>
                </button>;
              })}
            </div>
            <p className="job-hint">Click a step to move the job there (skipping is fine), then Save changes at the bottom.</p>
          </section>

          <div id="quote-conversation">
            <QuoteThread key={selected.id} accessToken={accessToken} request={selected} isOwner={isOwner}
              onUpdated={threadUpdated}/>
          </div>

          {!isOwner && hasWorkflow && selected.request_type !== 'contact' && <section className="service-request-drawer-section">
            <p className="site-admin-eyebrow">Your price</p>
            <div className="job-fields">
              <label><span>Your price</span><input type="number" min="0" step="0.01" value={draftPartnerPrice} onChange={event => setDraftPartnerPrice(event.target.value)} placeholder="$ Your price for this job"/></label>
              <label><span>Final price (after the job)</span><input type="number" min="0" step="0.01" value={draftFinalPrice} onChange={event => setDraftFinalPrice(event.target.value)} placeholder="$ What the customer paid"/></label>
            </div>
          </section>}

          {isOwner && selected.request_type !== 'contact' && <section className="service-request-drawer-section">
            <div className="job-section-head">
              <p className="site-admin-eyebrow">Marius</p>
              {!hasWorkflow ? null : selected.forwarded_at
                ? <span className="job-chip sent">✓ Sent {shortDate(selected.forwarded_at)}</span>
                : <button className="site-admin-btn" type="button" disabled={saving} onClick={() => quickUpdate({ forward: true }, 'Sent to Marius. It’s now in his “Jobs from Justin”.')}><Send size={14}/> Email it to him again</button>}
            </div>
            {!hasWorkflow ? <p className="job-setup-note">Turns on once the database setup “Sunwings - Marius jobs &amp; commission setup (Nov 3)” has been run in Supabase.</p> : <>
              <p className="job-hint">Marius already sees this quote in his admin and got it by email. You don’t need to send it. Use the button only to email it to him again.</p>
              {selected.partner_updated_at && <div className="job-partner-update">
                <strong>Marius updated this job {shortDate(selected.partner_updated_at)}</strong>
                <span>Status: {MARIUS_STATUS_LABEL[selected.partner_status] || '—'} · Price: {selected.partner_price == null ? '—' : money(selected.partner_price)}{selected.final_price != null ? ` · Final: ${money(selected.final_price)}` : ''}</span>
                {selected.partner_note ? <p>“{selected.partner_note}”</p> : null}
              </div>}
              <div className="job-fields">
                <label><span>Marius’s price</span><input type="number" min="0" step="0.01" value={draftPartnerPrice} onChange={event => setDraftPartnerPrice(event.target.value)} placeholder="$ Marius adds it, or you can"/></label>
              </div>
            </>}
          </section>}

          {isOwner && selected.request_type !== 'contact' && <section className="service-request-drawer-section">
            <p className="site-admin-eyebrow">Price &amp; my commission</p>
            <div className="job-fields">
              <label><span>Quoted to customer</span><input type="number" min="0" step="0.01" value={draftQuoteAmount} onChange={event => setDraftQuoteAmount(event.target.value)} placeholder="$ 0.00"/></label>
              {hasWorkflow && <label><span>Final job price</span><input type="number" min="0" step="0.01" value={draftFinalPrice} onChange={event => setDraftFinalPrice(event.target.value)} placeholder="$ What the customer paid"/></label>}
            </div>
            {hasWorkflow ? <>
              <div className="job-fields three">
                <label><span>Rate</span>
                  <select value={draftRateMode} onChange={event => setDraftRateMode(event.target.value)}>
                    <option value="auto">Automatic (10% / 20%)</option>
                    <option value="10">10%</option>
                    <option value="20">20%</option>
                    <option value="custom">Custom…</option>
                  </select>
                </label>
                {draftRateMode === 'custom' && <label><span>Custom rate %</span><input type="number" min="0" max="100" step="0.5" value={draftCustomRate} onChange={event => setDraftCustomRate(event.target.value)} placeholder="%"/></label>}
                <label><span>Commission</span>
                  <select value={draftCommissionStatus} onChange={event => setDraftCommissionStatus(event.target.value)}>
                    <option value="owed">Owed to me</option>
                    <option value="paid">Paid to me</option>
                    <option value="none">No commission on this job</option>
                  </select>
                </label>
              </div>
              {draftCommissionStatus === 'paid' && <div className="job-fields">
                <label><span>Paid on</span><input type="date" value={draftPaidAt} onChange={event => setDraftPaidAt(event.target.value)}/></label>
                <label><span>Paid how</span>
                  <select value={draftPaidMethod} onChange={event => setDraftPaidMethod(event.target.value)}>
                    <option value="">Choose…</option><option>e-Transfer</option><option>Cash</option><option>Other</option>
                  </select>
                </label>
              </div>}
              <div className="job-commission">
                <strong>{draftCommissionStatus === 'none' ? 'No commission' : draftCommission.price == null ? 'Add a price' : money(draftCommission.amount)}</strong>
                <span>{draftCommissionStatus !== 'none' && draftCommission.price != null
                  ? `${draftCommission.rate}% of ${money(draftCommission.price)}${draftRateMode === 'auto' ? ' · 10% up to $800, 20% over $800' : ''}`
                  : 'Uses the final price, else Marius’s price, else the quoted price.'}</span>
              </div>
            </> : <p className="job-setup-note">Commission tracking turns on once the database setup has been run in Supabase.</p>}
          </section>}

          <section className="service-request-drawer-section">
            <p className="site-admin-eyebrow">Follow-up</p>
            <div className="job-fields three">
              <label><span>Priority</span><select value={draftPriority} onChange={event => setDraftPriority(event.target.value)}>{PRIORITY_OPTIONS.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label><span>Quote #</span><input value={draftQuoteNumber} onChange={event => setDraftQuoteNumber(event.target.value)} placeholder="Optional"/></label>
              <label><span>Due</span><input type="datetime-local" value={draftNextActionDueAt} onChange={event => setDraftNextActionDueAt(event.target.value)}/></label>
            </div>
            <div className="job-fields one job-notes">
              <label><span>Next action</span><input value={draftNextAction} onChange={event => setDraftNextAction(event.target.value)} placeholder="Call customer, send quote…"/></label>
              {isOwner && <label><span>Private notes</span><textarea rows="4" value={draftNotes} onChange={event => setDraftNotes(event.target.value)} placeholder="Quote notes, follow-up, requirements…"/></label>}
            </div>
          </section>

          <div className="job-save-bar">
            <span>{statusLabel(draftStatus)}{isOwner && hasWorkflow && draftCommissionStatus !== 'none' && draftCommission.price != null ? ` · Commission ${money(draftCommission.amount)}` : ''}</span>
            <button className="site-admin-btn" type="button" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>

          <section className="service-request-drawer-section">
            <p className="site-admin-eyebrow">Customer</p>
            <dl className="service-request-compact-details">
              <div><dt>Email</dt><dd>{selected.email || '—'}</dd></div>
              <div><dt>Phone</dt><dd>{selected.phone || '—'}</dd></div>
              <div><dt>Notification</dt><dd>{selected.email_notified_at ? 'Email sent' : selected.email_notification_error ? 'Email failed' : 'Not sent'}</dd></div>
            </dl>
          </section>

          <section className="service-request-drawer-section">
            <p className="site-admin-eyebrow">Job details</p>
            <dl className="service-request-compact-details">
              <div><dt>Service</dt><dd>{selected.service || '—'}</dd></div>
              <div><dt>Date</dt><dd>{selected.preferred_date || '—'}</dd></div>
              <div><dt>Preferred time</dt><dd>{selected.preferred_time || 'Flexible'}</dd></div>
              <div><dt>Move / job size</dt><dd>{selected.move_size || '—'}</dd></div>
              <div><dt>Pickup</dt><dd>{[selected.pickup_address,selected.pickup_city,selected.pickup_postal_code].filter(Boolean).join(', ') || selected.move_from || '—'}</dd></div>
              <div><dt>Pickup access</dt><dd>Elevator: {yesNo(selected.pickup_elevator)} · Stairs: {yesNo(selected.pickup_stairs)}</dd></div>
              <div><dt>Drop-off</dt><dd>{[selected.dropoff_address,selected.dropoff_city,selected.dropoff_postal_code].filter(Boolean).join(', ') || selected.move_to || '—'}</dd></div>
              <div><dt>Drop-off access</dt><dd>Elevator: {yesNo(selected.dropoff_elevator)} · Stairs: {yesNo(selected.dropoff_stairs)}</dd></div>
            </dl>
          </section>

          {selected.item_list && <section className="service-request-drawer-section"><p className="site-admin-eyebrow">Item list</p><p className="service-request-message">{selected.item_list}</p></section>}
          {selected.photo_urls?.length > 0 && <section className="service-request-drawer-section"><p className="site-admin-eyebrow">Photos ({selected.photo_urls.length})</p><div className="sunwings-quote-photos">{selected.photo_urls.map((url, index) => <a key={url} href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={`Customer photo ${index + 1}`} loading="lazy"/></a>)}</div></section>}
          {referralSourceFromMessage(selected.message) && <section className="service-request-drawer-section"><p className="site-admin-eyebrow">How did you hear about us?</p><p className="service-request-message">{referralSourceFromMessage(selected.message)}</p></section>}
          {messageWithoutReferral(selected.message) && <section className="service-request-drawer-section"><p className="site-admin-eyebrow">Additional details</p><p className="service-request-message">{messageWithoutReferral(selected.message)}</p></section>}

          <section className="service-request-drawer-section">
            <p className="site-admin-eyebrow">Activity</p>
            <dl className="service-request-compact-details">
              <div><dt>Last activity</dt><dd>{selected.last_activity || 'Request received'}</dd></div>
              <div><dt>Last activity at</dt><dd>{formatDate(selected.last_activity_at || selected.created_at)}</dd></div>
              <div><dt>Contacted</dt><dd>{formatDate(selected.contacted_at)}</dd></div>
              <div><dt>Status changed</dt><dd>{formatDate(selected.status_changed_at)}</dd></div>
            </dl>
          </section>

          {isOwner && <div className="service-request-danger-zone">
            <button className="site-admin-btn danger" type="button" onClick={remove} disabled={deleting}><Trash2 size={14}/> {deleting ? 'Deleting…' : 'Delete Request'}</button>
          </div>}
        </div>
      </aside>
    </>}
  </div>;
}
