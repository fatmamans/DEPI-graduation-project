import { useState } from 'react';
import { getGithubRepositories } from '../../services/githubService.js';
import { newId } from '../../lib/portfolioSchema.js';
import { friendlyError } from '../../lib/errors.js';

export default function GithubImportPanel({ projects = [], onImport }) {
  const [username, setUsername] = useState('');
  const [repositories, setRepositories] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);

  const load = async (nextPage = 1) => {
    if (!username.trim()) { setError('Enter your GitHub username first.'); return; }
    setLoading(true); setError('');
    try {
      const response = await getGithubRepositories(username.trim(), { page: nextPage, perPage: 20, sort: 'updated', direction: 'desc' });
      const data = response.data || {};
      setRepositories(data.repositories || []);
      setSelected([]);
      setPage(data.pagination?.page || nextPage);
      setHasNextPage(Boolean(data.pagination?.hasNextPage));
    } catch (err) { setError(friendlyError(err)); }
    finally { setLoading(false); }
  };

  const importSelected = () => {
    const additions = repositories.filter((repo) => selected.includes(String(repo.id)))
      .filter((repo) => !projects.some((project) => project.url === repo.htmlUrl))
      .map((repo) => ({
        id: newId(), name: repo.name, description: repo.description || '',
        url: repo.htmlUrl, image_url: '', tags: repo.topics?.length ? repo.topics : [repo.language].filter(Boolean),
      }));
    if (additions.length) onImport([...projects, ...additions]);
    setSelected([]);
  };

  return (
    <section className="nf-card nf-panel" aria-labelledby="github-import-title">
      <div className="nf-panel-head"><h2 id="github-import-title">Import projects from GitHub</h2></div>
      <p className="nf-muted">Fetch your public repositories and choose which ones to add to your profile. Private repositories are not accessed.</p>
      <div className="nf-actions" style={{ marginTop: 14 }}>
        <input className="nf-input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="GitHub username" aria-label="GitHub username" />
        <button type="button" className="nf-btn nf-btn--primary" disabled={loading} onClick={() => load(1)}>{loading ? 'Loading…' : 'Load repositories'}</button>
      </div>
      {error && <p role="alert" className="nf-error">{error}</p>}
      {repositories.length > 0 && (
        <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
          {repositories.map((repo) => (
            <label key={repo.id} className="nf-cvcheck" style={{ alignItems: 'flex-start' }}>
              <input type="checkbox" checked={selected.includes(String(repo.id))} onChange={(e) => setSelected((old) => e.target.checked ? [...old, String(repo.id)] : old.filter((id) => id !== String(repo.id)))} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong>{repo.name}</strong>
                <span className="nf-hint" style={{ display: 'block' }}>{repo.description || 'No description'} · {repo.language || 'Language not specified'} · ★ {repo.stargazersCount}</span>
                <a href={repo.htmlUrl} target="_blank" rel="noreferrer" className="nf-link">{repo.fullName}</a>
              </span>
            </label>
          ))}
          <div className="nf-actions">
            <button type="button" className="nf-btn nf-btn--primary" disabled={!selected.length} onClick={importSelected}>Add selected ({selected.length})</button>
            {hasNextPage && <button type="button" className="nf-btn" disabled={loading} onClick={() => load(page + 1)}>Next page</button>}
          </div>
        </div>
      )}
    </section>
  );
}
