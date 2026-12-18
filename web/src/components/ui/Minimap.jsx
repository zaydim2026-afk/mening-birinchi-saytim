import { useEffect, useRef } from 'react';
import { useStore } from '../../store/useStore.js';
import { playerState } from '../../three/playerState.js';
import {
  STORE,
  PRODUCE_TABLES,
  BULK_BINS,
  CHECKOUT,
  buildPlacements,
} from '../../three/layout.js';

const W = 168;
const H = 128;

export default function Minimap() {
  const canvasRef = useRef(null);
  const products = useStore((s) => s.products);
  const categories = useStore((s) => s.categories);
  const routeTarget = useStore((s) => s.routeTarget);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const toX = (x) => ((x + 22) / 44) * W;
    const toY = (z) => ((z + 32) / 64) * H;
    const placements = buildPlacements(products, categories);
    const target = routeTarget
      ? placements.find((p) => String(p.product.id) === String(routeTarget))
      : null;
    const catBySlug = new Map(categories.map((c) => [c.slug, c]));
    let frame = 0;

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(10, 15, 21, 0.82)';
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#e9edf1';
      ctx.fillRect(toX(-21.4), toY(-31.4), toX(21.4) - toX(-21.4), toY(31.4) - toY(-31.4));

      for (const rowX of STORE.rowX) {
        ctx.fillStyle = '#9aa3ad';
        ctx.fillRect(
          toX(rowX - 0.7),
          toY(STORE.shelfStartZ),
          Math.max(2, toX(rowX + 0.7) - toX(rowX - 0.7)),
          toY(STORE.shelfEndZ) - toY(STORE.shelfStartZ),
        );
        ctx.fillStyle = '#c5ccd4';
        ctx.fillRect(
          toX(rowX - 0.7),
          toY(STORE.shelfStartZ),
          1,
          toY(STORE.shelfEndZ) - toY(STORE.shelfStartZ),
        );
      }

      categories.forEach((category) => {
        const face = Number(category.qator) || 0;
        const row = Math.floor(face / 2);
        const side = face % 2;
        const x = STORE.rowX[row] + (side ? 0.95 : -0.95);
        ctx.fillStyle = category.rang || '#E30613';
        ctx.fillRect(toX(x) - 1, toY(STORE.shelfStartZ), 2, toY(STORE.shelfEndZ) - toY(STORE.shelfStartZ));
      });

      ctx.fillStyle = '#27AE60';
      for (const table of PRODUCE_TABLES) {
        ctx.fillRect(toX(table.x - table.w / 2), toY(table.z - table.d / 2), 10, 8);
      }
      ctx.fillStyle = '#8A5A2B';
      ctx.fillRect(
        toX(BULK_BINS.x - BULK_BINS.w / 2),
        toY(BULK_BINS.z - BULK_BINS.d / 2),
        14,
        12,
      );

      ctx.fillStyle = '#FFD400';
      ctx.fillRect(toX(CHECKOUT.deskX) - 8, toY(CHECKOUT.deskZ) - 5, 16, 10);
      ctx.fillStyle = '#E30613';
      ctx.fillRect(toX(-3), toY(31), 6, 2);

      if (target) {
        const pulse = 2.5 + Math.sin(performance.now() / 260) * 1.2;
        ctx.beginPath();
        ctx.arc(toX(target.x), toY(target.z), pulse, 0, Math.PI * 2);
        ctx.fillStyle = '#FFD400';
        ctx.fill();
      }

      const px = toX(playerState.x);
      const py = toY(playerState.z);
      const angle = Math.atan2(-Math.cos(playerState.yaw), -Math.sin(playerState.yaw));
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, 4.5);
      ctx.lineTo(0, 2.6);
      ctx.lineTo(-4.2, 4.5);
      ctx.closePath();
      ctx.fillStyle = '#E30613';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = 'bold 7px Arial, sans-serif';
      ctx.fillText('KIRISH', toX(-2), toY(30.4));
      ctx.fillText('KASSA', toX(-2.6), toY(CHECKOUT.deskZ) + 12);

      frame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(frame);
  }, [products, categories, routeTarget]);

  return (
    <div className="s3d-minimap" data-ui="1">
      <canvas ref={canvasRef} style={{ width: W, height: H }} />
    </div>
  );
}
