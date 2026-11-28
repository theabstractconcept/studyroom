import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rooms, setRooms] = useState([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/rooms/mine').then((d) => setRooms(d.rooms)).catch((e) => setError(e.message));
  }, []);

  const createRoom = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/rooms', { method: 'POST', body: { name } });
      navigate(`/room/${d.room.code}`);
    } catch (err) { setError(err.message); }
  };

  const joinRoom = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/rooms/join', { method: 'POST', body: { code } });
      navigate(`/room/${d.room.code}`);
    } catch (err) { setError(err.message); }
  };

  return (
    <main className="page">
      <h1>Your rooms</h1>
      {error && <p className="error">{error}</p>}

      <div className="grid2">
        <form className="panel" onSubmit={joinRoom}>
          <h3>Join with a code</h3>
          <div className="row">
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. A3F09C" maxLength={6} required />
            <button>Join room</button>
          </div>
        </form>

        {user.role === 'host' && (
          <form className="panel" onSubmit={createRoom}>
            <h3>Start a new room</h3>
            <div className="row">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Room name" required minLength={2} />
              <button>Create room</button>
            </div>
          </form>
        )}
      </div>

      {rooms.length === 0 ? (
        <p className="muted">You are not in any room yet. {user.role === 'host' ? 'Create one, then share its code.' : 'Ask a host for a room code.'}</p>
      ) : (
        <ul className="rooms">
          {rooms.map((r) => (
            <li key={r.id}>
              <Link to={`/room/${r.code}`}>
                <strong>{r.name}</strong>
                <span>Code {r.code} · {r.memberCount} member{r.memberCount === 1 ? '' : 's'} · host {r.host}</span>
                {r.running && <em className="live">Focusing now</em>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
