import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import SectionForm from '../../components/editor/SectionForm.jsx';
import DesignPanel from '../../components/editor/DesignPanel.jsx';
import PublishPanel from '../../components/editor/PublishPanel.jsx';
import DeviceFrame from '../../components/portfolio/DeviceFrame.jsx';
import UpgradeModal from '../../components/portfolio/UpgradeModal.jsx';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import Modal from '../../components/common/Modal.jsx';
import Icon from '../../components/common/Icon.jsx';
import { Alert, ErrorState, PageLoader } from '../../components/common/Bits.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePlan } from '../../context/PlanContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { ApiError, friendlyError } from '../../lib/errors.js';
import { applySectionRegeneration, cleanDocument, defaultSection, isSectionEmpty, normalizeInfo, REGENERABLE_TYPES, SECTION_TITLES, SECTION_TYPES } from '../../lib/portfolioSchema.js';
import { regenerateSection } from '../../services/aiService.js';
import { getPortfolio, hasUnpublishedChanges, savePortfolio } from '../../services/portfolioService.js';
import { loadProfile } from '../../services/profileService.js';

const NAMES = { hero: 'Intro', about: 'About', skills: 'Skills', experience: 'Experience', education: 'Education', projects: 'Projects', services: 'Services', testimonials: 'Testimonials', contact: 'Contact' };

export default function EditorPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const { lang } = useI18n();
  const { user } = useAuth();
  const { plan, refresh } = usePlan();

  const [portfolio, setPortfolio] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [title, setTitle] = useState('');
  const [doc, setDoc] = useState(null);
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('sections');
  const [selected, setSelected] = useState('hero');
  const [device, setDevice] = useState('desktop');
  const [mobileView, setMobileView] = useState('side');
  const [confirmDel, setConfirmDel] = useState(null);
  const [regen, setRegen] = useState({ open: false, busy: false, error: '' });
  const [upsell, setUpsell] = useState(false);
  const regenFlight = useRef(false);

  const load = useCallback(async () => {
    try {
      const p = await getPortfolio(id);
      if (!p) { setLoadError(new Error('Portfolio not found.')); return null; }
      const d = cleanDocument(p.content);
      setPortfolio(p); setTitle(p.title); setDoc(d); setSaved(JSON.stringify({ t: p.title, d }));
      return p;
    } catch (e) { setLoadError(e); return null; }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const dirty = useMemo(() => !!doc && JSON.stringify({ t: title, d: doc }) !== saved, [doc, title, saved]);
  const blocker = useBlocker(() => dirty);

  const save = useCallback(async () => {
    if (!doc || saving) return;
    setSaving(true);
    try {
      const clean = cleanDocument({ ...doc, meta: { ...doc.meta, title } });
      await savePortfolio(id, { title: title.trim() || 'Untitled portfolio', content: clean });
      setDoc(clean); setSaved(JSON.stringify({ t: title, d: clean }));
      setPortfolio((p) => ({ ...p, updated_at: new Date().toISOString() }));
      toast.success('Saved.');
    } catch (e) { toast.error(friendlyError(e)); throw e; } finally { setSaving(false); }
  }, [doc, id, saving, title, toast]);

  useEffect(() => {
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save().catch(() => {}); } };
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('keydown', key); window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('beforeunload', warn); };
  }, [save, dirty]);

  if (loadError) return <div className="nf-center-screen"><div style={{ maxWidth: 420 }}><ErrorState error={{ message: friendlyError(loadError) }} onRetry={() => { setLoadError(null); load(); }} /><Link className="nf-btn nf-mt-16" to="/app">Back to dashboard</Link></div></div>;
  if (!portfolio || !doc) return <PageLoader label="Opening editor…" />;

  const sections = doc.sections;
  const current = sections.find((s) => s.id === selected) || sections[0];
  const missing = SECTION_TYPES.filter((t) => !sections.some((s) => s.type === t));
  const live = portfolio.status === 'published';
  const setSection = (next) => setDoc({ ...doc, sections: sections.map((s) => (s.id === next.id ? next : s)) });
  const move = (i, d) => {
    const j = i + d; if (j < 1 || j >= sections.length || i < 1) return; // hero stays first
    const a = [...sections]; [a[i], a[j]] = [a[j], a[i]]; setDoc({ ...doc, sections: a });
  };
  const addSection = (type) => {
    const s = defaultSection(type, doc.meta.lang);
    const ci = sections.findIndex((x) => x.type === 'contact');
    const a = [...sections]; a.splice(type !== 'contact' && ci > 0 ? ci : a.length, 0, s);
    setDoc({ ...doc, sections: a }); setSelected(type);
  };
  const removeSection = (s) => { setDoc({ ...doc, sections: sections.filter((x) => x.id !== s.id) }); setConfirmDel(null); if (selected === s.id) setSelected('hero'); };

  const cost = plan?.regen_cost ?? 1;
  const canRegen = current && REGENERABLE_TYPES.includes(current.type) && !isSectionEmpty(current);
  const regenerate = async () => {
    if (regenFlight.current) return;
    regenFlight.current = true; setRegen({ open: true, busy: true, error: '' });
    try {
      let info = {};
      try { info = normalizeInfo((await loadProfile(user.id)).info); } catch { /* profile optional */ }
      const res = await regenerateSection({ portfolioId: id, section: current, info, lang: doc.meta.lang || lang });
      setSection(applySectionRegeneration(current, res.result));
      await refresh();
      setRegen({ open: false, busy: false, error: '' });
      toast.success('Section rewritten. Review it, then save.');
    } catch (e) {
      if (e instanceof ApiError && e.code === 'limit_reached') { setRegen({ open: false, busy: false, error: '' }); setUpsell(true); }
      else setRegen({ open: true, busy: false, error: friendlyError(e) });
      await refresh();
    } finally { regenFlight.current = false; }
  };

  const goPreview = async () => { try { if (dirty) await save(); nav(`/app/portfolios/${id}/preview`); } catch { /* toast shown */ } };

  return (
    <div className={`nf-editor ${mobileView === 'side' ? 'show-side' : 'show-canvas'}`}>
      <header className="nf-editor-bar">
        <Link to="/app" className="nf-btn nf-btn--ghost nf-btn--sm" aria-label="Back to dashboard"><Icon name="arrowLeft" size={16} flip /></Link>
        <div className="title">
          <input className="nf-input" aria-label="Portfolio name" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
          <span className={`nf-badge ${live ? 'nf-badge--published' : 'nf-badge--draft'}`}>{live ? (hasUnpublishedChanges(portfolio) || dirty ? 'Published · changes' : 'Published') : 'Draft'}</span>
          <span className="nf-hint" aria-live="polite">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        </div>
        <div className="nf-actions">
          <div className="nf-devices nf-editor-mobile-switch" role="group" aria-label="Panel">
            <button aria-pressed={mobileView === 'side'} onClick={() => setMobileView('side')}>Edit</button>
            <button aria-pressed={mobileView === 'canvas'} onClick={() => setMobileView('canvas')}>Preview</button>
          </div>
          <div className="nf-devices" role="group" aria-label="Device" style={{ display: mobileView === 'canvas' || window.innerWidth > 860 ? undefined : 'none' }}>
            <button aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button>
            <button aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Mobile</button>
          </div>
          <button type="button" className="nf-btn nf-btn--sm" onClick={goPreview}><Icon name="eye" size={14} />Preview</button>
          <button type="button" className="nf-btn nf-btn--sm nf-btn--primary" onClick={() => save().catch(() => {})} disabled={saving || !dirty}>{saving ? <span className="nf-spin" /> : <Icon name="save" size={14} />}Save</button>
          <button type="button" className="nf-btn nf-btn--sm nf-btn--violet" onClick={() => { setTab('publish'); setMobileView('side'); }}><Icon name="rocket" size={14} />{live ? 'Republish' : 'Publish'}</button>
        </div>
      </header>

      <div className="nf-editor-body">
        <aside className="nf-editor-side" aria-label="Editor panel">
          <div className="nf-editor-tabs" role="tablist">
            {[['sections', 'Sections'], ['design', 'Design'], ['publish', 'Publish']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
          </div>
          <div className="nf-editor-pane">
            {params.get('new') && (
              <Alert type="success" action={<button className="nf-linkbtn" onClick={() => setParams({})}>Dismiss</button>}>Your draft is ready. Review each section — only the wording was written by AI; your facts are untouched. Editing is free.</Alert>
            )}
            {tab === 'sections' && (
              <>
                <ul className="nf-sec-list">
                  {sections.map((s, i) => (
                    <li key={s.id} className={`nf-sec-row ${current?.id === s.id ? 'is-selected' : ''}`}>
                      <button type="button" className="name" onClick={() => { setSelected(s.id); setMobileView('side'); }}>
                        {NAMES[s.type]}<small>{isSectionEmpty(s) ? 'Empty — add content' : !s.visible ? 'Hidden' : s.data.title || ' '}</small>
                      </button>
                      <button type="button" className="nf-btn nf-btn--ghost nf-btn--icon" aria-label={`Move ${NAMES[s.type]} up`} disabled={i < 2} onClick={() => move(i, -1)}><Icon name="up" size={14} /></button>
                      <button type="button" className="nf-btn nf-btn--ghost nf-btn--icon" aria-label={`Move ${NAMES[s.type]} down`} disabled={i === 0 || i === sections.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={14} /></button>
                      <button type="button" className="nf-btn nf-btn--ghost nf-btn--icon" aria-label={s.visible ? `Hide ${NAMES[s.type]}` : `Show ${NAMES[s.type]}`} aria-pressed={!s.visible} disabled={s.type === 'hero'} onClick={() => setSection({ ...s, visible: !s.visible })}><Icon name={s.visible ? 'eye' : 'eyeOff'} size={14} /></button>
                      <button type="button" className="nf-btn nf-btn--text-danger nf-btn--icon" aria-label={`Delete ${NAMES[s.type]}`} disabled={s.type === 'hero'} onClick={() => setConfirmDel(s)}><Icon name="trash" size={14} /></button>
                    </li>
                  ))}
                </ul>
                {missing.length > 0 && (
                  <select className="nf-select" aria-label="Add a section" value="" onChange={(e) => e.target.value && addSection(e.target.value)}>
                    <option value="">+ Add a section…</option>{missing.map((t) => <option key={t} value={t}>{NAMES[t]}</option>)}
                  </select>
                )}
                {current && (
                  <div className="nf-card nf-card--pad" style={{ padding: 16 }}>
                    <div className="nf-panel-head"><h2 style={{ fontSize: 16 }}>Edit: {NAMES[current.type]}</h2>
                      {REGENERABLE_TYPES.includes(current.type) && <button type="button" className="nf-btn nf-btn--violet nf-btn--sm" disabled={!canRegen} title={canRegen ? '' : 'Add some content first'} onClick={() => setRegen({ open: true, busy: false, error: '' })}><Icon name="sparkles" size={14} />Rewrite with AI</button>}
                    </div>
                    <SectionForm key={current.id} section={current} onChange={setSection} />
                  </div>
                )}
              </>
            )}
            {tab === 'design' && <DesignPanel doc={doc} onChange={setDoc} />}
            {tab === 'publish' && <PublishPanel portfolio={portfolio} doc={doc} dirty={dirty} onSaveFirst={save} onChanged={load} />}
          </div>
        </aside>
        <section className="nf-editor-canvas" aria-label="Live preview">
          <DeviceFrame doc={{ ...doc, meta: { ...doc.meta, title } }} device={device} mode="editor" selectedId={current?.id} onSelect={(sid) => { setSelected(sid); setTab('sections'); setMobileView('side'); }} />
        </section>
      </div>

      {confirmDel && <ConfirmDialog danger title={`Delete the ${NAMES[confirmDel.type]} section?`} message="Its content will be removed from this portfolio. You can add the section again later." confirmLabel="Delete section" onCancel={() => setConfirmDel(null)} onConfirm={() => removeSection(confirmDel)} />}
      {regen.open && (
        <Modal title="Rewrite this section with AI?" onClose={() => !regen.busy && setRegen({ open: false, busy: false, error: '' })} dismissible={!regen.busy}
          actions={<><button className="nf-btn" disabled={regen.busy} onClick={() => setRegen({ open: false, busy: false, error: '' })}>Cancel</button>
            <button className="nf-btn nf-btn--violet" disabled={regen.busy || (plan && plan.limit !== null && plan.remaining < cost)} onClick={regenerate}>{regen.busy && <span className="nf-spin" />}Rewrite ({cost} generation{cost === 1 ? '' : 's'})</button></>}>
          <p className="nf-muted">The AI will improve the wording of <strong>{NAMES[current?.type]}</strong> using only your facts. Names, companies, dates and links stay exactly as they are. This uses {cost} AI generation{cost === 1 ? '' : 's'}{plan && plan.limit !== null ? ` (${plan.remaining} left)` : ''}. Manual edits are always free. You are not charged if it fails.</p>
          {regen.error && <div className="nf-mt-16"><Alert type="error">{regen.error}</Alert></div>}
        </Modal>
      )}
      {upsell && <UpgradeModal reason="limit" onClose={() => setUpsell(false)} />}
      {blocker.state === 'blocked' && (
        <Modal title="Leave without saving?" onClose={() => blocker.reset()} actions={<>
          <button className="nf-btn" onClick={() => blocker.reset()}>Keep editing</button>
          <button className="nf-btn nf-btn--danger" onClick={() => blocker.proceed()}>Discard changes</button></>}>
          <p className="nf-muted">You have unsaved changes to this portfolio.</p>
        </Modal>
      )}
    </div>
  );
}
