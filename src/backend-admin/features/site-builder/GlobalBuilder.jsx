import { useEffect, useMemo, useState } from 'react';
import { Puck } from '@puckeditor/core';
import '@puckeditor/core/puck.css';
import { CheckCircle2, ExternalLink, LoaderCircle, RotateCcw } from 'lucide-react';
import { Navigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/AdminAuthContext';
import { getAdminSiteKey, loadAdminGlobalSection, loadAdminSocial, saveAdminGlobalSection } from '../../services/siteAdminService';
import { defaultGlobalData, globalConfigFor } from './globalBuilderConfig';
import './globalBuilder.css';

export default function GlobalBuilder() {
  const { section = '' } = useParams();
  const { accessToken } = useAuth();
  const type = section.toLowerCase();
  if (!['header','footer','project-request'].includes(type)) return <Navigate to="/admin/website/pages" replace/>;

  const siteKey = getAdminSiteKey();
  const [socialLinks,setSocialLinks] = useState({});
  const config = useMemo(() => globalConfigFor(type, siteKey, socialLinks), [type, siteKey, socialLinks]);
  const fallback = useMemo(() => defaultGlobalData(type, siteKey), [type, siteKey]);
  const liveUrl = siteKey === 'justindematteis'
    ? 'https://www.justindematteis.com'
    : siteKey === 'sunwings'
      ? (import.meta.env.VITE_SUNWINGS_PREVIEW_URL || 'https://sunwingstransport.ca')
      : 'https://www.justconsignin.com';
  const sectionLabel = type === 'header' ? 'Header' : type === 'footer' ? 'Footer' : 'Project Request Drawer';
  const [data,setData] = useState(null);
  const [savedAt,setSavedAt] = useState('');
  const [message,setMessage] = useState('');
  const [error,setError] = useState('');
  const [editorKey,setEditorKey] = useState(0);

  useEffect(() => {
    let active = true;
    setData(null); setError(''); setMessage('');
    Promise.all([
      loadAdminGlobalSection(accessToken,type),
      loadAdminSocial(accessToken).catch(() => ({})),
    ])
      .then(([result,social]) => {
        if (!active) return;
        let loaded = result.value || fallback;
        // JustConsignIn: an old saved header/footer (from before the two-row header) isn't what the site shows,
        // so open the editor with what is live instead.
        if (siteKey === 'justconsignin') {
          const savedLayout = loaded?.content?.[0]?.props?.layout;
          if (savedLayout !== (type === 'header' ? 'jci-two-row' : 'jci-v2') && (type === 'header' || type === 'footer')) loaded = fallback;
        }
        if (type === 'header' && siteKey === 'sunwings' && loaded?.content?.[0]?.props) {
          const defaults = fallback?.content?.[0]?.props || {};
          loaded.content[0] = { ...loaded.content[0], props: { ...defaults, ...loaded.content[0].props } };
        }
        setData(loaded);
        setSavedAt(result.updatedAt || '');
        setSocialLinks(social || {});
      })
      .catch(err => {
        if (!active) return;
        setData(fallback);
        setSocialLinks({});
        setError(err.message || 'Unable to load global section.');
      });
    return () => { active = false; };
  },[accessToken,type,fallback]);

  const publish = async value => {
    setError(''); setMessage('');
    try {
      if (siteKey === 'justconsignin' && (type === 'header' || type === 'footer') && value?.content?.[0]) {
        // The website only uses a saved JustConsignIn header/footer that carries its layout name.
        value = { ...value, content: [{ ...value.content[0], props: { ...value.content[0].props, layout: type === 'header' ? 'jci-two-row' : 'jci-v2' } }, ...value.content.slice(1)] };
      }
      const result = await saveAdminGlobalSection(accessToken,type,value);
      setData(value);
      setSavedAt(result.updatedAt || new Date().toISOString());
      setMessage(`${sectionLabel} published across the website.`);
    } catch(err) {
      setError(err.message || 'Unable to publish global section.');
      throw err;
    }
  };

  // Puts the built-in links and wording back (menu links, footer links, button, tagline) but keeps the
  // logo, brand and colours. Nothing changes on the website until Publish.
  const resetLinks = () => {
    const defaults = fallback?.content?.[0]?.props || {};
    const keep = key => !/^(nav\d|link\d|column\d|button|tagline|socialText|socialTitle)/.test(key) && !(type === 'footer' && key === 'brand');
    const current = data?.content?.[0]?.props || {};
    const props = { ...Object.fromEntries(Object.entries(defaults).filter(([key]) => !keep(key))), ...Object.fromEntries(Object.entries(current).filter(([key]) => keep(key))) };
    setData({ ...data, content: [{ ...(data.content?.[0] || { type: fallback.content[0].type }), props }, ...(data.content || []).slice(1)] });
    setEditorKey(value => value + 1);
    setMessage('Default links and wording loaded in the editor. Publish to put them on the website.');
  };

  if(!data) return <div className="jci-site-builder-loading"><LoaderCircle className="jci-spin" size={26}/><strong>Loading {sectionLabel.toLowerCase()} editor…</strong></div>;

  return <div className="jci-site-builder-page">
    <div className="jci-global-builder-head">
      <h1>{sectionLabel}<small>Reused on every page{savedAt && ` · published ${new Date(savedAt).toLocaleString()}`}</small></h1>
      <div className="site-admin-actions">
        {type !== 'project-request' && <button className="site-admin-btn secondary small" type="button" onClick={resetLinks}><RotateCcw size={13}/> Reset links to default</button>}
        <a className="site-admin-btn secondary small" href={liveUrl} target="_blank" rel="noreferrer">View Website <ExternalLink size={13}/></a>
      </div>
    </div>
    {message && <div className="jci-builder-message success"><CheckCircle2 size={17}/><span>{message}</span></div>}
    {error && <div className="jci-builder-message error"><span>{error}</span></div>}
    <div className={`jci-puck-editor jci-puck-editor-${type}`}>
      <Puck
        key={editorKey}
        config={config}
        data={data}
        onPublish={publish}
        height="calc(100vh - 250px)"
        ui={{
          leftSideBarWidth: type === 'header' ? 176 : 210,
          rightSideBarWidth: type === 'header' ? 300 : 320,
        }}
        viewports={[
          { width: 390, height: 'auto', icon: 'Smartphone', label: 'Mobile' },
          { width: 768, height: 'auto', icon: 'Tablet', label: 'Tablet' },
          { width: 1280, height: 'auto', icon: 'Monitor', label: 'Desktop' },
          { width: '100%', height: 'auto', icon: 'FullWidth', label: 'Fit canvas' },
        ]}
      />
    </div>
  </div>;
}
