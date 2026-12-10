import { HESEG_DEEDJ, HESEG_NER, ONOO_ANHAARAL, ONOO_DOHIO, type HesegTurul } from '../engine/tohirgoo';
import type { Hesguud } from '../engine/hemjilt';

/** Ядаргааны оноог 4 хэсгээр задалж харуулна (Ш-6). «Магадлал %» гэж бичихгүй. */
export function Onoo({ onoo, hesguud }: { onoo: number; hesguud: Hesguud }) {
  const angi = onoo >= ONOO_DOHIO ? 'anhaaral' : onoo >= ONOO_ANHAARAL ? 'sanuulga' : 'zugeer';
  const tail = onoo >= ONOO_DOHIO ? 'дохио өгч байна' : onoo >= ONOO_ANHAARAL ? 'анхаарал' : 'хэвийн';

  return (
    <div className="onoo-toim">
      <div className="onoo-tom">
        <div className="tile-ner">Ядаргааны оноо (0–100)</div>
        <div className={`tile-utga ${angi}`} aria-live="polite">{onoo}</div>
        <div className="tile-tail">{tail}</div>
      </div>
      <div className="onoo-zadargaa" aria-label="Оноо яагаад ийм байгаа вэ">
        {(Object.keys(HESEG_DEEDJ) as HesegTurul[]).map((tur) => (
          <div className="mur" key={tur}>
            <span className="mur-ner">{HESEG_NER[tur]}</span>
            <div className="zurvas">
              <div className="duurgelt" style={{ width: `${(hesguud[tur] / HESEG_DEEDJ[tur]) * 100}%` }} />
            </div>
            <span className="mur-too">{Math.round(hesguud[tur])}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
