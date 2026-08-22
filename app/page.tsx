export default function Page() {
  return (
    <main style={{ padding: 24, fontFamily: 'Arial, sans-serif', maxWidth: 900, margin: '0 auto' }}>
      <h1>Heap Reading Analytics (MVP)</h1>
      <p>The project records reading activity from the Chrome extension and stores it in SQLite.</p>

      <div style={{ display: 'grid', gap: 12, marginTop: 20 }}>
        <a href="/dashboard" style={{ color: '#0b57d0', fontWeight: 600 }}>Open dashboard</a>
        <a href="/articles" style={{ color: '#0b57d0', fontWeight: 600 }}>Browse articles</a>
        <a href="/sessions" style={{ color: '#0b57d0', fontWeight: 600 }}>Review sessions</a>
      </div>

      <h2 style={{ marginTop: 30 }}>API endpoints</h2>
      <ul>
        <li><code>POST /api/events</code> — accepts a reading event payload</li>
        <li><code>GET /api/sessions</code> — returns reconstructed reading sessions</li>
        <li><code>GET /api/articles</code> — returns article metrics and visit counts</li>
      </ul>

      <p>
        Use a POST request in browser devtools or a tool like <code>curl</code> for the event endpoint. Browser navigation to a POST-only route is intentionally rejected with a 405 response.
      </p>
    </main>
  );
}
