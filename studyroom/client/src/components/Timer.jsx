import { useEffect, useState } from 'react';

// Counts down to the end time sent by the server.
// `offset` = serverNow - clientNow at the moment we received it, which cancels clock differences.
export default function Timer({ timer, offset }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (timer?.status !== 'running') return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [timer?.status]);

  const running = timer?.status === 'running';
  const total = (timer?.durationMin || 25) * 60000;
  const left = running ? Math.max(0, new Date(timer.endsAt).getTime() - (now + offset)) : 0;
  const secs = Math.ceil(left / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  const progress = running ? 1 - left / total : 0;

  return (
    <div className={`clock ${running ? 'on' : ''}`} role="timer" aria-live="off">
      <div className="digits">{running ? `${mm}:${ss}` : '--:--'}</div>
      <div className="track"><div className="fill" style={{ width: `${progress * 100}%` }} /></div>
      <p>{running ? `Focus block of ${timer.durationMin} min is running` : 'Waiting for the host to start a focus block'}</p>
    </div>
  );
}
