'use client';

import { useEffect, useState } from 'react';

type ArticleSummary = {
  url: string;
  title: string;
  sessions: number;
  total_reading_time_ms: number;
};

export default function ArticlesPage() {
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch('/api/articles');
        const data = await res.json();
        setArticles(data);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (error) {
        console.error('Failed to load articles', error);
      }
    }

    load();
    const intervalId = window.setInterval(load, 5000);
    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <main style={{ padding: 24, fontFamily: 'Arial, sans-serif', maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <h1 style={{ margin: 0 }}>Articles</h1>
        <a href="/dashboard" style={{ color: '#0b57d0', fontWeight: 600 }}>Dashboard</a>
      </div>
      <div style={{ marginBottom: 20, color: '#475569', fontSize: 13 }}>
        {lastUpdated ? `Last updated: ${lastUpdated}` : 'Refreshing data…'}
      </div>

      {articles.length === 0 ? (
        <p>No article data available yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 16 }}>
          {articles.map((article, index) => (
            <li key={article.url} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
              <div style={{ fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#64748b', marginBottom: 8 }}>
                Article {index + 1}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>{article.title}</div>
              <div style={{ marginTop: 8, color: '#475569', wordBreak: 'break-word' }}>
                <span style={{ fontWeight: 600, color: '#334155' }}>URL:</span> {article.url}
              </div>
              <div style={{ marginTop: 10, display: 'flex', gap: 18, flexWrap: 'wrap', color: '#334155', fontSize: 14 }}>
                <span><strong>Sessions:</strong> {article.sessions}</span>
                <span><strong>Reading time:</strong> {Math.round((article.total_reading_time_ms / 60000) * 10) / 10} min</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
