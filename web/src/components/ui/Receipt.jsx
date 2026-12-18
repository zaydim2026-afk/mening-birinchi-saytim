import { useMemo } from 'react';
import { useStore } from '../../store/useStore.js';
import { faqatRaqam, sanaVaqt } from '../../lib/format.js';
import { downloadReceiptPdf, receiptLines } from '../../lib/receiptPdf.js';

function QrPlaceholder({ value }) {
  const cells = useMemo(() => {
    const size = 21;
    const grid = new Array(size * size).fill(false);
    let hash = 2166136261;
    for (const char of String(value || 'TEZ BOZOR')) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    for (let i = 0; i < grid.length; i += 1) {
      hash = (Math.imul(hash, 1103515245) + 12345) >>> 0;
      grid[i] = ((hash >>> 16) & 1) === 1;
    }
    const finder = (ox, oy) => {
      for (let y = 0; y < 7; y += 1) {
        for (let x = 0; x < 7; x += 1) {
          const edge = x === 0 || y === 0 || x === 6 || y === 6;
          const core = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[(oy + y) * size + ox + x] = edge || core;
        }
      }
      for (let y = -1; y <= 7; y += 1) {
        for (let x = -1; x <= 7; x += 1) {
          if (x === -1 || y === -1 || x === 7 || y === 7) {
            const px = ox + x;
            const py = oy + y;
            if (px >= 0 && py >= 0 && px < size && py < size) grid[py * size + px] = false;
          }
        }
      }
    };
    finder(0, 0);
    finder(size - 7, 0);
    finder(0, size - 7);
    return grid;
  }, [value]);

  return (
    <div className="s3d-qr" aria-label="QR kod (demo)">
      {cells.map((on, index) => (
        <span key={index} className={on ? 'on' : ''} />
      ))}
    </div>
  );
}

export default function Receipt() {
  const open = useStore((s) => s.receiptOpen);
  const order = useStore((s) => s.order);
  const storeName = useStore((s) => s.storeName);
  const finishReceipt = useStore((s) => s.finishReceipt);
  const notify = useStore((s) => s.notify);

  if (!open || !order) return null;

  const shareTelegram = () => {
    const text = receiptLines(order, storeName).join('\n');
    const url = `https://t.me/share/url?url=${encodeURIComponent(
      typeof window !== 'undefined' ? window.location.origin : '',
    )}&text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="s3d-receipt-backdrop" data-ui="1">
      <div className="s3d-receipt-wrap">
        <div className="s3d-receipt">
          <div className="s3d-receipt-tear" />
          {order.rejim === 'real' && (
            <div className="s3d-receipt-success">
              <b>Buyurtma qabul qilindi</b>
              <span>Raqam: {order.raqam}</span>
            </div>
          )}
          <header className="s3d-receipt-head">
            <div className="s3d-receipt-logo">{storeName}</div>
            <p>30 daqiqada eshigingda</p>
            <span className="s3d-receipt-order">Chek № {order.raqam}</span>
          </header>

          <div className="s3d-receipt-meta">
            <div>
              <span>Sana</span>
              <b>{sanaVaqt(order.created_at)}</b>
            </div>
            <div>
              <span>Kassir</span>
              <b>{order.kassir || '-'}</b>
            </div>
            <div>
              <span>To‘lov</span>
              <b>{order.tolov_nom || order.tolov}</b>
            </div>
          </div>

          <div className="s3d-receipt-items">
            {(order.items || []).map((item, index) => (
              <div className="s3d-receipt-item" key={`${item.id}-${index}`}>
                <div>
                  <b>{item.nom}</b>
                  <span>
                    {item.qty} × {faqatRaqam(item.narx)} so'm
                  </span>
                </div>
                <b>{faqatRaqam(item.narx * item.qty)}</b>
              </div>
            ))}
          </div>

          <div className="s3d-receipt-total">
            <span>Jami</span>
            <b>{faqatRaqam(order.jami)} so'm</b>
          </div>

          <div className="s3d-receipt-foot">
            <QrPlaceholder value={order.raqam} />
            <div>
              <p>Demo chek. Pul yechilmagan.</p>
              <p>Savollaringiz bo‘lsa, kassirga murojaat qiling.</p>
              <b>Xaridingiz uchun rahmat!</b>
            </div>
          </div>
          <div className="s3d-receipt-barcode">
            {Array.from({ length: 42 }).map((_, i) => (
              <span key={i} style={{ width: `${1 + ((i * 7) % 3)}px` }} />
            ))}
          </div>
        </div>

        <div className="s3d-receipt-actions">
          <button
            type="button"
            className="s3d-receipt-btn dark"
            onClick={() => {
              downloadReceiptPdf(order, storeName);
              notify('Chek PDF sifatida yuklanmoqda');
            }}
          >
            ⬇ Chekni yuklab olish (PDF)
          </button>
          <button type="button" className="s3d-receipt-btn telegram" onClick={shareTelegram}>
            ✈ Telegramda ulashish
          </button>
          <button type="button" className="s3d-receipt-btn primary" onClick={finishReceipt}>
            Yana xarid qilish
          </button>
        </div>
      </div>
    </div>
  );
}
