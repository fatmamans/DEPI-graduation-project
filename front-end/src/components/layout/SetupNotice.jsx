import Logo from '../common/Logo.jsx';

export default function SetupNotice() {
  return (
    <div className="nf-center-screen">
      <div className="nf-card nf-card--pad" style={{ maxWidth: 560, textAlign: 'start' }}>
        <Logo />
        <h1 style={{ fontSize: 22, marginTop: 20 }}>Connect the NuraFolio Backend</h1>
        <p className="nf-muted nf-mt-8">Start the Express API and configure the Frontend API URL in <code>.env.local</code> next to <code>package.json</code>:</p>
        <pre className="nf-card--inner nf-mono nf-mt-16" style={{ fontSize: 12.5, overflow: 'auto' }}>{`VITE_API_BASE_URL=http://localhost:5000/api`}</pre>
        <p className="nf-muted nf-mt-16">Then restart <code>npm run dev</code>. Backend setup instructions are in the Backend README.</p>
      </div>
    </div>
  );
}
