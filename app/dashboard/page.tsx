'use client';

import { useEffect, useMemo, useState } from 'react';

type ArticleSummary = {
  url: string;
  title: string;
  sessions: number;
  total_reading_time_ms: number;
};

type SessionSummary = {
  session_id: string;
  client_id: string;
  started_at: string;
  ended_at: string;
  event_count: number;
};

export default function DashboardPage() {
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  useEffect(() => {
    async function load() {
      try {
        const [articlesRes, sessionsRes] = await Promise.all([
          fetch('/api/articles'),
          fetch('/api/sessions'),
        ]);

        const nextArticles = (await articlesRes.json()) as ArticleSummary[];
        const nextSessions = (await sessionsRes.json()) as SessionSummary[];
        setArticles(nextArticles);
        setSessions(nextSessions);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (error) {
        console.error('Failed to load dashboard data', error);
      } finally {
        setLoading(false);
      }
    }

    load();
    const intervalId = window.setInterval(load, 5000);
    return () => window.clearInterval(intervalId);
  }, []);

  const totalReadMinutes = useMemo(
    () => Math.round((articles.reduce((sum, article) => sum + article.total_reading_time_ms, 0) / 60000) * 10) / 10,
    [articles]
  );

  return (
    <main style={{ padding: 24, fontFamily: 'Arial, sans-serif', maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <h1 style={{ margin: 0 }}>Reading Dashboard</h1>
        <a href="/" style={{ color: '#0b57d0', fontWeight: 600 }}>Back home</a>
      </div>
      <div style={{ marginBottom: 24, color: '#475569', fontSize: 13 }}>
        {lastUpdated ? `Last updated: ${lastUpdated}` : 'Refreshing data…'}
      </div>

      {loading ? (
        <p>Loading reading data…</p>
      ) : (
        <>
          <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
            <StatCard label="Articles" value={String(articles.length)} />
            <StatCard label="Sessions" value={String(sessions.length)} />
            <StatCard label="Reading time" value={`${totalReadMinutes} min`} />
            <StatCard label="Events" value={String(sessions.reduce((sum, session) => sum + session.event_count, 0))} />
          </section>

          <section style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 20 }}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <h2 style={{ marginTop: 0 }}>Articles</h2>
              {articles.length === 0 ? (
                <p>No article data yet. Send some events via POST /api/events.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
                  {articles.map((article, index) => (
                    <li key={article.url} style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
                      <div style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b', marginBottom: 6 }}>
                        Article {index + 1}
                      </div>
                      <div style={{ fontWeight: 700, marginBottom: 6 }}>{article.title}</div>
                      <div style={{ fontSize: 13, color: '#475569', wordBreak: 'break-word' }}>
                        <span style={{ fontWeight: 600, color: '#334155' }}>URL:</span> {article.url}
                      </div>
                      <div style={{ marginTop: 8, display: 'flex', gap: 12, fontSize: 13, color: '#334155', flexWrap: 'wrap' }}>
                        <span><strong>Sessions:</strong> {article.sessions}</span>
                        <span><strong>Reading time:</strong> {Math.round((article.total_reading_time_ms / 60000) * 10) / 10} min</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <h2 style={{ marginTop: 0 }}>Sessions</h2>
              {sessions.length === 0 ? (
                <p>No session data yet.</p>
              ) : (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
                  {sessions.map((session, index) => (
                    <li key={session.session_id} style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
                      <div style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b', marginBottom: 6 }}>
                        Session {index + 1}
                      </div>
                      <div style={{ fontWeight: 700, marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, color: '#334155' }}>Session ID:</span> {session.session_id}
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>
                        <span style={{ fontWeight: 600, color: '#334155' }}>Client ID:</span> {session.client_id}
                      </div>
                      <div style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>
                        <span style={{ fontWeight: 600, color: '#334155' }}>Started:</span> {new Date(session.started_at).toLocaleString()}<br />
                        <span style={{ fontWeight: 600, color: '#334155' }}>Ended:</span> {new Date(session.ended_at).toLocaleString()}
                      </div>
                      <div style={{ marginTop: 6, fontSize: 12, color: '#334155' }}>
                        <strong>Events:</strong> {session.event_count}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '16px 20px' }}>
      <div style={{ fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</div>
      <div style={{ marginTop: 8, fontSize: 26, fontWeight: 700 }}>{value}</div>
    </div>
  );
}
