'use client';

import { useEffect, useState } from 'react';

type SessionSummary = {
  session_id: string;
  client_id: string;
  started_at: string;
  ended_at: string;
  event_count: number;
};

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/sessions');
        const data = await res.json();
        setSessions(data);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (error) {
        console.error('Failed to load sessions', error);
      }
    }

    load();
    const intervalId = window.setInterval(load, 5000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <main style={{ padding: 24, fontFamily: 'Arial, sans-serif', maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <h1 style={{ margin: 0 }}>Sessions</h1>
        <a href="/dashboard" style={{ color: '#0b57d0', fontWeight: 600 }}>Dashboard</a>
      </div>
      <div style={{ marginBottom: 20, color: '#475569', fontSize: 13 }}>
        {lastUpdated ? `Last updated: ${lastUpdated}` : 'Refreshing data…'}
      </div>

      {sessions.length === 0 ? (
        <p>No session data available yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 16 }}>
          {sessions.map((session, index) => (
            <li key={session.session_id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b', marginBottom: 8 }}>
                Session {index + 1}
              </div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>
                <span style={{ fontWeight: 600, color: '#334155', fontSize: 14 }}>Session ID:</span> {session.session_id}
              </div>
              <div style={{ marginTop: 8, color: '#475569' }}>
                <span style={{ fontWeight: 600, color: '#334155' }}>Client ID:</span> {session.client_id}
              </div>
              <div style={{ marginTop: 10, color: '#334155', lineHeight: 1.6 }}>
                <div><span style={{ fontWeight: 600 }}>Started:</span> {new Date(session.started_at).toLocaleString()}</div>
                <div><span style={{ fontWeight: 600 }}>Ended:</span> {new Date(session.ended_at).toLocaleString()}</div>
                <div><span style={{ fontWeight: 600 }}>Event count:</span> {session.event_count}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
