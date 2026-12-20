import { useEffect, useState } from 'react';
import { adminApi } from '../../lib/api.js';
import { CATEGORIES } from '../../lib/categories.js';

function faylDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Faylni o‘qib bo‘lmadi'));
    reader.readAsDataURL(file);
  });
}

export default function AdminSettings({ admin }) {
  const [parol, setParol] = useState({ eski: '', yangi: '', tasdiq: '' });
  const [parolXabar, setParolXabar] = useState('');
  const [parolBusy, setParolBusy] = useState(false);
  const [telegram, setTelegram] = useState({
    token: '',
    chatId: '',
    username: '',
    token_belirlangan: false,
  });
  const [dokon, setDokon] = useState({ nomi: 'TEZ BOZOR', telefon: '', yetkazish: '' });
  const [whatsapp, setWhatsapp] = useState('');
  const [kategoriyaRasm, setKategoriyaRasm] = useState({});
  const [yuklanmoqda, setYuklanmoqda] = useState('');
  const [xabar, setXabar] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi
      .get('/api/admin/settings')
      .then((s) => {
        setTelegram(s.telegram || { token: '', chatId: '', username: '' });
        setDokon({
          nomi: s.dokon_nomi || 'TEZ BOZOR',
          telefon: s.telefon || '',
          yetkazish: String(Number(s.yetkazish_narxi) || 0),
        });
        setWhatsapp(s.whatsapp || '');
        setKategoriyaRasm(s.category_images || {});
      })
      .catch(() => {});
  }, []);

  const saqla = async (e) => {
    e.preventDefault();
    setBusy(true);
    setXabar('');
    try {
      await adminApi.patch('/api/admin/settings', {
        dokon_nomi: dokon.nomi,
        telefon: dokon.telefon,
        yetkazish_narxi: Number(dokon.yetkazish) || 0,
        whatsapp,
        telegram: { token: telegram.token, chatId: telegram.chatId, username: telegram.username },
      });
      setXabar('Saqlandi ✓');
      setTelegram((t) => ({ ...t, token: '', token_belirlangan: t.token_belirlangan || Boolean(t.token) }));
    } catch (err) {
      setXabar(err.message);
    } finally {
      setBusy(false);
    }
  };

  /** Asosiy admin parolini almashtiradi — tekshiruv serverda hash bilan bo'ladi. */
  const parolniOzgartir = async (e) => {
    e.preventDefault();
    setParolXabar('');
    if (parol.yangi !== parol.tasdiq) {
      setParolXabar('Yangi parol tasdiqlash bilan mos emas');
      return;
    }
    setParolBusy(true);
    try {
      await adminApi.post('/api/admin/parol', parol);
      setParolXabar('Parol o‘zgartirildi ✓');
      setParol({ eski: '', yangi: '', tasdiq: '' });
    } catch (err) {
      setParolXabar(err.message);
    } finally {
      setParolBusy(false);
    }
  };

  const testTelegram = async () => {
    setXabar('');
    try {
      await adminApi.patch('/api/admin/settings', {
        telegram: { token: telegram.token, chatId: telegram.chatId, username: telegram.username },
      });
      await adminApi.post('/api/admin/telegram-test', {});
      setXabar('Test xabar yuborildi ✓');
    } catch (err) {
      setXabar(err.message);
    }
  };

  const webhookOrnat = async () => {
    setXabar('');
    try {
      const res = await adminApi.get('/api/admin/telegram-webhook-ornat');
      setXabar(`Webhook o‘rnatildi ✓ ${res.url || ''}`.trim());
    } catch (err) {
      setXabar(err.message);
    }
  };

  const kategoriyaRasmTanla = async (slug, file) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setXabar('Rasm 6 MB dan kichik bo‘lishi kerak');
      return;
    }
    setYuklanmoqda(slug);
    setXabar('');
    try {
      const dataUrl = await faylDataUrl(file);
      const res = await adminApi.post('/api/admin/upload', { dataUrl });
      await adminApi.patch('/api/admin/settings', { category_images: { [slug]: res.rasm } });
      setKategoriyaRasm((old) => ({ ...old, [slug]: res.rasm }));
      setXabar('Kategoriya rasmi yangilandi ✓');
    } catch (err) {
      setXabar(err.message);
    } finally {
      setYuklanmoqda('');
    }
  };

  const ulangan = Boolean(telegram.chatId) && (telegram.token_belirlangan || Boolean(telegram.token));

  return (
    <>
      {admin?.asosiy && (
        <form className="adm-card" onSubmit={parolniOzgartir}>
          <b style={{ fontSize: 15 }}>Parolni o‘zgartirish</b>
          <p className="hint" style={{ margin: '6px 0 10px' }}>
            Parol serverda hash qilib saqlanadi. Faqat asosiy admin parolni almashtira oladi.
          </p>
          <label className="field">
            <span>Eski parol</span>
            <input
              type="password"
              value={parol.eski}
              onChange={(e) => setParol({ ...parol, eski: e.target.value })}
              placeholder="••••"
            />
          </label>
          <label className="field">
            <span>Yangi parol</span>
            <input
              type="password"
              value={parol.yangi}
              onChange={(e) => setParol({ ...parol, yangi: e.target.value })}
              placeholder="Kamida 4 belgi"
            />
          </label>
          <label className="field">
            <span>Tasdiqlash</span>
            <input
              type="password"
              value={parol.tasdiq}
              onChange={(e) => setParol({ ...parol, tasdiq: e.target.value })}
              placeholder="Yangi parolni takrorlang"
            />
          </label>
          {parolXabar && <div className="notice">{parolXabar}</div>}
          <button type="submit" className="mini-btn green" disabled={parolBusy}>
            {parolBusy ? 'Saqlanmoqda…' : 'Parolni o‘zgartirish'}
          </button>
        </form>
      )}

      <form onSubmit={saqla}>
      <div className="adm-card">
        <b style={{ fontSize: 15 }}>Do‘kon ma’lumotlari</b>
        <p className="hint" style={{ margin: '6px 0 10px' }}>
          Do‘kon nomi, aloqa telefoni va yetkazib berish narxi bazaga saqlanadi.
        </p>

        <label className="field">
          <span>Do‘kon nomi</span>
          <input
            value={dokon.nomi}
            onChange={(e) => setDokon({ ...dokon, nomi: e.target.value })}
            placeholder="TEZ BOZOR"
          />
        </label>
        <label className="field">
          <span>Telefon</span>
          <input
            value={dokon.telefon}
            onChange={(e) => setDokon({ ...dokon, telefon: e.target.value })}
            placeholder="+998 90 123 45 67"
            inputMode="tel"
          />
        </label>
        <label className="field">
          <span>Yetkazib berish narxi (so‘m)</span>
          <input
            value={dokon.yetkazish}
            onChange={(e) =>
              setDokon({ ...dokon, yetkazish: e.target.value.replace(/[^\d]/g, '') })
            }
            placeholder="20000"
            inputMode="numeric"
          />
        </label>
      </div>

      <div className="adm-card">
        <b style={{ fontSize: 15 }}>Kategoriya rasmlari</b>
        <p className="hint" style={{ margin: '6px 0 10px' }}>
          Bosh sahifadagi 8 ta kategoriya kartochkasi uchun rasm. Yozuvsiz, oq fonda toza rasm
          yuklang.
        </p>
        {CATEGORIES.map((c) => {
          const rasm = kategoriyaRasm[c.slug] || c.rasm;
          return (
            <div className="adm-row" key={c.slug}>
              <div className="adm-name">
                <span className="adm-thumb">
                  {rasm ? <img src={rasm} alt="" loading="lazy" /> : null}
                </span>
                <b>{c.nom}</b>
              </div>
              <label className="mini-btn" style={{ cursor: 'pointer' }}>
                {yuklanmoqda === c.slug ? 'Yuklanmoqda…' : 'Rasm almashtirish'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    kategoriyaRasmTanla(c.slug, e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          );
        })}
      </div>

      <div className="adm-card">
        <b style={{ fontSize: 15 }}>Xabarnoma</b>
        <p className="hint" style={{ margin: '6px 0 10px' }}>
          Yangi buyurtma admin chat ID siga, holat o’zgarishi mijozga @tezyetkaz_qoqon_bot orqali
          yuboriladi. Token Secrets dagi TELEGRAM_BOT_TOKEN dan olinadi — bu yerga faqat uni
          almashtirmoqchi bo’lsangiz kiriting. WhatsApp raqami «Buyurtmalarim» va admin
          tugmalarida ishlatiladi.
        </p>

        <label className="field">
          <span>WhatsApp raqam</span>
          <input
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="+998 90 123 45 67"
            inputMode="tel"
          />
        </label>

        <label className="field">
          <span>Telegram Bot Token</span>
          <input
            value={telegram.token || ''}
            onChange={(e) => setTelegram({ ...telegram, token: e.target.value })}
            placeholder={
              telegram.token_belirlangan
                ? 'Saqlangan — o’zgartirish uchun yangisini kiriting'
                : '123456789:AA...'
            }
          />
        </label>
        <label className="field">
          <span>Telegram Chat ID</span>
          <input
            value={telegram.chatId || ''}
            onChange={(e) => setTelegram({ ...telegram, chatId: e.target.value })}
            placeholder="123456789"
          />
        </label>
        <label className="field">
          <span>Telegram username (mijoz «Telegram ga yozish» tugmasi uchun)</span>
          <input
            value={telegram.username || ''}
            onChange={(e) => setTelegram({ ...telegram, username: e.target.value })}
            placeholder="tezbozor_admin"
          />
        </label>

        <div className="row">
          <button type="button" className="mini-btn green" onClick={testTelegram}>
            Test xabar yuborish
          </button>
          <button type="button" className="mini-btn" onClick={webhookOrnat}>
            Webhook o‘rnatish
          </button>
          <span className="hint">{ulangan ? 'Telegram ulangan ✓' : 'Token va chat ID kiriting'}</span>
        </div>
      </div>

      {xabar && <div className="notice" style={{ marginBottom: 12 }}>{xabar}</div>}

      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? 'Saqlanmoqda…' : 'Sozlamalarni saqlash'}
      </button>
      </form>
    </>
  );
}
