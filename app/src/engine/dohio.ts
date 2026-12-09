/**
 * Дуут дохио — Web Audio API, файл татахгүй.
 *
 * Хөтөч хэрэглэгчийн товшилтоос өмнө дуу гаргахыг зөвшөөрдөггүй тул
 * AudioContext-ыг «Аялал эхлүүлэх» дарах мөчид (belteh) үүсгэнэ — Safari-д
 * заавал хэрэгтэй.
 */

/** Илрүүлэгчийн дуудах дохионы гурван үйлдэл. Тест дээр хуурамчаар солино. */
export interface DohioHolbolt {
  /** Зөөлөн анхааруулга — оноо дунд түвшинд хүрэхэд. */
  anhaaruulah(): void;
  /** Хурц дохио — зогсоох хүртэл давтана. */
  sereeh(): void;
  zogsooh(): void;
}

type AudioCtor = typeof AudioContext;

export class Dohio implements DohioHolbolt {
  private ac: AudioContext | null = null;
  private davtalt: ReturnType<typeof setInterval> | null = null;
  duugui = false;

  belteh(): void {
    if (!this.ac) {
      const Ctor: AudioCtor | undefined = window.AudioContext
        ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!Ctor) return;
      this.ac = new Ctor();
    }
    if (this.ac.state === 'suspended') void this.ac.resume();
  }

  /** Нэг дуугаралт. */
  private beep(davtamj: number, urgelj: number, changa: number, hishig: OscillatorType = 'square'): void {
    if (!this.ac || this.duugui) return;
    const t = this.ac.currentTime;
    const osc = this.ac.createOscillator();
    const gain = this.ac.createGain();
    osc.type = hishig;
    osc.frequency.value = davtamj;
    // Товшилтын хурц чимээ гаргахгүйн тулд ирмэгийг зөөлрүүлэв
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(changa, t + 0.01);
    gain.gain.setValueAtTime(changa, t + urgelj - 0.02);
    gain.gain.linearRampToValueAtTime(0, t + urgelj);
    osc.connect(gain).connect(this.ac.destination);
    osc.start(t);
    osc.stop(t + urgelj);
  }

  anhaaruulah(): void {
    this.beep(660, 0.12, 0.18, 'sine');
    setTimeout(() => this.beep(660, 0.12, 0.18, 'sine'), 180);
  }

  sereeh(): void {
    if (this.davtalt) return;
    const neg = () => { this.beep(950, 0.22, 0.45, 'square'); };
    neg();
    this.davtalt = setInterval(neg, 600);
  }

  zogsooh(): void {
    if (this.davtalt) {
      clearInterval(this.davtalt);
      this.davtalt = null;
    }
  }

  /** «Хурц дохио сонсох» — 2.5 секунд дуугараад зогсоно. */
  turshihSerem(): void {
    this.belteh();
    this.sereeh();
    setTimeout(() => this.zogsooh(), 2500);
  }

  turshihAnhaaral(): void {
    this.belteh();
    this.anhaaruulah();
  }

  setDuugui(utga: boolean): void {
    this.duugui = utga;
    if (utga) this.zogsooh();
  }
}
