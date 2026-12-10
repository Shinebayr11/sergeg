/**
 * Офлайн синкийн дараалал (Ш-10).
 *
 *  1. Жолооч сервер дээр бүртгэгдээгүй бол POST /api/jolooch.
 *  2. Илгээгээгүй аялал, үйл явдлыг цуглуулж ≤ 500 үйл явдалтай хүсэлтэд хуваана.
 *  3. POST /api/sync:
 *       200 → илгээсэн гэж тэмдэглэнэ
 *       404 "ийм жолооч бүртгэлгүй" → бүртгээд ГАНЦ удаа дахин оролдоно
 *       400 → алдааг аялалд хадгалж алгасна (дахин дахин илгээж гацахгүй)
 *       сүлжээ/5xx → зогсоно, дараагийн синкээр үргэлжилнэ
 *  4. Нэгэн зэрэг хоёр синк явахгүй (түгжээ).
 *
 * Давхар илгээх нь аюулгүй — сервер ON CONFLICT DO NOTHING (Ш-2).
 */
import type { JoloochBurtgel } from '../api/turul';
import { huselteerHuvaah, type IlgeehHuselt } from './huvaah';
import {
  aldaaTemdeglekh, aldaaTseverlekh, ilgeeegdeeguiAvah, ilgeesenTemdeglekh,
  joloochAvah, joloochShinechleh,
} from './sanah';
import type { JoloochMur } from './turul';

export type IlgeehTuluv =
  | 'duussan'          // бүгд илгээгдсэн (эсвэл илгээх зүйл байхгүй)
  | 'jolooch_alga'     // энэ төхөөрөмжид жолооч бүртгэгдээгүй
  | 'yawj_baina'       // өөр синк явж байна (түгжээ)
  | 'tur_aldaa'        // сүлжээ/сервер түр алдаа — дараа дахин оролдоно
  | 'aldaatai';        // сервер 400 өгсөн — өгөгдлийг шалгах хэрэгтэй

export interface IlgeehUr {
  tuluv: IlgeehTuluv;
  ilgeesenYadargaa: number;
  ilgeesenAylal: number;
  huseltToo: number;
  aldaa?: string;
}

export interface IlgeehSongolt {
  /** Тест болон Node-д солино. Анхдагч: глобал fetch */
  fetch?: typeof fetch;
  /** Жишээ нь 'http://localhost:8787' — хөтөч дээр хоосон (ижил origin) */
  baseUrl?: string;
  deedj?: number;
  /** Гар товч: сервер 400 өгсөн аяллуудыг ч дахин оролдоно */
  daahinOroldoh?: boolean;
}

// ── Түгжээ ─────────────────────────────────────────────────────────────

let yawj = false;
const tuluvSonsogchid = new Set<(yawj: boolean) => void>();

/** Синк явж байгаа эсэх өөрчлөгдөхөд дуудагдана (UI-д). */
export function ilgeehYawjSonsoh(cb: (yawj: boolean) => void): () => void {
  tuluvSonsogchid.add(cb);
  return () => { tuluvSonsogchid.delete(cb); };
}

export function ilgeehYawjBai(): boolean {
  return yawj;
}

function yawjTavih(v: boolean): void {
  yawj = v;
  for (const cb of tuluvSonsogchid) cb(v);
}

// ── HTTP ───────────────────────────────────────────────────────────────

interface HttpHariu {
  status: number;
  /** JSON-оос уншсан { aldaa } — мессеж (string) эсвэл жагсаалт */
  aldaa?: string;
}

async function aldaaUnshih(r: Response): Promise<string | undefined> {
  try {
    const b = await r.json() as { aldaa?: unknown };
    if (Array.isArray(b.aldaa)) return b.aldaa.map(String).join('; ');
    if (typeof b.aldaa === 'string') return b.aldaa;
  } catch { /* JSON биш хариу */ }
  return undefined;
}

class SuljeeAldaa extends Error {}

/** Синкийг дундаас нь зогсоож, энэ үр дүнгээр буцаахад. */
class ShuudDuusah extends Error {
  constructor(readonly ur: IlgeehUr) {
    super('синк зогслоо');
  }
}

async function postJson(
  f: typeof fetch, url: string, body: unknown,
): Promise<HttpHariu> {
  let r: Response;
  try {
    r = await f(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(30000) : undefined,
    });
  } catch (e) {
    throw new SuljeeAldaa(e instanceof Error ? e.message : String(e));
  }
  return { status: r.status, aldaa: r.ok ? undefined : await aldaaUnshih(r) };
}

/** Жолоочийг сервер дээр бүртгэнэ. Давхар бүртгэл аюулгүй (ON CONFLICT DO NOTHING). */
async function burtgeh(f: typeof fetch, base: string, j: JoloochMur): Promise<HttpHariu> {
  const b: JoloochBurtgel = { id: j.id, ner: j.ner };
  if (j.utas) b.utas = j.utas;
  if (j.baiguullaga) b.baiguullaga = j.baiguullaga;
  const h = await postJson(f, `${base}/api/jolooch`, b);
  if (h.status === 200 || h.status === 201) {
    await joloochShinechleh(j.id, { burtgegdsen: true, aldaa: undefined });
  } else if (h.status === 400) {
    await joloochShinechleh(j.id, { aldaa: h.aldaa ?? 'бүртгэл буруу' });
  }
  return h;
}

/** Жолоочийг бүртгэх оролдлого (синкээс гадуур, бүртгэлийн дараа шууд). */
export async function joloochBurtgeh(
  songolt: Pick<IlgeehSongolt, 'fetch' | 'baseUrl'> = {},
): Promise<boolean> {
  const j = await joloochAvah();
  if (!j) return false;
  if (j.burtgegdsen) return true;
  try {
    const h = await burtgeh(songolt.fetch ?? fetch, songolt.baseUrl ?? '', j);
    return h.status === 200 || h.status === 201;
  } catch {
    return false; // офлайн — синкийн өмнө дахин оролдоно
  }
}

function joloochOldsonguiEsekh(h: HttpHariu): boolean {
  return h.status === 404 && (h.aldaa ?? '').includes('жолооч');
}

// ── Гол функц ──────────────────────────────────────────────────────────

export async function ilgeeh(songolt: IlgeehSongolt = {}): Promise<IlgeehUr> {
  if (yawj) {
    return { tuluv: 'yawj_baina', ilgeesenYadargaa: 0, ilgeesenAylal: 0, huseltToo: 0 };
  }
  yawjTavih(true);
  try {
    return await ilgeehDotor(songolt);
  } finally {
    yawjTavih(false);
  }
}

async function ilgeehDotor(songolt: IlgeehSongolt): Promise<IlgeehUr> {
  const f = songolt.fetch ?? fetch;
  const base = songolt.baseUrl ?? '';
  const ur: IlgeehUr = { tuluv: 'duussan', ilgeesenYadargaa: 0, ilgeesenAylal: 0, huseltToo: 0 };

  const j = await joloochAvah();
  if (!j) return { ...ur, tuluv: 'jolooch_alga' };

  if (songolt.daahinOroldoh) await aldaaTseverlekh();

  try {
    if (!j.burtgegdsen) {
      const h = await burtgeh(f, base, j);
      if (h.status === 400) return { ...ur, tuluv: 'aldaatai', aldaa: h.aldaa };
      if (h.status !== 200 && h.status !== 201) {
        return { ...ur, tuluv: 'tur_aldaa', aldaa: `бүртгэл: HTTP ${h.status}` };
      }
    }

    const gedeg = await ilgeeegdeeguiAvah(true);
    const huseltuud = huselteerHuvaah(j.id, gedeg, songolt.deedj);
    const algasah = new Set<string>(); // энэ синкийн явцад 400 авсан аяллууд
    const ilgeesenAylal = new Set<string>(); // илгээсэн аяллууд (хуваагдсан аяллыг нэг тоолно)

    /**
     * Нэг хүсэлтийг явуулна. 404 "ийм жолооч бүртгэлгүй" → бүртгээд ГАНЦ удаа
     * дахин оролдоно. Бүртгэл бүтэлгүйтвэл `ShuudDuusah` шидэж синкийг зогсооно.
     */
    const yavuulah = async (ach: IlgeehHuselt): Promise<HttpHariu> => {
      let hariu = await postJson(f, `${base}/api/sync`, ach.achaa);
      if (joloochOldsonguiEsekh(hariu)) {
        await joloochShinechleh(j.id, { burtgegdsen: false });
        const b = await burtgeh(f, base, j);
        if (b.status === 400) throw new ShuudDuusah({ ...ur, tuluv: 'aldaatai', aldaa: b.aldaa });
        if (b.status !== 200 && b.status !== 201) {
          throw new ShuudDuusah({ ...ur, tuluv: 'tur_aldaa', aldaa: `бүртгэл: HTTP ${b.status}` });
        }
        hariu = await postJson(f, `${base}/api/sync`, ach.achaa);
      }
      return hariu;
    };

    const amjilttai = async (ach: IlgeehHuselt): Promise<void> => {
      await ilgeesenTemdeglekh(ach.yadargaaIds, ach.aylal);
      ur.ilgeesenYadargaa += ach.yadargaaIds.length;
      for (const a of ach.aylal) ilgeesenAylal.add(a.id);
      ur.ilgeesenAylal = ilgeesenAylal.size;
      ur.huseltToo++;
      await joloochShinechleh(j.id, { suuld_ilgeesen: Date.now() });
    };

    const buruu = async (ach: IlgeehHuselt, msg: string): Promise<void> => {
      const ids = ach.aylal.map((a) => a.id);
      await aldaaTemdeglekh(ids, msg);
      for (const id of ids) algasah.add(id);
      ur.tuluv = 'aldaatai';
      ur.aldaa = msg;
    };

    /** Хариуг боловсруулна. Зогсоох түр алдаа гарвал ShuudDuusah шидэнэ. */
    const boloruulah = async (ach: IlgeehHuselt, hariu: HttpHariu, saliah: boolean): Promise<void> => {
      if (hariu.status === 200) {
        await amjilttai(ach);
      } else if (hariu.status === 404) {
        // Бүртгээд дахин оролдсон ч жолооч олдохгүй — өгөгдлийн буруу биш, түр алдаа
        throw new ShuudDuusah({ ...ur, tuluv: 'tur_aldaa', aldaa: hariu.aldaa ?? 'HTTP 404' });
      } else if (hariu.status === 400 || hariu.status === 413) {
        const msg = hariu.aldaa ?? `HTTP ${hariu.status}`;
        if (saliah && ach.aylal.length > 1) {
          // Нэг хүсэлтэд хэд хэдэн аялал байсан — аль нь буруу гэдгийг олохын тулд
          // тус тусад нь илгээнэ. Ингэснээр нэг муу аялал бусдыг гацаахгүй.
          for (const tus of aylalaarSalgah(ach)) {
            await boloruulah(tus, await yavuulah(tus), false);
          }
        } else {
          // Дахин дахин илгээж гацахгүйн тулд тэмдэглээд алгасна
          await buruu(ach, msg);
        }
      } else {
        // 5xx, 429 ... — түр алдаа. Дараагийн синк үргэлжлүүлнэ.
        throw new ShuudDuusah({ ...ur, tuluv: 'tur_aldaa', aldaa: `HTTP ${hariu.status}` });
      }
    };

    for (const h of huseltuud) {
      // Өмнөх хүсэлт 400 авсан аяллын үлдсэн хэсгийг алгасна
      const ach = filterHuselt(h, algasah);
      if (ach.achaa.aylal.length === 0) continue;
      await boloruulah(ach, await yavuulah(ach), true);
    }
    return ur;
  } catch (e) {
    if (e instanceof ShuudDuusah) return e.ur;
    if (e instanceof SuljeeAldaa) {
      return { ...ur, tuluv: 'tur_aldaa', aldaa: e.message };
    }
    throw e;
  }
}

/** 400 авсан аяллын хэсгүүдийг хүсэлтээс хасна. */
function filterHuselt(h: IlgeehHuselt, algasah: Set<string>): IlgeehHuselt {
  if (algasah.size === 0) return h;
  const aylal = h.achaa.aylal.filter((a) => !algasah.has(a.id));
  const hasagdsan = new Set(
    h.achaa.aylal.filter((a) => algasah.has(a.id)).flatMap((a) => (a.yadargaa ?? []).map((y) => y.id)),
  );
  return {
    ...h,
    achaa: { ...h.achaa, aylal },
    yadargaaIds: h.yadargaaIds.filter((id) => !hasagdsan.has(id)),
    aylal: h.aylal.filter((a) => !algasah.has(a.id)),
    yadargaaToo: h.yadargaaToo - hasagdsan.size,
  };
}

/** Хүсэлтийг аялал тус бүрээр нь салгана (аль нь 400 өгснийг олоход). */
function aylalaarSalgah(h: IlgeehHuselt): IlgeehHuselt[] {
  return h.aylal.map((a) => {
    const mur = h.achaa.aylal.filter((x) => x.id === a.id);
    const ids = mur.flatMap((x) => (x.yadargaa ?? []).map((y) => y.id));
    return {
      achaa: { jolooch_id: h.achaa.jolooch_id, aylal: mur },
      yadargaaIds: ids,
      aylal: [a],
      yadargaaToo: ids.length,
    };
  });
}
