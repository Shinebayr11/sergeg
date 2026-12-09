/**
 * IndexedDB — төхөөрөмж дээрх хадгалалт (Ш-2, Ш-10).
 *
 * Аялал, үйл явдал бүр үүссэн даруйдаа энд бичигдэнэ — утас унтарч,
 * апп хаагдсан ч алдагдахгүй. Сүлжээ орвол ilgeeh.ts серверт илгээнэ.
 *
 * Анхаар: IndexedDB-д boolean түлхүүр болохгүй тул `ilgeesen`-ээр индекс
 * хийхгүй, `getAll` хийгээд шүүнэ. Нэг төхөөрөмжийн өгөгдөл цөөхөн (мянга).
 */
import { openDB, deleteDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { AylalMur, JoloochMur, YadargaaMur } from './turul';

interface SergegDB extends DBSchema {
  jolooch: { key: string; value: JoloochMur };
  aylal: { key: string; value: AylalMur; indexes: { ehelsen: number } };
  yadargaa: { key: string; value: YadargaaMur; indexes: { aylal_id: string } };
}

const DB_NER = 'sergeg';

let dbSoyol: Promise<IDBPDatabase<SergegDB>> | null = null;

function db(): Promise<IDBPDatabase<SergegDB>> {
  dbSoyol ??= openDB<SergegDB>(DB_NER, 1, {
    upgrade(d) {
      d.createObjectStore('jolooch', { keyPath: 'id' });
      const a = d.createObjectStore('aylal', { keyPath: 'id' });
      a.createIndex('ehelsen', 'ehelsen');
      const y = d.createObjectStore('yadargaa', { keyPath: 'id' });
      y.createIndex('aylal_id', 'aylal_id');
    },
  });
  return dbSoyol;
}

// ── Өөрчлөлтийн мэдэгдэл (UI шинэчлэхэд) ────────────────────────────────

const sonsogchid = new Set<() => void>();

/** Хадгалалт өөрчлөгдөх бүрд дуудагдана. Буцаах функц нь бүртгэлийг цуцална. */
export function sanahSonsoh(cb: () => void): () => void {
  sonsogchid.add(cb);
  return () => { sonsogchid.delete(cb); };
}

function medeeleh(): void {
  for (const cb of sonsogchid) cb();
}

/** Тест болон "бүх өгөгдлийг устгах" үед. */
export async function sanahTseverlekh(): Promise<void> {
  if (dbSoyol) {
    (await dbSoyol).close();
    dbSoyol = null;
  }
  await deleteDB(DB_NER);
  medeeleh();
}

// ── Жолооч ─────────────────────────────────────────────────────────────

/** Энэ төхөөрөмжийн жолооч (нэг мөр). */
export async function joloochAvah(): Promise<JoloochMur | undefined> {
  return (await (await db()).getAll('jolooch'))[0];
}

export async function joloochHadgalah(j: JoloochMur): Promise<void> {
  await (await db()).put('jolooch', j);
  medeeleh();
}

export async function joloochShinechleh(id: string, patch: Partial<JoloochMur>): Promise<void> {
  const d = await db();
  const j = await d.get('jolooch', id);
  if (!j) return;
  await d.put('jolooch', { ...j, ...patch });
  medeeleh();
}

// ── Аялал ──────────────────────────────────────────────────────────────

export async function aylalNemeh(a: Omit<AylalMur, 'ilgeesen' | 'oorchlogdson'>): Promise<AylalMur> {
  const mur: AylalMur = { ...a, ilgeesen: false, oorchlogdson: Date.now() };
  await (await db()).put('aylal', mur);
  medeeleh();
  return mur;
}

export async function aylalAvah(id: string): Promise<AylalMur | undefined> {
  return (await db()).get('aylal', id);
}

/**
 * Аяллыг өөрчилнө. `oorchlogdson` нь заавал өсдөг — илгээж байх үед
 * өөрчлөгдсөн бол тэр аяллыг "илгээсэн" гэж тэмдэглэхгүй.
 */
export async function aylalShinechleh(id: string, patch: Partial<AylalMur>): Promise<void> {
  const d = await db();
  const tx = d.transaction('aylal', 'readwrite');
  const a = await tx.store.get(id);
  if (a) {
    await tx.store.put({
      ...a,
      ...patch,
      ilgeesen: false,
      oorchlogdson: Math.max(a.oorchlogdson + 1, Date.now()),
    });
  }
  await tx.done;
  medeeleh();
}

/** Шинэ эхнээсээ эрэмбэлсэн бүх аялал. */
export async function aylalJagsaalt(): Promise<AylalMur[]> {
  const bugd = await (await db()).getAll('aylal');
  return bugd.sort((a, b) => b.ehelsen - a.ehelsen);
}

// ── Үйл явдал ──────────────────────────────────────────────────────────

export async function yadargaaNemeh(y: Omit<YadargaaMur, 'ilgeesen'>): Promise<void> {
  await (await db()).put('yadargaa', { ...y, ilgeesen: false });
  medeeleh();
}

export async function yadargaaAylalaar(aylalId: string): Promise<YadargaaMur[]> {
  const bugd = await (await db()).getAllFromIndex('yadargaa', 'aylal_id', aylalId);
  return bugd.sort((a, b) => a.tsag - b.tsag);
}

// ── Синкийн туслах ─────────────────────────────────────────────────────

export interface IlgeehGedeg {
  aylal: AylalMur;
  yadargaa: YadargaaMur[];
}

/**
 * Илгээх шаардлагатай аяллууд: өөрөө шинэчлэгдсэн, эсвэл илгээгээгүй
 * үйл явдалтай. Үйл явдал нь зөвхөн илгээгээгүйнхээ.
 * `aldaaAlgasah` үед сервер 400 өгсөн аяллуудыг алгасна.
 */
export async function ilgeeegdeeguiAvah(aldaaAlgasah: boolean): Promise<IlgeehGedeg[]> {
  const d = await db();
  const [aylalBugd, yadargaaBugd] = await Promise.all([d.getAll('aylal'), d.getAll('yadargaa')]);

  const ilgeeegdeegui = new Map<string, YadargaaMur[]>();
  for (const y of yadargaaBugd) {
    if (y.ilgeesen) continue;
    const l = ilgeeegdeegui.get(y.aylal_id) ?? [];
    l.push(y);
    ilgeeegdeegui.set(y.aylal_id, l);
  }

  const ur: IlgeehGedeg[] = [];
  for (const a of aylalBugd.sort((x, y) => x.ehelsen - y.ehelsen)) {
    if (aldaaAlgasah && a.aldaa) continue;
    const ys = (ilgeeegdeegui.get(a.id) ?? []).sort((x, y) => x.tsag - y.tsag);
    if (!a.ilgeesen || ys.length > 0) ur.push({ aylal: a, yadargaa: ys });
  }
  return ur;
}

/**
 * Амжилттай илгээсэн үйл явдлуудыг тэмдэглэнэ. Аяллыг зөвхөн илгээх
 * үеийнхээс өөрчлөгдөөгүй бол (oorchlogdson ижил) "илгээсэн" болгоно.
 */
export async function ilgeesenTemdeglekh(
  yadargaaIds: string[],
  aylalTemdeg: { id: string; oorchlogdson: number }[],
): Promise<void> {
  const d = await db();
  const tx = d.transaction(['yadargaa', 'aylal'], 'readwrite');
  for (const id of yadargaaIds) {
    const y = await tx.objectStore('yadargaa').get(id);
    if (y && !y.ilgeesen) await tx.objectStore('yadargaa').put({ ...y, ilgeesen: true });
  }
  for (const t of aylalTemdeg) {
    const a = await tx.objectStore('aylal').get(t.id);
    if (a && a.oorchlogdson === t.oorchlogdson) {
      const { aldaa: _aldaa, ...ugui } = a;
      await tx.objectStore('aylal').put({ ...ugui, ilgeesen: true });
    }
  }
  await tx.done;
  medeeleh();
}

/** Сервер 400 өгсөн аяллуудыг тэмдэглэнэ — автомат синк дахин дахин оролдохгүй. */
export async function aldaaTemdeglekh(aylalIds: string[], aldaa: string): Promise<void> {
  const d = await db();
  const tx = d.transaction('aylal', 'readwrite');
  for (const id of aylalIds) {
    const a = await tx.store.get(id);
    if (a) await tx.store.put({ ...a, aldaa });
  }
  await tx.done;
  medeeleh();
}

/** Гар товчоор "Одоо илгээх" дарахад алдааны тэмдгийг цэвэрлэж дахин оролдуулна. */
export async function aldaaTseverlekh(): Promise<void> {
  const d = await db();
  const tx = d.transaction('aylal', 'readwrite');
  for (const a of await tx.store.getAll()) {
    if (a.aldaa) {
      const { aldaa: _aldaa, ...ugui } = a;
      await tx.store.put({ ...ugui, ilgeesen: false });
    }
  }
  await tx.done;
  medeeleh();
}

export interface IlgeehTooluur {
  /** Илгээгээгүй үйл явдал */
  yadargaa: number;
  /** Илгээгээгүй (эсвэл өөрчлөгдсөн) аялал */
  aylal: number;
  /** Сервер 400 өгсөн тул гацсан аялал */
  aldaatai: number;
  aldaa?: string;
}

export async function ilgeehTooluurAvah(): Promise<IlgeehTooluur> {
  const d = await db();
  const [aylalBugd, yadargaaBugd] = await Promise.all([d.getAll('aylal'), d.getAll('yadargaa')]);
  const aldaatai = aylalBugd.filter((a) => a.aldaa);
  const aldaatai_id = new Set(aldaatai.map((a) => a.id));
  return {
    yadargaa: yadargaaBugd.filter((y) => !y.ilgeesen && !aldaatai_id.has(y.aylal_id)).length,
    aylal: aylalBugd.filter((a) => !a.ilgeesen && !a.aldaa).length,
    aldaatai: aldaatai.length,
    aldaa: aldaatai[0]?.aldaa,
  };
}

/**
 * Апп гэнэт хаагдсан (батарей дууссан, хөтөч цэвэрлэсэн) аяллуудыг
 * сүүлчийн "амьд" тэмдгээр нь хаана. Апп нээгдэх бүрд нэг удаа дуудна.
 * Буцаах утга: хаасан аяллын тоо.
 */
export async function duusaaguiAylalHaah(): Promise<number> {
  const d = await db();
  const tx = d.transaction('aylal', 'readwrite');
  let too = 0;
  for (const a of await tx.store.getAll()) {
    if (a.duussan !== undefined) continue;
    const duussan = Math.max(a.ehelsen, a.suuld_idevhtei ?? a.ehelsen);
    await tx.store.put({
      ...a, duussan, ilgeesen: false, oorchlogdson: Math.max(a.oorchlogdson + 1, Date.now()),
    });
    too++;
  }
  await tx.done;
  if (too > 0) medeeleh();
  return too;
}

export interface AylalTailan extends AylalMur {
  yadargaaToo: number;
  ilgeeeguiToo: number;
}

/** "Миний аяллууд" жагсаалтад: аялал бүрийн үйл явдлын тоотой. */
export async function aylalTailanAvah(): Promise<AylalTailan[]> {
  const d = await db();
  const [aylalBugd, yadargaaBugd] = await Promise.all([d.getAll('aylal'), d.getAll('yadargaa')]);
  const too = new Map<string, { niit: number; ilgeeegui: number }>();
  for (const y of yadargaaBugd) {
    const t = too.get(y.aylal_id) ?? { niit: 0, ilgeeegui: 0 };
    t.niit++;
    if (!y.ilgeesen) t.ilgeeegui++;
    too.set(y.aylal_id, t);
  }
  return aylalBugd
    .sort((a, b) => b.ehelsen - a.ehelsen)
    .map((a) => ({
      ...a,
      yadargaaToo: too.get(a.id)?.niit ?? 0,
      ilgeeeguiToo: too.get(a.id)?.ilgeeegui ?? 0,
    }));
}
