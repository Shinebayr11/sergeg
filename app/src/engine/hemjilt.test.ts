import { describe, expect, it } from 'vitest';
import {
  dundaj, ear, gerelOnoo, haritsuulaltDugnelt, hazailt, hevsheelt, onooBodoh,
  perclos, tolgoiOntsog, tsonhSuuri, type AniltMur,
} from './hemjilt';
import { BARUUN, ZUUN } from './tohirgoo';
import { matrixOntsog, nuurCeg } from './testTuslah';

describe('ear', () => {
  it('босоо/хэвтээ харьцааг зөв бодно', () => {
    expect(ear(nuurCeg(0.3), ZUUN, 1, 1)).toBeCloseTo(0.3, 6);
    expect(ear(nuurCeg(0.1), BARUUN, 1, 1)).toBeCloseTo(0.1, 6);
  });

  it('W, H-ээр пикселд хөрвүүлж бодно', () => {
    // Босоо зай 2 дахин томорвол EAR 2 дахин өснө
    expect(ear(nuurCeg(0.2), ZUUN, 100, 200)).toBeCloseTo(0.4, 6);
  });

  it('нүд анихад тэг рүү унана', () => {
    expect(ear(nuurCeg(0), ZUUN, 1, 1)).toBe(0);
  });
});

describe('hevsheelt', () => {
  it('EAR (буурах чиглэл): суурь → 0, босго → 1', () => {
    expect(hevsheelt(0.3, 0.3, 0.216)).toBeCloseTo(0, 9);
    expect(hevsheelt(0.216, 0.3, 0.216)).toBeCloseTo(1, 9);
    expect(hevsheelt(0.258, 0.3, 0.216)).toBeCloseTo(0.5, 9);
  });

  it('eyeBlink (өсөх чиглэл): ижил хуваарьт буулгана', () => {
    expect(hevsheelt(0.1, 0.1, 0.45)).toBeCloseTo(0, 9);
    expect(hevsheelt(0.45, 0.1, 0.45)).toBeCloseTo(1, 9);
  });

  it('суурьгүй эсвэл суурь = босго үед null', () => {
    expect(hevsheelt(0.3, null, 0.2)).toBeNull();
    expect(hevsheelt(0.3, 0.2, 0.2)).toBeNull();
  });
});

describe('hazailt', () => {
  it('2-оос цөөн дээжид null', () => {
    expect(hazailt([])).toBeNull();
    expect(hazailt([1])).toBeNull();
  });

  it('түүврийн стандарт хазайлт (n-1)', () => {
    expect(hazailt([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138089935, 6);
    expect(hazailt([3, 3, 3])).toBe(0);
  });
});

describe('dundaj', () => {
  it('медиан (сондгой, тэгш)', () => {
    expect(dundaj([5, 1, 3])).toBe(3);
    // tanilt.js: sorted[floor(n/2)] — тэгш тооны үед дээд дунд
    expect(dundaj([1, 2, 3, 4])).toBe(3);
  });
});

describe('tolgoiOntsog', () => {
  it('матрицаас atan2(m[6], m[10]) градус', () => {
    expect(tolgoiOntsog(matrixOntsog(0))).toBeCloseTo(0, 9);
    expect(tolgoiOntsog(matrixOntsog(15))).toBeCloseTo(15, 9);
    expect(tolgoiOntsog(matrixOntsog(-20))).toBeCloseTo(-20, 9);
  });
});

describe('tsonhSuuri', () => {
  it('цонхноос хэтэрсэнийг хасна', () => {
    const a = [0, 1000, 5000, 9000];
    expect(tsonhSuuri(a, 6000, 10000)).toBe(2);
    expect(a).toEqual([5000, 9000]);
  });

  it('яг цонхны ирмэг дээрх нь үлдэнэ (> биш)', () => {
    const a = [4000];
    expect(tsonhSuuri(a, 6000, 10000)).toBe(1);
  });
});

describe('perclos', () => {
  const mur = (n: number, anisanFn: (i: number) => boolean, t0 = 0, dt = 100): AniltMur[] =>
    Array.from({ length: n }, (_, i) => ({ t: t0 + i * dt, anisan: anisanFn(i) }));

  it('10-аас цөөн дээжид null', () => {
    expect(perclos(mur(9, () => true), 900)).toBeNull();
  });

  it('анилттай фрэймийн хувь', () => {
    expect(perclos(mur(10, () => true), 900)).toBe(100);
    expect(perclos(mur(20, (i) => i < 5), 1900)).toBe(25);
    expect(perclos(mur(20, () => false), 1900)).toBe(0);
  });

  it('60 секундээс хуучин дээжийг хаяна', () => {
    // Эхний 100 нь анилттай (хуучин), сүүлийн 100 нь нээлттэй (шинэ)
    const a: AniltMur[] = [
      ...mur(100, () => true, 0, 100),            // t = 0..9900
      ...mur(100, () => false, 70000, 100),       // t = 70000..79900
    ];
    expect(perclos(a, 79900)).toBe(0);
    expect(a.length).toBe(100);
  });
});

describe('onooBodoh', () => {
  const odoo = 600000;

  it('хоосон үед 0', () => {
    const r = onooBodoh(odoo, null, [], [], []);
    expect(r.onoo).toBe(0);
    expect(r.hesguud).toEqual({ perclos: 0, urtAnilt: 0, evshee: 0, tolgoi: 0 });
  });

  it('PERCLOS: 8% → 0, 30%+ → 40 (шугаман)', () => {
    expect(onooBodoh(odoo, 8, [], [], []).hesguud.perclos).toBe(0);
    expect(onooBodoh(odoo, 5, [], [], []).hesguud.perclos).toBe(0);
    expect(onooBodoh(odoo, 19, [], [], []).hesguud.perclos).toBeCloseTo(20, 9);
    expect(onooBodoh(odoo, 30, [], [], []).hesguud.perclos).toBeCloseTo(40, 9);
    expect(onooBodoh(odoo, 90, [], [], []).hesguud.perclos).toBeCloseTo(40, 9);
  });

  it('урт анилт 30, эвшээлт 15, толгой 15 — 3 тоогоор хязгаарлагдана', () => {
    const t = (n: number) => Array.from({ length: n }, () => odoo - 1000);
    expect(onooBodoh(odoo, null, t(1), [], []).hesguud.urtAnilt).toBeCloseTo(10, 9);
    expect(onooBodoh(odoo, null, t(5), [], []).hesguud.urtAnilt).toBeCloseTo(30, 9);
    expect(onooBodoh(odoo, null, [], t(2), []).hesguud.evshee).toBeCloseTo(10, 9);
    expect(onooBodoh(odoo, null, [], t(9), []).hesguud.evshee).toBeCloseTo(15, 9);
    expect(onooBodoh(odoo, null, [], [], t(3)).hesguud.tolgoi).toBeCloseTo(15, 9);
  });

  it('дээд оноо 100', () => {
    const t = Array.from({ length: 3 }, () => odoo - 1000);
    expect(onooBodoh(odoo, 100, t, [...t], [...t]).onoo).toBe(100);
  });

  it('цонхны хугацаа: урт анилт/толгой 2 мин, эвшээлт 5 мин', () => {
    const urt = [odoo - 121000];
    const evs = [odoo - 121000];
    const tol = [odoo - 121000];
    const r = onooBodoh(odoo, null, urt, evs, tol);
    expect(r.hesguud.urtAnilt).toBe(0);
    expect(r.hesguud.tolgoi).toBe(0);
    expect(r.hesguud.evshee).toBeCloseTo(5, 9);   // 5 минутад багтана
    const r2 = onooBodoh(odoo, null, [], [odoo - 301000], []);
    expect(r2.hesguud.evshee).toBe(0);
  });

  it('оноо бүхэл тоо болгож бөөрөнхийлнө', () => {
    expect(onooBodoh(odoo, 12, [], [], []).onoo).toBe(Math.round((4 / 22) * 40));
  });
});

describe('gerelOnoo', () => {
  it('цагаан 100, хар 0', () => {
    const w = new Uint8ClampedArray([255, 255, 255, 255, 255, 255, 255, 255]);
    expect(gerelOnoo(w)).toBeCloseTo(100, 6);
    expect(gerelOnoo(new Uint8ClampedArray(8))).toBe(0);
  });
});

describe('haritsuulaltDugnelt (Ш-8)', () => {
  it('тохируулаагүй', () => {
    expect(haritsuulaltDugnelt(0.1, 0.1, false, 0, 30).turul).toBe('tohiruulaagui');
  });
  it('дээж цөөн', () => {
    expect(haritsuulaltDugnelt(0.1, 0.1, true, 10, 30)).toEqual({ turul: 'deej', too: 10 });
  });
  it('хэмжигдээгүй', () => {
    expect(haritsuulaltDugnelt(null, 0.1, true, 40, 30).turul).toBe('hemjigdeegui');
    expect(haritsuulaltDugnelt(0.1, 0, true, 40, 30).turul).toBe('hemjigdeegui');
  });
  it('eyeBlink тогтвортой (харьцаа > 1.3)', () => {
    const r = haritsuulaltDugnelt(0.26, 0.1, true, 40, 30);
    expect(r.turul).toBe('blink');
  });
  it('EAR тогтвортой (харьцаа < 0.77)', () => {
    const r = haritsuulaltDugnelt(0.05, 0.1, true, 40, 30);
    expect(r).toEqual({ turul: 'ear', dahin: expect.closeTo(2, 9) });
  });
  it('ойролцоо', () => {
    expect(haritsuulaltDugnelt(0.1, 0.1, true, 40, 30).turul).toBe('adil');
  });
});
