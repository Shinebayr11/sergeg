import { tsagHH } from '../api/format';
import type { IlgeehTuluvUtga } from '../hook/useIlgeeh';
import type { JoloochMur } from '../sync/turul';

/** Синкийн төлөв: онлайн/офлайн, илгээгээгүй тоо, сүүлд илгээсэн цаг, гар товч. */
export function IlgeehKarta({ s, jolooch }: { s: IlgeehTuluvUtga; jolooch: JoloochMur | undefined }) {
  const ur = s.suuldUr;
  const turAldaa = ur?.tuluv === 'tur_aldaa' ? ur.aldaa : undefined;

  return (
    <section className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>Серверт илгээлт</h2>
        <span className={`chip ${s.online ? 'online' : 'offline'}`}>
          <i />{s.online ? 'Онлайн' : 'Офлайн'}
        </span>
      </div>

      <div className="sync-mur">
        <span>Илгээгээгүй үйл явдал</span>
        <b>{s.tooluur.yadargaa}</b>
      </div>
      <div className="sync-mur">
        <span>Илгээгээгүй аялал</span>
        <b>{s.tooluur.aylal}</b>
      </div>
      <div className="sync-mur">
        <span>Сүүлд илгээсэн</span>
        <b>{jolooch?.suuld_ilgeesen ? tsagHH(jolooch.suuld_ilgeesen) : '—'}</b>
      </div>
      <div className="sync-mur">
        <span>Бүртгэл</span>
        <b>{!jolooch ? '—' : jolooch.burtgegdsen ? 'серверт бүртгэгдсэн' : 'хүлээгдэж байна'}</b>
      </div>

      {s.tooluur.aldaatai > 0 && (
        <p className="sereemj-aldaa" role="alert">
          Сервер {s.tooluur.aldaatai} аяллыг хүлээж аваагүй: {s.tooluur.aldaa ?? 'өгөгдөл буруу'}.
          Автоматаар дахин илгээхгүй — «Одоо илгээх» дарж дахин оролдож болно.
        </p>
      )}
      {jolooch?.aldaa && (
        <p className="sereemj-aldaa" role="alert">Бүртгэлийн алдаа: {jolooch.aldaa}</p>
      )}
      {turAldaa && s.tooluur.aldaatai === 0 && (
        <p className="sereemj-turaa">Түр алдаа ({turAldaa}). Дараа дахин оролдоно.</p>
      )}
      {!s.online && (
        <p className="hint" style={{ margin: '10px 0 0' }}>
          Офлайн — үйл явдал утсан дээр хадгалагдаж байна. Сүлжээ ормогц автоматаар илгээгдэнэ.
        </p>
      )}

      <button style={{ marginTop: 12, width: '100%' }} disabled={s.yawj || !jolooch}
        onClick={() => void s.odoo(true)}>
        {s.yawj ? 'Илгээж байна…' : 'Одоо илгээх'}
      </button>
    </section>
  );
}
