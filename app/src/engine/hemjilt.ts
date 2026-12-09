/**
 * Цэвэр тооцоолол — DOM, MediaPipe, цагийн хуурмаг хамааралгүй.
 * worker/public/tanilt.js-ийн функцүүдийг үнэнчээр шилжүүлсэн.
 */
import {
  EVSHEE_TSONH, HESEG_DEEDJ, PERCLOS_TSONH, YAVDAL_TSONH,
  type NudCeg, type HesegTurul,
} from './tohirgoo';

/** Нүүрний нэг цэг (0..1 хэмжээст, дүрсийн харьцаагаар). */
export interface Ceg {
  x: number;
  y: number;
}

/** PERCLOS-д: тухайн фрэйм дээр нүд анилттай байсан эсэх. */
export interface AniltMur {
  t: number;
  anisan: boolean;
}

export type Hesguud = Record<HesegTurul, number>;

/** EAR — нүдний босоо/хэвтээ харьцаа. Нүд анихад тэг рүү унана. */
export function ear(lm: ReadonlyArray<Ceg>, e: NudCeg, W: number, H: number): number {
  const P = (i: number): [number, number] => [lm[i].x * W, lm[i].y * H];
  const d = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return (d(P(e.p2), P(e.p6)) + d(P(e.p3), P(e.p5))) / (2 * d(P(e.p1), P(e.p4)));
}

/**
 * Дохиог 0..1 хуваарьт буулгана: 0 = нүд бүрэн нээлттэй (суурь),
 * 1 = босгонд хүрсэн.
 *
 * EAR буурч, blendshape өсдөг — тэмдэг нь эсрэг. Гэхдээ хоёр зөрүүг
 * хуваах тул томьёо хоёуланд нь адилхан ажиллана (Ш-8).
 */
export function hevsheelt(utga: number, suuri: number | null, bosgoUtga: number): number | null {
  if (suuri === null || bosgoUtga === suuri) return null;
  return (utga - suuri) / (bosgoUtga - suuri);
}

/** Стандарт хазайлт — хэлбэлзлийн хэмжүүр. Бага нь тогтвортой. */
export function hazailt(too: ReadonlyArray<number>): number | null {
  if (too.length < 2) return null;
  const dund = too.reduce((a, b) => a + b, 0) / too.length;
  const zuruu = too.reduce((a, b) => a + (b - dund) ** 2, 0) / (too.length - 1);
  return Math.sqrt(zuruu);
}

/** Дунджийн оронд медиан — тохируулгад хэт утгад тэсвэртэй. */
export function dundaj(arr: ReadonlyArray<number>): number {
  const emh = arr.slice().sort((a, b) => a - b);
  return emh[Math.floor(emh.length / 2)];
}

/**
 * Толгойн өнцөг хувиргалтын матрицаас. Багана эрэмбэтэй 4x4.
 *
 * Тэмдгийн чиглэлийг шалгах: толгойгоо доошлуулахад дэлгэц дээрх
 * «хазайлт» эерэг болох ёстой. Эсрэгээр байвал доорх тэмдгийг сольно.
 */
export function tolgoiOntsog(matrix: ArrayLike<number>): number {
  return Math.atan2(matrix[6], matrix[10]) * 180 / Math.PI;
}

/**
 * Цагийн цонхноос хэтэрсэн хуучин цагийг хасаад үлдсэн тоог буцаана.
 * Массивыг ШУУД өөрчилнө (tanilt.js-тэй адил).
 */
export function tsonhSuuri(arr: number[], tsonh: number, odoo: number): number {
  while (arr.length && odoo - arr[0] > tsonh) arr.shift();
  return arr.length;
}

/** Сүүлийн 60 секундэд нүд хэдэн хувь хугацаанд анилттай байсан бэ. */
export function perclos(aniltTuuh: AniltMur[], odoo: number): number | null {
  while (aniltTuuh.length && odoo - aniltTuuh[0].t > PERCLOS_TSONH) aniltTuuh.shift();
  if (aniltTuuh.length < 10) return null;
  const anisan = aniltTuuh.reduce((a, r) => a + (r.anisan ? 1 : 0), 0);
  return 100 * anisan / aniltTuuh.length;
}

/**
 * Ядаргааны оноо 0..100. Дөрвөн шинжийг жиндэж нэмнэ.
 * Жин нь судалгаанаас биш, эвристик — тохируулах шаардлагатай.
 */
export function onooBodoh(
  odoo: number,
  pc: number | null,
  urtAniltuud: number[],
  evsheeltuud: number[],
  tolgoiUnaltuud: number[],
): { onoo: number; hesguud: Hesguud } {
  const hesguud: Hesguud = {
    perclos: pc === null ? 0 : Math.max(0, Math.min(1, (pc - 8) / 22)) * HESEG_DEEDJ.perclos,
    urtAnilt: Math.min(tsonhSuuri(urtAniltuud, YAVDAL_TSONH, odoo), 3) / 3 * HESEG_DEEDJ.urtAnilt,
    evshee: Math.min(tsonhSuuri(evsheeltuud, EVSHEE_TSONH, odoo), 3) / 3 * HESEG_DEEDJ.evshee,
    tolgoi: Math.min(tsonhSuuri(tolgoiUnaltuud, YAVDAL_TSONH, odoo), 3) / 3 * HESEG_DEEDJ.tolgoi,
  };
  const niit = Object.values(hesguud).reduce((a, b) => a + b, 0);
  return { onoo: Math.round(niit), hesguud };
}

/** Дүрсийн гэрэлтүүлэг 0..100 — RGBA пикселүүдийн тод байдлын дундаж. */
export function gerelOnoo(data: ArrayLike<number>): number {
  let niit = 0;
  for (let i = 0; i < data.length; i += 4) {
    niit += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  }
  return (niit / (data.length / 4)) / 2.55;
}

/** Хоёр дохионы хэлбэлзлийн харьцуулалтын дүгнэлт (Ш-8). */
export type HaritsuulaltDugnelt =
  | { turul: 'tohiruulaagui' }
  | { turul: 'deej'; too: number }
  | { turul: 'hemjigdeegui' }
  | { turul: 'blink'; dahin: number }
  | { turul: 'ear'; dahin: number }
  | { turul: 'adil' };

export function haritsuulaltDugnelt(
  hazEar: number | null,
  hazBlink: number | null,
  tohiruulsan: boolean,
  deejToo: number,
  doodToo: number,
): HaritsuulaltDugnelt {
  if (!tohiruulsan) return { turul: 'tohiruulaagui' };
  if (deejToo < doodToo) return { turul: 'deej', too: deejToo };
  if (!hazEar || !hazBlink) return { turul: 'hemjigdeegui' };
  const hars = hazEar / hazBlink;
  if (hars > 1.3) return { turul: 'blink', dahin: hars };
  if (hars < 0.77) return { turul: 'ear', dahin: 1 / hars };
  return { turul: 'adil' };
}
