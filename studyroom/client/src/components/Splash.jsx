import { useEffect } from 'react';

// Shown for 2 seconds when someone opens the site, then the app takes over
export default function Splash({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="splash" role="status">
      <blockquote>
        <p>Small focused hours add up to big things.</p>
        <svg viewBox="0 0 200 20" width="200" height="20" fill="none" stroke="#e0a21c" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
          <path d="M4 12 Q20 0 36 12 T68 12 T100 12 T132 12 T164 12 T196 12" />
        </svg>
      </blockquote>
    </div>
  );
}
