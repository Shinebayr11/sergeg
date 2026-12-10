/** Тестэд хэрэглэх туслах — хуурамч нүүр, хуурамч дохио. Production-д орохгүй. */
import { BARUUN, ZUUN, type NudCeg } from './tohirgoo';
import type { Ceg } from './hemjilt';
import type { DohioHolbolt } from './dohio';
import type { BlendshapeAngilal, FrameOrolt } from './ilruulegch';

function nud(lm: Ceg[], e: NudCeg, x0: number, earUtga: number): void {
  // Хэвтээ зай 0.1, босоо зай = EAR * 0.1 → EAR яг earUtga (W = H = 1 үед)
  const v = earUtga * 0.1;
  lm[e.p1] = { x: x0, y: 0.5 };
  lm[e.p4] = { x: x0 + 0.1, y: 0.5 };
  lm[e.p2] = { x: x0 + 0.03, y: 0.5 - v / 2 };
  lm[e.p6] = { x: x0 + 0.03, y: 0.5 + v / 2 };
  lm[e.p3] = { x: x0 + 0.07, y: 0.5 - v / 2 };
  lm[e.p5] = { x: x0 + 0.07, y: 0.5 + v / 2 };
}

export function nuurCeg(earUtga: number): Ceg[] {
  const lm: Ceg[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  nud(lm, ZUUN, 0.2, earUtga);
  nud(lm, BARUUN, 0.6, earUtga);
  return lm;
}

/** Толгойн өнцөг градусаар: atan2(m[6], m[10]). */
export function matrixOntsog(gradus: number): number[] {
  const m = new Array<number>(16).fill(0);
  const r = gradus * Math.PI / 180;
  m[6] = Math.sin(r);
  m[10] = Math.cos(r);
  return m;
}

export interface FrameTohirgoo {
  ear?: number | null;      // null → нүүр алга
  blink?: number;
  jaw?: number;
  tolgoi?: number;          // градус
}

export function frameBuy(odoo: number, t: FrameTohirgoo = {}): FrameOrolt {
  const earUtga = t.ear === undefined ? 0.3 : t.ear;
  const bs: BlendshapeAngilal[] = [
    { categoryName: 'eyeBlinkLeft', score: t.blink ?? 0 },
    { categoryName: 'eyeBlinkRight', score: t.blink ?? 0 },
    { categoryName: 'jawOpen', score: t.jaw ?? 0 },
  ];
  return {
    odoo,
    lm: earUtga === null ? null : nuurCeg(earUtga),
    W: 1,
    H: 1,
    bs: earUtga === null ? null : bs,
    matrix: earUtga === null ? null : matrixOntsog(t.tolgoi ?? 0),
  };
}

export class HuuramchDohio implements DohioHolbolt {
  duudalt: string[] = [];
  anhaaruulah(): void { this.duudalt.push('anhaaruulah'); }
  sereeh(): void { this.duudalt.push('sereeh'); }
  zogsooh(): void { this.duudalt.push('zogsooh'); }
  too(ner: string): number { return this.duudalt.filter((d) => d === ner).length; }
}
