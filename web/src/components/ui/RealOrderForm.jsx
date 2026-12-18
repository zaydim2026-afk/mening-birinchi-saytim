import { useState } from 'react';
import { useStore } from '../../store/useStore.js';
import { faqatRaqam, telefonTozalash } from '../../lib/format.js';

export default function RealOrderForm() {
  const open = useStore((s) => s.realFormOpen);
  const scan = useStore((s) => s.scan);
  const submitRealOrder = useStore((s) => s.submitRealOrder);
  const notify = useStore((s) => s.notify);
  const [form, setForm] = useState({ ism: '', telefon: '', manzil: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open || !scan) return null;

  const total = scan.items.reduce((sum, item) => sum + item.narx * item.qty, 0);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!form.ism.trim()) return setError('Ismingizni kiriting');
    if (telefonTozalash(form.telefon).replace(/\D/g, '').length < 9) {
      return setError('Telefon raqamini to‘g‘ri kiriting');
    }
    if (!form.manzil.trim()) return setError('Manzilni kiriting');
    setBusy(true);
    try {
      await submitRealOrder(form);
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    useStore.setState((state) => ({
      realFormOpen: false,
      kassaOpen: true,
      scan: state.scan
        ? { ...state.scan, stage: 'payment', thanked: false }
        : state.scan,
    }));
    notify('Buyurtma bekor qilindi');
  };

  return (
    <div className="s3d-backdrop" data-ui="1">
      <div className="s3d-modal s3d-realorder">
        <header className="s3d-modal-head">
          <div>
            <h2>Buyurtma ma’lumotlari</h2>
            <p>Haqiqiy rejim · kuryer siz bilan bog‘lanadi</p>
          </div>
          <button type="button" className="s3d-x" onClick={cancel} aria-label="Yopish">
            ✕
          </button>
        </header>

        <div className="s3d-real-total">
          <span>Jami</span>
          <b>{faqatRaqam(total)} so'm</b>
        </div>

        <form className="s3d-form" onSubmit={submit}>
          <label>
            <span>Ism-familiya</span>
            <input
              value={form.ism}
              onChange={(event) => setForm({ ...form, ism: event.target.value })}
              placeholder="Masalan: Aziz Karimov"
              autoFocus
            />
          </label>
          <label>
            <span>Telefon</span>
            <input
              value={form.telefon}
              onChange={(event) => setForm({ ...form, telefon: event.target.value })}
              placeholder="+998 90 123 45 67"
              inputMode="tel"
            />
          </label>
          <label>
            <span>Yetkazish manzili</span>
            <textarea
              value={form.manzil}
              onChange={(event) => setForm({ ...form, manzil: event.target.value })}
              placeholder="Shahar, ko‘cha, uy, xonadon"
              rows={3}
            />
          </label>
          {error && <p className="s3d-form-error">{error}</p>}
          <button type="submit" className="s3d-primary big" disabled={busy}>
            {busy ? 'Yuborilmoqda…' : 'Buyurtmani yuborish'}
          </button>
          <button type="button" className="s3d-ghost" onClick={cancel}>
            Bekor qilish
          </button>
        </form>
        <p className="s3d-note">
          Bu demo do‘kon: haqiqiy rejimda buyurtma bazaga yoziladi va admin Telegram orqali
          xabardor qilinadi (bot tokeni sozlangan bo‘lsa).
        </p>
      </div>
    </div>
  );
}
