import '../work-posts/workPosts.css';

// One SEO card for every editor (Sunwings Service/Location Posts, Shopify Studio pages, Shopify Tips):
// Google title, meta description, social share image and a Google-style preview.
// `children` (optional) replaces the plain social-image link field, e.g. with an ImageField picker.
// `value` holds { title, description, image }; `onChange(key, value)` updates one of them.
export default function SeoPanel({ value = {}, onChange, url, fallbackTitle = '', fallbackDescription = '', imagePlaceholder = '', note, children }) {
  const title = value.title || fallbackTitle || 'Page title';
  const description = value.description || fallbackDescription || 'Meta description preview.';
  return <div className="site-admin-card site-admin-side-card">
    <h2>SEO</h2>
    {note ? <p>{note}</p> : null}
    <label>SEO title<input value={value.title || ''} onChange={event => onChange('title', event.target.value)} placeholder={fallbackTitle}/>
      <small>{(value.title || fallbackTitle).length} characters · about 60 shows in Google</small></label>
    <label>Meta description<textarea rows="5" value={value.description || ''} onChange={event => onChange('description', event.target.value)} placeholder={fallbackDescription}/>
      <small>{(value.description || fallbackDescription).length} characters · about 155 shows in Google</small></label>
    {children || <>
      <label>Social image URL<input value={value.image || ''} onChange={event => onChange('image', event.target.value)} placeholder={imagePlaceholder}/></label>
      {value.image ? <div className="work-post-hero-image-preview" style={{ margin: '0 0 10px' }}><img src={value.image} alt=""/></div> : null}
    </>}
    <div className="work-post-seo-preview">
      <small>{url}</small>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  </div>;
}
