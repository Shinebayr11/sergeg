/**
 * Синкийн ачааллыг үүсгэх цэвэр функцүүд — IndexedDB, fetch-ээс хамааралгүй.
 *
 * Сервер нэг хүсэлтэд 500-аас олон үйл явдал хүлээн авдаггүй (worker/src/index.ts
 * DEEDJ_YAVDAL). Тиймээс бид аяллуудыг ≤ 500 үйл явдалтай хүсэлт болгон хуваана.
 */
import type { AylalOrolt, SyncOrolt, YadargaaOrolt } from '../api/turul';
import type { IlgeehGedeg } from './sanah';
import type { AylalMur, YadargaaMur } from './turul';

/** Сервертэй таарах хязгаар. */
export const DEEDJ_YAVDAL = 500;

export function yadargaaOrolt(y: YadargaaMur): YadargaaOrolt {
  const o: YadargaaOrolt = { id: y.id, tsag: y.tsag, torol: y.torol, zereg: y.zereg };
  if (y.itgel !== null && Number.isFinite(y.itgel)) o.itgel = y.itgel;
  if (y.lat !== null) o.lat = y.lat;
  if (y.lon !== null) o.lon = y.lon;
  return o;
}

export function aylalOrolt(a: AylalMur, yadargaa: YadargaaMur[]): AylalOrolt {
  const o: AylalOrolt = { id: a.id, ehelsen: a.ehelsen };
  if (a.duussan !== undefined) o.duussan = a.duussan;
  if (a.ehleh_lat !== undefined) o.ehleh_lat = a.ehleh_lat;
  if (a.ehleh_lon !== undefined) o.ehleh_lon = a.ehleh_lon;
  if (a.duusah_lat !== undefined) o.duusah_lat = a.duusah_lat;
  if (a.duusah_lon !== undefined) o.duusah_lon = a.duusah_lon;
  if (a.km !== undefined) o.km = a.km;
  o.yadargaa = yadargaa.map(yadargaaOrolt);
  return o;
}

/** Нэг хүсэлт + түүнд хамаарах ID-ууд (амжилттай бол тэмдэглэхэд). */
export interface IlgeehHuselt {
  achaa: SyncOrolt;
  yadargaaIds: string[];
  /** Хүсэлтэд орсон аяллууд ба тэдгээрийг уншсан үеийн oorchlogdson */
  aylal: { id: string; oorchlogdson: number }[];
  yadargaaToo: number;
}

/**
 * Аялал бүрийг ≤ `deedj` үйл явдалтай хүсэлтүүдэд хуваана.
 *
 * - Хоосон аялал (үйл явдалгүй) мөн ганц `AylalOrolt` болж явна
 *   (duussan шинэчлэхэд хэрэгтэй).
 * - 500-аас олон үйл явдалтай нэг аяллыг хэд хэдэн хүсэлтэд хуваахад
 *   аяллын мөр бүрт давтагдана — сервер `ON CONFLICT DO UPDATE` тул аюулгүй.
 * - Нэг хүсэлтэд өөр өөр аяллууд хамт орж болно.
 */
export function huselteerHuvaah(
  joloochId: string,
  gedeg: IlgeehGedeg[],
  deedj: number = DEEDJ_YAVDAL,
): IlgeehHuselt[] {
  const huseltuud: IlgeehHuselt[] = [];
  let odoo: IlgeehHuselt | null = null;

  const shine = (): IlgeehHuselt => {
    const h: IlgeehHuselt = {
      achaa: { jolooch_id: joloochId, aylal: [] },
      yadargaaIds: [],
      aylal: [],
      yadargaaToo: 0,
    };
    huseltuud.push(h);
    return h;
  };

  for (const g of gedeg) {
    let hasaa = 0;
    do {
      if (!odoo || odoo.yadargaaToo >= deedj) odoo = shine();
      const bos = deedj - odoo.yadargaaToo;
      const heseg = g.yadargaa.slice(hasaa, hasaa + bos);
      hasaa += heseg.length;

      odoo.achaa.aylal.push(aylalOrolt(g.aylal, heseg));
      odoo.yadargaaToo += heseg.length;
      for (const y of heseg) odoo.yadargaaIds.push(y.id);
      if (!odoo.aylal.some((a) => a.id === g.aylal.id)) {
        odoo.aylal.push({ id: g.aylal.id, oorchlogdson: g.aylal.oorchlogdson });
      }
    } while (hasaa < g.yadargaa.length);
  }
  return huseltuud;
}
