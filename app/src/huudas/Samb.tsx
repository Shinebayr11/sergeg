/**
 * Самбар ("/samb") — worker/public/index.html-ийг React рүү шилжүүлсэн.
 * Сан (chart) хэрэглэхгүй, CSS багана.
 */
import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import { hh } from '../api/format';
import type { Erdsel, JoloochJagsaalt, Toim } from '../api/turul';
import { Nav } from '../components/Nav';
import { TOROL_NER } from '../engine/tohirgoo';
import { sonirholtoiTsag, tsagiinBagana } from '../samb/tooluur';
import '../samb/samb.css';

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return await r.json() as T;
}

interface Tip { x: number; y: number; tsag: number; too: number; udur: number }

export function Samb() {
  const [jolooch, setJolooch] = useState<JoloochJagsaalt[] | null>(null);
  const [songogdson, setSongogdson] = useState('');
  const [honog, setHonog] = useState('30');
  const [toim, setToim] = useState<Toim | null>(null);
  const [erdsel, setErdsel] = useState<Erdsel | null>(null);
  const [aldaa, setAldaa] = useState<string | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    let hudal = false;
    json<{ jolooch: JoloochJagsaalt[] }>('/api/jolooch')
      .then((d) => {
        if (hudal) return;
        setJolooch(d.jolooch);
        if (d.jolooch.length) setSongogdson(d.jolooch[0].id);
      })
      .catch((e: unknown) => { if (!hudal) setAldaa(`Жолоочийн жагсаалт татаж чадсангүй: ${String(e)}`); });
    return () => { hudal = true; };
  }, []);

  useEffect(() => {
    if (!songogdson) return;
    let hudal = false;
    setAldaa(null);
    Promise.all([
      json<Toim>(`/api/jolooch/${encodeURIComponent(songogdson)}/toim?honog=${honog}`),
      json<Erdsel>(`/api/jolooch/${encodeURIComponent(songogdson)}/erdsel`),
    ]).then(([t, e]) => {
      if (hudal) return;
      setToim(t);
      setErdsel(e);
    }).catch((e: unknown) => { if (!hudal) setAldaa(`Өгөгдөл татаж чадсангүй: ${String(e)}`); });
    return () => { hudal = true; };
  }, [songogdson, honog]);

  const tipHaruulah = useCallback((e: MouseEvent, tsag: number, too: number, udur: number) => {
    setTip({ x: Math.min(e.clientX + 14, window.innerWidth - 170), y: e.clientY + 16, tsag, too, udur });
  }, []);

  return (
    <main>
      <header>
        <h1>Сэргэг</h1>
        <div className="controls">
          <Nav />
          <select aria-label="Жолооч" value={songogdson} onChange={(e) => setSongogdson(e.target.value)}>
            {jolooch === null && <option>Ачаалж байна…</option>}
            {jolooch?.length === 0 && <option>Жолооч бүртгэгдээгүй</option>}
            {jolooch?.map((j) => <option key={j.id} value={j.id}>{j.ner} ({j.yadargaa})</option>)}
          </select>
          <select aria-label="Хугацаа" value={honog} onChange={(e) => setHonog(e.target.value)}>
            <option value="7">7 хоног</option>
            <option value="30">30 хоног</option>
            <option value="90">90 хоног</option>
          </select>
        </div>
      </header>

      {aldaa && <p className="samb-aldaa" role="alert">{aldaa}</p>}

      {toim && <Tiles d={toim} />}

      <section className="card">
        <h2>Давтагдсан хэв маяг</h2>
        <p className="hint">Сүүлийн 21 хоногийн дүн шинжилгээ. Долоо хоног тутам
          шинэчлэгдэнэ — дээрх хугацааны сонголтоос хамаарахгүй.</p>
        {erdsel && erdsel.holboos.length === 0 && (
          <p className="hooson-medee">Давтагдсан хэв маяг илрээгүй.</p>
        )}
        {erdsel?.holboos.map((h) => (
          <div className="ololt" key={`${h.torol}:${h.ner}`}>
            <span className="ololt-tsag">{h.ner}</span>
            <span className="ololt-tail">
              {h.shinj ? `${h.shinj.udur} өөр өдөр давтагдсан · нийт ${h.shinj.too} илрэл` : `${h.jin} өөр өдөр давтагдсан`}
            </span>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Цаг тутмын тархалт</h2>
        <p className="hint">
          Улаанбаатарын цагаар.{toim ? ` ${toim.bosgo} ба түүнээс олон өөр өдөр давтагдсан цагийг улаанаар тэмдэглэв.` : ''}
        </p>
        <Chart toim={toim} tipHaruulah={tipHaruulah} tipNuuh={() => setTip(null)} />
        <div className="tailbar">
          <span><i style={{ background: 'var(--bar)' }} />Илрэл</span>
          <span><i style={{ background: 'var(--critical)' }} />Давтагдсан хэв маяг — тоогоор тэмдэглэв</span>
        </div>
      </section>

      <section className="card">
        <h2>Илрэлийн төрлөөр</h2>
        <Torloor toim={toim} />
      </section>

      {tip && (
        <div className="tip" style={{ left: tip.x, top: tip.y }} role="tooltip">
          <b>{hh(tip.tsag)}:00 – {hh((tip.tsag + 1) % 24)}:00</b><br />{tip.too} илрэл · {tip.udur} өдөр
        </div>
      )}
    </main>
  );
}

function Tiles({ d }: { d: Toim }) {
  const s = sonirholtoiTsag(d.tsagaar);
  return (
    <section className="tiles">
      <div className="tile">
        <div className="tile-ner">Нийт илрэл</div>
        <div className="tile-utga">{d.niit.yadargaa}</div>
        <div className="tile-tail">сүүлийн {d.honog} хоногт</div>
      </div>
      <div className="tile">
        <div className="tile-ner">Аялал</div>
        <div className="tile-utga">{d.niit.aylal}</div>
        <div className="tile-tail">илрэл бүртгэгдсэн</div>
      </div>
      <div className="tile">
        <div className="tile-ner">{s.ner}</div>
        <div className={`tile-utga ${s.erdsel ? 'anhaaral' : ''}`}>{s.tsag !== null ? `${hh(s.tsag)}:00` : '—'}</div>
        <div className="tile-tail">{s.tail}</div>
      </div>
    </section>
  );
}

function Chart({ toim, tipHaruulah, tipNuuh }: {
  toim: Toim | null;
  tipHaruulah: (e: MouseEvent, tsag: number, too: number, udur: number) => void;
  tipNuuh: () => void;
}) {
  const { bagana } = tsagiinBagana(toim?.tsagaar ?? []);
  return (
    <div className="chart-wrap">
      <div className="chart" onMouseLeave={tipNuuh}>
        {[0.25, 0.5, 0.75].map((p) => (
          <div className="shugam" key={p} style={{ bottom: `${p * 100}%` }} />
        ))}
        {bagana.map((b) => (
          <div
            key={b.tsag}
            className={`uur ${b.too ? '' : 'hooson'} ${b.erdsel ? 'erdsel' : ''}`}
            tabIndex={b.too ? 0 : undefined}
            aria-label={`${hh(b.tsag)}:00 — ${b.too} илрэл, ${b.udur} өдөр${b.erdsel ? ', давтагдсан хэв маяг' : ''}`}
            onMouseMove={(e) => tipHaruulah(e, b.tsag, b.too, b.udur)}
            onClick={(e) => tipHaruulah(e, b.tsag, b.too, b.udur)}
          >
            {b.erdsel && <span className="shosh">{b.too}</span>}
            {b.too > 0 && <div className="bagana" style={{ height: `${b.undur}%` }} />}
          </div>
        ))}
      </div>
      <div className="tenhleg">
        {Array.from({ length: 24 }, (_, t) => <span key={t}>{t % 3 === 0 ? hh(t) : ''}</span>)}
      </div>
    </div>
  );
}

function Torloor({ toim }: { toim: Toim | null }) {
  if (!toim) return null;
  if (!toim.torlooor.length) return <p className="hooson-medee">Илрэл бүртгэгдээгүй байна.</p>;
  const deed = Math.max(1, ...toim.torlooor.map((r) => r.too));
  return (
    <div>
      {toim.torlooor.map((r) => (
        <div className="mur" key={r.torol}>
          <span className="mur-ner">{TOROL_NER[r.torol as keyof typeof TOROL_NER] ?? r.torol}</span>
          <div className="zurvas"><div className="duurgelt" style={{ width: `${(r.too / deed) * 100}%` }} /></div>
          <span className="mur-too">{r.too}</span>
        </div>
      ))}
    </div>
  );
}
