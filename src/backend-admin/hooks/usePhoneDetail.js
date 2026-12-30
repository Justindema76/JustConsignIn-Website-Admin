import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

// On a phone, a list and the thing you picked are two screens, not one long page.
// The open item lives in the address (?open=id), so the phone's own Back button works too.
export function usePhoneDetail() {
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width:760px)').matches);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const linkedId = params.get('open') || '';
  const openId = phone ? linkedId : '';
  useEffect(() => {
    const query = window.matchMedia('(max-width:760px)');
    const update = () => setPhone(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => { if (openId) window.scrollTo(0, 0); }, [openId]);
  return {
    phone,
    openId,
    linkedId, // what a link such as Home's "Shop wrote back" points at, on any screen size
    open: id => { if (phone) setParams({ open: id }, { state: { fromList: true } }); },
    close: () => { if (window.history.state?.usr?.fromList) navigate(-1); else setParams({}, { replace: true }); },
  };
}
