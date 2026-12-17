import { useEffect, useMemo, useState } from 'react';
import { api, adminApi } from '../../lib/api.js';
import { faqatRaqam } from '../../lib/format.js';
import { TrashIcon, PlusIcon } from '../../components/Icons.jsx';

const FOIZLAR = [10, 20, 30];

function narxHisob(eski, foiz) {
  const e = Number(eski) || 0;
  const f = Number(foiz) || 0;
  if (!e) return 0;
  return Math.max(0, Math.round((e * (100 - f)) / 100 / 100) * 100);
}

const BOSH_HOLAT = { matn: '', productId: '', chegirma: 30, eskiNarx: '', yangiNarx: '', tartib: '' };

/** Chegirma qatori (bosh sahifadagi skroll) — mahsulot kartochkalari va yozuvlar. */
export default function AdminMarquee() {
  const [marquee, setMarquee] = useState({ faol: true, items: [] });
  const [products, setProducts] = useState([]);
  const [forma, setForma] = useState(BOSH_HOLAT);
  const [tahrir, setTahrir] = useState(null);
  const [xabar, setXabar] = useState('');
  const [busy, setBusy] = useState(false);

  const yukla = () => {
    adminApi
      .get('/api/admin/marquee')
      .then((m) => setMarquee({ faol: m.faol !== false, items: m.items || [] }))
      .catch((err) => setXabar(err.message));
    api
      .get('/api/products')
      .then((list) => setProducts(Array.isArray(list) ? list : []))
      .catch(() => {});
  };

  useEffect(yukla, []);

  const nomi = useMemo(
    () => Object.fromEntries(products.map((p) => [String(p.id), p.nom])),
    [products],
  );

  const yangilaForma = (patch) => setForma((f) => ({ ...f, ...patch }));

  const productTanla = (id) => {
    const p = products.find((x) => String(x.id) === String(id));
    if (!p) {
      yangilaForma({ productId: id });
      return;
    }
    const eski = Number(p.eski_narx) || Number(p.narx) || 0;
    yangilaForma({
      productId: id,
      matn: '',
      eskiNarx: String(eski),
      yangiNarx: String(narxHisob(eski, forma.chegirma)),
    });
  };

  const foizTanla = (f) => {
    yangilaForma({
      chegirma: f,
      yangiNarx: forma.eskiNarx ? String(narxHisob(forma.eskiNarx, f)) : forma.yangiNarx,
    });
  };

  const bekor = () => {
    setTahrir(null);
    setForma(BOSH_HOLAT);
  };

  const tahrirlash = (item) => {
    setTahrir(item);
    setForma({
      matn: item.matn || '',
      productId: item.product_id ? String(item.product_id) : '',
      chegirma: Number(item.chegirma) || 30,
      eskiNarx: item.eski_narx ? String(item.eski_narx) : '',
      yangiNarx: item.narx ? String(item.narx) : '',
      tartib: String(item.tartib || ''),
    });
    setXabar('');
  };

  const saqla = async (e) => {
    e.preventDefault();
    if (!forma.productId && !forma.matn.trim()) {
      setXabar('Mahsulot tanlang yoki yozuv matnini kiriting');
      return;
    }
    setBusy(true);
    setXabar('');
    try {
      const body = { tartib: Number(forma.tartib) || undefined };
      if (forma.productId) {
        body.product_id = forma.productId;
        body.chegirma = forma.chegirma;
        body.eski_narx = Number(forma.eskiNarx) || undefined;
        body.narx = Number(forma.yangiNarx) || undefined;
      } else {
        body.matn = forma.matn.trim();
      }
      if (tahrir) await adminApi.patch(`/api/admin/marquee/${tahrir.id}`, body);
      else await adminApi.post('/api/admin/marquee', body);
      setXabar(tahrir ? 'Yangilandi ✓' : 'Chegirma qatoriga qo‘shildi ✓');
      bekor();
      yukla();
    } catch (err) {
      setXabar(err.message);
    } finally {
      setBusy(false);
    }
  };

  const faolAlmashtir = async (item) => {
    try {
      const saved = await adminApi.patch(`/api/admin/marquee/${item.id}`, {
        faol: item.faol === false,
      });
      setMarquee((m) => ({
        ...m,
        items: m.items.map((i) => (String(i.id) === String(saved.id) ? { ...i, ...saved } : i)),
      }));
    } catch (err) {
      setXabar(err.message);
    }
  };

  const ochir = async (item) => {
    try {
      await adminApi.del(`/api/admin/marquee/${item.id}`);
      setMarquee((m) => ({ ...m, items: m.items.filter((i) => String(i.id) !== String(item.id)) }));
      if (tahrir && String(tahrir.id) === String(item.id)) bekor();
      setXabar('Olib tashlandi ✓');
    } catch (err) {
      setXabar(err.message);
    }
  };

  const qatorniAlmashtir = async () => {
    const faol = !marquee.faol;
    try {
      await adminApi.patch('/api/admin/settings', { marquee: { faol } });
      setMarquee((m) => ({ ...m, faol }));
      setXabar(faol ? 'Chegirma qatori yoqildi ✓' : 'Chegirma qatori o‘chirildi');
    } catch (err) {
      setXabar(err.message);
    }
  };

  const sorted = [...marquee.items].sort((a, b) => (Number(a.tartib) || 0) - (Number(b.tartib) || 0));

  return (
    <div>
      <div className="adm-card">
        <div className="between">
          <b style={{ fontSize: 15 }}>Chegirma qatori</b>
          <button
            type="button"
            className={`mini-btn ${marquee.faol ? 'green' : ''}`}
            onClick={qatorniAlmashtir}
          >
            {marquee.faol ? 'Yoqilgan ✓' : 'O‘chirilgan'}
          </button>
        </div>
        <p className="hint" style={{ margin: '6px 0 10px' }}>
          Bosh sahifadagi banner tagida har 3 soniyada siljiydigan qator. Mahsulot kartochkasi
          yoki oddiy chegirma yozuvini qo‘shish mumkin.
        </p>

        <form onSubmit={saqla}>
          <label className="field">
            <span>Yozuv matni (ticker)</span>
            <input
              value={forma.matn}
              onChange={(e) => yangilaForma({ matn: e.target.value, productId: '' })}
              placeholder="Masalan: -30% Choy-Kofe"
            />
          </label>
          <label className="field">
            <span>yoki mahsulot tanlang</span>
            <select value={forma.productId} onChange={(e) => productTanla(e.target.value)}>
              <option value="">Tanlanmagan</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nom}
                </option>
              ))}
            </select>
          </label>
          {forma.productId && (
            <>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <label className="field" style={{ flex: 1 }}>
                  <span>Chegirma %</span>
                  <select
                    value={forma.chegirma}
                    onChange={(e) => foizTanla(Number(e.target.value))}
                  >
                    {FOIZLAR.map((f) => (
                      <option key={f} value={f}>
                        {f}%
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field" style={{ flex: 1 }}>
                  <span>Eski narx</span>
                  <input
                    value={forma.eskiNarx}
                    onChange={(e) =>
                      yangilaForma({
                        eskiNarx: e.target.value,
                        yangiNarx: String(narxHisob(e.target.value, forma.chegirma)),
                      })
                    }
                    inputMode="numeric"
                    placeholder="45000"
                  />
                </label>
              </div>
              <label className="field">
                <span>Yangi narx</span>
                <input
                  value={forma.yangiNarx}
                  onChange={(e) => yangilaForma({ yangiNarx: e.target.value })}
                  inputMode="numeric"
                  placeholder="31500"
                />
              </label>
            </>
          )}
          <label className="field">
            <span>Tartib</span>
            <input
              value={forma.tartib}
              onChange={(e) => yangilaForma({ tartib: e.target.value })}
              inputMode="numeric"
              placeholder={`${marquee.items.length + 1}`}
            />
          </label>
          <div className="row">
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              <PlusIcon size={18} />{' '}
              {busy ? 'Saqlanmoqda…' : tahrir ? 'O‘zgarishni saqlash' : 'Qatorga qo‘shish'}
            </button>
            {tahrir && (
              <button type="button" className="mini-btn" onClick={bekor}>
                Bekor qilish
              </button>
            )}
          </div>
        </form>
        {xabar && <p className="hint adm-note">{xabar}</p>}
      </div>

      <div className="adm-card">
        <b style={{ fontSize: 15 }}>Qatordagi yozuvlar ({sorted.length} ta)</b>
        {sorted.length === 0 && <p className="hint mt8">Hozircha yozuv qo‘shilmagan.</p>}
        {sorted.map((item) => (
          <div className="adm-row" key={item.id}>
            <div className="adm-main">
              <b>{item.matn || nomi[String(item.product_id)] || `Mahsulot #${item.product_id}`}</b>
              <small>
                {item.matn
                  ? 'Yozuv'
                  : `${item.chegirma}% · ${faqatRaqam(item.narx)} so’m${
                      Number(item.eski_narx) > Number(item.narx)
                        ? ` (eski ${faqatRaqam(item.eski_narx)})`
                        : ''
                    }`}
              </small>
            </div>
            <div className="adm-acts">
              <button type="button" onClick={() => tahrirlash(item)}>
                Tahrirlash
              </button>
              <button
                type="button"
                onClick={() => faolAlmashtir(item)}
              >
                {item.faol === false ? 'Yoqish' : 'O‘chirish'}
              </button>
              <button type="button" className="del" onClick={() => ochir(item)}>
                <TrashIcon size={13} /> Olib tashlash
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
