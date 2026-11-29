import './biz.css';

// Business homepage sections for justindematteis.com — the editor copy of the website's
// src/components/BizBlocks.jsx (same markup and biz.css), so the builder preview matches the site.
// Keep the two in step. A link set to "#start-project" opens the website's Start a Project form.

export const BIZ_BLOCKS = ['BizHeroBlock', 'BizProofBlock', 'BizServicesBlock', 'BizStudioBlock', 'BizProjectsBlock', 'BizStepsBlock', 'BizAboutBlock', 'BizResourcesBlock', 'BizCtaBlock'];

function Go({ to = '#', className = '', children }) {
  if (!to) return null;
  return <a href={to} className={className} onClick={e => e.preventDefault()}>{children}</a>;
}

const nums = n => Array.from({ length: n }, (_, i) => i + 1);
const Intro = ({ p }) => <div className="biz-intro">
  {p.eyebrow && <div className="biz-eyebrow">{p.eyebrow}</div>}
  {p.heading && <h2>{p.heading}</h2>}
  {p.text && <p>{p.text}</p>}
</div>;

function Hero(p) {
  return <section className="biz-hero"><div className="biz-wrap biz-hero-grid">
    <div>
      <div className="biz-eyebrow">{p.eyebrow}</div>
      <h1>{p.heading}</h1>
      <p>{p.text}</p>
      <div className="biz-actions">
        <Go className="biz-btn" to={p.primaryButtonUrl}>{p.primaryButtonText}</Go>
        <Go className="biz-btn biz-btn-ghost" to={p.secondaryButtonUrl}>{p.secondaryButtonText}</Go>
      </div>
    </div>
    <div className="biz-dashboard" aria-label="Illustrative business systems">
      <div className="biz-dash-top"><i/><i/><i/><span>{p.dashTitle}</span></div>
      <div className="biz-dash-body">
        {nums(4).map(i => <div className="biz-dash-card" key={i}>
          <small>{p[`card${i}Label`]}</small><b>{p[`card${i}Title`]}</b>
          {i === 1 ? <div className="biz-bars"><i style={{height:'25%'}}/><i style={{height:'55%'}}/><i style={{height:'45%'}}/><i style={{height:'78%'}}/><i style={{height:'90%'}}/></div>
            : <p>{String(p[`card${i}Text`] || '').split('\n').map((line, k) => <span key={k}>{line}<br/></span>)}</p>}
        </div>)}
      </div>
    </div>
  </div></section>;
}

function Proof(p) {
  return <div className="biz-proof"><div className="biz-wrap">{nums(4).map(i => p[`item${i}`] ? <span key={i}>{p[`item${i}`]}</span> : null)}</div></div>;
}

function Services(p) {
  return <section className="biz-section" id={p.anchorId || undefined}><div className="biz-wrap">
    <Intro p={p}/>
    <div className="biz-grid">{nums(6).filter(i => p[`card${i}Title`]).map(i => <article className="biz-card" key={i} id={p[`card${i}Anchor`] || undefined}>
      <span className="biz-num">{p[`card${i}Label`]}</span>
      <h3>{p[`card${i}Title`]}</h3>
      <p>{p[`card${i}Text`]}</p>
      <Go className="biz-link" to={p[`card${i}LinkUrl`]}>{p[`card${i}LinkText`]}</Go>
    </article>)}</div>
  </div></section>;
}

function Studio(p) {
  return <section className="biz-section biz-studio"><div className="biz-wrap">
    <div>
      <div className="biz-eyebrow">{p.eyebrow}</div>
      <h2>{String(p.heading || '').split('\n').map((line, k, all) => <span key={k}>{line}{k < all.length - 1 && <br/>}</span>)}</h2>
      <p>{p.text}</p>
      <div className="biz-actions">
        <Go className="biz-btn biz-btn-gold" to={p.primaryButtonUrl}>{p.primaryButtonText}</Go>
        <Go className="biz-btn biz-btn-gold" to={p.secondaryButtonUrl}>{p.secondaryButtonText}</Go>
      </div>
    </div>
    <div className="biz-era-grid" aria-label="Decade design styles">
      {nums(4).map(i => <Go key={i} className={`biz-era biz-era-${i}`} to={p[`era${i}Url`] || '/shopify-studio'}><small>{p.eraLabel || 'DESIGN ERA'}</small>{p[`era${i}`]}</Go>)}
    </div>
  </div></section>;
}

function Projects(p) {
  return <section className="biz-section biz-paper" id={p.anchorId || undefined}><div className="biz-wrap">
    <Intro p={p}/>
    <div className="biz-projects">{nums(4).filter(i => p[`project${i}Title`]).map(i => <article className={`biz-project biz-project-${i}`} key={i}>
      <div className="biz-visual">
        {p[`project${i}Image`]
          ? <img src={p[`project${i}Image`]} alt={p[`project${i}Title`]} loading="lazy"/>
          : <div className="biz-mock"><strong>{p[`project${i}Mock`] || p[`project${i}Title`]}</strong><div className="biz-stripe"/><div className="biz-tiles"><i/><i/><i/></div></div>}
      </div>
      <div className="biz-project-info">
        <span className="biz-tag">{p[`project${i}Tag`]}</span>
        <h3>{p[`project${i}Title`]}</h3>
        <p>{p[`project${i}Text`]}</p>
        <Go className="biz-link" to={p[`project${i}Url`]}>{p[`project${i}LinkText`]}</Go>
      </div>
    </article>)}</div>
    <div className="biz-actions"><Go className="biz-btn biz-btn-outline" to={p.buttonUrl}>{p.buttonText}</Go></div>
  </div></section>;
}

function Steps(p) {
  return <section className="biz-section"><div className="biz-wrap">
    <Intro p={p}/>
    <div className="biz-steps">{nums(4).filter(i => p[`step${i}Title`]).map(i => <div className="biz-step" key={i}>
      <b>{String(i).padStart(2, '0')}</b><h3>{p[`step${i}Title`]}</h3><p>{p[`step${i}Text`]}</p>
    </div>)}</div>
  </div></section>;
}

function About(p) {
  return <section className="biz-section biz-paper biz-about"><div className="biz-wrap">
    <div>
      <div className="biz-eyebrow">{p.eyebrow}</div>
      <h2>{p.heading}</h2>
      <p>{p.text}</p>
      <Go className="biz-link" to={p.linkUrl}>{p.linkText}</Go>
    </div>
    <div className="biz-about-panel"><h3>{p.panelTitle}</h3><p>{p.panelText}</p><strong>{p.panelNote}</strong></div>
  </div></section>;
}

function Resources(p) {
  return <section className="biz-section"><div className="biz-wrap">
    <Intro p={p}/>
    <div className="biz-grid">{nums(3).filter(i => p[`card${i}Title`]).map(i => <article className="biz-card" key={i}>
      <span className="biz-num">{p[`card${i}Label`]}</span>
      <h3>{p[`card${i}Title`]}</h3>
      <Go className="biz-link" to={p[`card${i}LinkUrl`]}>{p[`card${i}LinkText`]}</Go>
    </article>)}</div>
  </div></section>;
}

function Cta(p) {
  return <section className="biz-section biz-cta"><div className="biz-wrap">
    <div className="biz-eyebrow">{p.eyebrow}</div>
    <h2>{p.heading}</h2>
    <p>{p.text}</p>
    <div className="biz-actions">
      <Go className="biz-btn" to={p.primaryButtonUrl}>{p.primaryButtonText}</Go>
      <Go className="biz-btn biz-btn-ghost" to={p.secondaryButtonUrl}>{p.secondaryButtonText}</Go>
    </div>
  </div></section>;
}

const RENDER = { BizHeroBlock: Hero, BizProofBlock: Proof, BizServicesBlock: Services, BizStudioBlock: Studio, BizProjectsBlock: Projects, BizStepsBlock: Steps, BizAboutBlock: About, BizResourcesBlock: Resources, BizCtaBlock: Cta };

export function BizBlock({ type, p }) {
  const Render = RENDER[type];
  return Render ? <div className="biz">{<Render {...p}/>}</div> : null;
}

// Page-builder definitions (fields + render) for the business sections.
export const bizBuilderComponents = {
  BizHeroBlock: { label: 'BUSINESS · Hero', fields: { eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'text', label: 'Heading (H1)' }, text: { type: 'textarea', label: 'Text' }, primaryButtonText: { type: 'text', label: 'Main button text' }, primaryButtonUrl: { type: 'text', label: 'Main button link (#start-project opens the form)' }, secondaryButtonText: { type: 'text', label: 'Second button text' }, secondaryButtonUrl: { type: 'text', label: 'Second button link' }, dashTitle: { type: 'text', label: 'Dashboard title' }, card1Label: { type: 'text', label: 'Dashboard card 1 label' }, card1Title: { type: 'text', label: 'Dashboard card 1 title' }, card1Text: { type: 'textarea', label: 'Dashboard card 1 text' }, card2Label: { type: 'text', label: 'Dashboard card 2 label' }, card2Title: { type: 'text', label: 'Dashboard card 2 title' }, card2Text: { type: 'textarea', label: 'Dashboard card 2 text' }, card3Label: { type: 'text', label: 'Dashboard card 3 label' }, card3Title: { type: 'text', label: 'Dashboard card 3 title' }, card3Text: { type: 'textarea', label: 'Dashboard card 3 text' }, card4Label: { type: 'text', label: 'Dashboard card 4 label' }, card4Title: { type: 'text', label: 'Dashboard card 4 title' }, card4Text: { type: 'textarea', label: 'Dashboard card 4 text' } }, defaultProps: {}, render: p => <BizBlock type="BizHeroBlock" p={p}/> },
  BizProofBlock: { label: 'BUSINESS · Proof line', fields: { item1: { type: 'text', label: 'Item 1' }, item2: { type: 'text', label: 'Item 2' }, item3: { type: 'text', label: 'Item 3' }, item4: { type: 'text', label: 'Item 4' } }, defaultProps: {}, render: p => <BizBlock type="BizProofBlock" p={p}/> },
  BizServicesBlock: { label: 'BUSINESS · Services', fields: { anchorId: { type: 'text', label: 'Section anchor (services → /#services)' }, eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'text', label: 'Heading' }, text: { type: 'textarea', label: 'Text' }, card1Anchor: { type: 'text', label: 'Card 1 Anchor' }, card1Label: { type: 'text', label: 'Card 1 Label' }, card1Title: { type: 'text', label: 'Card 1 Title' }, card1Text: { type: 'textarea', label: 'Card 1 Text' }, card1LinkText: { type: 'text', label: 'Card 1 LinkText' }, card1LinkUrl: { type: 'text', label: 'Card 1 LinkUrl' }, card2Anchor: { type: 'text', label: 'Card 2 Anchor' }, card2Label: { type: 'text', label: 'Card 2 Label' }, card2Title: { type: 'text', label: 'Card 2 Title' }, card2Text: { type: 'textarea', label: 'Card 2 Text' }, card2LinkText: { type: 'text', label: 'Card 2 LinkText' }, card2LinkUrl: { type: 'text', label: 'Card 2 LinkUrl' }, card3Anchor: { type: 'text', label: 'Card 3 Anchor' }, card3Label: { type: 'text', label: 'Card 3 Label' }, card3Title: { type: 'text', label: 'Card 3 Title' }, card3Text: { type: 'textarea', label: 'Card 3 Text' }, card3LinkText: { type: 'text', label: 'Card 3 LinkText' }, card3LinkUrl: { type: 'text', label: 'Card 3 LinkUrl' }, card4Anchor: { type: 'text', label: 'Card 4 Anchor' }, card4Label: { type: 'text', label: 'Card 4 Label' }, card4Title: { type: 'text', label: 'Card 4 Title' }, card4Text: { type: 'textarea', label: 'Card 4 Text' }, card4LinkText: { type: 'text', label: 'Card 4 LinkText' }, card4LinkUrl: { type: 'text', label: 'Card 4 LinkUrl' }, card5Anchor: { type: 'text', label: 'Card 5 Anchor' }, card5Label: { type: 'text', label: 'Card 5 Label' }, card5Title: { type: 'text', label: 'Card 5 Title' }, card5Text: { type: 'textarea', label: 'Card 5 Text' }, card5LinkText: { type: 'text', label: 'Card 5 LinkText' }, card5LinkUrl: { type: 'text', label: 'Card 5 LinkUrl' }, card6Anchor: { type: 'text', label: 'Card 6 Anchor' }, card6Label: { type: 'text', label: 'Card 6 Label' }, card6Title: { type: 'text', label: 'Card 6 Title' }, card6Text: { type: 'textarea', label: 'Card 6 Text' }, card6LinkText: { type: 'text', label: 'Card 6 LinkText' }, card6LinkUrl: { type: 'text', label: 'Card 6 LinkUrl' } }, defaultProps: {}, render: p => <BizBlock type="BizServicesBlock" p={p}/> },
  BizStudioBlock: { label: 'BUSINESS · Shopify Studio band', fields: { eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'textarea', label: 'Heading (new line = line break)' }, text: { type: 'textarea', label: 'Text' }, primaryButtonText: { type: 'text', label: 'Button 1 text' }, primaryButtonUrl: { type: 'text', label: 'Button 1 link' }, secondaryButtonText: { type: 'text', label: 'Button 2 text' }, secondaryButtonUrl: { type: 'text', label: 'Button 2 link' }, eraLabel: { type: 'text', label: 'Tile small label' }, era1: { type: 'text', label: 'Tile 1 text' }, era1Url: { type: 'text', label: 'Tile 1 Url' }, era2: { type: 'text', label: 'Tile 2 text' }, era2Url: { type: 'text', label: 'Tile 2 Url' }, era3: { type: 'text', label: 'Tile 3 text' }, era3Url: { type: 'text', label: 'Tile 3 Url' }, era4: { type: 'text', label: 'Tile 4 text' }, era4Url: { type: 'text', label: 'Tile 4 Url' } }, defaultProps: {}, render: p => <BizBlock type="BizStudioBlock" p={p}/> },
  BizProjectsBlock: { label: 'BUSINESS · Projects', fields: { anchorId: { type: 'text', label: 'Section anchor (work → /#work)' }, eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'text', label: 'Heading' }, text: { type: 'textarea', label: 'Text' }, project1Tag: { type: 'text', label: 'Project 1 Tag' }, project1Title: { type: 'text', label: 'Project 1 Title' }, project1Text: { type: 'textarea', label: 'Project 1 Text' }, project1LinkText: { type: 'text', label: 'Project 1 LinkText' }, project1Url: { type: 'text', label: 'Project 1 Url' }, project1Mock: { type: 'text', label: 'Project 1 Mock' }, project1Image: { type: 'text', label: 'Project 1 Image' }, project2Tag: { type: 'text', label: 'Project 2 Tag' }, project2Title: { type: 'text', label: 'Project 2 Title' }, project2Text: { type: 'textarea', label: 'Project 2 Text' }, project2LinkText: { type: 'text', label: 'Project 2 LinkText' }, project2Url: { type: 'text', label: 'Project 2 Url' }, project2Mock: { type: 'text', label: 'Project 2 Mock' }, project2Image: { type: 'text', label: 'Project 2 Image' }, project3Tag: { type: 'text', label: 'Project 3 Tag' }, project3Title: { type: 'text', label: 'Project 3 Title' }, project3Text: { type: 'textarea', label: 'Project 3 Text' }, project3LinkText: { type: 'text', label: 'Project 3 LinkText' }, project3Url: { type: 'text', label: 'Project 3 Url' }, project3Mock: { type: 'text', label: 'Project 3 Mock' }, project3Image: { type: 'text', label: 'Project 3 Image' }, project4Tag: { type: 'text', label: 'Project 4 Tag' }, project4Title: { type: 'text', label: 'Project 4 Title' }, project4Text: { type: 'textarea', label: 'Project 4 Text' }, project4LinkText: { type: 'text', label: 'Project 4 LinkText' }, project4Url: { type: 'text', label: 'Project 4 Url' }, project4Mock: { type: 'text', label: 'Project 4 Mock' }, project4Image: { type: 'text', label: 'Project 4 Image' }, buttonText: { type: 'text', label: 'Button text' }, buttonUrl: { type: 'text', label: 'Button link' } }, defaultProps: {}, render: p => <BizBlock type="BizProjectsBlock" p={p}/> },
  BizStepsBlock: { label: 'BUSINESS · Process steps', fields: { eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'text', label: 'Heading' }, text: { type: 'textarea', label: 'Text' }, step1Title: { type: 'text', label: 'Step 1 Title' }, step1Text: { type: 'textarea', label: 'Step 1 Text' }, step2Title: { type: 'text', label: 'Step 2 Title' }, step2Text: { type: 'textarea', label: 'Step 2 Text' }, step3Title: { type: 'text', label: 'Step 3 Title' }, step3Text: { type: 'textarea', label: 'Step 3 Text' }, step4Title: { type: 'text', label: 'Step 4 Title' }, step4Text: { type: 'textarea', label: 'Step 4 Text' } }, defaultProps: {}, render: p => <BizBlock type="BizStepsBlock" p={p}/> },
  BizAboutBlock: { label: 'BUSINESS · About', fields: { eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'text', label: 'Heading' }, text: { type: 'textarea', label: 'Text' }, linkText: { type: 'text', label: 'Link text' }, linkUrl: { type: 'text', label: 'Link' }, panelTitle: { type: 'text', label: 'Panel title' }, panelText: { type: 'textarea', label: 'Panel text' }, panelNote: { type: 'text', label: 'Panel note' } }, defaultProps: {}, render: p => <BizBlock type="BizAboutBlock" p={p}/> },
  BizResourcesBlock: { label: 'BUSINESS · Resources', fields: { eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'text', label: 'Heading' }, text: { type: 'textarea', label: 'Text' }, card1Label: { type: 'text', label: 'Card 1 Label' }, card1Title: { type: 'text', label: 'Card 1 Title' }, card1LinkText: { type: 'text', label: 'Card 1 LinkText' }, card1LinkUrl: { type: 'text', label: 'Card 1 LinkUrl' }, card2Label: { type: 'text', label: 'Card 2 Label' }, card2Title: { type: 'text', label: 'Card 2 Title' }, card2LinkText: { type: 'text', label: 'Card 2 LinkText' }, card2LinkUrl: { type: 'text', label: 'Card 2 LinkUrl' }, card3Label: { type: 'text', label: 'Card 3 Label' }, card3Title: { type: 'text', label: 'Card 3 Title' }, card3LinkText: { type: 'text', label: 'Card 3 LinkText' }, card3LinkUrl: { type: 'text', label: 'Card 3 LinkUrl' } }, defaultProps: {}, render: p => <BizBlock type="BizResourcesBlock" p={p}/> },
  BizCtaBlock: { label: 'BUSINESS · Call to action', fields: { eyebrow: { type: 'text', label: 'Eyebrow' }, heading: { type: 'text', label: 'Heading' }, text: { type: 'textarea', label: 'Text' }, primaryButtonText: { type: 'text', label: 'Main button text' }, primaryButtonUrl: { type: 'text', label: 'Main button link (#start-project opens the form)' }, secondaryButtonText: { type: 'text', label: 'Second button text' }, secondaryButtonUrl: { type: 'text', label: 'Second button link' } }, defaultProps: {}, render: p => <BizBlock type="BizCtaBlock" p={p}/> },
};
