import { useEffect, useState } from 'react';
import { api } from '../api';

export default function History() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/sessions/me?page=${page}&limit=8`).then(setData).catch((e) => setError(e.message));
  }, [page]);

  if (error) return <main className="page"><p className="error">{error}</p></main>;
  if (!data) return <p className="center muted">Loading…</p>;

  return (
    <main className="page">
      <h1>My study sessions</h1>
      <p className="muted">{data.total} sessions, {data.totalHours} hours of focus in total.</p>

      {data.sessions.length === 0 ? (
        <p className="muted">No sessions yet. Join a room and stay online until a focus block ends.</p>
      ) : (
        <table>
          <thead><tr><th>Date</th><th>Room</th><th>Topic</th><th>Minutes</th><th>Result</th></tr></thead>
          <tbody>
            {data.sessions.map((s) => (
              <tr key={s._id}>
                <td>{new Date(s.endedAt).toLocaleString()}</td>
                <td>{s.room?.name || 'Deleted room'}</td>
                <td>{s.topic || '—'}</td>
                <td>{Math.round(s.durationMin)}</td>
                <td>{s.completed ? 'Completed' : 'Stopped early'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="row pager">
        <button className="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="muted">Page {data.page} of {Math.max(1, data.pages)}</span>
        <button className="ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </main>
  );
}
