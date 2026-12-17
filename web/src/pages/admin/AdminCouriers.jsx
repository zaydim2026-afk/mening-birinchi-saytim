import { useEffect, useState } from 'react';
import { adminApi } from '../../lib/api.js';
import { telefonKorinish } from '../../lib/format.js';

const BOSH_KURYER = { ism: '', telefon: '+998 ', faol: true };

/** Kuryerlar — ism, telefon va holat (Faol / O'chiq); buyurtmaga biriktirish «Buyurtmalar» bo'limida. */
export default function AdminCouriers() {
  const [kuryerlar, setKuryerlar] = useState([]);
  const [form, setForm] = useState(null);
  const [xabar, setXabar] = useState('');
  const [busy, setBusy] = useState(false);

  const yukla = () =>
    adminApi
      .get('/api/admin/couriers')
      .then((res) => setKuryerlar(Array.isArray(res) ? res : []))
      .catch((err) => setXabar(err.message));

  useEffect(() => {
    yukla();
  }, []);

  const saqla = async (e) => {
    e.preventDefault();
    if (!form) return;
    setBusy(true);
    setXabar('');
    try {
      if (form.id) await adminApi.patch(`/api/admin/couriers/${form.id}`, form);
      else await adminApi.post('/api/admin/couriers', form);
      setXabar('Saqlandi ✓');
      setForm(null);
      yukla();
    } catch (err) {
      setXabar(err.message);
    } finally {
      setBusy(false);
    }
  };

  const faolAlmashtir = async (kuryer) => {
    try {
      await adminApi.patch(`/api/admin/couriers/${kuryer.id}`, { faol: kuryer.faol === false });
      yukla();
    } catch (err) {
      setXabar(err.message);
    }
  };

  const ochir = async (kuryer) => {
    if (!window.confirm(`${kuryer.ism} o‘chirilsinmi?`)) return;
    try {
      await adminApi.del(`/api/admin/couriers/${kuryer.id}`);
      setXabar('Kuryer o‘chirildi');
      yukla();
    } catch (err) {
      setXabar(err.message);
    }
  };

  return (
    <div>
      <div className="adm-card">
        <div className="between">
          <b style={{ fontSize: 15 }}>Kuryerlar</b>
          <button
            type="button"
            className="btn btn-primary adm-btn"
            onClick={() => setForm({ ...BOSH_KURYER })}
          >
            + Kuryer qo‘shish
          </button>
        </div>
        <p className="hint" style={{ margin: '6px 0 10px' }}>
          Buyurtmaga kuryer biriktirish «Buyurtmalar» bo‘limida. Kuryer o‘z sahifasiga PIN siz
          kiradi:{' '}
          <a href="/kuryer" target="_blank" rel="noreferrer">
            <b>Kuryer sahifasini ochish</b>
          </a>
        </p>

        {kuryerlar.length === 0 && <p className="hint">Hozircha kuryer yo‘q.</p>}

        {kuryerlar.map((k) => (
          <div className="adm-row" key={k.id}>
            <span className="adm-thumb" style={{ fontSize: 13, fontWeight: 900 }}>
              {k.ism.slice(0, 2).toUpperCase()}
            </span>
            <div className="adm-main">
              <b>{k.ism}</b>
              <small>{telefonKorinish(k.telefon)}</small>
            </div>
            <a className="mini-btn green" href={`tel:${k.telefon}`}>
              Qo‘ng‘iroq
            </a>
            <button
              type="button"
              className={`mini-btn ${k.faol !== false ? 'green' : 'danger'}`}
              onClick={() => faolAlmashtir(k)}
            >
              {k.faol !== false ? 'Faol ✓' : 'O‘chiq'}
            </button>
            <button type="button" className="mini-btn" onClick={() => setForm({ ...k })}>
              Tahrirlash
            </button>
            <button type="button" className="mini-btn danger" onClick={() => ochir(k)}>
              O‘chirish
            </button>
          </div>
        ))}

        {xabar && <p className="hint adm-note">{xabar}</p>}
      </div>

      {form && (
        <form className="adm-card" onSubmit={saqla}>
          <b style={{ fontSize: 15 }}>{form.id ? 'Kuryerni tahrirlash' : 'Yangi kuryer'}</b>
          <label className="field">
            <span>Ismi</span>
            <input
              value={form.ism || ''}
              onChange={(e) => setForm({ ...form, ism: e.target.value })}
              placeholder="Sardor"
            />
          </label>
          <label className="field">
            <span>Telefon</span>
            <input
              value={form.telefon || ''}
              onChange={(e) => setForm({ ...form, telefon: e.target.value })}
              placeholder="+998 90 123 45 67"
              inputMode="tel"
            />
          </label>
          <label className="row" style={{ margin: '4px 0 14px' }}>
            <input
              type="checkbox"
              checked={form.faol !== false}
              onChange={(e) => setForm({ ...form, faol: e.target.checked })}
            />
            <span className="small">Faol (kuryer sahifasida ko‘rinadi)</span>
          </label>
          <div className="row">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saqlanmoqda…' : 'Saqlash'}
            </button>
            <button type="button" className="mini-btn" onClick={() => setForm(null)}>
              Bekor qilish
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
