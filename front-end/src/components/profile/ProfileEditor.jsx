import { useRef, useState } from 'react';
import Icon from '../common/Icon.jsx';
import { Field, TextArea, TextField } from '../common/Fields.jsx';
import { newId, SOCIAL_KEYS } from '../../lib/portfolioSchema.js';
import { uploadAvatar } from '../../services/profileService.js';
import { useToast } from '../../context/ToastContext.jsx';
import { friendlyError } from '../../lib/errors.js';

// Controlled editor for the structured "info" object (see portfolioSchema.normalizeInfo).
// Used on the Profile page (persisted) and in the create flow (local, reviewed before use).
// `blocks` selects which sections to show.

const ALL = ['basics', 'summary', 'experience', 'education', 'skills', 'projects', 'social', 'services', 'testimonials'];

export function SkillsInput({ value, onChange }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const parts = draft.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase()) && next.length < 50) next.push(p.slice(0, 60));
    onChange(next); setDraft('');
  };
  return (
    <>
      <div className="nf-tagbox">
        {value.map((s) => (
          <span key={s} className="nf-chip nf-chip--tag">{s}<button type="button" aria-label={`Remove ${s}`} onClick={() => onChange(value.filter((x) => x !== s))}>×</button></span>
        ))}
      </div>
      <div className="nf-actions">
        <input className="nf-input" style={{ flex: 1, minWidth: 140 }} value={draft} placeholder="Add a skill, press Enter" aria-label="Add a skill"
          onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
        <button type="button" className="nf-btn" onClick={add}>Add</button>
      </div>
    </>
  );
}

function ItemList({ items, onChange, fields, blank, addLabel, title, empty }) {
  const update = (i, patch) => onChange(items.map((it, n) => (n === i ? { ...it, ...patch } : it)));
  return (
    <div>
      {items.length === 0 && <p className="nf-hint" style={{ marginBottom: 12 }}>{empty}</p>}
      {items.map((it, i) => (
        <div className="nf-item" key={it.id || i}>
          <div className="nf-item-top">
            <strong>{title(it) || `#${i + 1}`}</strong>
            <button type="button" className="nf-btn nf-btn--text-danger nf-btn--sm" onClick={() => onChange(items.filter((_, n) => n !== i))}><Icon name="trash" size={14} />Remove</button>
          </div>
          <div className="nf-form-grid">
            {fields.map((f) => {
              const common = { label: f.label, value: it[f.key] ?? '', onChange: (e) => update(i, { [f.key]: f.type === 'checkbox' ? e.target.checked : e.target.value }), className: f.wide ? 'is-wide' : '' };
              if (f.type === 'textarea') return <TextArea key={f.key} rows={3} maxLength={f.max} {...common} />;
              if (f.type === 'tags') return <TextField key={f.key} {...common} value={(it.tags || []).join(', ')} onChange={(e) => update(i, { tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10) })} hint="Comma separated" />;
              if (f.type === 'checkbox') return <label key={f.key} className="nf-cvcheck is-wide" style={{ gridColumn: '1 / -1' }}><input type="checkbox" checked={!!it[f.key]} onChange={common.onChange} />{f.label}</label>;
              return <TextField key={f.key} maxLength={f.max} placeholder={f.placeholder} disabled={f.key === 'end_date' && !!it.is_current} {...common} />;
            })}
          </div>
        </div>
      ))}
      <button type="button" className="nf-btn nf-btn--sm" onClick={() => onChange([...items, { id: newId(), ...blank }])} disabled={items.length >= 30}><Icon name="plus" size={14} />{addLabel}</button>
    </div>
  );
}

export default function ProfileEditor({ value, onChange, userId, blocks = ALL }) {
  const toast = useToast();
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const has = (b) => blocks.includes(b);
  const set = (patch) => onChange({ ...value, ...patch });
  const text = (k) => ({ value: value[k] ?? '', onChange: (e) => set({ [k]: e.target.value }) });

  const pickAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !userId) return;
    setUploading(true);
    try { set({ avatar_url: await uploadAvatar(userId, file) }); toast.success('Photo uploaded. Remember to save.'); }
    catch (err) { toast.error(friendlyError(err)); } finally { setUploading(false); }
  };

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      {(has('basics') || has('summary')) && (
        <section className="nf-card nf-panel" aria-labelledby="pi-h">
          <div className="nf-panel-head"><h2 id="pi-h">Personal Information &amp; Summary</h2></div>
          <div className="nf-form-grid">
            {has('basics') && (
              <>
                <div className="is-wide nf-actions" style={{ gap: 16 }}>
                  <div className="nf-avatar" style={{ width: 64, height: 64 }}>{value.avatar_url ? <img src={value.avatar_url} alt="Profile" /> : (value.full_name || '?').charAt(0).toUpperCase()}</div>
                  <div>
                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickAvatar} />
                    <button type="button" className="nf-btn nf-btn--sm" disabled={!userId || uploading} onClick={() => fileRef.current?.click()}>{uploading ? <span className="nf-spin" /> : <Icon name="upload" size={14} />}Profile picture</button>
                    {value.avatar_url && <button type="button" className="nf-btn nf-btn--ghost nf-btn--sm" onClick={() => set({ avatar_url: '' })}>Remove</button>}
                    <p className="nf-hint nf-mt-8">JPG, PNG or WebP, up to 2 MB.</p>
                  </div>
                </div>
                <TextField label="Full name" maxLength={120} autoComplete="name" {...text('full_name')} />
                <TextField label="Professional title" maxLength={160} placeholder="e.g. Senior Product Designer" {...text('headline')} />
                <TextField label="Contact email" type="email" maxLength={254} autoComplete="email" {...text('email')} hint="Shown on your portfolio's contact section." />
                <TextField label="Location" maxLength={120} placeholder="City, Country" {...text('location')} />
                <TextField label="Phone (private, not published)" maxLength={40} autoComplete="tel" {...text('phone')} className="is-wide" />
              </>
            )}
            {has('summary') && <TextArea className="is-wide" label="Professional Summary" rows={4} maxLength={3000} placeholder="Two or three sentences about what you do and what you are good at." {...text('summary')} />}
          </div>
        </section>
      )}

      <div className="nf-two-col">
        {has('experience') && (
          <section className="nf-card nf-panel" aria-labelledby="we-h">
            <div className="nf-panel-head"><h2 id="we-h">Work Experience</h2></div>
            <ItemList
              items={value.experiences} onChange={(experiences) => set({ experiences })} addLabel="Add role" empty="No roles yet."
              title={(e) => [e.role, e.company].filter(Boolean).join(' · ')} blank={{ role: '', company: '', start_date: '', end_date: '', is_current: false, description: '' }}
              fields={[
                { key: 'role', label: 'Role', max: 120 }, { key: 'company', label: 'Company', max: 120 },
                { key: 'start_date', label: 'Start', placeholder: '2021', max: 40 }, { key: 'end_date', label: 'End', placeholder: '2023', max: 40 },
                { key: 'is_current', label: 'I currently work here', type: 'checkbox' },
                { key: 'description', label: 'What you did', type: 'textarea', wide: true, max: 2000 },
              ]}
            />
          </section>
        )}
        {has('education') && (
          <section className="nf-card nf-panel" aria-labelledby="ed-h">
            <div className="nf-panel-head"><h2 id="ed-h">Education &amp; Certifications</h2></div>
            <ItemList
              items={value.education} onChange={(education) => set({ education })} addLabel="Add item" empty="No education yet."
              title={(e) => [e.title, e.institution].filter(Boolean).join(' · ')} blank={{ title: '', institution: '', start_date: '', end_date: '', description: '' }}
              fields={[
                { key: 'title', label: 'Degree / certificate', max: 160, wide: true }, { key: 'institution', label: 'Institution', max: 160, wide: true },
                { key: 'start_date', label: 'Start', max: 40 }, { key: 'end_date', label: 'End / issued', max: 40 },
                { key: 'description', label: 'Notes (optional)', type: 'textarea', wide: true, max: 2000 },
              ]}
            />
          </section>
        )}
      </div>

      <div className="nf-two-col">
        {(has('skills') || has('projects')) && (
          <section className="nf-card nf-panel" aria-labelledby="sp-h">
            <div className="nf-panel-head"><h2 id="sp-h">{has('projects') ? 'Skills & Projects' : 'Skills'}</h2></div>
            {has('skills') && <Field label="Skills"><SkillsInput value={value.skills} onChange={(skills) => set({ skills })} /></Field>}
            {has('projects') && (
              <div className="nf-mt-24">
                <ItemList
                  items={value.projects} onChange={(projects) => set({ projects })} addLabel="Add project" empty="No projects yet." title={(p) => p.name}
                  blank={{ name: '', description: '', url: '', image_url: '', tags: [] }}
                  fields={[
                    { key: 'name', label: 'Project name', max: 160, wide: true },
                    { key: 'description', label: 'Description', type: 'textarea', wide: true, max: 2000 },
                    { key: 'url', label: 'Link', placeholder: 'https://…', max: 600 },
                    { key: 'image_url', label: 'Image URL (optional)', placeholder: 'https://…', max: 600 },
                    { key: 'tags', label: 'Tech / tags', type: 'tags', wide: true },
                  ]}
                />
              </div>
            )}
          </section>
        )}
        {has('social') && (
          <section className="nf-card nf-panel" aria-labelledby="so-h">
            <div className="nf-panel-head"><h2 id="so-h">Social Links</h2></div>
            <div style={{ display: 'grid', gap: 16 }}>
              {SOCIAL_KEYS.map((k) => (
                <TextField key={k} label={k.charAt(0).toUpperCase() + k.slice(1)} placeholder="https://…" maxLength={300}
                  value={value.social_links?.[k] ?? ''} onChange={(e) => set({ social_links: { ...value.social_links, [k]: e.target.value } })} />
              ))}
            </div>
          </section>
        )}
      </div>

      {has('services') && (
        <section className="nf-card nf-panel" aria-labelledby="sv-h">
          <div className="nf-panel-head"><h2 id="sv-h">Services you offer</h2></div>
          <ItemList items={value.services || []} onChange={(services) => set({ services })} addLabel="Add service" empty="List the services you really offer." title={(s) => s.title}
            blank={{ title: '', description: '' }}
            fields={[{ key: 'title', label: 'Service', max: 120, wide: true }, { key: 'description', label: 'Description', type: 'textarea', wide: true, max: 1000 }]} />
        </section>
      )}
      {has('testimonials') && (
        <section className="nf-card nf-panel" aria-labelledby="ts-h">
          <div className="nf-panel-head"><h2 id="ts-h">Client testimonials</h2></div>
          <p className="nf-hint" style={{ marginBottom: 12 }}>Only add real quotes you have permission to publish. NuraFolio never invents testimonials.</p>
          <ItemList items={value.testimonials || []} onChange={(testimonials) => set({ testimonials })} addLabel="Add testimonial" empty="No testimonials yet." title={(q) => q.author}
            blank={{ quote: '', author: '', role: '' }}
            fields={[{ key: 'quote', label: 'Quote', type: 'textarea', wide: true, max: 800 }, { key: 'author', label: 'Name', max: 120 }, { key: 'role', label: 'Role / company', max: 120 }]} />
        </section>
      )}
    </div>
  );
}
