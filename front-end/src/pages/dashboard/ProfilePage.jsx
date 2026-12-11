import { useEffect, useMemo, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import ProfileEditor from '../../components/profile/ProfileEditor.jsx';
import GithubImportPanel from '../../components/profile/GithubImportPanel.jsx';
import AiWritingTools from '../../components/profile/AiWritingTools.jsx';
import CvUploader from '../../components/profile/CvUploader.jsx';
import Modal from '../../components/common/Modal.jsx';
import { Alert, ErrorState, Skeleton } from '../../components/common/Bits.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { friendlyError } from '../../lib/errors.js';
import { newId, normalizeInfo } from '../../lib/portfolioSchema.js';
import { loadProfile, saveProfileInfo, updateProfileFields } from '../../services/profileService.js';

// Merge strategy for a freshly parsed CV: replace what the CV provides, keep what it doesn't.
const mergeParsed = (cur, parsed) => ({
  ...cur,
  full_name: parsed.full_name || cur.full_name, headline: parsed.headline || cur.headline, email: parsed.email || cur.email,
  phone: parsed.phone || cur.phone, location: parsed.location || cur.location, summary: parsed.summary || cur.summary,
  social_links: { ...cur.social_links, ...parsed.social_links },
  skills: parsed.skills.length ? parsed.skills : cur.skills,
  experiences: parsed.experiences.length ? parsed.experiences : cur.experiences,
  education: parsed.education.length ? parsed.education : cur.education,
  projects: parsed.projects.length ? parsed.projects : cur.projects,
});

export default function ProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => loadProfile(user.id), [user.id]);
  const [info, setInfo] = useState(null);
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);
  const [parsedNote, setParsedNote] = useState(null);

  useEffect(() => {
    if (data) { setInfo({ ...data.info, services: [], testimonials: [] }); setSaved(JSON.stringify(data.info)); }
  }, [data]);

  const dirty = useMemo(() => info && JSON.stringify({ ...info, services: undefined, testimonials: undefined }) !== JSON.stringify({ ...JSON.parse(saved || '{}'), services: undefined, testimonials: undefined }), [info, saved]);
  const blocker = useBlocker(() => dirty);
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = async () => {
    setSaving(true);
    try {
      const clean = normalizeInfo(info);
      await saveProfileInfo(clean);
      await updateProfileFields(user.id, { cv_parsed_at: new Date().toISOString() }).catch(() => {});
      toast.success('Profile saved. Published portfolios are not changed.');
      await reload();
    } catch (err) { toast.error(friendlyError(err)); } finally { setSaving(false); }
  };

  return (
    <>
      <div className="nf-page-head">
        <div><h1>My CV &amp; Profile</h1><p>This data powers AI template population. Editing your CV never overwrites published portfolios automatically.</p></div>
        <button type="button" className="nf-btn nf-btn--primary" onClick={save} disabled={saving || !dirty}>{saving && <span className="nf-spin" />}{dirty ? 'Save Changes' : 'Saved'}</button>
      </div>
      {error && <ErrorState error={{ message: friendlyError(error) }} onRetry={reload} />}
      {loading && !info && <div style={{ display: 'grid', gap: 16 }}><Skeleton h={90} /><Skeleton h={260} /></div>}
      {info && (
        <div style={{ display: 'grid', gap: 24 }}>
          <CvUploader userId={user.id} profile={data.profile} onProfileChanged={reload}
            onParsed={(parsed, counts) => { setInfo((cur) => mergeParsed(cur, normalizeInfo(parsed))); setParsedNote(counts); }} />
          <GithubImportPanel projects={info.projects || []} onImport={(projects) => setInfo((cur) => ({ ...cur, projects }))} />
          <AiWritingTools info={info} onChange={setInfo} lang={data.info?.preferred_language || 'en'} />
          {parsedNote && <Alert type="info">Imported {parsedNote.experiences} roles, {parsedNote.education} education items, {parsedNote.skills} skills and {parsedNote.projects} projects. Check everything below, fix anything the reader got wrong, then press <strong>Save Changes</strong>.</Alert>}
          <ProfileEditor value={info} onChange={setInfo} userId={user.id} blocks={['basics', 'summary', 'experience', 'education', 'skills', 'projects', 'social']} />
        </div>
      )}
      {blocker.state === 'blocked' && (
        <Modal title="Discard unsaved changes?" onClose={() => blocker.reset()} actions={<>
          <button className="nf-btn" onClick={() => blocker.reset()}>Keep editing</button>
          <button className="nf-btn nf-btn--danger" onClick={() => blocker.proceed()}>Discard</button></>}>
          <p className="nf-muted">You have changes that have not been saved.</p>
        </Modal>
      )}
    </>
  );
}
