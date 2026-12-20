import { useEffect, useState } from 'react';
import { adminApi } from '../../lib/api.js';
import { sanaVaqt, telefonKorinish } from '../../lib/format.js';
import { StarIcon } from '../../components/Icons.jsx';

export default function AdminReviews() {
  const [otzivlar, setOtzivlar] = useState([]);
  const [yangi, setYangi] = useState(0);
  const [xabar, setXabar] = useState('');

  const yukla = () =>
    adminApi
      .get('/api/admin/reviews')
      .then((res) => {
        setOtzivlar(res.otzivlar || []);
        setYangi(res.yangi || 0);
      })
      .catch((err) => setXabar(err.message));

  useEffect(() => {
    yukla();
  }, []);

  const korildi = async (id) => {
    setXabar('');
    try {
      await adminApi.patch(`/api/admin/reviews/${id}`, { korildi: true });
      yukla();
    } catch (err) {
      setXabar(err.message);
    }
  };

  const ochir = async (id) => {
    if (!window.confirm('Otziv o‘chirilsinmi?')) return;
    setXabar('');
    try {
      await adminApi.del(`/api/admin/reviews/${id}`);
      yukla();
    } catch (err) {
      setXabar(err.message);
    }
  };

  return (
    <div className="adm-card">
      <div className="between" style={{ marginBottom: 8 }}>
        <b style={{ fontSize: 15 }}>Otzivlar</b>
        <span className="hint">{yangi ? `${yangi} ta yangi` : 'Yangi otziv yo‘q'}</span>
      </div>

      {xabar && <div className="notice">{xabar}</div>}

      {otzivlar.map((o) => (
        <div className="otziv" key={o.id}>
          <div className="between">
            <b>{o.ism}</b>
            {o.yangi && <span className="otziv-yangi">Yangi</span>}
          </div>
          <div className="otziv-tel">{telefonKorinish(o.telefon)}</div>
          <div className="otziv-stars" aria-label={`${o.yulduz} yulduz`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <StarIcon key={n} size={16} filled={n <= o.yulduz} />
            ))}
          </div>
          <p className="otziv-matn">{o.matn}</p>
          <div className="between">
            <span className="hint">{sanaVaqt(o.created_at)}</span>
            <div className="row">
              {o.yangi && (
                <button type="button" className="mini-btn green" onClick={() => korildi(o.id)}>
                  Ko‘rildi
                </button>
              )}
              <button type="button" className="mini-btn danger" onClick={() => ochir(o.id)}>
                O‘chirish
              </button>
            </div>
          </div>
        </div>
      ))}

      {!otzivlar.length && <p className="hint">Hozircha otziv yo‘q.</p>}
    </div>
  );
}
