// Puts the original request, sent emails, replies and notes in one list, oldest first.
export function buildConversation(request, emails = [], messages = []) {
  const first = request.first_name || 'Customer';
  const items = [
    { id: 'request', kind: 'in', author: first, label: 'Demo request', at: request.created_at, body: request.message || 'No additional message.' },
    ...emails.map(email => ({
      id: email.id, kind: 'out', author: 'Justin', at: email.sent_at || email.created_at,
      label: email.delivery_status === 'failed' ? 'Not sent' : 'Email sent',
      failed: email.delivery_status === 'failed', error: email.delivery_error,
      subject: email.subject, body: email.body_text,
      copies: [...(email.cc_emails || []).map(to => `CC ${to}`), ...(email.bcc_emails || []).map(to => `BCC ${to}`)],
      files: (email.attachments || []).map(file => file?.name).filter(Boolean),
    })),
    ...messages.map(message => message.kind === 'note'
      ? { id: message.id, kind: 'note', author: 'Justin', label: 'Note', at: message.created_at, body: message.body }
      : { id: message.id, kind: 'in', author: first, label: 'Replied by email', at: message.created_at, subject: message.subject, body: message.body || '(No text in this email.)', files: message.attachments || [] }),
  ].sort((a, b) => new Date(a.at) - new Date(b.at));
  // The old notes box had no dates, so it sits right after the original request.
  if (request.admin_notes) items.splice(items.findIndex(item => item.id === 'request') + 1, 0, { id: 'admin-notes', kind: 'note', author: 'Justin', label: 'Earlier notes', body: request.admin_notes });
  return items;
}

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

export function isFollowUpDue(request) {
  return Boolean(request.follow_up_due) && !['completed', 'archived'].includes(request.status) && request.follow_up_due <= today();
}

export function emailDraft(request, emails = []) {
  const last = emails.find(email => email.delivery_status !== 'failed');
  const hello = `Hi ${request.first_name || 'there'},\n\n`;
  return last
    ? { subject: /^re:/i.test(last.subject) ? last.subject : `Re: ${last.subject}`, message: hello }
    : { subject: 'Your JustConsignIn demo request', message: `${hello}Thanks for requesting a demo of JustConsignIn.\n\n` };
}
