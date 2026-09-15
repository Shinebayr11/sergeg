/**
 * Хөгжүүлэлтийн жишээ өгөгдөл үүсгэнэ.
 *
 * Цагийг одоогийн огнооноос ухарч тооцдог тул хэдэн сарын дараа
 * ажиллуулсан ч 30 хоногийн цонхонд багтана.
 *
 *   node tool/seed.mjs
 */
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DAY = 86400000;
const odoo = Date.now();

/** Улаанбаатарын цагийг (UTC+8) unix ms болгоно. */
const ub = (honogOmno, tsag, min = 0) => {
  const d = new Date(odoo - honogOmno * DAY);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), tsag - 8, min);
};

const jolooch = [
  { id: 'j1', ner: 'Батбаяр', utas: '99001122', baiguullaga: 'Тээвэр ХХК' },
  { id: 'j2', ner: 'Оюунаа', utas: '99334455', baiguullaga: 'Тээвэр ХХК' },
];

/**
 * [жолооч, хоногийн өмнө, УБ цаг, төрөл, зэрэг]
 *
 * j1 — урт замын жолооч. 03:00 цагт 5 өөр өдөр ядарсан тул
 *      давтагдсан хэв маяг болж графт бичигдэнэ.
 * j2 — өдрийн жолооч. Тараагдсан, давтагдсан хэв маяггүй.
 */
const yavdal = [
  ['j1', 3, 3, 'nud_aniult', 3],
  ['j1', 6, 3, 'nud_aniult', 2],
  ['j1', 10, 3, 'tolgoi_unah', 3],
  ['j1', 13, 3, 'nud_aniult', 2],
  ['j1', 18, 3, 'evsheeh', 1],
  ['j1', 5, 15, 'evsheeh', 1],
  ['j1', 12, 15, 'evsheeh', 1],
  ['j2', 4, 14, 'evsheeh', 1],
  ['j2', 8, 9, 'nud_aniult', 2],
  ['j2', 15, 16, 'tolgoi_unah', 2],
];

const q = (v) => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);
const mur = [];

mur.push('DELETE FROM yadargaa;', 'DELETE FROM aylal;', 'DELETE FROM jolooch;',
         'DELETE FROM holboos;', 'DELETE FROM zangilaa;');

for (const j of jolooch) {
  mur.push(`INSERT INTO jolooch (id,ner,utas,baiguullaga,uusgesen) VALUES ` +
    `(${q(j.id)},${q(j.ner)},${q(j.utas)},${q(j.baiguullaga)},${odoo - 60 * DAY});`);
}

// Үйл явдал бүр өөрийн аялалтай — нэг аялал 14 хоног үргэлжлэхгүй.
yavdal.forEach(([jid, honog, tsag, torol, zereg], i) => {
  const t = ub(honog, tsag);
  const aylalId = `a${i + 1}`;
  const ehelsen = t - 4 * 3600000;
  const duussan = t + 2 * 3600000;
  const km = 180 + i * 47;

  mur.push(`INSERT INTO aylal (id,jolooch_id,ehelsen,duussan,km,hureelen_irsen) VALUES ` +
    `(${q(aylalId)},${q(jid)},${ehelsen},${duussan},${km},${duussan + 600000});`);
  mur.push(`INSERT INTO yadargaa (id,aylal_id,jolooch_id,tsag,torol,zereg,itgel,hureelen_irsen) VALUES ` +
    `(${q('y' + (i + 1))},${q(aylalId)},${q(jid)},${t},${q(torol)},${zereg},` +
    `${(0.72 + (i % 5) * 0.05).toFixed(2)},${duussan + 600000});`);
});

const zam = join(tmpdir(), `sergeg-seed-${process.pid}.sql`);
writeFileSync(zam, mur.join('\n'), 'utf8');

execFileSync('npx', ['wrangler', 'd1', 'execute', 'sergeg', '--local', `--file=${zam}`],
  { stdio: ['ignore', 'ignore', 'inherit'] });

console.log(`Жишээ өгөгдөл: ${jolooch.length} жолооч, ${yavdal.length} аялал/үйл явдал.`);
console.log('Хэв маягийн дүн шинжилгээг ажиллуулж графыг дүүргэнэ үү (README үзнэ үү).');
