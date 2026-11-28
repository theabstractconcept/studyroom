import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Timer from '../components/Timer';
import Chat from '../components/Chat';
import Leaderboard from '../components/Leaderboard';

// A fully fake room: no backend, nothing is saved. It shows what a real room feels like.
const PEOPLE = [
  { id: 'a', name: 'Aanya', studying: 'Organic chemistry' },
  { id: 'r', name: 'Rohan', studying: 'Data structures' },
  { id: 'm', name: 'Meera', studying: 'Operating systems' },
  { id: 'k', name: 'Kabir', studying: 'Calculus revision' },
  { id: 'me', name: 'You', studying: '' },
];
const SCRIPT = [
  ['Rohan', 'Stuck on AVL rotations. Anyone free after this block?'],
  ['Aanya', 'Finished chapter 7, five more pages to go.'],
  ['Meera', 'Deadlock questions are easier than I thought.'],
  ['Kabir', 'Coffee break after this timer, I earned it.'],
  ['Aanya', 'Rohan, I can help once the timer ends.'],
  ['Meera', 'Phone is in another room. Locked in.'],
];
const startRunning = (min) => ({
  status: 'running',
  startedAt: new Date().toISOString(),
  endsAt: new Date(Date.now() + min * 60000).toISOString(),
  durationMin: min,
});

export default function DemoRoom() {
  const [members, setMembers] = useState(PEOPLE);
  const [online, setOnline] = useState(new Set(PEOPLE.map((p) => p.id)));
  const [timer, setTimer] = useState(() => startRunning(25));
  const [minutes, setMinutes] = useState(25);
  const [messages, setMessages] = useState([
    { name: 'Aanya', text: 'Morning everyone, ready when you are.' },
    { name: 'Meera', text: 'Timer is running. Locking in.' },
  ]);
  const [hours, setHours] = useState({ a: 6.5, r: 5.25, m: 4, k: 2.75, me: 0 });
  const [notice, setNotice] = useState('');
  const [studying, setStudying] = useState('');

  const timerRef = useRef(timer);
  const onlineRef = useRef(online);
  timerRef.current = timer;
  onlineRef.current = online;

  // Same idea as the server: everyone online when the block ends earns the focus time
  const finish = (completed) => {
    const t = timerRef.current;
    if (t.status !== 'running') return;
    const elapsed = Math.min((Date.now() - new Date(t.startedAt)) / 60000, t.durationMin);
    const earned = completed ? t.durationMin : elapsed;
    setHours((h) => {
      const next = { ...h };
      onlineRef.current.forEach((id) => { next[id] = Math.round(((next[id] || 0) + earned / 60) * 100) / 100; });
      return next;
    });
    setTimer({ ...t, status: 'idle' });
    setNotice(completed ? 'Focus block complete. Nice work.' : 'The host stopped the timer.');
  };

  // Auto-finish when the countdown reaches zero
  useEffect(() => {
    if (timer.status !== 'running') return;
    const id = setTimeout(() => finish(true), Math.max(0, new Date(timer.endsAt) - Date.now()));
    return () => clearTimeout(id);
  }, [timer.status, timer.endsAt]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fake classmates chatting
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      const [name, text] = SCRIPT[i++ % SCRIPT.length];
      setMessages((m) => [...m, { name, text }].slice(-50));
    }, 7000);
    return () => clearInterval(id);
  }, []);

  // Fake people going offline and coming back
  useEffect(() => {
    const id = setInterval(() => {
      const who = ['a', 'r', 'm', 'k'][Math.floor(Math.random() * 4)];
      setOnline((prev) => {
        const next = new Set(prev);
        if (next.has(who) && next.size > 3) next.delete(who);
        else next.add(who);
        return next;
      });
    }, 9000);
    return () => clearInterval(id);
  }, []);

  const saveStudying = (e) => {
    e.preventDefault();
    setMembers((ms) => ms.map((m) => (m.id === 'me' ? { ...m, studying: studying.trim() } : m)));
  };

  const rows = members
    .filter((m) => hours[m.id] > 0)
    .map((m) => ({ userId: m.id, name: m.name, hours: hours[m.id] }))
    .sort((x, y) => y.hours - x.hours);

  return (
    <main className="page room">
      <div className="demo-banner">
        <span>This is a demo room. Everything here is simulated and nothing is saved.</span>
        <Link to="/register">Create your own room</Link>
      </div>

      <h1>Exam Prep (demo)</h1>
      <p className="muted">In this demo you are the host, so you can run the timer. Invite code <code className="code">DEMO42</code></p>

      <section className="stage">
        <Timer timer={timer} offset={0} />
        {notice && <p className="notice">{notice}</p>}
        <div className="row host-controls">
          <label>Minutes
            <input type="number" min="1" max="180" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
          </label>
          {timer.status === 'running'
            ? <button className="danger" onClick={() => finish(false)}>Stop timer</button>
            : <button onClick={() => { setNotice(''); setTimer(startRunning(Math.max(1, Number(minutes) || 1))); }}>Start focus block</button>}
        </div>
        <p className="hint">Tip: set 1 minute and start a block to watch the leaderboard update when it ends.</p>
      </section>

      <div className="grid2">
        <section className="panel">
          <h3>People ({online.size} online)</h3>
          <ul className="people">
            {members.map((m) => (
              <li key={m.id}>
                <i className={online.has(m.id) ? 'dot on' : 'dot'} />
                <span className="name">{m.name}{m.id === 'me' && ' (host)'}</span>
                <span className="topic">{m.studying || <em>no topic yet</em>}</span>
                {m.id !== 'me' && (
                  <button className="ghost small" onClick={() => setMembers((ms) => ms.filter((x) => x.id !== m.id))}>Remove</button>
                )}
              </li>
            ))}
          </ul>
          <form onSubmit={saveStudying} className="row">
            <input value={studying} onChange={(e) => setStudying(e.target.value)} maxLength={100} placeholder="What are you studying?" />
            <button>Save topic</button>
          </form>
        </section>

        <Leaderboard rows={rows} />
      </div>

      <Chat messages={messages} onSend={(text) => setMessages((m) => [...m, { name: 'You', text }].slice(-50))} />
    </main>
  );
}
