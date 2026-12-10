import { BARUUN, ZUUN } from '../engine/tohirgoo';
import { gerelOnoo, type Ceg } from '../engine/hemjilt';

/** Видеог зурж, нүдний цэгүүдийг тэмдэглэнэ. */
export function zurah(
  ctx: CanvasRenderingContext2D, video: HTMLVideoElement,
  lm: ReadonlyArray<Ceg> | null, W: number, H: number,
): void {
  ctx.drawImage(video, 0, 0, W, H);
  if (!lm) return;
  ctx.fillStyle = '#3987e5';
  for (const e of [ZUUN, BARUUN]) {
    for (const i of Object.values(e)) {
      ctx.beginPath();
      ctx.arc(lm[i].x * W, lm[i].y * H, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Дүрсийн гэрэлтүүлгийг 32×24 жижиг зургаар хэмжинэ. */
export class GerelHemjigch {
  private readonly c = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D | null;

  constructor() {
    this.c.width = 32;
    this.c.height = 24;
    this.ctx = this.c.getContext('2d', { willReadFrequently: true });
  }

  hemjih(video: HTMLVideoElement): number | null {
    if (!this.ctx) return null;
    this.ctx.drawImage(video, 0, 0, 32, 24);
    return gerelOnoo(this.ctx.getImageData(0, 0, 32, 24).data);
  }
}
