import { useEffect, useState } from 'react';
import { adminApi } from '../../lib/api.js';
import { faqatRaqam } from '../../lib/format.js';

/** Yetkazib berish narxi — savat va buyurtmada darhol shu narx ko'rinadi. */
export default function AdminDelivery() {
  const [narx, setNarx] = useState('20000');
  const [xabar, setXabar] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi
      .get('/api/admin/yetkazish')
      .then((s) => setNarx(String(Number(s.narx) || 0)))
      .catch((err) => setXabar(err.message));
  }, []);

  const saqla = async (e) => {
    e.preventDefault();
    setBusy(true);
    setXabar('');
    try {
      await adminApi.patch('/api/admin/yetkazish', { narx: Number(narx) || 0 });
      setXabar('Saqlandi ✓ Savatda darhol yangilanadi');
    } catch (err) {
      setXabar(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="adm-card" onSubmit={saqla}>
      <b style={{ fontSize: 15 }}>Yetkazib berish narxi</b>
      <p className="hint" style={{ margin: '6px 0 10px' }}>
        Shahar ichi yetkazib berish narxi. Savat va buyurtmada «Yetkazib berish» qatorida shu
        summa chiqadi.
      </p>

      <label className="field">
        <span>Narx (so‘m)</span>
        <input
          value={narx}
          onChange={(e) => setNarx(e.target.value.replace(/[^\d]/g, ''))}
          placeholder="20000"
          inputMode="numeric"
        />
      </label>

      <div className="summary" style={{ boxShadow: 'none', padding: '10px 0 0' }}>
        <div className="summary-row">
          <span>Mahsulotlar (misol)</span>
          <b>100 000 so‘m</b>
        </div>
        <div className="summary-row">
          <span>Yetkazib berish</span>
          <b>{faqatRaqam(Number(narx) || 0)} so‘m</b>
        </div>
        <div className="summary-total">
          <span>Jami</span>
          <b>{faqatRaqam(100000 + (Number(narx) || 0))} so‘m</b>
        </div>
      </div>

      {xabar && <p className="hint adm-note">{xabar}</p>}

      <button type="submit" className="btn btn-primary btn-block mt14" disabled={busy}>
        {busy ? 'Saqlanmoqda…' : 'Saqlash'}
      </button>
    </form>
  );
}
