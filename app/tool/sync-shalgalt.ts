/**
 * Синкийн бодит шалгалт — апп-ын `ilgeeh` модулийг (IndexedDB-г fake-indexeddb-ээр
 * орлуулан) ажиллаж буй Worker-тэй холбож шалгана.
 *
 *   npm --prefix worker run reset && npm run dev     # нэг терминалд
 *   npm --prefix app run sync:shalgah                # нөгөөд
 *   API=http://localhost:8787 npm --prefix app run sync:shalgah
 *
 * Шалгах зүйлс:
 *   1. Жолооч сервер дээр БҮРТГЭГДЭЭГҮЙ (локалд "бүртгэгдсэн" гэж тэмдэглэсэн) →
 *      /api/sync 404 → бүртгээд дахин оролдох
 *   2. 2 аялал, 600 үйл явдал → 500 + 100 гэж хуваагдана
 *   3. Дахин илгээхэд давхардахгүй (/toim дээр хэвээр 600)
 *   4. 400 авсан аялал гацаахгүй, бусад нь илгээгдэнэ
 */
import 'fake-indexeddb/auto';
import { uuid } from '../src/api/uuid';
import { ilgeeh } from '../src/sync/ilgeeh';
import {
  aylalAvah, aylalNemeh, ilgeehTooluurAvah, joloochHadgalah, yadargaaNemeh,
} from '../src/sync/sanah';
import type { Toim } from '../src/api/turul';
import type { SyncOrolt } from '../src/api/turul';

const API = process.env.API ?? 'http://localhost:8787';
const TOROL = ['nud_aniult', 'evsheeh', 'tolgoi_unah', 'nuur_aldagdsan'] as const;
const ZEREG = [3, 1, 2, 1] as const;

let aldaaToo = 0;
function shalgah(ner: string, nuhtsul: boolean, medee = ''): void {
  console.log(`${nuhtsul ? 'OK  ' : 'FAIL'} ${ner}${medee ? ` — ${medee}` : ''}`);
  if (!nuhtsul) aldaaToo++;
}

// fetch-ийг ороож хүсэлт бүрийг тэмдэглэнэ
const huseltuud: { zam: string; status: number; yadargaa: number }[] = [];
const bodit = globalThis.fetch;
const ortoi: typeof fetch = async (u, i) => {
  const r = await bodit(u, i);
  const b = i?.body ? JSON.parse(String(i.body)) as Partial<SyncOrolt> : {};
  huseltuud.push({
    zam: new URL(String(u)).pathname,
    status: r.status,
    yadargaa: (b.aylal ?? []).reduce((a, t) => a + (t.yadargaa?.length ?? 0), 0),
  });
  return r;
};

async function toimAvah(id: string): Promise<Toim> {
  const r = await bodit(`${API}/api/jolooch/${id}/toim?honog=30`);
  return await r.json() as Toim;
}

async function main(): Promise<void> {
  const jid = uuid();
  const odoo = Date.now();
  console.log(`API ${API}, жолооч ${jid}`);

  // 1. Жолоочийг локалд "бүртгэгдсэн" гэж тэмдэглэе — гэтэл сервер дээр байхгүй
  await joloochHadgalah({ id: jid, ner: 'Синк шалгалт', utas: '99110000', baiguullaga: 'Тест', uusgesen: odoo, burtgegdsen: true });

  // 2. Хоёр аялал, 600 үйл явдал
  const aylalIds = [uuid(), uuid()];
  const hemjee = [350, 250];
  for (let k = 0; k < 2; k++) {
    const ehelsen = odoo - (k + 1) * 86_400_000 - 3_600_000;
    await aylalNemeh({ id: aylalIds[k], jolooch_id: jid, ehelsen, duussan: ehelsen + 3_000_000, ehleh_lat: 47.92, ehleh_lon: 106.92 });
    for (let i = 0; i < hemjee[k]; i++) {
      const t = i % 4;
      await yadargaaNemeh({
        id: `${aylalIds[k]}-${i}`, aylal_id: aylalIds[k], tsag: ehelsen + i * 1000,
        torol: TOROL[t], zereg: ZEREG[t], itgel: t === 0 ? 0.9 : t === 1 ? 0.7 : null,
        lat: null, lon: null,
      });
    }
  }

  let ur = await ilgeeh({ fetch: ortoi, baseUrl: API });
  console.log('илгээлт 1:', JSON.stringify(ur));
  console.log('хүсэлтүүд:', JSON.stringify(huseltuud));

  shalgah('404 → бүртгээд дахин: /api/sync, /api/jolooch, /api/sync',
    huseltuud[0]?.zam === '/api/sync' && huseltuud[0].status === 404
      && huseltuud[1]?.zam === '/api/jolooch' && huseltuud[1].status === 201
      && huseltuud[2]?.zam === '/api/sync' && huseltuud[2].status === 200,
    huseltuud.slice(0, 3).map((h) => `${h.zam}:${h.status}`).join(' '));
  const sync = huseltuud.filter((h) => h.zam === '/api/sync' && h.status === 200);
  shalgah('600 үйл явдал 500 + 100 хоёр хүсэлтэд хуваагдсан',
    sync.length === 2 && sync[0].yadargaa === 500 && sync[1].yadargaa === 100,
    sync.map((h) => h.yadargaa).join(' + '));
  shalgah('синк амжилттай дууссан', ur.tuluv === 'duussan' && ur.ilgeesenYadargaa === 600, ur.tuluv);
  shalgah('илгээгээгүй үлдэгдэл 0', JSON.stringify(await ilgeehTooluurAvah()) === '{"yadargaa":0,"aylal":0,"aldaatai":0}');

  let t = await toimAvah(jid);
  shalgah('/toim: 600 үйл явдал, 2 аялал', t.niit.yadargaa === 600 && t.niit.aylal === 2, JSON.stringify(t.niit));

  // 3. Давхар илгээлт: нэг ижил үйл явдлуудыг дахин "илгээгээгүй" болгоно
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < hemjee[k]; i++) {
      const t4 = i % 4;
      await yadargaaNemeh({
        id: `${aylalIds[k]}-${i}`, aylal_id: aylalIds[k], tsag: odoo - (k + 1) * 86_400_000 - 3_600_000 + i * 1000,
        torol: TOROL[t4], zereg: ZEREG[t4], itgel: t4 === 0 ? 0.9 : t4 === 1 ? 0.7 : null, lat: null, lon: null,
      });
    }
  }
  huseltuud.length = 0;
  ur = await ilgeeh({ fetch: ortoi, baseUrl: API });
  shalgah('давхар илгээлт хүлээж авагдсан', ur.tuluv === 'duussan' && ur.ilgeesenYadargaa === 600,
    JSON.stringify(huseltuud));
  t = await toimAvah(jid);
  shalgah('давхар илгээсний дараа ч /toim хэвээр 600 (давхардаагүй)',
    t.niit.yadargaa === 600 && t.niit.aylal === 2, JSON.stringify(t.niit));
  const tur = Object.fromEntries(t.torlooor.map((r) => [r.torol, r.too]));
  // i % 4: 350 → 88,88,87,87 ; 250 → 63,63,62,62
  shalgah('төрлөөр: нүд 151 / эвшээх 151 / толгой 149 / нүүр 149',
    tur.nud_aniult === 151 && tur.evsheeh === 151 && tur.tolgoi_unah === 149 && tur.nuur_aldagdsan === 149,
    JSON.stringify(tur));

  // 4. 400: ирээдүйн цагтай аялал + хэвийн аялал
  const buruu = uuid(); const sain = uuid();
  await aylalNemeh({ id: buruu, jolooch_id: jid, ehelsen: odoo + 10 * 86_400_000 });
  await aylalNemeh({ id: sain, jolooch_id: jid, ehelsen: odoo - 7_200_000, duussan: odoo - 3_600_000 });
  await yadargaaNemeh({ id: uuid(), aylal_id: sain, tsag: odoo - 7_000_000, torol: 'evsheeh', zereg: 1, itgel: 0.8, lat: null, lon: null });
  huseltuud.length = 0;
  ur = await ilgeeh({ fetch: ortoi, baseUrl: API });
  console.log('400 шалгалт:', JSON.stringify(ur), JSON.stringify(huseltuud));
  shalgah('400 авсан аялал тэмдэглэгдсэн, tuluv=aldaatai', ur.tuluv === 'aldaatai' && !!(await aylalAvah(buruu))?.aldaa);
  shalgah('хэвийн аялал бусдыг гацаалгүй илгээгдсэн', (await aylalAvah(sain))?.ilgeesen === true);
  huseltuud.length = 0;
  await ilgeeh({ fetch: ortoi, baseUrl: API });
  await ilgeeh({ fetch: ortoi, baseUrl: API });
  shalgah('муу аялалыг автомат синк дахин илгээхгүй (гацаагүй)', huseltuud.length === 0, `${huseltuud.length} хүсэлт`);
  t = await toimAvah(jid);
  shalgah('/toim: 601 үйл явдал (600 + 1 хэвийн)', t.niit.yadargaa === 601 && t.niit.aylal === 3, JSON.stringify(t.niit));

  console.log(aldaaToo === 0 ? '\nБҮГД ТАЙЛАН: амжилттай' : `\n${aldaaToo} шалгалт унав`);
  process.exit(aldaaToo === 0 ? 0 : 1);
}

main().catch((e: unknown) => { console.error(e); process.exit(2); });
