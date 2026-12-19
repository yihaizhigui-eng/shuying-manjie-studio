export function ParticleField({ className = "" }: { className?: string }) {
  const dots: string[] = [];
  for (let y = 12; y <= 900; y += 20) {
    for (let x = 12; x <= 1600; x += 20) {
      dots.push(`${x},${y}`);
    }
  }
  return (
    <svg
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="mj-dot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7AB8FF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#24FFE9" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      {dots.map((point) => {
        const [x, y] = point.split(",").map(Number);
        return <circle key={point} cx={x} cy={y} r="0.8" fill="url(#mj-dot)" />;
      })}
    </svg>
  );
}
