import { Field, SelectField } from '../common/Fields.jsx';
import { Alert } from '../common/Bits.jsx';
import { COLOR_KEYS, FONT_OPTIONS, RADIUS_OPTIONS, TEMPLATE_PRESETS, TEMPLATE_PRESET_DETAILS, cleanColor, themeWarnings } from '../../lib/portfolioSchema.js';

const LABELS = { bg: 'Background', surface: 'Cards', text: 'Text', muted: 'Secondary text', accent: 'Accent' };

export default function DesignPanel({ doc, onChange }) {
  const th = doc.theme;
  const setTheme = (patch) => onChange({ ...doc, theme: { ...th, ...patch } });
  const warnings = themeWarnings(th);
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <SelectField label="Portfolio template" value={TEMPLATE_PRESETS.includes(th.preset) ? th.preset : 'custom'} onChange={(e) => {
        const preset = e.target.value;
        if (preset === 'custom') {
          setTheme({ preset: 'custom' });
          return;
        }
        const detail = TEMPLATE_PRESET_DETAILS[preset];
        setTheme({ preset, mode: detail.mode, colors: { ...detail.colors }, fonts: { heading: detail.heading, body: detail.body }, radius: detail.radius });
      }}>
        {TEMPLATE_PRESETS.map((preset) => <option key={preset} value={preset}>{TEMPLATE_PRESET_DETAILS[preset].label}</option>)}
        <option value="custom">Custom</option>
      </SelectField>
      <SelectField label="Language & direction" value={doc.meta.lang} onChange={(e) => onChange({ ...doc, meta: { ...doc.meta, lang: e.target.value } })}>
        <option value="en">English (left to right)</option><option value="ar">العربية (right to left)</option>
      </SelectField>
      <Field label="Colors">
        <div style={{ display: 'grid', gap: 10 }}>
          {COLOR_KEYS.map((k) => (
            <div className="nf-colorrow" key={k}>
              <label htmlFor={`c-${k}`} style={{ fontSize: 13 }}>{LABELS[k]}</label>
              <span className="nf-actions" style={{ gap: 8 }}>
                <input id={`c-${k}`} type="color" className="nf-input nf-input--color" value={th.colors[k]} onChange={(e) => setTheme({ preset: 'custom', colors: { ...th.colors, [k]: cleanColor(e.target.value, th.colors[k]) } })} />
                <code className="nf-muted" style={{ fontSize: 12 }}>{th.colors[k]}</code>
              </span>
            </div>
          ))}
        </div>
      </Field>
      {warnings.length > 0 && <Alert type="warn">Some colors have low contrast and may be hard to read. Make the text lighter/darker than the background.</Alert>}
      <SelectField label="Heading font" value={th.fonts.heading} onChange={(e) => setTheme({ fonts: { ...th.fonts, heading: e.target.value } })}>{FONT_OPTIONS.map((f) => <option key={f}>{f}</option>)}</SelectField>
      <SelectField label="Body font" value={th.fonts.body} onChange={(e) => setTheme({ fonts: { ...th.fonts, body: e.target.value } })}>{FONT_OPTIONS.map((f) => <option key={f}>{f}</option>)}</SelectField>
      <SelectField label="Corner style" value={th.radius} onChange={(e) => setTheme({ radius: e.target.value })}>{RADIUS_OPTIONS.map((r) => <option key={r} value={r}>{r === 'none' ? 'Square' : r.toUpperCase()}</option>)}</SelectField>
    </div>
  );
}
