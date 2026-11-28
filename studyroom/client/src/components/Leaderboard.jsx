export default function Leaderboard({ rows }) {
  const max = Math.max(...rows.map((r) => r.hours), 0.01);
  return (
    <section className="panel">
      <h3>Focus hours this week</h3>
      {rows.length === 0 ? (
        <p className="muted">Finish a focus block together and the ranking appears here.</p>
      ) : (
        <ol className="board">
          {rows.map((r) => (
            <li key={r.userId}>
              <span className="name">{r.name}</span>
              <span className="bar"><i style={{ width: `${(r.hours / max) * 100}%` }} /></span>
              <span className="val">{r.hours} h</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
