/**
 * Сэргэг — аялалын лог хүлээж авах, хэв маяг олох Worker.
 *
 * Энд илрүүлэлт хийгдэхгүй. Илрүүлэлт бүхэлдээ төхөөрөмж дээр,
 * офлайн ажиллана (docs/shiidwer.md, Ш-1).
 */

export interface Env {
  DB: D1Database;
  BICHLEG: R2Bucket;
}

/**
 * Монгол улс UTC+8, зуны цаг байхгүй.
 * Анхаар: УБ–Эрээн, УБ–Кяхта маршрут хил давдаг. Хэрэв хилийн цаана
 * үргэлжлэх бол энэ тогтмолыг жолооч эсвэл аялал тус бүрийн
 * тохиргоо болгож солино.
 */
const TSAG_BUS = '+8 hours';

const TOROL = ['nud_aniult', 'evsheeh', 'tolgoi_unah', 'nuur_aldagdsan'] as const;
type Torol = (typeof TOROL)[number];

/** Нэг хүсэлтэд хүлээж авах хамгийн их үйл явдал. */
const DEEDJ_YAVDAL = 500;

/**
 * Хэдэн өөр өдөр ижил цагт ядарвал "давтагдсан хэв маяг" гэж үзэх вэ.
 * Cron дүн шинжилгээ ба самбар хоёул үүнийг ашиглана — хоёр газар
 * тусад нь бичвэл сална.
 */
const DAVTAGDAH_BOSGO = 3;

interface YadargaaOrolt {
  id: string;
  tsag: number;
  torol: Torol;
  zereg: number;
  itgel?: number;
  lat?: number;
  lon?: number;
  bichleg_tlhuur?: string;
}

interface AylalOrolt {
  id: string;
  ehelsen: number;
  duussan?: number;
  ehleh_lat?: number;
  ehleh_lon?: number;
  duusah_lat?: number;
  duusah_lon?: number;
  km?: number;
  yadargaa?: YadargaaOrolt[];
}

interface SyncOrolt {
  jolooch_id: string;
  aylal: AylalOrolt[];
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

function aldaa(message: string, status = 400): Response {
  return json({ aldaa: message }, status);
}

function isUuid(v: unknown): v is string {
  return typeof v === 'string' && v.length >= 8 && v.length <= 64;
}

function isTsag(v: unknown): v is number {
  // 2020-01-01-ээс хойш, ирээдүйд 1 хоногоос хол биш.
  return typeof v === 'number' && Number.isFinite(v)
    && v > 1577836800000 && v < Date.now() + 86400000;
}

/** Синк ачааллыг шалгана. Алдааны жагсаалт буцаана, хоосон бол зөв. */
function shalgah(o: SyncOrolt): string[] {
  const a: string[] = [];
  if (!isUuid(o.jolooch_id)) a.push('jolooch_id буруу');
  if (!Array.isArray(o.aylal)) {
    a.push('aylal массив байх ёстой');
    return a;
  }

  let niit = 0;
  for (const t of o.aylal) {
    if (!isUuid(t.id)) a.push('аяллын id буруу');
    if (!isTsag(t.ehelsen)) a.push(`${t.id}: ehelsen буруу`);
    if (t.duussan !== undefined && !isTsag(t.duussan)) {
      a.push(`${t.id}: duussan буруу`);
    }
    if (t.duussan !== undefined && t.duussan < t.ehelsen) {
      a.push(`${t.id}: duussan нь ehelsen-ээс өмнө байна`);
    }

    for (const y of t.yadargaa ?? []) {
      niit++;
      if (!isUuid(y.id)) a.push('үйл явдлын id буруу');
      if (!isTsag(y.tsag)) a.push(`${y.id}: tsag буруу`);
      if (!TOROL.includes(y.torol)) a.push(`${y.id}: torol буруу`);
      if (!Number.isInteger(y.zereg) || y.zereg < 1 || y.zereg > 3) {
        a.push(`${y.id}: zereg 1..3 байх ёстой`);
      }
    }
  }

  if (niit > DEEDJ_YAVDAL) {
    a.push(`нэг хүсэлтэд ${DEEDJ_YAVDAL}-аас олон үйл явдал багтахгүй`);
  }
  return a;
}

/**
 * Аялал ба үйл явдлыг хадгална.
 *
 * Давхардлаас хамгаалалт: төхөөрөмж ижил багцыг дахин илгээж болно
 * (сүлжээ тасарсан, хариу ирээгүй). ON CONFLICT DO NOTHING нь үүнийг
 * аюулгүй болгоно — Ш-2 шийдвэр.
 */
async function hadgalah(env: Env, o: SyncOrolt): Promise<{ aylal: number; yadargaa: number }> {
  const odoo = Date.now();
  const stmts: D1PreparedStatement[] = [];

  const aylalSql = env.DB.prepare(
    `INSERT INTO aylal (id, jolooch_id, ehelsen, duussan, ehleh_lat, ehleh_lon,
                        duusah_lat, duusah_lon, km, hureelen_irsen)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       duussan    = COALESCE(excluded.duussan, aylal.duussan),
       duusah_lat = COALESCE(excluded.duusah_lat, aylal.duusah_lat),
       duusah_lon = COALESCE(excluded.duusah_lon, aylal.duusah_lon),
       km         = COALESCE(excluded.km, aylal.km)`
  );

  const yadargaaSql = env.DB.prepare(
    `INSERT INTO yadargaa (id, aylal_id, jolooch_id, tsag, torol, zereg,
                           itgel, lat, lon, bichleg_tlhuur, hureelen_irsen)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO NOTHING`
  );

  let yadargaaToo = 0;
  for (const t of o.aylal) {
    stmts.push(aylalSql.bind(
      t.id, o.jolooch_id, t.ehelsen, t.duussan ?? null,
      t.ehleh_lat ?? null, t.ehleh_lon ?? null,
      t.duusah_lat ?? null, t.duusah_lon ?? null,
      t.km ?? null, odoo
    ));

    for (const y of t.yadargaa ?? []) {
      yadargaaToo++;
      stmts.push(yadargaaSql.bind(
        y.id, t.id, o.jolooch_id, y.tsag, y.torol, y.zereg,
        y.itgel ?? null, y.lat ?? null, y.lon ?? null,
        y.bichleg_tlhuur ?? null, odoo
      ));
    }
  }

  await env.DB.batch(stmts);
  return { aylal: o.aylal.length, yadargaa: yadargaaToo };
}

/** Жолоочийн товч байдал — цаг тутмын тархалттай. */
async function toim(env: Env, jolooch_id: string, honog: number) {
  const hyazgaar = Date.now() - honog * 86400000;

  const [niit, tsagaar, sulijees] = await env.DB.batch([
    env.DB.prepare(
      `SELECT COUNT(*) AS yadargaa, COUNT(DISTINCT aylal_id) AS aylal
       FROM yadargaa WHERE jolooch_id = ? AND tsag >= ?`
    ).bind(jolooch_id, hyazgaar),

    env.DB.prepare(
      `SELECT CAST(strftime('%H', tsag / 1000, 'unixepoch', ?) AS INTEGER) AS tsag_tool,
              COUNT(*) AS too,
              COUNT(DISTINCT date(tsag / 1000, 'unixepoch', ?)) AS udur
       FROM yadargaa WHERE jolooch_id = ? AND tsag >= ?
       GROUP BY tsag_tool ORDER BY tsag_tool`
    ).bind(TSAG_BUS, TSAG_BUS, jolooch_id, hyazgaar),

    env.DB.prepare(
      `SELECT torol, COUNT(*) AS too
       FROM yadargaa WHERE jolooch_id = ? AND tsag >= ?
       GROUP BY torol ORDER BY too DESC`
    ).bind(jolooch_id, hyazgaar),
  ]);

  return {
    jolooch_id,
    honog,
    bosgo: DAVTAGDAH_BOSGO,
    niit: niit.results[0] ?? { yadargaa: 0, aylal: 0 },
    // erdsel: энэ цагт хэд хэдэн өөр өдөр давтагдсан уу
    tsagaar: (tsagaar.results as { udur: number }[]).map((r) => ({
      ...r,
      erdsel: r.udur >= DAVTAGDAH_BOSGO,
    })),
    torlooor: sulijees.results,
  };
}

/**
 * Графаас жолоочийн давтагдсан хэв маягийг уншина.
 *
 * Cron нь энэ графыг бичдэг ч уншдаг зам байгаагүй — өөрөөр хэлбэл
 * дүн шинжилгээний үр дүн хаана ч харагдахгүй байсан.
 */
async function erdsel(env: Env, jolooch_id: string) {
  const { results } = await env.DB.prepare(
    `SELECT z.torol AS zangilaa_torol, z.ner, h.torol AS holboos_torol,
            h.jin, h.shinj
     FROM holboos h
     JOIN zangilaa z ON z.id = h.chig
     WHERE h.eh = ?
     ORDER BY h.jin DESC, z.ner`
  ).bind(`jolooch:${jolooch_id}`).all<{
    zangilaa_torol: string; ner: string; holboos_torol: string;
    jin: number; shinj: string | null;
  }>();

  return {
    jolooch_id,
    holboos: results.map((r) => ({
      torol: r.zangilaa_torol,
      ner: r.ner,
      holboos: r.holboos_torol,
      jin: r.jin,
      shinj: r.shinj ? JSON.parse(r.shinj) : null,
    })),
  };
}

/**
 * Хэв маяг олох: сүүлийн 21 хоногт нэг жолооч нэг цагт 3-аас олон
 * өөр өдөр ядарсан бол давтагдсан хэв маяг гэж үзнэ.
 *
 * Үр дүнг граф болгож хадгална — дараа нь "энэ маршрут дээр ямар
 * цагт эрсдэлтэй вэ" гэх мэт асуултад хариулна.
 */
async function hevMayagOloh(env: Env) {
  const hyazgaar = Date.now() - 21 * 86400000;

  const { results } = await env.DB.prepare(
    `SELECT jolooch_id,
            CAST(strftime('%H', tsag / 1000, 'unixepoch', ?) AS INTEGER) AS tsag_tool,
            COUNT(*) AS too,
            COUNT(DISTINCT date(tsag / 1000, 'unixepoch', ?)) AS udur
     FROM yadargaa
     WHERE tsag >= ?
     GROUP BY jolooch_id, tsag_tool
     HAVING udur >= ?
     ORDER BY too DESC`
  ).bind(TSAG_BUS, TSAG_BUS, hyazgaar, DAVTAGDAH_BOSGO).all<{
    jolooch_id: string; tsag_tool: number; too: number; udur: number;
  }>();

  if (results.length === 0) return { hev: 0 };

  const stmts: D1PreparedStatement[] = [];
  const zangilaaSql = env.DB.prepare(
    `INSERT INTO zangilaa (id, torol, ner, shinj) VALUES (?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET shinj = excluded.shinj`
  );
  const holboosSql = env.DB.prepare(
    `INSERT INTO holboos (eh, chig, torol, jin, shinj)
     VALUES (?, ?, 'davtagdsan', ?, ?)
     ON CONFLICT(eh, chig, torol) DO UPDATE SET
       jin = excluded.jin, shinj = excluded.shinj`
  );

  for (const r of results) {
    const jolNode = `jolooch:${r.jolooch_id}`;
    const tsagNode = `tsag_bus:${String(r.tsag_tool).padStart(2, '0')}`;

    stmts.push(zangilaaSql.bind(jolNode, 'jolooch', r.jolooch_id, null));
    stmts.push(zangilaaSql.bind(
      tsagNode, 'tsag_bus', `${String(r.tsag_tool).padStart(2, '0')}:00`, null
    ));
    // jin = хэдэн өөр өдөр давтагдсан. Энэ нь эрэмбэлэх хэмжүүр.
    stmts.push(holboosSql.bind(
      jolNode, tsagNode, r.udur, JSON.stringify({ too: r.too, udur: r.udur })
    ));
  }

  await env.DB.batch(stmts);
  return { hev: results.length };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const zam = url.pathname;

    if (zam === '/health') {
      return json({ ok: true });
    }

    // Жолоочийн жагсаалт — самбарын сонголтод хэрэгтэй
    if (zam === '/api/jolooch' && request.method === 'GET') {
      const { results } = await env.DB.prepare(
        `SELECT j.id, j.ner, j.baiguullaga, COUNT(y.id) AS yadargaa
         FROM jolooch j LEFT JOIN yadargaa y ON y.jolooch_id = j.id
         GROUP BY j.id, j.ner, j.baiguullaga
         ORDER BY yadargaa DESC, j.ner`
      ).all();
      return json({ jolooch: results });
    }

    // Шинэ жолооч бүртгэх
    if (zam === '/api/jolooch' && request.method === 'POST') {
      const b = await request.json<{ id?: string; ner?: string; utas?: string; baiguullaga?: string }>()
        .catch(() => null);
      if (!b || !isUuid(b.id) || typeof b.ner !== 'string' || b.ner.trim() === '') {
        return aldaa('id ба ner заавал хэрэгтэй');
      }
      await env.DB.prepare(
        `INSERT INTO jolooch (id, ner, utas, baiguullaga, uusgesen)
         VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`
      ).bind(b.id, b.ner.trim(), b.utas ?? null, b.baiguullaga ?? null, Date.now()).run();
      return json({ id: b.id }, 201);
    }

    // Офлайн хуримтлуулсан аялалыг илгээх
    if (zam === '/api/sync' && request.method === 'POST') {
      const b = await request.json<SyncOrolt>().catch(() => null);
      if (!b) return aldaa('JSON уншиж чадсангүй');

      const aldaanuud = shalgah(b);
      if (aldaanuud.length > 0) return json({ aldaa: aldaanuud }, 400);

      const bii = await env.DB.prepare('SELECT 1 FROM jolooch WHERE id = ?')
        .bind(b.jolooch_id).first();
      if (!bii) return aldaa('ийм жолооч бүртгэлгүй байна', 404);

      const uur = await hadgalah(env, b);
      return json({ hadgalsan: uur });
    }

    // Жолоочийн давтагдсан хэв маяг (граф)
    const mE = zam.match(/^\/api\/jolooch\/([^/]+)\/erdsel$/);
    if (mE && request.method === 'GET') {
      return json(await erdsel(env, decodeURIComponent(mE[1])));
    }

    // Жолоочийн товч байдал
    const m = zam.match(/^\/api\/jolooch\/([^/]+)\/toim$/);
    if (m && request.method === 'GET') {
      const honog = Number(url.searchParams.get('honog') ?? 30);
      if (!Number.isInteger(honog) || honog < 1 || honog > 365) {
        return aldaa('honog 1..365 байх ёстой');
      }
      return json(await toim(env, decodeURIComponent(m[1]), honog));
    }

    return aldaa('ийм зам байхгүй', 404);
  },

  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    const ur = await hevMayagOloh(env);
    console.log('хэв маягийн дүн шинжилгээ:', ur);
  },
} satisfies ExportedHandler<Env>;
