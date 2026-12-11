import { useState } from 'react';
import { generateAboutMe, generateProjectDescription } from '../../services/aiService.js';
import { friendlyError } from '../../lib/errors.js';

export default function AiWritingTools({ info, onChange, lang = 'en' }) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [projectIndex, setProjectIndex] = useState(0);
  const [draft, setDraft] = useState('');

  const generateAbout = async () => {
    setBusy('about'); setError('');
    try {
      const experience = (info.experiences || []).map((item) => [item.role, item.company, item.description].filter(Boolean).join(' — ')).join('\n').slice(0, 1500);
      const education = (info.education || []).map((item) => [item.title, item.institution].filter(Boolean).join(' — ')).join('\n').slice(0, 500);
      const result = await generateAboutMe({
        fullName: info.full_name || 'Developer',
        professionalTitle: info.headline || 'Developer',
        skills: (info.skills || []).slice(0, 30),
        experience, education, achievements: [],
        preferredLanguage: lang === 'ar' ? 'Arabic' : 'English',
        tone: 'professional',
      });
      setDraft(result.content || '');
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(''); }
  };

  const generateProject = async () => {
    const project = info.projects?.[projectIndex];
    if (!project) { setError('Add a project to your profile first.'); return; }
    if (!project.name?.trim() || !project.description?.trim()) { setError('Add the project name and a short description before generating.'); return; }
    setBusy('project'); setError('');
    try {
      const result = await generateProjectDescription({
        projectName: project.name, description: project.description,
        technologies: project.tags || [], features: [], repositoryUrl: project.url || '',
        preferredLanguage: lang === 'ar' ? 'Arabic' : 'English', tone: 'professional',
      });
      const projects = info.projects.map((item, index) => index === projectIndex ? { ...item, description: result.content } : item);
      onChange({ ...info, projects });
    } catch (err) { setError(friendlyError(err)); }
    finally { setBusy(''); }
  };

  return (
    <section className="nf-card nf-panel" aria-labelledby="ai-writing-title">
      <div className="nf-panel-head"><h2 id="ai-writing-title">AI writing assistant</h2></div>
      <p className="nf-muted">Generate portfolio text from the facts in your profile. Review the result before saving.</p>
      <div className="nf-actions" style={{ marginTop: 14 }}>
        <button type="button" className="nf-btn nf-btn--primary" disabled={!!busy} onClick={generateAbout}>{busy === 'about' ? 'Generating…' : 'Generate About Me'}</button>
      </div>
      {draft && (
        <div className="nf-field nf-mt-16">
          <label className="nf-label" htmlFor="ai-about-draft">Generated About Me</label>
          <textarea id="ai-about-draft" className="nf-textarea" rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button type="button" className="nf-btn nf-btn--sm" onClick={() => onChange({ ...info, summary: draft })}>Use as profile summary</button>
        </div>
      )}
      {info.projects?.length > 0 && (
        <div className="nf-field nf-mt-16">
          <label className="nf-label" htmlFor="ai-project-select">Project description</label>
          <select id="ai-project-select" className="nf-input" value={projectIndex} onChange={(e) => setProjectIndex(Number(e.target.value))}>
            {info.projects.map((project, index) => <option key={project.id || index} value={index}>{project.name || `Project ${index + 1}`}</option>)}
          </select>
          <button type="button" className="nf-btn nf-btn--sm nf-mt-8" disabled={!!busy} onClick={generateProject}>{busy === 'project' ? 'Generating…' : 'Improve project description'}</button>
        </div>
      )}
      {error && <p role="alert" className="nf-error nf-mt-8">{error}</p>}
    </section>
  );
}
