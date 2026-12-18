import { useStore } from '../../store/useStore.js';

export default function FlyLayer() {
  const flies = useStore((s) => s.flies);
  if (!flies.length) return null;
  const targetX = typeof window !== 'undefined' ? window.innerWidth - 54 : 0;
  return (
    <div className="s3d-flylayer" aria-hidden="true">
      {flies.map((fly) => (
        <span
          key={fly.key}
          className="s3d-fly"
          style={{
            left: fly.x,
            top: fly.y,
            background: fly.color,
            '--dx': `${targetX - fly.x}px`,
            '--dy': `${44 - fly.y}px`,
          }}
        />
      ))}
    </div>
  );
}
