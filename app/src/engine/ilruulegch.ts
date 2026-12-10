/**
 * Ядаргаа илрүүлэгч — frame бүрийн төлөв, үйл явдал, дуут дохио.
 *
 * worker/public/tanilt.js-ийн `frame()`-ийг DOM-гүйгээр үнэнчээр шилжүүлсэн.
 * Цаг (`odoo`, performance.now()-тай адил мс), нүүрний цэг, blendshape,
 * матриц гаднаас орж ирнэ; дохио, үйл явдлын callback гадагш гарна.
 * Ингэснээр камер, MediaPipe, дуу хэрэггүйгээр тест хийж болно.
 */
import {
  ANIVCH_DEEDJ, ANHAARUULGA_HOROO, BARUUN, BLINK_BOSGO_DOOD, BOSGO_HUV,
  CHIMEE_DOOD_TOO, CHIMEE_TSONH, EVSHEE_BOSGO, EVSHEE_URGELJ, NUUR_ALDAGDAH,
  ONOO_ANHAARAL, ONOO_DOHIO, SUURI_ZEREG, TOHIRUULGA_URGELJ, TOLGOI_BOSGO,
  TOLGOI_URGELJ, ZUUN,
  type DohioSongolt, type YadargaaTorol,
} from './tohirgoo';
import {
  dundaj, ear, haritsuulaltDugnelt, hazailt, hevsheelt, onooBodoh, perclos,
  tolgoiOntsog,
  type AniltMur, type Ceg, type Hesguud, type HaritsuulaltDugnelt,
} from './hemjilt';
import type { DohioHolbolt } from './dohio';

/** MediaPipe-ийн blendshape ангилал. */
export interface BlendshapeAngilal {
  categoryName: string;
  score: number;
}

export interface FrameOrolt {
  /** performance.now()-тай адил, мс */
  odoo: number;
  /** Нүд олдсон бол цэгүүд, үгүй бол null */
  lm: ReadonlyArray<Ceg> | null;
  /** Дүрсийн өргөн/өндөр (EAR-ыг пикселээр бодно) */
  W: number;
  H: number;
  bs: ReadonlyArray<BlendshapeAngilal> | null;
  /** facialTransformationMatrixes[0].data */
  matrix: ArrayLike<number> | null;
}

/** Илрүүлэгчээс гарах нэг үйл явдал — серверийн YadargaaOrolt-д буулгана (Ш-9). */
export interface YavdalIlrel {
  torol: YadargaaTorol;
  /** Дэлгэц дээр харуулах товч тайлбар */
  tail: string;
  /** 1..3, Ш-9: суурь зэрэг, оноо 65+ бол нэг шатаар өссөн */
  zereg: number;
  /** nud_aniult: 0–1 хуваарьт дохио; evsheeh: jawOpen; бусад: null */
  itgel: number | null;
  /** Тухайн мөчийн ядаргааны оноо */
  onoo: number;
}

export type TolowAngi = '' | 'zugeer' | 'anhaaral';

export interface Tolow {
  bichig: string;
  angi: TolowAngi;
}

/** UI-д харуулах frame бүрийн төлөв. */
export interface Haragdah {
  nuurOlddog: boolean;
  /** Нүүр илрэлт, сүүлийн 100 фрэймээр, 0..100 */
  ilreltHuv: number;
  fps: number;
  ear: number | null;
  blink: number | null;
  jaw: number | null;
  /** Толгойн суурь байрлалаас хазайлт (°), суурьгүй бол null */
  tolgoiHazailt: number | null;
  tolgoiSuuri: number | null;
  perclos: number | null;
  onoo: number;
  hesguud: Hesguud;
  tolow: Tolow;
  /** Нүд одоо анилттай эсэх (сонгосон дохиогоор) */
  anisan: boolean;
  /** Урт анилтын дохио явж байгаа эсэх */
  urtAnilt: boolean;
  anivch: number;
  yavdalToo: number;
  tohiruulj: boolean;
  earSuuri: number | null;
  blinkSuuri: number | null;
  bosgo: number;
  blinkBosgo: number;
  hEar: number | null;
  hBlink: number | null;
  hazEar: number | null;
  hazBlink: number | null;
  chimeeToo: number;
  dugnelt: HaritsuulaltDugnelt;
}

interface Tohiruulga {
  /** null бол эхний нүүр олдсон frame дээр эхэлнэ */
  ehelsen: number | null;
  ear: number[];
  blink: number[];
  tolgoi: number[];
}

const BAIRAGUI_ONOO = { perclos: 0, urtAnilt: 0, evshee: 0, tolgoi: 0 };

export class Ilruulegch {
  // Тохиргоо — UI-аас солигдоно
  bosgo = 0.21;
  urgeljBosgo = 500;
  private dohioSongolt: DohioSongolt = 'ear';

  // Тохируулгын үр дүн
  private earSuuri: number | null = null;
  private blinkSuuri: number | null = null;
  private blinkBosgo = 0.5;
  private tolgoiSuuri: number | null = null;

  // Төлөв
  private aniltEhelsen: number | null = null;
  private medegdsen = false;
  private nuurgui: number | null = null;
  private nuurguiMedegdsen = false;
  private amNeelttei: number | null = null;
  private evsheeMedegdsen = false;
  private tolgoiHazsan: number | null = null;
  private tolgoiMedegdsen = false;
  private anivch = 0;
  private yavdalToo = 0;
  /** Зөөлөн анхааруулгын сүүлд өгсөн цаг. -Infinity: хуудас дөнгөж нээгдсэн ч эхний удаа өгнө. */
  private tureeSuuli = -Infinity;

  private readonly ilreltTuuh: number[] = [];
  private readonly aniltTuuh: AniltMur[] = [];
  private readonly evsheeltuud: number[] = [];
  private readonly urtAniltuud: number[] = [];
  private readonly tolgoiUnaltuud: number[] = [];
  private readonly chimeeTuuh: { t: number; ear: number; blink: number }[] = [];

  private suulchiinFrame: number | null = null;
  private fpsDund = 0;
  private tohiruulj: Tohiruulga | null = null;

  // Сүүлийн frame-ийн утгууд — нүүр алдагдахад дэлгэц хоосрохгүй
  private hEar: number | null = null;
  private hBlink: number | null = null;
  private suuliinEar: number | null = null;
  private suuliinBlink: number | null = null;
  private suuliinJaw: number | null = null;
  private suuliinTolgoi: number | null = null;
  private suuliinPerclos: number | null = null;
  private suuliinOnoo = 0;
  private suuliinHesguud: Hesguud = { ...BAIRAGUI_ONOO };
  private tolow: Tolow = { bichig: 'Бэлэн', angi: '' };
  private anisanOdoo = false;

  constructor(
    private readonly dohio: DohioHolbolt,
    private readonly yavdalHuleen: (y: YavdalIlrel) => void = () => {},
  ) {}

  // ── Хяналт ─────────────────────────────────────────────────────────

  /**
   * Тохируулга эхлүүлнэ: нүд нээлттэй, толгой шулуун үед 2 секунд хэмжиж
   * босгыг суурийн 72% болгоно. `odoo`-г өгөхгүй бол эхний нүүр олдсон
   * frame-ээс эхэлнэ (аялал эхлэхэд хэрэглэгч байрлаж амжаагүй байж болно).
   */
  tohiruulah(odoo?: number): void {
    this.tohiruulj = { ehelsen: odoo ?? null, ear: [], blink: [], tolgoi: [] };
    this.tolow = { bichig: 'Нүдээ нээлттэй, толгойгоо шулуун байлга…', angi: '' };
  }

  dohioSongoltTavih(utga: DohioSongolt): void {
    this.dohioSongolt = utga;
    this.aniltEhelsen = null;
    this.medegdsen = false;
    this.dohio.zogsooh();
  }

  get dohioSongoltUtga(): DohioSongolt {
    return this.dohioSongolt;
  }

  /** Камер зогсоход дуугаралтыг таслана. */
  zogsooh(): void {
    this.dohio.zogsooh();
  }

  // ── Тооцоолол ──────────────────────────────────────────────────────

  private onooOdoo(odoo: number): { onoo: number; hesguud: Hesguud; pc: number | null } {
    const pc = perclos(this.aniltTuuh, odoo);
    const { onoo, hesguud } = onooBodoh(
      odoo, pc, this.urtAniltuud, this.evsheeltuud, this.tolgoiUnaltuud,
    );
    return { onoo, hesguud, pc };
  }

  private yavdalNemeh(
    odoo: number, torol: YadargaaTorol, tail: string, itgel: number | null,
  ): void {
    const { onoo } = this.onooOdoo(odoo);
    // Ш-9: оноо өндөр үед үйл явдлын зэрэг нэг шатаар өснө, 3-аас хэтрэхгүй
    const zereg = Math.min(3, SUURI_ZEREG[torol] + (onoo >= ONOO_DOHIO ? 1 : 0));
    this.yavdalToo++;
    this.yavdalHuleen({ torol, tail, zereg, itgel, onoo });
  }

  /** Нүд анилтын дохиог 0..1 хуваарьт буулгасан утга (суурьгүй бол null). */
  private aniltItgel(e: number, blink: number): number | null {
    const h = this.dohioSongolt === 'blink'
      ? hevsheelt(blink, this.blinkSuuri, this.blinkBosgo)
      : hevsheelt(e, this.earSuuri, this.bosgo);
    if (h === null || !Number.isFinite(h)) return null;
    return Math.max(0, Math.min(1, h));
  }

  /** Нэг frame боловсруулна. */
  frame(f: FrameOrolt): Haragdah {
    const { odoo, lm, bs, matrix, W, H } = f;

    this.ilreltTuuh.push(lm ? 1 : 0);
    if (this.ilreltTuuh.length > 100) this.ilreltTuuh.shift();

    if (lm) {
      this.nuurgui = null;
      this.nuurguiMedegdsen = false;
      const bsUtga = (ner: string) => bs?.find((c) => c.categoryName === ner)?.score ?? 0;

      // Хоёр дохиог зэрэг тооцно (Ш-8). EAR нь 2 хэмжээст дүрснээс шууд
      // бодогддог тул камерын өнцгөөс хамаарна; blendshape-ыг загвар өөрөө
      // толгойн байрлалыг тооцоод гаргадаг.
      const e = (ear(lm, ZUUN, W, H) + ear(lm, BARUUN, W, H)) / 2;
      const blink = (bsUtga('eyeBlinkLeft') + bsUtga('eyeBlinkRight')) / 2;
      this.suuliinEar = e;
      this.suuliinBlink = blink;

      const anisan = this.dohioSongolt === 'blink' ? blink > this.blinkBosgo : e < this.bosgo;
      this.anisanOdoo = anisan;
      this.aniltTuuh.push({ t: odoo, anisan });

      // Нүд тод нээлттэй байх үеийн хэлбэлзлийг цуглуулна. Толгой хөдлөхөд
      // аль дохио бага ганхаж байгаа нь илүү найдвартай.
      this.hEar = hevsheelt(e, this.earSuuri, this.bosgo);
      this.hBlink = hevsheelt(blink, this.blinkSuuri, this.blinkBosgo);
      if (this.hEar !== null && this.hBlink !== null && this.hEar < 0.5 && this.hBlink < 0.5) {
        this.chimeeTuuh.push({ t: odoo, ear: this.hEar, blink: this.hBlink });
      }
      while (this.chimeeTuuh.length && odoo - this.chimeeTuuh[0].t > CHIMEE_TSONH) {
        this.chimeeTuuh.shift();
      }

      // ── Тохируулга ──
      if (this.tohiruulj) {
        const t = this.tohiruulj;
        if (t.ehelsen === null) t.ehelsen = odoo;
        t.ear.push(e);
        t.blink.push(blink);
        if (matrix) t.tolgoi.push(tolgoiOntsog(matrix));
        if (odoo - t.ehelsen > TOHIRUULGA_URGELJ) {
          const dund = dundaj(t.ear);
          this.earSuuri = dund;
          this.bosgo = +(dund * BOSGO_HUV).toFixed(3);

          this.blinkSuuri = dundaj(t.blink);
          this.blinkBosgo = +Math.max(BLINK_BOSGO_DOOD, this.blinkSuuri + 0.35).toFixed(3);
          this.chimeeTuuh.length = 0;
          if (t.tolgoi.length) this.tolgoiSuuri = dundaj(t.tolgoi);
          this.tohiruulj = null;
        }
      }

      // ── Нүд ──
      if (anisan) {
        if (this.aniltEhelsen === null) this.aniltEhelsen = odoo;
        const urgelj = odoo - this.aniltEhelsen;
        if (urgelj >= this.urgeljBosgo && !this.medegdsen) {
          this.medegdsen = true;
          this.urtAniltuud.push(odoo);
          const itgel = this.aniltItgel(e, blink);
          this.yavdalNemeh(odoo, 'nud_aniult', `${Math.round(urgelj)}мс · EAR ${e.toFixed(3)}`, itgel);
          this.dohio.sereeh(); // урт анилт бол цочмог — оноо хүлээхгүй (Ш-7)
        }
      } else {
        if (this.aniltEhelsen !== null) {
          const urgelj = odoo - this.aniltEhelsen;
          if (urgelj < ANIVCH_DEEDJ) this.anivch++;
          if (this.medegdsen) this.dohio.zogsooh(); // нүд нээгдмэгц дуугаралт зогсоно (Ш-7)
        }
        this.aniltEhelsen = null;
        this.medegdsen = false;
      }

      // ── Эвшээлт (jawOpen blendshape) ──
      const jaw = bsUtga('jawOpen');
      this.suuliinJaw = jaw;
      if (jaw > EVSHEE_BOSGO) {
        if (this.amNeelttei === null) {
          this.amNeelttei = odoo;
        } else if (odoo - this.amNeelttei > EVSHEE_URGELJ && !this.evsheeMedegdsen) {
          this.evsheeMedegdsen = true;
          this.evsheeltuud.push(odoo);
          this.yavdalNemeh(
            odoo, 'evsheeh', `${Math.round((odoo - this.amNeelttei) / 100) / 10}с`, jaw,
          );
        }
      } else {
        this.amNeelttei = null;
        this.evsheeMedegdsen = false;
      }

      // ── Толгойн байрлал ──
      if (matrix) {
        const ont = tolgoiOntsog(matrix);
        const haz = this.tolgoiSuuri === null ? 0 : ont - this.tolgoiSuuri;
        this.suuliinTolgoi = haz;

        if (this.tolgoiSuuri !== null && Math.abs(haz) > TOLGOI_BOSGO) {
          if (this.tolgoiHazsan === null) {
            this.tolgoiHazsan = odoo;
          } else if (odoo - this.tolgoiHazsan > TOLGOI_URGELJ && !this.tolgoiMedegdsen) {
            this.tolgoiMedegdsen = true;
            this.tolgoiUnaltuud.push(odoo);
            this.yavdalNemeh(odoo, 'tolgoi_unah', `${Math.round(haz)}°`, null);
          }
        } else {
          this.tolgoiHazsan = null;
          this.tolgoiMedegdsen = false;
        }
      }

      // ── Оноо ба дохио ──
      const { onoo, hesguud, pc } = this.onooOdoo(odoo);
      this.suuliinPerclos = pc;
      this.suuliinOnoo = onoo;
      this.suuliinHesguud = hesguud;

      if (onoo >= ONOO_DOHIO) {
        this.dohio.sereeh();
        this.tolow = { bichig: 'Ядаргаа өндөр — дохио', angi: 'anhaaral' };
      } else if (onoo >= ONOO_ANHAARAL) {
        // Ш-7: урт анилтын хурц дохио нүд нээгдтэл зогсохгүй
        if (!this.medegdsen) this.dohio.zogsooh();
        if (odoo - this.tureeSuuli > ANHAARUULGA_HOROO) {
          this.tureeSuuli = odoo;
          this.dohio.anhaaruulah();
        }
        this.tolow = { bichig: 'Ядаргааны шинж', angi: '' };
      } else {
        if (!this.medegdsen) this.dohio.zogsooh();
        this.tolow = { bichig: 'Нүүр илэрч байна', angi: 'zugeer' };
      }
    } else {
      this.suuliinEar = null;
      this.aniltTuuh.push({ t: odoo, anisan: false });
      if (this.nuurgui === null) {
        this.nuurgui = odoo;
      } else if (odoo - this.nuurgui > NUUR_ALDAGDAH && !this.nuurguiMedegdsen) {
        this.nuurguiMedegdsen = true;
        this.yavdalNemeh(odoo, 'nuur_aldagdsan', `${Math.round((odoo - this.nuurgui) / 1000)}с`, null);
      }
      this.tolow = { bichig: 'Нүүр олдохгүй байна', angi: 'anhaaral' };
    }

    if (this.suulchiinFrame !== null) {
      const zuruu = odoo - this.suulchiinFrame;
      if (zuruu > 0) {
        this.fpsDund = this.fpsDund ? this.fpsDund * 0.9 + (1000 / zuruu) * 0.1 : 1000 / zuruu;
      }
    }
    this.suulchiinFrame = odoo;

    return this.haragdah();
  }

  /** Одоогийн төлөв (frame-гүйгээр, эхний дүрслэлд хэрэгтэй). */
  haragdah(): Haragdah {
    const hazEar = hazailt(this.chimeeTuuh.map((r) => r.ear));
    const hazBlink = hazailt(this.chimeeTuuh.map((r) => r.blink));
    const tohiruulj = this.tohiruulj !== null;
    return {
      nuurOlddog: this.nuurgui === null,
      ilreltHuv: this.ilreltTuuh.length
        ? Math.round(100 * this.ilreltTuuh.reduce((a, b) => a + b, 0) / this.ilreltTuuh.length)
        : 0,
      fps: Math.round(this.fpsDund),
      ear: this.suuliinEar,
      blink: this.suuliinBlink,
      jaw: this.suuliinJaw,
      tolgoiHazailt: this.tolgoiSuuri === null ? null : this.suuliinTolgoi,
      tolgoiSuuri: this.tolgoiSuuri,
      perclos: this.suuliinPerclos,
      onoo: this.suuliinOnoo,
      hesguud: this.suuliinHesguud,
      tolow: tohiruulj
        ? { bichig: 'Нүдээ нээлттэй, толгойгоо шулуун байлга…', angi: '' }
        : this.tolow,
      anisan: this.anisanOdoo,
      urtAnilt: this.medegdsen,
      anivch: this.anivch,
      yavdalToo: this.yavdalToo,
      tohiruulj,
      earSuuri: this.earSuuri,
      blinkSuuri: this.blinkSuuri,
      bosgo: this.bosgo,
      blinkBosgo: this.blinkBosgo,
      hEar: this.hEar,
      hBlink: this.hBlink,
      hazEar,
      hazBlink,
      chimeeToo: this.chimeeTuuh.length,
      dugnelt: haritsuulaltDugnelt(
        hazEar, hazBlink, this.earSuuri !== null, this.chimeeTuuh.length, CHIMEE_DOOD_TOO,
      ),
    };
  }
}
