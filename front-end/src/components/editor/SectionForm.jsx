import { useRef, useState } from 'react';
import Icon from '../common/Icon.jsx';
import { Field, SelectField, TextArea, TextField } from '../common/Fields.jsx';
import { SkillsInput } from '../profile/ProfileEditor.jsx';
import { newId, VARIANTS } from '../../lib/portfolioSchema.js';
import { friendlyError } from '../../lib/errors.js';
import { uploadAsset } from '../../services/profileService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const LIST_SPECS = {
  experience: { label: 'Role', blank: { role: '', company: '', period: '', description: '' }, title: (i) => [i.role, i.company].filter(Boolean).join(' · '),
    fields: [['role', 'Role'], ['company', 'Company'], ['period', 'Period', 'text', '2021 — 2023'], ['description', 'Description', 'textarea']] },
  education: { label: 'Item', blank: { title: '', institution: '', period: '', description: '' }, title: (i) => [i.title, i.institution].filter(Boolean).join(' · '),
    fields: [['title', 'Degree / certificate'], ['institution', 'Institution'], ['period', 'Period'], ['description', 'Notes', 'textarea']] },
  projects: { label: 'Project', blank: { name: '', description: '', url: '', imageUrl: '', tags: [] }, title: (i) => i.name,
    fields: [['name', 'Name'], ['description', 'Description', 'textarea'], ['url', 'Link', 'text', 'https://…'], ['imageUrl', 'Image', 'image'], ['tags', 'Tags', 'tags']] },
  services: { label: 'Service', blank: { title: '', description: '' }, title: (i) => i.title, fields: [['title', 'Service'], ['description', 'Description', 'textarea']] },
  testimonials: { label: 'Testimonial', blank: { quote: '', author: '', role: '' }, title: (i) => i.author,
    fields: [['quote', 'Quote', 'textarea'], ['author', 'Name'], ['role', 'Role / company']] },
};

function ImageField({ label, value, onChange }) {
  const ref = useRef(null);
  const { user } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const pick = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    setBusy(true);
    try { onChange(await uploadAsset(user.id, f)); } catch (err) { toast.error(friendlyError(err)); } finally { setBusy(false); }
  };
  return (
    <Field label={label}>
      {value && <img src={value} alt="" style={{ maxHeight: 96, borderRadius: 8, border: '1px solid var(--nf-border)', objectFit: 'cover' }} />}
      <div className="nf-actions">
        <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={pick} />
        <button type="button" className="nf-btn nf-btn--sm" disabled={busy} onClick={() => ref.current?.click()}>{busy ? <span className="nf-spin" /> : <Icon name="image" size={14} />}{value ? 'Replace' : 'Upload'}</button>
        {value && <button type="button" className="nf-btn nf-btn--ghost nf-btn--sm" onClick={() => onChange('')}>Remove</button>}
      </div>
    </Field>
  );
}

function ListEditor({ type, items, onChange }) {
  const spec = LIST_SPECS[type];
  const set = (i, patch) => onChange(items.map((it, n) => (n === i ? { ...it, ...patch } : it)));
  const move = (i, d) => { const a = [...items]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; onChange(a); };
  return (
    <div>
      {items.map((it, i) => (
        <div className="nf-item" key={it.id}>
          <div className="nf-item-top">
            <strong>{spec.title(it) || `${spec.label} ${i + 1}`}</strong>
            <span className="nf-actions" style={{ gap: 2 }}>
              <button type="button" className="nf-btn nf-btn--ghost nf-btn--icon nf-btn--sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" size={14} /></button>
              <button type="button" className="nf-btn nf-btn--ghost nf-btn--icon nf-btn--sm" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}><Icon name="down" size={14} /></button>
              <button type="button" className="nf-btn nf-btn--text-danger nf-btn--icon nf-btn--sm" aria-label="Remove" onClick={() => onChange(items.filter((_, n) => n !== i))}><Icon name="trash" size={14} /></button>
            </span>
          </div>
          {spec.fields.map(([key, label, kind, ph]) => {
            if (kind === 'textarea') return <TextArea key={key} label={label} rows={3} value={it[key] ?? ''} onChange={(e) => set(i, { [key]: e.target.value })} />;
            if (kind === 'image') return <ImageField key={key} label={label} value={it[key]} onChange={(v) => set(i, { [key]: v })} />;
            if (kind === 'tags') return <TextField key={key} label={label} hint="Comma separated" value={(it.tags || []).join(', ')} onChange={(e) => set(i, { tags: e.target.value.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10) })} />;
            return <TextField key={key} label={label} placeholder={ph} value={it[key] ?? ''} onChange={(e) => set(i, { [key]: e.target.value })} />;
          })}
        </div>
      ))}
      <button type="button" className="nf-btn nf-btn--sm" disabled={items.length >= 30} onClick={() => onChange([...items, { id: newId(), ...spec.blank }])}><Icon name="plus" size={14} />Add {spec.label.toLowerCase()}</button>
    </div>
  );
}

// Edits ONE section. `section.data` shape is defined in lib/portfolioSchema.js.
export default function SectionForm({ section, onChange }) {
  const d = section.data;
  const setData = (patch) => onChange({ ...section, data: { ...d, ...patch } });
  const t = section.type;
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {t !== 'hero' && <TextField label="Section title" maxLength={80} value={d.title ?? ''} onChange={(e) => setData({ title: e.target.value })} />}
      {VARIANTS[t] && (
        <SelectField label="Layout" value={section.variant} onChange={(e) => onChange({ ...section, variant: e.target.value })}>
          {VARIANTS[t].map((v) => <option key={v} value={v}>{v.charAt(0).toUpperCase() + v.slice(1)}</option>)}
        </SelectField>
      )}
      {t === 'hero' && (
        <>
          <TextField label="Name" maxLength={120} value={d.name} onChange={(e) => setData({ name: e.target.value })} />
          <TextField label="Headline" maxLength={200} value={d.headline} onChange={(e) => setData({ headline: e.target.value })} />
          <TextArea label="Intro" rows={4} maxLength={400} value={d.tagline} onChange={(e) => setData({ tagline: e.target.value })} />
          <TextField label="Location" maxLength={120} value={d.location} onChange={(e) => setData({ location: e.target.value })} />
          <ImageField label="Photo" value={d.avatarUrl} onChange={(v) => setData({ avatarUrl: v })} />
          <TextField label="Button text" maxLength={60} value={d.ctaLabel} onChange={(e) => setData({ ctaLabel: e.target.value })} />
          <TextField label="Button link" placeholder="mailto:you@example.com or https://…" value={d.ctaHref} onChange={(e) => setData({ ctaHref: e.target.value })} />
        </>
      )}
      {t === 'about' && <TextArea label="Text" rows={8} maxLength={3000} value={d.body} onChange={(e) => setData({ body: e.target.value })} hint="Leave a blank line between paragraphs." />}
      {t === 'skills' && <Field label="Skills"><SkillsInput value={d.items} onChange={(items) => setData({ items })} /></Field>}
      {LIST_SPECS[t] && <ListEditor type={t} items={d.items} onChange={(items) => setData({ items })} />}
      {t === 'contact' && (
        <>
          <TextArea label="Message" rows={3} maxLength={600} value={d.body} onChange={(e) => setData({ body: e.target.value })} />
          <TextField label="Email" type="email" value={d.email} onChange={(e) => setData({ email: e.target.value })} />
          <Field label="Links">
            {d.links.map((l, i) => (
              <div key={l.id} className="nf-item">
                <TextField label="Label" value={l.label} onChange={(e) => setData({ links: d.links.map((x, n) => (n === i ? { ...x, label: e.target.value } : x)) })} />
                <TextField label="URL" placeholder="https://…" value={l.url} onChange={(e) => setData({ links: d.links.map((x, n) => (n === i ? { ...x, url: e.target.value } : x)) })} />
                <button type="button" className="nf-btn nf-btn--text-danger nf-btn--sm" onClick={() => setData({ links: d.links.filter((_, n) => n !== i) })}>Remove link</button>
              </div>
            ))}
            <button type="button" className="nf-btn nf-btn--sm" disabled={d.links.length >= 8} onClick={() => setData({ links: [...d.links, { id: newId(), label: '', url: 'https://' }] })}><Icon name="plus" size={14} />Add link</button>
          </Field>
        </>
      )}
    </div>
  );
}
