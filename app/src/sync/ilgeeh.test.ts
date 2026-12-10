import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aylalAvah, aylalNemeh, aylalShinechleh, ilgeehTooluurAvah, joloochAvah,
  joloochHadgalah, sanahTseverlekh, yadargaaAylalaar, yadargaaNemeh,
} from './sanah';
import { ilgeeh } from './ilgeeh';
import type { SyncOrolt } from '../api/turul';

const JID = 'jolooch-aaaa-0001';
const T0 = Date.now() - 3_600_000;

interface Duudalt { url: string; body: unknown }

/** Хуурамч сервер: хариуг дарааллаар өгнө, дууссан бол 200. */
function huuramchServer(hariunuud: Array<Response | Error> = []) {
  const duudalt: Duudalt[] = [];
  const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    duudalt.push({ url: String(url), body });
    const h = hariunuud.shift();
    if (h instanceof Error) throw h;
    if (h) return h;
    if (String(url).endsWith('/api/jolooch')) return json({ id: body.id }, 201);
    return json({ hadgalsan: {} });
  });
  return { f: f as unknown as typeof fetch, duudalt, fetchMock: f };
}

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json' } });

const aylalUusgeh = (id: string, duussan = true) =>
  aylalNemeh({ id, jolooch_id: JID, ehelsen: T0, ...(duussan ? { duussan: T0 + 60_000 } : {}) });

async function yavdalNemeh(aylalId: string, too: number, prefix = 'y'): Promise<void> {
  for (let i = 0; i < too; i++) {
    await yadargaaNemeh({
      id: `${prefix}-${aylalId}-${i}`, aylal_id: aylalId, tsag: T0 + i, torol: 'nud_aniult',
      zereg: 3, itgel: 0.9, lat: null, lon: null,
    });
  }
}

beforeEach(async () => {
  await sanahTseverlekh();
  await joloochHadgalah({ id: JID, ner: 'Тест', uusgesen: T0, burtgegdsen: true });
});

describe('ilgeeh — үндсэн', () => {
  it('жолооч бүртгэгдээгүй бол юу ч илгээхгүй', async () => {
    await sanahTseverlekh();
    const s = huuramchServer();
    const r = await ilgeeh({ fetch: s.f });
    expect(r.tuluv).toBe('jolooch_alga');
    expect(s.duudalt).toHaveLength(0);
  });

  it('илгээх зүйлгүй бол хүсэлт явуулахгүй', async () => {
    const s = huuramchServer();
    const r = await ilgeeh({ fetch: s.f });
    expect(r).toMatchObject({ tuluv: 'duussan', huseltToo: 0 });
    expect(s.duudalt).toHaveLength(0);
  });

  it('200 → үйл явдал, аялал "илгээсэн" болно; дахин синк хоосон', async () => {
    await aylalUusgeh('a1');
    await yavdalNemeh('a1', 3);
    const s = huuramchServer();

    const r = await ilgeeh({ fetch: s.f, baseUrl: 'http://x' });
    expect(r).toMatchObject({ tuluv: 'duussan', ilgeesenYadargaa: 3, ilgeesenAylal: 1, huseltToo: 1 });

    expect(s.duudalt[0].url).toBe('http://x/api/sync');
    const b = s.duudalt[0].body as SyncOrolt;
    expect(b.jolooch_id).toBe(JID);
    expect(b.aylal[0].id).toBe('a1');
    expect(b.aylal[0].yadargaa).toHaveLength(3);
    expect(b.aylal[0].yadargaa![0]).toEqual({
      id: 'y-a1-0', tsag: T0, torol: 'nud_aniult', zereg: 3, itgel: 0.9,
    });

    expect(await ilgeehTooluurAvah()).toMatchObject({ yadargaa: 0, aylal: 0, aldaatai: 0 });
    expect((await yadargaaAylalaar('a1')).every((y) => y.ilgeesen)).toBe(true);

    await ilgeeh({ fetch: s.f });
    expect(s.duudalt).toHaveLength(1);
  });

  it('жолооч сервер дээр бүртгэгдээгүй бол эхлээд POST /api/jolooch', async () => {
    await joloochHadgalah({ id: JID, ner: 'Бат', utas: '99', uusgesen: T0, burtgegdsen: false });
    await aylalUusgeh('a1');
    const s = huuramchServer();
    const r = await ilgeeh({ fetch: s.f });
    expect(r.tuluv).toBe('duussan');
    expect(s.duudalt.map((d) => d.url)).toEqual(['/api/jolooch', '/api/sync']);
    expect(s.duudalt[0].body).toEqual({ id: JID, ner: 'Бат', utas: '99' });
    expect((await joloochAvah())?.burtgegdsen).toBe(true);
  });

  it('үйл явдалгүй, дуусаагүй аялал ч явна; дараа нь duussan шинэчлэгдвэл дахин явна', async () => {
    await aylalUusgeh('a1', false);
    const s = huuramchServer();
    await ilgeeh({ fetch: s.f });
    expect((s.duudalt[0].body as SyncOrolt).aylal[0].duussan).toBeUndefined();

    await aylalShinechleh('a1', { duussan: T0 + 5000 });
    expect((await ilgeehTooluurAvah()).aylal).toBe(1);
    await ilgeeh({ fetch: s.f });
    expect(s.duudalt).toHaveLength(2);
    expect((s.duudalt[1].body as SyncOrolt).aylal[0].duussan).toBe(T0 + 5000);
  });
});

describe('ilgeeh — хуваах', () => {
  it('2 аялал, 600 үйл явдал → 500 + 100 гэсэн 2 хүсэлт', async () => {
    await aylalUusgeh('a1');
    await aylalUusgeh('a2');
    await yavdalNemeh('a1', 350);
    await yavdalNemeh('a2', 250);
    const s = huuramchServer();

    const r = await ilgeeh({ fetch: s.f });
    expect(r).toMatchObject({ tuluv: 'duussan', ilgeesenYadargaa: 600, huseltToo: 2 });
    const toonuud = s.duudalt.map((d) =>
      (d.body as SyncOrolt).aylal.reduce((a, t) => a + (t.yadargaa?.length ?? 0), 0));
    expect(toonuud).toEqual([500, 100]);
    expect(Math.max(...toonuud)).toBeLessThanOrEqual(500);
    expect(await ilgeehTooluurAvah()).toMatchObject({ yadargaa: 0, aylal: 0 });
  });

  it('2 дахь хүсэлт унавал зөвхөн үлдсэн хэсэг үлдэнэ, дараа нь үргэлжилнэ', async () => {
    await aylalUusgeh('a1');
    await yavdalNemeh('a1', 600);
    const s = huuramchServer([json({ hadgalsan: {} }), json({ aldaa: 'DB' }, 500)]);

    const r1 = await ilgeeh({ fetch: s.f });
    expect(r1).toMatchObject({ tuluv: 'tur_aldaa', ilgeesenYadargaa: 500 });
    expect((await ilgeehTooluurAvah()).yadargaa).toBe(100);

    const r2 = await ilgeeh({ fetch: s.f });
    expect(r2).toMatchObject({ tuluv: 'duussan', ilgeesenYadargaa: 100 });
    expect((s.duudalt[2].body as SyncOrolt).aylal[0].yadargaa).toHaveLength(100);
  });
});

describe('ilgeeh — 404 → бүртгээд дахин', () => {
  it('"ийм жолооч бүртгэлгүй" → POST /api/jolooch → нэг удаа дахин оролдоно', async () => {
    await aylalUusgeh('a1');
    await yavdalNemeh('a1', 2);
    const s = huuramchServer([json({ aldaa: 'ийм жолооч бүртгэлгүй байна' }, 404)]);

    const r = await ilgeeh({ fetch: s.f });
    expect(r).toMatchObject({ tuluv: 'duussan', ilgeesenYadargaa: 2 });
    expect(s.duudalt.map((d) => d.url)).toEqual(['/api/sync', '/api/jolooch', '/api/sync']);
    expect(s.duudalt[2].body).toEqual(s.duudalt[0].body);
  });

  it('дахин оролдоход ч 404 бол цаашаа гацахгүй, түр алдаа (өгөгдөл "буруу" гэж тэмдэглэхгүй)', async () => {
    await aylalUusgeh('a1');
    const msg = { aldaa: 'ийм жолооч бүртгэлгүй байна' };
    const s = huuramchServer([json(msg, 404), json({ id: JID }, 201), json(msg, 404)]);

    const r = await ilgeeh({ fetch: s.f });
    expect(r.tuluv).toBe('tur_aldaa');
    expect(s.duudalt).toHaveLength(3);          // 4 дэх хүсэлт байхгүй
    expect(await ilgeehTooluurAvah()).toMatchObject({ aylal: 1, aldaatai: 0 });
  });

  it('жолоочтой холбоогүй 404 ("ийм зам байхгүй") бүртгэл рүү шилжихгүй', async () => {
    await aylalUusgeh('a1');
    const s = huuramchServer([json({ aldaa: 'ийм зам байхгүй' }, 404)]);
    const r = await ilgeeh({ fetch: s.f });
    expect(r.tuluv).toBe('tur_aldaa');
    expect(s.duudalt).toHaveLength(1);
  });
});

describe('ilgeeh — 400', () => {
  it('алдааг хадгалж, автомат синк тэр аяллыг дахин илгээхгүй', async () => {
    await aylalUusgeh('a1');
    await yavdalNemeh('a1', 2);
    const s = huuramchServer([json({ aldaa: ['a1: ehelsen буруу'] }, 400)]);

    const r = await ilgeeh({ fetch: s.f });
    expect(r).toMatchObject({ tuluv: 'aldaatai', aldaa: 'a1: ehelsen буруу' });
    expect((await aylalAvah('a1'))?.aldaa).toBe('a1: ehelsen буруу');
    expect(await ilgeehTooluurAvah()).toMatchObject({
      yadargaa: 0, aylal: 0, aldaatai: 1, aldaa: 'a1: ehelsen буруу',
    });

    await ilgeeh({ fetch: s.f });
    await ilgeeh({ fetch: s.f });
    expect(s.duudalt).toHaveLength(1);           // гацаагүй
  });

  it('гар товч (daahinOroldoh) тэмдгийг цэвэрлээд дахин оролдоно', async () => {
    await aylalUusgeh('a1');
    const s = huuramchServer([json({ aldaa: ['x'] }, 400)]);
    await ilgeeh({ fetch: s.f });
    const r = await ilgeeh({ fetch: s.f, daahinOroldoh: true });
    expect(r.tuluv).toBe('duussan');
    expect(s.duudalt).toHaveLength(2);
    expect((await aylalAvah('a1'))?.aldaa).toBeUndefined();
  });

  it('нэг муу аялал бусад хүсэлтийг гацаахгүй', async () => {
    await aylalUusgeh('a1');
    await aylalUusgeh('a2');
    await yavdalNemeh('a1', 500);
    await yavdalNemeh('a2', 10);
    // 1-р хүсэлт (a1 500) → 400, 2-р хүсэлт (a2) → 200
    const s = huuramchServer([json({ aldaa: ['bad'] }, 400)]);
    const r = await ilgeeh({ fetch: s.f });
    expect(r.tuluv).toBe('aldaatai');
    expect(r.ilgeesenYadargaa).toBe(10);
    expect((await aylalAvah('a2'))?.ilgeesen).toBe(true);
    expect((await aylalAvah('a1'))?.aldaa).toBe('bad');
  });
});

describe('ilgeeh — сүлжээ, түгжээ, өрсөлдөөн', () => {
  it('сүлжээ тасрах → tur_aldaa, өгөгдөл хэвээр', async () => {
    await aylalUusgeh('a1');
    await yavdalNemeh('a1', 4);
    const s = huuramchServer([new TypeError('Failed to fetch')]);
    const r = await ilgeeh({ fetch: s.f });
    expect(r).toMatchObject({ tuluv: 'tur_aldaa', aldaa: 'Failed to fetch' });
    expect(await ilgeehTooluurAvah()).toMatchObject({ yadargaa: 4, aylal: 1 });
    expect((await ilgeeh({ fetch: s.f })).tuluv).toBe('duussan');
  });

  it('офлайн үед бүртгэл ч алдаатай бол tur_aldaa', async () => {
    await joloochHadgalah({ id: JID, ner: 'Бат', uusgesen: T0, burtgegdsen: false });
    await aylalUusgeh('a1');
    const s = huuramchServer([new TypeError('offline')]);
    expect((await ilgeeh({ fetch: s.f })).tuluv).toBe('tur_aldaa');
  });

  it('нэгэн зэрэг хоёр синк явахгүй', async () => {
    await aylalUusgeh('a1');
    let tsuullah!: () => void;
    const tsuul = new Promise<void>((res) => { tsuullah = res; });
    const s = huuramchServer();
    const udaan = (async (u: string | URL | Request, i?: RequestInit) => {
      await tsuul;
      return s.f(u, i);
    }) as typeof fetch;

    const p1 = ilgeeh({ fetch: udaan });
    const p2 = await ilgeeh({ fetch: udaan });
    expect(p2.tuluv).toBe('yawj_baina');
    tsuullah();
    expect((await p1).tuluv).toBe('duussan');
    expect(s.duudalt).toHaveLength(1);
  });

  it('илгээж байх үед аялал өөрчлөгдвөл "илгээсэн" болгохгүй (oorchlogdson)', async () => {
    await aylalUusgeh('a1', false);
    const s = huuramchServer();
    const udaan = (async (u: string | URL | Request, i?: RequestInit) => {
      await aylalShinechleh('a1', { duussan: T0 + 99 });   // илгээлтийн дундуур аялал дуусав
      return s.f(u, i);
    }) as typeof fetch;

    await ilgeeh({ fetch: udaan });
    expect((await aylalAvah('a1'))?.ilgeesen).toBe(false);
    expect((await ilgeehTooluurAvah()).aylal).toBe(1);

    await ilgeeh({ fetch: s.f });
    expect((s.duudalt.at(-1)?.body as SyncOrolt).aylal[0].duussan).toBe(T0 + 99);
    expect((await aylalAvah('a1'))?.ilgeesen).toBe(true);
  });

  it('нэг үйл явдлыг давхар илгээсэн ч IDB-д нэг л мөр', async () => {
    await aylalUusgeh('a1');
    await yavdalNemeh('a1', 3);
    await yavdalNemeh('a1', 3);                  // ижил ID — дарж бичнэ
    expect(await yadargaaAylalaar('a1')).toHaveLength(3);
  });
});

describe('duusaaguiAylalHaah', () => {
  it('дуусаагүй аяллыг сүүлийн амьд тэмдгээр хаана, дахин илгээгдэнэ', async () => {
    const { duusaaguiAylalHaah } = await import('./sanah');
    await aylalUusgeh('a1', false);
    await aylalShinechleh('a1', { suuld_idevhtei: T0 + 120_000 });
    await aylalUusgeh('a2');                         // аль хэдийн дууссан
    expect(await duusaaguiAylalHaah()).toBe(1);
    expect((await aylalAvah('a1'))?.duussan).toBe(T0 + 120_000);
    expect((await aylalAvah('a2'))?.duussan).toBe(T0 + 60_000);
    expect(await duusaaguiAylalHaah()).toBe(0);
  });
});

describe('ilgeeh — нэг хүсэлтэд муу аялал холилдсон', () => {
  it('400 → аялал тус бүрээр дахин илгээж, зөвхөн муу нь алдаатай болно', async () => {
    await aylalUusgeh('bad-aylal');
    await aylalUusgeh('good-aylal');
    await yavdalNemeh('bad-aylal', 3);
    await yavdalNemeh('good-aylal', 4);

    const duudalt: SyncOrolt[] = [];
    const f = (async (_u: string | URL | Request, i?: RequestInit) => {
      const b = JSON.parse(String(i?.body)) as SyncOrolt;
      duudalt.push(b);
      if (b.aylal.some((a) => a.id === 'bad-aylal')) return json({ aldaa: ['bad-aylal: ehelsen буруу'] }, 400);
      return json({ hadgalsan: {} });
    }) as typeof fetch;

    const r = await ilgeeh({ fetch: f });
    expect(r.tuluv).toBe('aldaatai');
    expect(r.ilgeesenYadargaa).toBe(4);
    expect((await aylalAvah('good-aylal'))?.ilgeesen).toBe(true);
    expect((await aylalAvah('bad-aylal'))?.aldaa).toBe('bad-aylal: ehelsen буруу');
    // 1 нэгдсэн + 2 салгасан хүсэлт
    expect(duudalt.map((d) => d.aylal.length)).toEqual([2, 1, 1]);
    expect(await ilgeehTooluurAvah()).toMatchObject({ yadargaa: 0, aylal: 0, aldaatai: 1 });
  });
});
