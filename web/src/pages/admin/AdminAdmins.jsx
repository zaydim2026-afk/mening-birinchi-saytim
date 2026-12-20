import { useEffect, useState } from 'react';
import { adminApi } from '../../lib/api.js';
import { ADMIN_BOLIMLAR } from '../../lib/adminSections.js';

const BOSH_FORM = { id: null, ism: '', telefon: '', parol: '', ruxsatlar: {} };

export default function AdminAdmins({ admin }) {
  const [adminlar, setAdminlar] = useState([]);
  const [form, setForm] = useState(BOSH_FORM);
  const [xabar, setXabar] = useState('');
  const [busy, setBusy] = useState(false);

  const yukla = () =>
    adminApi
      .get('/api/admin/admins')
      .then((res) => setAdminlar(res.adminlar || []))
      .catch((err) => setXabar(err.message));

  useEffect(() => {
    if (admin?.asosiy) yukla();
  }, [admin]);

  if (!admin?.asosiy) {
    return <div className="notice">Adminlarni boshqarish faqat asosiy admin uchun.</div>;
  }

  const galichka = (kalit) => {
    setForm((f) => ({ ...f, ruxsatlar: { ...f.ruxsatlar, [kalit]: !f.ruxsatlar[kalit] } }));
  };

  const tahrirla = (a) =>
    setForm({
      id: a.id,
      ism: a.ism,
      telefon: a.telefon || '',
      parol: '',
      ruxsatlar: { ...(a.ruxsatlar || {}) },
    });

  const saqla = async (e) => {
    e.preventDefault();
    setBusy(true);
    setXabar('');
    try {
      const body = {
        ism: form.ism,
        telefon: form.telefon,
        ruxsatlar: form.ruxsatlar,
        ...(form.parol ? { parol: form.parol } : {}),
      };
      if (form.id) await adminApi.patch(`/api/admin/admins/${form.id}`, body);
      else await adminApi.post('/api/admin/admins', body);
      setXabar(form.id ? 'Admin yangilandi ✓' : 'Yangi admin qo‘shildi ✓');
      setForm(BOSH_FORM);
      yukla();
    } catch (err) {
      setXabar(err.message);
    } finally {
      setBusy(false);
    }
  };

  const ochir = async (a) => {
    if (!window.confirm(`“${a.ism}” o‘chirilsinmi?`)) return;
    setXabar('');
    try {
      await adminApi.del(`/api/admin/admins/${a.id}`);
      if (String(form.id) === String(a.id)) setForm(BOSH_FORM);
      yukla();
    } catch (err) {
      setXabar(err.message);
    }
  };

  return (
    <>
      <div className="adm-card">
        <b style={{ fontSize: 15 }}>{form.id ? 'Adminni tahrirlash' : 'Yangi admin qo‘shish'}</b>
        <p className="hint" style={{ margin: '6px 0 10px' }}>
          Ism, telefon va vaqtinchalik parol kiritiladi. Ruxsat berilgan bo‘limlarga galichka
          qo‘yiladi — galichka yo‘q bo‘lim admin panelda ko‘rinmaydi va ochilmaydi.
        </p>

        <form onSubmit={saqla} className="form">
          <label className="field">
            <span>Ism</span>
            <input
              value={form.ism}
              onChange={(e) => setForm({ ...form, ism: e.target.value })}
              placeholder="Masalan: Sardor"
            />
          </label>
          <label className="field">
            <span>Telefon</span>
            <input
              value={form.telefon}
              onChange={(e) => setForm({ ...form, telefon: e.target.value })}
              placeholder="+998 90 123 45 67"
              inputMode="tel"
            />
          </label>
          <label className="field">
            <span>{form.id ? 'Yangi vaqtinchalik parol (bo‘sh qoldirilsa o‘zgarmaydi)' : 'Vaqtinchalik parol'}</span>
            <input
              value={form.parol}
              onChange={(e) => setForm({ ...form, parol: e.target.value })}
              placeholder="Kamida 4 belgi"
            />
          </label>

          <div className="adm-ruxsat-list">
            <span className="adm-ruxsat-title">Ruxsatlar</span>
            {ADMIN_BOLIMLAR.map((b) => (
              <label className="adm-ruxsat" key={b.kalit}>
                <input
                  type="checkbox"
                  checked={Boolean(form.ruxsatlar[b.kalit])}
                  onChange={() => galichka(b.kalit)}
                />
                <span>{b.nom}</span>
              </label>
            ))}
          </div>

          {xabar && <div className="notice">{xabar}</div>}

          <div className="row">
            <button type="submit" className="mini-btn green" disabled={busy}>
              {busy ? 'Saqlanmoqda…' : form.id ? 'O‘zgarishni saqlash' : 'Admin qo‘shish'}
            </button>
            {form.id && (
              <button type="button" className="mini-btn" onClick={() => setForm(BOSH_FORM)}>
                Bekor qilish
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="adm-card">
        <b style={{ fontSize: 15 }}>Adminlar</b>
        <p className="hint" style={{ margin: '6px 0 10px' }}>
          Asosiy admin o‘chirilmaydi va tahrirlanmaydi.
        </p>
        {adminlar.map((a) => (
          <div className="adm-row" key={a.id}>
            <div className="adm-name col">
              <b>{a.ism}</b>
              <span className="hint">{a.telefon || 'Telefon kiritilmagan'}</span>
              <span className="hint">
                {a.asosiy
                  ? 'Asosiy admin · barcha bo‘limlar'
                  : `${ADMIN_BOLIMLAR.filter((b) => a.ruxsatlar?.[b.kalit]).length} ta bo‘lim`}
              </span>
            </div>
            {!a.asosiy && (
              <div className="row">
                <button type="button" className="mini-btn green" onClick={() => tahrirla(a)}>
                  Tahrirlash
                </button>
                <button type="button" className="mini-btn danger" onClick={() => ochir(a)}>
                  O‘chirish
                </button>
              </div>
            )}
          </div>
        ))}
        {!adminlar.length && <p className="hint">Hozircha admin yo‘q.</p>}
      </div>
    </>
  );
}
