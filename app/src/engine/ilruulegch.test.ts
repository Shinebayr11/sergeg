import { beforeEach, describe, expect, it } from 'vitest';
import { Ilruulegch, type Haragdah, type YavdalIlrel } from './ilruulegch';
import { frameBuy, HuuramchDohio, type FrameTohirgoo } from './testTuslah';

const DT = 33;

/** Туршилтын тоглуулагч: цагийг урагшлуулж, frame бүрийг илрүүлэгчид өгнө. */
class Tamir {
  odoo = 100000; // performance.now() > 20 сек гэж үзнэ
  suuliin!: Haragdah;
  readonly yavdal: YavdalIlrel[] = [];
  readonly dohio = new HuuramchDohio();
  readonly il = new Ilruulegch(this.dohio, (y) => this.yavdal.push(y));

  /** `ms` хугацаанд ижил төлөвтэй frame өгнө. */
  duraa(ms: number, t: FrameTohirgoo = {}): Haragdah {
    const ec = this.odoo + ms;
    while (this.odoo < ec) {
      this.odoo += DT;
      this.suuliin = this.il.frame(frameBuy(this.odoo, t));
    }
    return this.suuliin;
  }

  /** Тохируулга: нээлттэй нүд, шулуун толгой. */
  tohiruulah(): void {
    this.il.tohiruulah(this.odoo);
    this.duraa(2200, { ear: 0.3, blink: 0.1, tolgoi: 5 });
  }
}

let t: Tamir;
beforeEach(() => { t = new Tamir(); });

describe('Ilruulegch — тохируулга', () => {
  it('босго = суурийн 72%, blink босго = max(0.40, суурь + 0.35)', () => {
    t.tohiruulah();
    const h = t.suuliin;
    expect(h.tohiruulj).toBe(false);
    expect(h.earSuuri).toBeCloseTo(0.3, 6);
    expect(h.bosgo).toBeCloseTo(0.216, 6);
    expect(h.blinkSuuri).toBeCloseTo(0.1, 6);
    expect(h.blinkBosgo).toBeCloseTo(0.45, 6);
    expect(h.tolgoiSuuri).toBeCloseTo(5, 6);
  });

  it('blink суурь бага үед босго 0.40-аас доошгүй', () => {
    t.il.tohiruulah(t.odoo);
    t.duraa(2200, { ear: 0.3, blink: 0 });
    expect(t.suuliin.blinkBosgo).toBe(0.4);
  });

  it('odoo өгөхгүй бол эхний нүүр олдсон frame-ээс 2 сек тоолно', () => {
    t.il.tohiruulah();
    t.duraa(5000, { ear: null });                 // нүүр алга — тохируулга эхлээгүй
    expect(t.suuliin.tohiruulj).toBe(true);
    t.duraa(1500, { ear: 0.3 });
    expect(t.suuliin.tohiruulj).toBe(true);
    t.duraa(1000, { ear: 0.3 });
    expect(t.suuliin.tohiruulj).toBe(false);
  });
});

describe('Ilruulegch — нүд', () => {
  beforeEach(() => t.tohiruulah());

  it('400мс-ээс богино анилт нь анивчилт, үйл явдал биш', () => {
    t.duraa(300, { ear: 0.1 });
    t.duraa(500, { ear: 0.3 });
    expect(t.suuliin.anivch).toBe(1);
    expect(t.yavdal).toHaveLength(0);
    expect(t.dohio.too('sereeh')).toBe(0);
  });

  it('босго (500мс) давсан анилт → нэг удаа nud_aniult, зэрэг 3, шууд хурц дохио', () => {
    t.duraa(1500, { ear: 0.1 });
    const ev = t.yavdal.filter((y) => y.torol === 'nud_aniult');
    expect(ev).toHaveLength(1);                   // үргэлжилсэн анилт дахин дахин бүртгэгдэхгүй
    expect(ev[0].zereg).toBe(3);
    expect(ev[0].itgel).toBe(1);                  // босгоос доош → 0..1-д хязгаарлав
    expect(ev[0].tail).toMatch(/мс · EAR/);
    expect(t.dohio.too('sereeh')).toBeGreaterThanOrEqual(1);
    expect(t.suuliin.urtAnilt).toBe(true);
  });

  it('itgel нь 0–1 хуваарьт: босго орчим ≈ 1, суурьгүй бол null', () => {
    // ear=0.2 → (0.2-0.3)/(0.216-0.3)=1.19 → 1 ; босготой ойр утгаар шалгах
    t.duraa(1000, { ear: 0.2 });
    expect(t.yavdal[0].itgel).toBeCloseTo(1, 6);

    const t2 = new Tamir();
    t2.duraa(1000, { ear: 0.1 });                 // тохируулгагүй
    expect(t2.yavdal.find((y) => y.torol === 'nud_aniult')?.itgel).toBeNull();
  });

  it('нүд нээгдмэгц дуугаралт зогсоно (Ш-7)', () => {
    t.duraa(1000, { ear: 0.1 });
    const urt = t.dohio.duudalt.length;
    expect(t.suuliin.urtAnilt).toBe(true);
    t.duraa(200, { ear: 0.3 });
    expect(t.dohio.duudalt.slice(urt)).toContain('zogsooh');
    expect(t.suuliin.urtAnilt).toBe(false);
  });

  it('eyeBlink дохиогоор: blink > босго үед анилт', () => {
    t.il.dohioSongoltTavih('blink');
    t.duraa(1000, { ear: 0.3, blink: 0.8 });      // EAR нээлттэй ч blink хаалттай
    expect(t.yavdal.filter((y) => y.torol === 'nud_aniult')).toHaveLength(1);
    expect(t.yavdal[0].itgel).toBe(1);
  });

  it('дохио солих нь анилтын төлөвийг цэвэрлэж дуугаралтыг зогсооно', () => {
    t.duraa(1000, { ear: 0.1 });
    const n = t.dohio.too('zogsooh');
    t.il.dohioSongoltTavih('blink');
    expect(t.dohio.too('zogsooh')).toBe(n + 1);
    expect(t.il.dohioSongoltUtga).toBe('blink');
  });
});

describe('Ilruulegch — Ш-7: урт анилтын дохио 35–64 оноонд таслагдахгүй', () => {
  it('нүд анилттай хэвээр байхад оноо 35–64 болсон ч дохио зогсохгүй, нүд нээгдмэгц зогсоно', () => {
    t.tohiruulah();
    // 3 эвшээлт (15) + 1 урт анилт (10) → ~25 ; PERCLOS нэмэгдэж 35–64 болно
    for (let i = 0; i < 3; i++) {
      t.duraa(1100, { ear: 0.3, jaw: 0.9 });
      t.duraa(200, { ear: 0.3, jaw: 0 });
    }
    t.dohio.duudalt.length = 0;
    t.duraa(600, { ear: 0.1 });                    // урт анилт эхэлнэ
    expect(t.suuliin.urtAnilt).toBe(true);
    t.dohio.duudalt.length = 0;
    // нүд анилттай хэвээр, PERCLOS өсөх тусам оноо 35–64 зурваст орно
    let zurvaasDoc = 0;
    for (let i = 0; i < 60; i++) {
      const h = t.duraa(DT, { ear: 0.1 });
      if (h.onoo >= 35 && h.onoo < 65) zurvaasDoc++;
      if (h.onoo >= 65) break;
    }
    expect(zurvaasDoc).toBeGreaterThan(3);         // зурваст хэд хэдэн frame байсан
    expect(t.suuliin.urtAnilt).toBe(true);
    expect(t.dohio.too('zogsooh')).toBe(0);        // дохио ТАСЛАГДААГҮЙ
    t.duraa(200, { ear: 0.3 });                    // нүд нээгдлээ
    expect(t.dohio.too('zogsooh')).toBeGreaterThanOrEqual(1);
    expect(t.suuliin.urtAnilt).toBe(false);
  });
});

describe('Ilruulegch — эвшээлт', () => {
  beforeEach(() => t.tohiruulah());

  it('jawOpen > 0.5 нь 900мс-ээс удаан үргэлжилбэл evsheeh (зэрэг 1, itgel = jaw)', () => {
    t.duraa(1500, { ear: 0.3, jaw: 0.8 });
    const ev = t.yavdal.filter((y) => y.torol === 'evsheeh');
    expect(ev).toHaveLength(1);
    expect(ev[0].zereg).toBe(1);
    expect(ev[0].itgel).toBeCloseTo(0.8, 6);
  });

  it('богино ам нээлт эвшээлт биш', () => {
    t.duraa(600, { ear: 0.3, jaw: 0.9 });
    t.duraa(600, { ear: 0.3, jaw: 0.1 });
    expect(t.yavdal).toHaveLength(0);
  });

  it('босго яг 0.5 үед эвшээлт биш (> шаардана)', () => {
    t.duraa(2000, { ear: 0.3, jaw: 0.5 });
    expect(t.yavdal).toHaveLength(0);
  });
});

describe('Ilruulegch — толгой унал', () => {
  it('тохируулаагүй үед илрүүлэхгүй', () => {
    t.duraa(2000, { ear: 0.3, tolgoi: 40 });
    expect(t.yavdal).toHaveLength(0);
  });

  it('суурийн байрлалаас 12°+ хазайлт 800мс-ээс удаан → tolgoi_unah (зэрэг 2)', () => {
    t.tohiruulah(); // суурь 5°
    t.duraa(1500, { ear: 0.3, tolgoi: 5 + 20 });
    const ev = t.yavdal.filter((y) => y.torol === 'tolgoi_unah');
    expect(ev).toHaveLength(1);
    expect(ev[0].zereg).toBe(2);
    expect(ev[0].itgel).toBeNull();
    expect(ev[0].tail).toBe('20°');
  });

  it('12° хүрэхгүй хазайлт бүртгэгдэхгүй', () => {
    t.tohiruulah();
    t.duraa(3000, { ear: 0.3, tolgoi: 5 + 11 });
    expect(t.yavdal).toHaveLength(0);
  });

  it('сөрөг чиглэлийн хазайлт ч (абсолют утга) тоологдоно', () => {
    t.tohiruulah();
    t.duraa(1500, { ear: 0.3, tolgoi: 5 - 15 });
    expect(t.yavdal.filter((y) => y.torol === 'tolgoi_unah')).toHaveLength(1);
  });
});

describe('Ilruulegch — нүүр алдагдсан', () => {
  it('2 секундээс удаан нүүр алга → nuur_aldagdsan нэг удаа, зэрэг 1', () => {
    t.tohiruulah();
    t.duraa(1500, { ear: null });
    expect(t.yavdal).toHaveLength(0);
    t.duraa(3000, { ear: null });
    expect(t.yavdal).toHaveLength(1);
    expect(t.yavdal[0]).toMatchObject({ torol: 'nuur_aldagdsan', zereg: 1, itgel: null });
    expect(t.suuliin.tolow.angi).toBe('anhaaral');
    expect(t.suuliin.nuurOlddog).toBe(false);
  });

  it('нүүр эргэн ирвэл дахин бүртгэж болно', () => {
    t.tohiruulah();
    t.duraa(3000, { ear: null });
    t.duraa(500, { ear: 0.3 });
    t.duraa(3000, { ear: null });
    expect(t.yavdal.filter((y) => y.torol === 'nuur_aldagdsan')).toHaveLength(2);
  });

  it('нүүр илрэлт нь сүүлийн 100 фрэймийн хувь', () => {
    t.tohiruulah();
    for (let i = 0; i < 100; i++) {
      t.odoo += DT;
      t.suuliin = t.il.frame(frameBuy(t.odoo, { ear: i % 2 === 0 ? 0.3 : null }));
    }
    expect(t.suuliin.ilreltHuv).toBe(50);
  });
});

describe('Ilruulegch — оноо ба дохио', () => {
  it('оноо 65+ үед үйл явдлын зэрэг 1 шатаар өснө (Ш-9), 3-аас хэтрэхгүй', () => {
    t.tohiruulah();
    // 3 урт анилт: PERCLOS өндөр (40) + урт анилт 30 = 70
    for (let i = 0; i < 3; i++) {
      t.duraa(1000, { ear: 0.1 });
      t.duraa(300, { ear: 0.3 });
    }
    expect(t.suuliin.onoo).toBeGreaterThanOrEqual(65);
    expect(t.dohio.too('sereeh')).toBeGreaterThan(0);
    expect(t.suuliin.tolow.angi).toBe('anhaaral');

    // Эвшээлт: суурь 1 → 2
    t.duraa(1500, { ear: 0.3, jaw: 0.9 });
    const evs = t.yavdal.filter((y) => y.torol === 'evsheeh');
    expect(evs).toHaveLength(1);
    expect(evs[0].onoo).toBeGreaterThanOrEqual(65);
    expect(evs[0].zereg).toBe(2);

    // Урт анилт нь суурь 3 — оноо өндөр үед ч 3
    t.duraa(1000, { ear: 0.1 });
    const urt = t.yavdal.filter((y) => y.torol === 'nud_aniult');
    expect(urt.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...urt.map((y) => y.zereg))).toBe(3);
  });

  it('оноо бага үед суурь зэрэг хэвээр', () => {
    t.tohiruulah();
    t.duraa(1500, { ear: 0.3, jaw: 0.9 });
    expect(t.yavdal[0].onoo).toBeLessThan(35);
    expect(t.yavdal[0].zereg).toBe(1);
  });

  it('35–64 оноонд зөөлөн анхааруулга 20 секундэд нэгээс олонгүй', () => {
    t.tohiruulah();
    // 3 эвшээлт = 15 оноо, 2 урт анилт = 20 оноо → 35 орчим
    for (let i = 0; i < 3; i++) {
      t.duraa(1100, { ear: 0.3, jaw: 0.9 });
      t.duraa(200, { ear: 0.3, jaw: 0 });
    }
    for (let i = 0; i < 2; i++) {
      t.duraa(700, { ear: 0.1 });
      t.duraa(500, { ear: 0.3 });
    }
    t.dohio.duudalt.length = 0;
    const h = t.duraa(10000, { ear: 0.3 });
    expect(h.onoo).toBeGreaterThanOrEqual(35);
    expect(h.onoo).toBeLessThan(65);
    expect(h.tolow.bichig).toBe('Ядаргааны шинж');
    expect(t.dohio.too('sereeh')).toBe(0);
    // 10 сек дотор нэг л удаа (өмнөх нь 10 сек-ээс өмнө өгөгдсөн байж болно)
    expect(t.dohio.too('anhaaruulah')).toBeLessThanOrEqual(1);
    t.duraa(25000, { ear: 0.3 });
    expect(t.dohio.too('anhaaruulah')).toBeLessThanOrEqual(3);
  });

  it('хэвийн үед "Нүүр илэрч байна"', () => {
    t.tohiruulah();
    const h = t.duraa(1000, { ear: 0.3 });
    expect(h.onoo).toBe(0);
    expect(h.tolow).toEqual({ bichig: 'Нүүр илэрч байна', angi: 'zugeer' });
    expect(h.hesguud).toEqual({ perclos: 0, urtAnilt: 0, evshee: 0, tolgoi: 0 });
  });

  it('PERCLOS: 10-аас цөөн дээжид null, дараа нь тоологдоно', () => {
    t.tohiruulah();
    const h = t.duraa(1000, { ear: 0.3 });
    expect(h.perclos).toBe(0);
    const t2 = new Tamir();
    t2.il.tohiruulah(t2.odoo);
    t2.duraa(DT * 3, { ear: 0.3 });
    expect(t2.suuliin.perclos).toBeNull();
  });
});

describe('Ilruulegch — дохионы харьцуулалт (Ш-8)', () => {
  it('тохируулахаас өмнө тохируулаагүй, дараа нь дээж цуглуулна', () => {
    expect(t.il.haragdah().dugnelt.turul).toBe('tohiruulaagui');
    t.tohiruulah();
    t.duraa(300, { ear: 0.3 });
    expect(t.suuliin.dugnelt.turul).toBe('deej');
    expect(t.suuliin.hEar).toBeCloseTo(0, 6);
  });

  it('EAR бага ганхаж, blink их ганхвал EAR ялна', () => {
    t.tohiruulah();
    for (let i = 0; i < 60; i++) {
      t.odoo += DT;
      t.suuliin = t.il.frame(frameBuy(t.odoo, { ear: 0.3 - (i % 2) * 0.004, blink: 0.1 + (i % 2) * 0.1 }));
    }
    expect(t.suuliin.chimeeToo).toBeGreaterThanOrEqual(30);
    expect(t.suuliin.dugnelt.turul).toBe('ear');
  });
});
