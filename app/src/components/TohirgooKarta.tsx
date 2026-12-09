import { CHIMEE_DOOD_TOO } from '../engine/tohirgoo';
import type { HaritsuulaltDugnelt } from '../engine/hemjilt';
import type { Haragdah } from '../engine/ilruulegch';
import type { Dohio } from '../engine/dohio';
import type { HeregleegchTohirgoo } from '../hook/tohirgoo';

const f = (v: number | null, n: number) => (v === null ? '—' : v.toFixed(n));

function Dugnelt({ d }: { d: HaritsuulaltDugnelt }) {
  switch (d.turul) {
    case 'tohiruulaagui':
      return <>Эхлээд «Тохируулах» дарна уу — хоёр дохионы суурийг хэмжинэ.</>;
    case 'deej':
      return <>Дээж цуглуулж байна ({d.too}/{CHIMEE_DOOD_TOO}). Толгойгоо эргүүлж, доош дээш хазайлгаж үзээрэй.</>;
    case 'hemjigdeegui':
      return <>Хэлбэлзэл хэмжигдсэнгүй.</>;
    case 'blink':
      return <><b>eyeBlink</b> нь {d.dahin.toFixed(1)} дахин тогтвортой байна.</>;
    case 'ear':
      return <><b>EAR</b> нь {d.dahin.toFixed(1)} дахин тогтвортой байна.</>;
    case 'adil':
      return <>Хоёулаа ойролцоо — ялгаа мэдэгдэхүйц биш.</>;
  }
}

interface Props {
  h: Haragdah;
  gerel: number | null;
  yawj: boolean;
  tohirgoo: HeregleegchTohirgoo;
  oorchloh: (p: Partial<HeregleegchTohirgoo>) => void;
  dohio: Dohio;
  tohiruulah: () => void;
  bosgoTavih: (v: number) => void;
}

/** Тохиргоо ба туршилт — tanilt.html дахь бүх үзүүлэлт, дохионы харьцуулалт (Ш-8). */
export function TohirgooKarta({ h, gerel, yawj, tohirgoo, oorchloh, dohio, tohiruulah, bosgoTavih }: Props) {
  const gerelTail = gerel === null ? 'дүрсийн дундаж'
    : gerel < 15 ? 'хэт харанхуй' : gerel < 30 ? 'бүдэг' : 'хангалттай';

  return (
    <section className="card">
      <details className="tohirgoo-hesheg">
        <summary>Тохиргоо ба туршилт</summary>

        <div className="tiles">
          <div className="tile">
            <div className="tile-ner">Нүдний харьцаа (EAR)</div>
            <div className="tile-utga">{f(h.ear, 3)}</div>
            <div className="tile-tail">{h.earSuuri === null ? 'нээлттэй ≈ 0.30' : `таны суурь ≈ ${h.earSuuri.toFixed(3)}`}</div>
          </div>
          <div className="tile">
            <div className="tile-ner">Нүд (eyeBlink)</div>
            <div className="tile-utga">{f(h.blink, 3)}</div>
            <div className="tile-tail">{h.blinkSuuri === null ? 'анихад 1 рүү өснө' : `босго ${h.blinkBosgo.toFixed(2)}`}</div>
          </div>
          <div className="tile">
            <div className="tile-ner">PERCLOS</div>
            <div className="tile-utga">{h.perclos === null ? '—' : `${Math.round(h.perclos)}%`}</div>
            <div className="tile-tail">сүүлийн 60 сек анилттай</div>
          </div>
          <div className="tile">
            <div className="tile-ner">Ам нээлт</div>
            <div className="tile-utga">{f(h.jaw, 2)}</div>
            <div className="tile-tail">эвшээлт &gt; 0.50</div>
          </div>
          <div className="tile">
            <div className="tile-ner">Толгойн хазайлт</div>
            <div className="tile-utga">{h.tolgoiHazailt === null ? '—' : `${Math.round(h.tolgoiHazailt)}°`}</div>
            <div className="tile-tail">{h.tolgoiSuuri === null ? 'тохируулаагүй' : `суурь ${Math.round(h.tolgoiSuuri)}°`}</div>
          </div>
          <div className="tile">
            <div className="tile-ner">Гэрэлтүүлэг</div>
            <div className={`tile-utga ${gerel !== null && gerel < 15 ? 'anhaaral' : ''}`}>
              {gerel === null ? '—' : `${Math.round(gerel)}%`}
            </div>
            <div className="tile-tail">{gerelTail}</div>
          </div>
          <div className="tile">
            <div className="tile-ner">Нүүр илрэлт</div>
            <div className={`tile-utga ${yawj ? (h.ilreltHuv >= 90 ? 'zugeer' : h.ilreltHuv < 50 ? 'anhaaral' : '') : ''}`}>
              {yawj ? `${h.ilreltHuv}%` : '—'}
            </div>
            <div className="tile-tail">сүүлийн 100 фрэйм</div>
          </div>
          <div className="tile">
            <div className="tile-ner">Хурд</div>
            <div className="tile-utga">{yawj ? h.fps : '—'}</div>
            <div className="tile-tail">фрэйм/сек</div>
          </div>
        </div>
        <p className="hint">Анивчилт: <b>{h.anivch}</b> · Илрэл: <b>{h.yavdalToo}</b></p>

        <h2>Дохионы харьцуулалт</h2>
        <p className="hint">Нүдний байдлыг хоёр өөр аргаар хэмжиж байна. EAR нь хоёр хэмжээст
          дүрснээс бодогддог тул камерын өнцөг, толгойн эргэлтээс хамаарна. eyeBlink-ыг загвар
          өөрөө толгойн байрлалыг тооцоод гаргадаг. Аль нь <b>нүд нээлттэй үед бага ганхаж</b> байгаа
          нь илүү найдвартай (Ш-8).</p>
        <div className="hars">
          <span className="hars-toloh">Дохио</span>
          <span className="hars-toloh hars-utga">Одоо</span>
          <span className="hars-toloh hars-utga">Хэлбэлзэл</span>

          <span className="hars-ner">EAR (гараар бодсон)</span>
          <span className="hars-utga">{f(h.hEar, 2)}</span>
          <span className="hars-utga">{f(h.hazEar, 3)}</span>

          <span className="hars-ner">eyeBlink (загвараас)</span>
          <span className="hars-utga">{f(h.hBlink, 2)}</span>
          <span className="hars-utga">{f(h.hazBlink, 3)}</span>
        </div>
        <p className="dugnelt"><Dugnelt d={h.dugnelt} /></p>
        <p className="hint" style={{ margin: '8px 0 20px' }}>Дээж: <b>{h.chimeeToo}</b> фрэйм.
          Хоёр утгыг 0–1 хуваарьт буулгасан: 0 = нүд бүрэн нээлттэй, 1 = босго.</p>

        <h2>Тохиргоо</h2>
        <p className="hint">Нүдээ нээлттэй, толгойгоо шулуун байлгаад «Тохируулах» дарвал таны
          хувийн суурийг 2 секундэд хэмжинэ. Аялал эхлэхэд автоматаар тохируулагдана.</p>

        <div className="tohirgoo">
          <label htmlFor="dohio-songolt">Илрүүлэлтийг жолоодох дохио</label>
          <select id="dohio-songolt" value={tohirgoo.dohioSongolt}
            onChange={(e) => oorchloh({ dohioSongolt: e.target.value === 'blink' ? 'blink' : 'ear' })}>
            <option value="ear">EAR</option>
            <option value="blink">eyeBlink</option>
          </select>
        </div>
        <div className="tohirgoo">
          <label htmlFor="bosgo">Анилтын босго (EAR)</label>
          <input type="range" id="bosgo" min={0.1} max={0.35} step={0.005}
            value={h.bosgo} disabled={!yawj}
            onChange={(e) => bosgoTavih(+e.target.value)} />
          <output>{h.bosgo.toFixed(3)}</output>
        </div>
        <div className="tohirgoo">
          <label htmlFor="urgelj">Илрэл гэж үзэх үргэлжлэл</label>
          <input type="range" id="urgelj" min={200} max={2000} step={50}
            value={tohirgoo.urgeljBosgo}
            onChange={(e) => oorchloh({ urgeljBosgo: +e.target.value })} />
          <output>{tohirgoo.urgeljBosgo}мс</output>
        </div>
        <button disabled={!yawj || h.tohiruulj} onClick={tohiruulah}>
          {h.tohiruulj ? 'Хэмжиж байна…' : 'Тохируулах'}
        </button>

        <div className="duu-mur">
          <button onClick={() => dohio.turshihAnhaaral()}>Зөөлөн дуу сонсох</button>
          <button onClick={() => dohio.turshihSerem()}>Хурц дохио сонсох</button>
          <label>
            <input type="checkbox" checked={tohirgoo.duugui}
              onChange={(e) => oorchloh({ duugui: e.target.checked })} /> Дуугүй (хадгалагдахгүй, аялал бүр дуутай эхэлнэ)
          </label>
        </div>
      </details>
    </section>
  );
}
