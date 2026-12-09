import { ognooTsag, urgeljHaruulah } from '../api/format';
import type { AylalTailan } from '../sync/sanah';

function tuluv(a: AylalTailan): { bichig: string; angi: 'ok' | 'huleej' | 'aldaa' } {
  if (a.aldaa) return { bichig: 'алдаатай', angi: 'aldaa' };
  if (a.ilgeesen && a.ilgeeeguiToo === 0) return { bichig: 'илгээсэн', angi: 'ok' };
  return { bichig: 'илгээгдээгүй', angi: 'huleej' };
}

/** Утсан дээр хадгалагдсан аяллууд (миний аяллууд). */
export function AylalJagsaalt({ aylal }: { aylal: AylalTailan[] }) {
  return (
    <section className="card">
      <h2>Миний аяллууд</h2>
      {aylal.length === 0 && <p className="hooson-medee">Аялал хараахан алга.</p>}
      {aylal.map((a) => {
        const t = tuluv(a);
        return (
          <div className="aylal-mur" key={a.id}>
            <div className="aylal-deed">
              <b>{ognooTsag(a.ehelsen)}</b>
              <span className={`tag ${t.angi}`}>{t.bichig}</span>
            </div>
            <div className="aylal-tail">
              {a.duussan !== undefined ? urgeljHaruulah(a.duussan - a.ehelsen) : 'явж байна'}
              {' · '}{a.yadargaaToo} үйл явдал
              {a.ilgeeeguiToo > 0 && ` (${a.ilgeeeguiToo} илгээгээгүй)`}
            </div>
            {a.aldaa && <div className="aylal-tail" style={{ color: 'var(--critical)' }}>{a.aldaa}</div>}
          </div>
        );
      })}
    </section>
  );
}
