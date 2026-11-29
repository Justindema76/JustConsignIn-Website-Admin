import { useRef, useState } from 'react';
import { Library, RotateCcw, Upload } from 'lucide-react';
import { useAuth } from '../../auth/AdminAuthContext';
import MediaPickerModal from '../social-automation/components/MediaPickerModal';
import { uploadSiteImage } from '../../services/siteAdminService';
import './mediaAdmin.css';

// One picture field for every admin screen: shows the picture (or the built-in one), and lets you
// pick anything already in Media, upload a new one (it also lands in Media), paste a link, or go
// back to the built-in picture. `value` is the saved URL ('' = built-in); `onChange(url)`.
export default function ImageField({ label, hint, value = '', onChange, builtIn = '', upload = uploadSiteImage, wide = true }) {
  const { accessToken } = useAuth();
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [size, setSize] = useState('');
  const fileRef = useRef(null);
  const shown = value || builtIn;

  async function onFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true); setError('');
    try { onChange(await upload(accessToken, file)); } catch (err) { setError(err.message || 'Upload failed.'); } finally { setBusy(false); }
  }

  return <div className="image-field">
    {picking && <MediaPickerModal types={['image']} onClose={() => setPicking(false)} onSelect={item => { if (item?.url) onChange(item.url); setPicking(false); }}/>}
    <input ref={fileRef} hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={onFile}/>
    <div className="image-field-label"><b>{label}</b>{hint ? <small>{hint}</small> : null}</div>
    <div className={`image-field-preview${wide ? ' wide' : ''}`}>
      {shown ? <img src={shown} alt="" onLoad={event => setSize(`${event.currentTarget.naturalWidth} × ${event.currentTarget.naturalHeight} px`)}/> : <span>No picture</span>}
      {!value && shown ? <em>Built-in</em> : null}
    </div>
    {shown && size ? <small className="image-field-size">Whole picture shown · {size}</small> : null}
    <div className="site-admin-actions image-field-actions">
      <button className="site-admin-btn small" type="button" onClick={() => setPicking(true)}><Library size={13}/> Choose from Media</button>
      <button className="site-admin-btn secondary small" type="button" onClick={() => fileRef.current?.click()} disabled={busy}><Upload size={13}/>{busy ? 'Uploading…' : 'Upload new'}</button>
      {value ? <button className="site-admin-btn secondary small" type="button" onClick={() => onChange('')}><RotateCcw size={13}/> Use built-in</button> : null}
    </div>
    <input className="image-field-url" value={value} onChange={event => onChange(event.target.value)} placeholder="…or paste a picture link"/>
    {error && <small className="image-field-error">{error}</small>}
  </div>;
}
