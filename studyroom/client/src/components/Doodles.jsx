// Hand-drawn style SVG doodles scattered behind every page (decorative only)
const shapes = {
  star: <path d="M32 6 L39 24 L58 25 L43 37 L48 56 L32 45 L16 56 L21 37 L6 25 L25 24 Z" />,
  squiggle: <path d="M4 32 Q12 12 20 32 T36 32 T52 32 T60 32" />,
  spiral: <path d="M32 32 C32 27 39 27 39 33 C39 43 25 43 25 31 C25 17 47 17 47 35 C47 53 17 53 17 29 C17 9 55 9 55 37" />,
  bulb: (
    <>
      <path d="M24 44 C14 36 16 14 32 12 C48 14 50 36 40 44 Z" />
      <path d="M26 50 H38 M28 56 H36 M32 2 V6 M8 14 L12 17 M56 14 L52 17" />
    </>
  ),
  book: <path d="M32 18 C24 12 12 12 6 16 V50 C12 46 24 46 32 52 C40 46 52 46 58 50 V16 C52 12 40 12 32 18 Z M32 18 V52" />,
  pencil: <path d="M10 54 L14 42 L44 12 L52 20 L22 50 Z M40 16 L48 24 M10 54 L22 50" />,
  cup: <path d="M12 28 H44 V44 C44 52 38 56 28 56 C18 56 12 52 12 44 Z M44 32 H50 C56 32 56 44 48 44 H44 M22 8 C18 14 26 16 22 22 M32 8 C28 14 36 16 32 22" />,
  clock: (
    <>
      <circle cx="32" cy="32" r="22" />
      <path d="M32 18 V32 L42 38" />
    </>
  ),
  arrow: <path d="M6 52 C16 16 44 12 56 26 M56 26 L46 24 M56 26 L54 36" />,
  plus: <path d="M32 12 V52 M12 32 H52" />,
  zigzag: <path d="M4 34 L16 14 L28 50 L40 14 L52 50 L60 30" />,
  cap: <path d="M4 24 L32 10 L60 24 L32 38 Z M16 31 V44 C24 52 40 52 48 44 V31 M60 24 V40" />,
  dots: (
    <>
      <circle cx="12" cy="14" r="3" />
      <circle cx="34" cy="26" r="3" />
      <circle cx="18" cy="44" r="3" />
      <circle cx="50" cy="48" r="3" />
    </>
  ),
};

// Position by edge so doodles hug the margins and corners
const items = [
  { shape: 'star', top: '8%', left: '4%', w: 54, rot: -12, color: 'lamp' },
  { shape: 'squiggle', top: '20%', left: '19%', w: 90, rot: 8, color: 'teal' },
  { shape: 'pencil', top: '10%', right: '6%', w: 72, rot: 20, color: 'teal' },
  { shape: 'bulb', top: '60%', left: '5%', w: 66, rot: -8, color: 'lamp' },
  { shape: 'spiral', top: '46%', right: '3%', w: 72, rot: 0, color: 'ink' },
  { shape: 'cup', bottom: '6%', right: '8%', w: 66, rot: -6, color: 'lamp' },
  { shape: 'book', bottom: '8%', left: '20%', w: 72, rot: 6, color: 'ink' },
  { shape: 'cap', top: '3%', left: '46%', w: 70, rot: -4, color: 'teal' },
  { shape: 'clock', bottom: '12%', left: '2%', w: 58, rot: 10, color: 'ink' },
  { shape: 'arrow', top: '34%', left: '2%', w: 60, rot: 0, color: 'teal' },
  { shape: 'plus', bottom: '30%', right: '18%', w: 28, rot: 15, color: 'lamp' },
  { shape: 'zigzag', bottom: '3%', left: '48%', w: 80, rot: -3, color: 'teal' },
  { shape: 'star', bottom: '42%', right: '10%', w: 34, rot: 10, color: 'teal' },
  { shape: 'dots', top: '70%', right: '28%', w: 50, rot: 0, color: 'ink' },
];

export default function Doodles() {
  return (
    <div className="doodles" aria-hidden="true">
      {items.map(({ shape, w, rot, color, ...pos }, i) => (
        <svg
          key={i}
          className={`doodle c-${color} ${i > 5 ? 'extra' : ''}`}
          viewBox="0 0 64 64"
          width={w}
          height={w}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ ...pos, transform: `rotate(${rot}deg)` }}
        >
          {shapes[shape]}
        </svg>
      ))}
    </div>
  );
}
