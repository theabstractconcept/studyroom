import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, tokens } from '../api';
import { useAuth } from '../context/AuthContext';
import Timer from '../components/Timer';
import Chat from '../components/Chat';
import Leaderboard from '../components/Leaderboard';

export default function RoomPage() {
  const { code } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef(null);

  const [room, setRoom] = useState(null);
  const [online, setOnline] = useState([]);
  const [messages, setMessages] = useState([]);
  const [board, setBoard] = useState([]);
  const [timer, setTimer] = useState(null);
  const [offset, setOffset] = useState(0); // serverNow - clientNow
  const [minutes, setMinutes] = useState(25);
  const [studying, setStudying] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const isHost = room && user.role === 'host' && room.host.id === user.id;

  const loadBoard = useCallback(
    () => api(`/rooms/${code}/leaderboard`).then((d) => setBoard(d.leaderboard)).catch(() => {}),
    [code]
  );

  // 1) Load the room over REST
  useEffect(() => {
    api(`/rooms/${code}`)
      .then(({ room }) => {
        setRoom(room);
        setMessages(room.messages);
        setTimer(room.timer);
        setOffset(room.serverNow - Date.now());
        setStudying(room.members.find((m) => m.id === user.id)?.studying || '');
      })
      .catch((e) => setError(e.message));
    loadBoard();
  }, [code, user.id, loadBoard]);

  // 2) Open the socket once the room is known to exist
  useEffect(() => {
    if (!room) return;
    let socket;
    let cancelled = false;

    (async () => {
      await api('/auth/me'); // makes sure the access token is fresh before the handshake
      if (cancelled) return;
      socket = io({ auth: { token: tokens.access } });
      socketRef.current = socket;

      socket.on('connect', () => socket.emit('room:join', code));
      socket.on('presence:update', setOnline);
      socket.on('chat:message', (m) => setMessages((prev) => [...prev, m].slice(-50)));
      socket.on('timer:started', (t) => {
        setTimer({ status: 'running', startedAt: t.startedAt, endsAt: t.endsAt, durationMin: t.durationMin });
        setOffset(t.serverNow - Date.now());
        setNotice('');
      });
      socket.on('timer:finished', ({ completed }) => {
        setTimer((t) => ({ ...t, status: 'idle' }));
        setNotice(completed ? 'Focus block complete. Nice work.' : 'The host stopped the timer.');
      });
      socket.on('leaderboard:refresh', loadBoard);
      socket.on('member:studying', ({ userId, studying }) =>
        setRoom((r) => ({ ...r, members: r.members.map((m) => (m.id === userId ? { ...m, studying } : m)) }))
      );
      socket.on('member:removed', ({ userId }) => {
        if (userId === user.id) navigate('/');
        else setRoom((r) => ({ ...r, members: r.members.filter((m) => m.id !== userId) }));
      });
    })();

    return () => {
      cancelled = true;
      socket?.emit('room:leave', code);
      socket?.disconnect();
    };
  }, [room?.id, code]); // eslint-disable-line react-hooks/exhaustive-deps

  const call = async (path, options) => {
    setError('');
    try { await api(`/rooms/${code}${path}`, options); } catch (e) { setError(e.message); }
  };

  const saveStudying = (e) => {
    e.preventDefault();
    call('/studying', { method: 'PATCH', body: { studying } });
  };

  if (error && !room) return <main className="page"><p className="error">{error}</p></main>;
  if (!room) return <p className="center muted">Loading room…</p>;

  const onlineIds = new Set(online.map((o) => o.id));

  return (
    <main className="page room">
      <div className="room-head">
        <div>
          <h1>{room.name}</h1>
          <p className="muted">Hosted by {room.host.name}. Share code <code className="code">{room.code}</code> to invite people.</p>
        </div>
      </div>
      {error && <p className="error">{error}</p>}

      <section className="stage">
        <Timer timer={timer} offset={offset} />
        {notice && <p className="notice">{notice}</p>}
        {isHost && (
          <div className="row host-controls">
            <label>Minutes
              <input type="number" min="1" max="180" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            </label>
            {timer?.status === 'running'
              ? <button className="danger" onClick={() => call('/timer/stop', { method: 'POST' })}>Stop timer</button>
              : <button onClick={() => call('/timer/start', { method: 'POST', body: { minutes: Number(minutes) } })}>Start focus block</button>}
          </div>
        )}
      </section>

      <div className="grid2">
        <section className="panel">
          <h3>People ({online.length} online)</h3>
          <ul className="people">
            {room.members.map((m) => (
              <li key={m.id}>
                <i className={onlineIds.has(m.id) ? 'dot on' : 'dot'} title={onlineIds.has(m.id) ? 'Online' : 'Offline'} />
                <span className="name">{m.name}{m.id === room.host.id && ' (host)'}</span>
                <span className="topic">{m.studying || <em>no topic yet</em>}</span>
                {isHost && m.id !== user.id && (
                  <button className="ghost small" onClick={() => call(`/members/${m.id}`, { method: 'DELETE' })}>Remove</button>
                )}
              </li>
            ))}
          </ul>
          <form onSubmit={saveStudying} className="row">
            <input value={studying} onChange={(e) => setStudying(e.target.value)} maxLength={100} placeholder="What are you studying?" />
            <button>Save topic</button>
          </form>
        </section>

        <Leaderboard rows={board} />
      </div>

      <Chat messages={messages} onSend={(text) => socketRef.current?.emit('chat:send', { code, text })} />
    </main>
  );
}
