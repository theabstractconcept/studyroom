import { useEffect, useRef, useState } from 'react';

export default function Chat({ messages, onSend }) {
  const [text, setText] = useState('');
  const bottom = useRef(null);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [messages]);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <section className="panel chat">
      <h3>Room chat</h3>
      <ul>
        {messages.length === 0 && <li className="muted">No messages yet. Say hi.</li>}
        {messages.map((m, i) => (
          <li key={i}>
            <b>{m.name}</b> <span>{m.text}</span>
          </li>
        ))}
        <div ref={bottom} />
      </ul>
      <form onSubmit={submit} className="row">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Write a short message" />
        <button>Send</button>
      </form>
    </section>
  );
}
