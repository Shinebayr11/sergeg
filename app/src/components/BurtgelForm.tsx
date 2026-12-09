import { useState, type FormEvent } from 'react';
import { uuid } from '../api/uuid';
import { joloochBurtgeh } from '../sync/ilgeeh';
import { joloochHadgalah } from '../sync/sanah';

/** Анхны бүртгэл: нэр (заавал), утас, байгууллага. ID-г төхөөрөмж үүсгэнэ (Ш-2). */
export function BurtgelForm() {
  const [ner, setNer] = useState('');
  const [utas, setUtas] = useState('');
  const [baiguullaga, setBaiguullaga] = useState('');
  const [aldaa, setAldaa] = useState<string | null>(null);
  const [yawj, setYawj] = useState(false);

  async function ilgeeh(e: FormEvent) {
    e.preventDefault();
    if (ner.trim() === '') {
      setAldaa('Нэрээ бичнэ үү');
      return;
    }
    setYawj(true);
    setAldaa(null);
    try {
      // Эхлээд локалд хадгална — сүлжээгүй байсан ч бүртгэл алдагдахгүй
      await joloochHadgalah({
        id: uuid(),
        ner: ner.trim(),
        ...(utas.trim() ? { utas: utas.trim() } : {}),
        ...(baiguullaga.trim() ? { baiguullaga: baiguullaga.trim() } : {}),
        uusgesen: Date.now(),
        burtgegdsen: false,
      });
      // Сүлжээ байвал шууд серверт; үгүй бол синкийн өмнө бүртгэгдэнэ
      await joloochBurtgeh();
    } catch (x) {
      setAldaa(`Хадгалж чадсангүй: ${x instanceof Error ? x.message : String(x)}`);
    } finally {
      setYawj(false);
    }
  }

  return (
    <section className="card">
      <h2>Бүртгүүлэх</h2>
      <p className="hint">Нэг удаа бөглөнө. Сүлжээгүй бол утсан дээр хадгалагдаад, сүлжээ ормогц серверт бүртгэгдэнэ.</p>
      <form onSubmit={(e) => void ilgeeh(e)}>
        <label className="talbar">Нэр (заавал)
          <input type="text" value={ner} onChange={(e) => setNer(e.target.value)}
            autoComplete="name" required />
        </label>
        <label className="talbar">Утас
          <input type="tel" value={utas} onChange={(e) => setUtas(e.target.value)}
            autoComplete="tel" inputMode="tel" />
        </label>
        <label className="talbar">Байгууллага
          <input type="text" value={baiguullaga} onChange={(e) => setBaiguullaga(e.target.value)}
            autoComplete="organization" />
        </label>
        {aldaa && <p className="sereemj-aldaa" role="alert">{aldaa}</p>}
        <button className="tom" type="submit" disabled={yawj}>Бүртгүүлэх</button>
      </form>
    </section>
  );
}
