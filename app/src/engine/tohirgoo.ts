/**
 * Илрүүлэлтийн тогтмолууд. worker/public/tanilt.js-ээс авсан — утгыг
 * өөрчлөхгүй (хуучин туршилтын хуудастай үр дүн нь таарч байх ёстой).
 *
 * ОНООГ МАГАДЛАЛ ГЭЖ ОЙЛГОЖ БОЛОХГҮЙ (docs/shiidwer.md, Ш-6). Жин нь
 * судалгаанаас биш, эвристик.
 */

/** MediaPipe-ийн нүүрний цэгийн дугаар. EAR томьёоны 6 цэг нүд тус бүрд. */
export interface NudCeg {
  p1: number; p2: number; p3: number; p4: number; p5: number; p6: number;
}

export const ZUUN: NudCeg = { p1: 33, p2: 160, p3: 158, p4: 133, p5: 153, p6: 144 };
export const BARUUN: NudCeg = { p1: 362, p2: 385, p3: 387, p4: 263, p5: 373, p6: 380 };

export const ANIVCH_DEEDJ = 400;     // мс — үүнээс богино анилт бол зүгээр анивчсан
export const PERCLOS_TSONH = 60000;  // мс — PERCLOS бодох цонх
export const EVSHEE_TSONH = 300000;  // мс — эвшээлт тоолох цонх (5 мин)
export const YAVDAL_TSONH = 120000;  // мс — урт анилт, толгой унал тоолох цонх
export const EVSHEE_BOSGO = 0.5;     // jawOpen blendshape
export const EVSHEE_URGELJ = 900;    // мс — энэ хугацаанд ам нээлттэй бол эвшээлт
export const TOLGOI_BOSGO = 12;      // градус — суурийн байрлалаас хазайлт
export const TOLGOI_URGELJ = 800;    // мс

export const BLINK_BOSGO_DOOD = 0.4;  // eyeBlink blendshape-ийн доод босго
export const CHIMEE_TSONH = 10000;    // мс — хэлбэлзэл хэмжих цонх
export const CHIMEE_DOOD_TOO = 30;    // үүнээс цөөн дээжтэй бол дүгнэхгүй

export const ONOO_ANHAARAL = 35;
export const ONOO_DOHIO = 65;

/** Нүүр алдагдсан гэж үзэх хугацаа (мс). */
export const NUUR_ALDAGDAH = 2000;
/** Тохируулгын хугацаа (мс). */
export const TOHIRUULGA_URGELJ = 2000;
/** Босго = нээлттэй нүдний суурийн энэ хувь. */
export const BOSGO_HUV = 0.72;
/** Зөөлөн анхааруулгыг хамгийн ихдээ энэ давтамжаар (мс) дуугаргана. */
export const ANHAARUULGA_HOROO = 20000;

/** Оноог бүрдүүлэх дөрвөн хэсгийн дээд оноо. Нийлбэр нь 100. */
export const HESEG_DEEDJ = { perclos: 40, urtAnilt: 30, evshee: 15, tolgoi: 15 } as const;

export type HesegTurul = keyof typeof HESEG_DEEDJ;

export const HESEG_NER: Record<HesegTurul, string> = {
  perclos: 'Нүд анилттай хугацаа (PERCLOS)',
  urtAnilt: 'Урт анилт',
  evshee: 'Эвшээлт',
  tolgoi: 'Толгой унал',
};

/** Дуу, нүдний дохионы сонголт. */
export type DohioSongolt = 'ear' | 'blink';

/** Серверийн `torol` талбарын утгууд (worker/src/index.ts). */
export type YadargaaTorol = 'nud_aniult' | 'evsheeh' | 'tolgoi_unah' | 'nuur_aldagdsan';

export const TOROL_NER: Record<YadargaaTorol, string> = {
  nud_aniult: 'Нүд анилт',
  evsheeh: 'Эвшээх',
  tolgoi_unah: 'Толгой унах',
  nuur_aldagdsan: 'Нүүр алдагдсан',
};

/**
 * Ш-9: үйл явдлын суурь зэрэг (zereg). Оноо 65+ үед 1 шатаар өсгөнө.
 * Урт анилт нь бичил нойрны шууд шинж тул хамгийн өндөр.
 */
export const SUURI_ZEREG: Record<YadargaaTorol, number> = {
  nud_aniult: 3,
  evsheeh: 1,
  tolgoi_unah: 2,
  nuur_aldagdsan: 1,
};
