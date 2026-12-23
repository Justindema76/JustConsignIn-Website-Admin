// Which quote requests a viewer may open. Justin (owner) sees everything. Marius sees every quote
// request as soon as it comes in, without Justin sending it (Justin's rule, Dec 22 2026).
// Contact messages and mail from the dispatch@ import still show to him only once sent.
// Returned as a PostgREST filter, added to every read and write on sunwings_quote_requests.
export const visibleQuotes = role => (role === 'owner' ? '' : '&or=(request_type.neq.contact,forwarded_at.not.is.null)');
