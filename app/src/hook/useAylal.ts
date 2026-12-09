/**
 * Аяллын удирдлага: камер, илрүүлэлт, IndexedDB-д шууд бичих, байршил,
 * дэлгэц унтрахаас сэргийлэх (Wake Lock).
 *
 * Аялал, үйл явдал бүр үүссэн даруйдаа IndexedDB-д бичигдэнэ — утас
 * унтарч, апп хаагдсан ч алдагдахгүй (Ш-2).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { uuid } from '../api/uuid';
import { landmarkerAvah } from '../camera/landmarker';
import { GerelHemjigch, zurah } from '../camera/zurah';
import { Dohio } from '../engine/dohio';
import { Ilruulegch, type FrameOrolt, type Haragdah, type YavdalIlrel } from '../engine/ilruulegch';
import { aylalNemeh, aylalShinechleh, yadargaaNemeh } from '../sync/sanah';
import type { YadargaaTorol } from '../engine/tohirgoo';
import type { HeregleegchTohirgoo } from './tohirgoo';

export type AylalTuluv = 'tov' | 'achaalj' | 'yawj';

export interface YavdalLogMur {
  id: string;
  tsag: number;
  torol: YadargaaTorol;
  tail: string;
  zereg: number;
}

interface Bairshil {
  lat: number;
  lon: number;
}

const UI_HOROO_MS = 100;       // React төлөвийг энэ давтамжаас олон шинэчлэхгүй
const AMIDRAL_MS = 15_000;     // "амьд" тэмдгийн давтамж
const LOG_DEEDJ = 30;

export interface AylalUtga {
  tuluv: AylalTuluv;
  aldaa: string | null;
  aylalId: string | null;
  haragdah: Haragdah;
  gerel: number | null;
  log: YavdalLogMur[];
  bairshilBaigaa: boolean | null;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  dohio: Dohio;
  ehluuleh: () => void;
  duusgah: () => Promise<void>;
  tohiruulah: () => void;
  bosgoTavih: (v: number) => void;
}

export function useAylal(
  joloochId: string | undefined,
  tohirgoo: HeregleegchTohirgoo,
  duussanDuudah: () => void,
  duuguiUnshaah: () => void = () => {},
): AylalUtga {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dohioRef = useRef<Dohio>(null as unknown as Dohio);
  dohioRef.current ??= new Dohio();
  const dohio = dohioRef.current;

  const ilRef = useRef<Ilruulegch | null>(null);
  const markerRef = useRef<Awaited<ReturnType<typeof landmarkerAvah>> | null>(null);
  const suuldShinechilsen = useRef(0);
  const tohirgooRef = useRef(tohirgoo);
  tohirgooRef.current = tohirgoo;

  const ajillajRef = useRef(false);
  const aylalIdRef = useRef<string | null>(null);
  const urshuulRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  const geoRef = useRef<number | null>(null);
  const bairshilRef = useRef<Bairshil | null>(null);
  const amidralRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const duussanDuudahRef = useRef(duussanDuudah);
  duussanDuudahRef.current = duussanDuudah;

  const [tuluv, setTuluv] = useState<AylalTuluv>('tov');
  const [aldaa, setAldaa] = useState<string | null>(null);
  const [aylalId, setAylalId] = useState<string | null>(null);
  const [log, setLog] = useState<YavdalLogMur[]>([]);
  const [gerel, setGerel] = useState<number | null>(null);
  const [bairshilBaigaa, setBairshilBaigaa] = useState<boolean | null>(null);
  const [haragdah, setHaragdah] = useState<Haragdah>(() =>
    new Ilruulegch({ anhaaruulah() {}, sereeh() {}, zogsooh() {} }).haragdah());

  // Дуугүй сонголтыг шууд хэрэгжүүлнэ
  useEffect(() => { dohio.setDuugui(tohirgoo.duugui); }, [dohio, tohirgoo.duugui]);
  useEffect(() => {
    const il = ilRef.current;
    if (il) {
      il.urgeljBosgo = tohirgoo.urgeljBosgo;
      if (il.dohioSongoltUtga !== tohirgoo.dohioSongolt) il.dohioSongoltTavih(tohirgoo.dohioSongolt);
    }
  }, [tohirgoo.urgeljBosgo, tohirgoo.dohioSongolt]);

  // ── Байршил (заавал биш) ──
  const bairshilEhluuleh = useCallback(() => {
    if (!('geolocation' in navigator)) { setBairshilBaigaa(false); return; }
    bairshilRef.current = null;
    geoRef.current = navigator.geolocation.watchPosition(
      (p) => {
        const anhnii = bairshilRef.current === null;
        bairshilRef.current = { lat: p.coords.latitude, lon: p.coords.longitude };
        setBairshilBaigaa(true);
        const id = aylalIdRef.current;
        if (anhnii && id) {
          void aylalShinechleh(id, { ehleh_lat: p.coords.latitude, ehleh_lon: p.coords.longitude });
        }
      },
      () => setBairshilBaigaa(false), // татгалзсан — null-аар үргэлжилнэ
      { enableHighAccuracy: false, maximumAge: 30_000, timeout: 20_000 },
    );
  }, []);

  const bairshilZogsooh = useCallback(() => {
    if (geoRef.current !== null) navigator.geolocation.clearWatch(geoRef.current);
    geoRef.current = null;
  }, []);

  // ── Screen Wake Lock: аялал явах үед дэлгэц унтрахгүй ──
  const wakeLockAvah = useCallback(async () => {
    try {
      if ('wakeLock' in navigator && ajillajRef.current) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch { /* дэмжихгүй эсвэл татгалзсан — чимээгүй алгасна */ }
  }, []);

  useEffect(() => {
    // Дэлгэц нуугдаад буцаж харагдахад Wake Lock автоматаар суллагддаг
    const f = () => {
      if (document.visibilityState === 'visible' && ajillajRef.current) void wakeLockAvah();
    };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [wakeLockAvah]);

  // ── Үйл явдлыг IndexedDB-д ШУУД бичнэ ──
  const yavdalBichih = useCallback((y: YavdalIlrel) => {
    const id = aylalIdRef.current;
    if (!id) return;
    const tsag = Date.now();
    const b = bairshilRef.current;
    const mur: YavdalLogMur = { id: uuid(), tsag, torol: y.torol, tail: y.tail, zereg: y.zereg };
    setLog((l) => [mur, ...l].slice(0, LOG_DEEDJ));
    void yadargaaNemeh({
      id: mur.id, aylal_id: id, tsag, torol: y.torol, zereg: y.zereg,
      itgel: y.itgel, lat: b?.lat ?? null, lon: b?.lon ?? null, tail: y.tail,
    });
  }, []);

  // ── Гол давталт ──
  const gerelHemjigch = useRef<GerelHemjigch | null>(null);

  const dawtalt = useCallback(() => {
    if (!ajillajRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const il = ilRef.current;
    const marker = markerRef.current;
    if (video && canvas && il && marker && video.readyState >= 2) {
      const odoo = performance.now();
      const W = canvas.width;
      const H = canvas.height;
      let ur: ReturnType<typeof marker.detectForVideo> | null = null;
      try {
        ur = marker.detectForVideo(video, odoo);
      } catch { /* нэг фрэйм алдвал цааш үргэлжилнэ */ }

      const lm = ur?.faceLandmarks?.[0] ?? null;
      const f: FrameOrolt = {
        odoo, lm, W, H,
        bs: ur?.faceBlendshapes?.[0]?.categories ?? null,
        matrix: ur?.facialTransformationMatrixes?.[0]?.data ?? null,
      };
      const h = il.frame(f);

      const ctx = canvas.getContext('2d');
      if (ctx) zurah(ctx, video, lm, W, H);

      if (odoo - suuldShinechilsen.current >= UI_HOROO_MS) {
        suuldShinechilsen.current = odoo;
        setHaragdah(h);
        gerelHemjigch.current ??= new GerelHemjigch();
        setGerel(gerelHemjigch.current.hemjih(video));
      }
    }
    rafRef.current = requestAnimationFrame(dawtalt);
  }, []);

  const duusgahDotor = useCallback(async () => {
    ajillajRef.current = false;
    cancelAnimationFrame(rafRef.current);
    ilRef.current?.zogsooh();
    dohio.zogsooh();
    urshuulRef.current?.getTracks().forEach((t) => t.stop());
    urshuulRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    const canvas = canvasRef.current;
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    if (amidralRef.current) clearInterval(amidralRef.current);
    amidralRef.current = null;
    try { await wakeLockRef.current?.release(); } catch { /* аль хэдийн суллагдсан */ }
    wakeLockRef.current = null;

    const id = aylalIdRef.current;
    const b = bairshilRef.current;
    bairshilZogsooh();
    if (id) {
      const odoo = Date.now();
      await aylalShinechleh(id, {
        duussan: odoo,
        ...(b ? { duusah_lat: b.lat, duusah_lon: b.lon } : {}),
      });
    }
    aylalIdRef.current = null;
    setAylalId(null);
  }, [dohio, bairshilZogsooh]);

  /**
   * Аялал эхлүүлэх. Дуу бэлтгэх (belteh) нь товшилтын мөчид ЭХЭЛЖ
   * дуудагдах ёстой — эс бөгөөс Safari дуу гаргуулахгүй.
   */
  const ehluuleh = useCallback(() => {
    if (!joloochId || ajillajRef.current || tuluv !== 'tov') return;
    dohio.belteh();
    duuguiUnshaah(); // аялал бүр дуутай эхэлнэ
    dohio.setDuugui(false);
    setTuluv('achaalj');
    setAldaa(null);
    setLog([]);
    bairshilEhluuleh();

    void (async () => {
      try {
        markerRef.current = await landmarkerAvah();
        const urshuul = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480, facingMode: 'user' }, audio: false,
        });
        urshuulRef.current = urshuul;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) throw new Error('Дэлгэцийн элемент олдсонгүй');
        video.srcObject = urshuul;
        await video.play();
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;

        // Аялал IndexedDB-д ШУУД үүснэ
        const id = uuid();
        const b = bairshilRef.current;
        await aylalNemeh({
          id, jolooch_id: joloochId, ehelsen: Date.now(),
          suuld_idevhtei: Date.now(),
          ...(b ? { ehleh_lat: b.lat, ehleh_lon: b.lon } : {}),
        });
        aylalIdRef.current = id;
        setAylalId(id);

        const il = new Ilruulegch(dohio, yavdalBichih);
        il.urgeljBosgo = tohirgooRef.current.urgeljBosgo;
        il.dohioSongoltTavih(tohirgooRef.current.dohioSongolt);
        il.tohiruulah(); // эхний нүүр олдсон мөчөөс 2 сек
        ilRef.current = il;
        setHaragdah(il.haragdah());

        amidralRef.current = setInterval(() => {
          const aid = aylalIdRef.current;
          if (aid) void aylalShinechleh(aid, { suuld_idevhtei: Date.now() });
        }, AMIDRAL_MS);

        ajillajRef.current = true;
        await wakeLockAvah();
        setTuluv('yawj');
        rafRef.current = requestAnimationFrame(dawtalt);
      } catch (e) {
        urshuulRef.current?.getTracks().forEach((t) => t.stop());
        urshuulRef.current = null;
        bairshilZogsooh();
        // Аялал үүссэн бол ердийн дарааллаар хаана
        if (aylalIdRef.current) await duusgahDotor();
        setTuluv('tov');
        const ner = e instanceof Error ? e.name : '';
        setAldaa(ner === 'NotAllowedError'
          ? 'Камерын зөвшөөрөл өгөгдсөнгүй'
          : e instanceof Error
            ? `Эхлүүлж чадсангүй: ${e.message}`
            : 'Нүүр танилтын загвар ачаалж чадсангүй. Анх удаа сүлжээ шаардлагатай — холбогдоод дахин оролдоно уу.');
      }
    })();
  }, [joloochId, tuluv, dohio, duuguiUnshaah, dawtalt, duusgahDotor, yavdalBichih, bairshilEhluuleh, bairshilZogsooh, wakeLockAvah]);

  const duusgah = useCallback(async () => {
    await duusgahDotor();
    setTuluv('tov');
    if (ilRef.current) setHaragdah(ilRef.current.haragdah());
    duussanDuudahRef.current();
  }, [duusgahDotor]);

  const tohiruulah = useCallback(() => {
    ilRef.current?.tohiruulah(performance.now());
  }, []);

  const bosgoTavih = useCallback((v: number) => {
    const il = ilRef.current;
    if (!il) return;
    il.bosgo = v;
    setHaragdah(il.haragdah());
  }, []);

  // Цэвэрлэгээ (хуудас хаагдахад камер үлдэхгүй)
  useEffect(() => () => {
    ajillajRef.current = false;
    cancelAnimationFrame(rafRef.current);
    urshuulRef.current?.getTracks().forEach((t) => t.stop());
    if (amidralRef.current) clearInterval(amidralRef.current);
    dohioRef.current?.zogsooh();
  }, []);

  return {
    tuluv, aldaa, aylalId, haragdah, gerel, log, bairshilBaigaa,
    videoRef, canvasRef, dohio, ehluuleh, duusgah, tohiruulah, bosgoTavih,
  };
}
