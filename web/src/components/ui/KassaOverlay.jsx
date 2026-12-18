import { useEffect } from 'react';
import { useStore } from '../../store/useStore.js';
import { faqatRaqam } from '../../lib/format.js';

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
      <path d="M2.5 9.5h19" />
      <path d="M6 15h4" strokeLinecap="round" />
    </svg>
  );
}

function CashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2.5" y="6" width="19" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9v.01M18 15v.01" strokeLinecap="round" />
    </svg>
  );
}

export default function KassaOverlay() {
  const open = useStore((s) => s.kassaOpen);
  const scan = useStore((s) => s.scan);
  const cashier = useStore((s) => s.cashier);
  const scanTick = useStore((s) => s.scanTick);
  const choosePayment = useStore((s) => s.choosePayment);
  const closeKassa = useStore((s) => s.closeKassa);

  useEffect(() => {
    if (!open || !scan || scan.stage !== 'scanning') return undefined;
    const timer = setTimeout(() => scanTick(), 520);
    return () => clearTimeout(timer);
  }, [open, scan?.stage, scan?.step, scanTick, scan]);

  useEffect(() => {
    if (!open) return undefined;
    const handler = (event) => {
      if (event.key === 'Escape') closeKassa();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, closeKassa]);

  if (!open || !scan) return null;

  const visible = scan.stage === 'scanning' ? scan.items.slice(0, scan.step) : scan.items;
  const total = visible.reduce((sum, item) => sum + item.narx * item.qty, 0);
  const scannedQty = visible.reduce((sum, item) => sum + item.qty, 0);
  const done = scan.stage !== 'scanning';

  return (
    <div className="s3d-kassa-backdrop" data-ui="1">
      <div className="s3d-kassa-card">
        <header className="s3d-kassa-head">
          <div>
            <h2>Kassa</h2>
            <p>
              {cashier?.ism || 'Kassir'} · {cashier?.id || 'K-01'}
            </p>
          </div>
          {scan.stage !== 'thanks' && (
            <button type="button" className="s3d-x" onClick={closeKassa} aria-label="Yopish">
              ✕
            </button>
          )}
        </header>

        <div className="s3d-digital">
          <span>Jami</span>
          <b>{faqatRaqam(total)}</b>
          <span>so'm</span>
        </div>

        <div className="s3d-scanhead">
          <h3>{done ? 'Barcha mahsulotlar skanerlandi' : 'Mahsulotlar skanerlanmoqda'}</h3>
          <b>
            {scannedQty}/{scan.totalQty}
          </b>
        </div>

        <div className="s3d-scanlist">
          {visible.map((item, index) => (
            <div className="s3d-scanrow" key={`${item.id}-${index}`}>
              <span className="s3d-scancheck">✓</span>
              <div className="s3d-scaninfo">
                <b>{item.nom}</b>
                <span>
                  {item.qty} × {faqatRaqam(item.narx)} so'm
                </span>
              </div>
              <b className="s3d-scanline">{faqatRaqam(item.narx * item.qty)}</b>
            </div>
          ))}
          {!done && (
            <div className="s3d-scanrow pending">
              <span className="s3d-scancheck">•</span>
              <div className="s3d-scaninfo">
                <b>Skanerlanmoqda…</b>
                <span>Mahsulot lentaga qo‘yilmoqda</span>
              </div>
            </div>
          )}
        </div>

        {scan.stage === 'payment' && (
          <div className="s3d-pay">
            <h3>Qanday to‘laysiz?</h3>
            <div className="s3d-paygrid">
              <button type="button" className="s3d-paybtn" onClick={() => choosePayment('karta')}>
                <span className="s3d-payicon red">
                  <CardIcon />
                </span>
                <b>Karta</b>
                <small>Bank kartasi</small>
              </button>
              <button type="button" className="s3d-paybtn" onClick={() => choosePayment('naqd')}>
                <span className="s3d-payicon green">
                  <CashIcon />
                </span>
                <b>Naqd pul</b>
                <small>Kassada to‘lash</small>
              </button>
              <button type="button" className="s3d-paybtn" onClick={() => choosePayment('click')}>
                <span className="s3d-payicon click">Click</span>
                <b>Click</b>
                <small>Click Up</small>
              </button>
              <button type="button" className="s3d-paybtn" onClick={() => choosePayment('payme')}>
                <span className="s3d-payicon payme">Payme</span>
                <b>Payme</b>
                <small>Payme ilovasi</small>
              </button>
            </div>
          </div>
        )}

        {scan.stage === 'thanks' && (
          <div className="s3d-thanks">
            <div className="s3d-thanks-icon">✓</div>
            <h3>Rahmat!</h3>
            <p>Kassir xaridingiz uchun minnatdorchilik bildirmoqda…</p>
          </div>
        )}

        <div className="s3d-demonote">
          Demo: pul yechilmaydi. Karta raqami ham, boshqa ma’lumot ham so‘ralmaydi.
        </div>
      </div>
    </div>
  );
}
