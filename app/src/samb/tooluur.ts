/**
 * Самбарын цэвэр логик — API-ийн хариунаас дэлгэцийн утга бодно.
 * worker/public/index.html-ийн tilesRender-ээс шилжүүлсэн.
 */
import type { TsagaarMur } from '../api/turul';

export interface SonirholtoiTsag {
  /** Хайрцгийн нэр — үнэнчээр нэрлэнэ */
  ner: string;
  tail: string;
  tsag: number | null;
  /** Давтагдсан хэв маяг мөн эсэх (улаанаар харуулах) */
  erdsel: boolean;
}

/**
 * Гурав дахь хайрцаг нь юу харуулахаас хамааран НЭР нь өөрчлөгдөнө.
 *
 * Давтагдсан хэв маяг байхгүй үед "эрсдэлтэй цаг" гэж нэрлэвэл хэт хэлсэн
 * болно — тэнцүү илрэлтэй цагуудаас дурын нэгийг сонгоод эрсдэл гэж зарлах нь
 * худал. Тийм үед зүгээр л хамгийн олон илрэлтэй цаг гэж нэрлэнэ.
 */
export function sonirholtoiTsag(tsagaar: TsagaarMur[]): SonirholtoiTsag {
  const erdseltei = tsagaar.filter((r) => r.erdsel)
    .sort((a, b) => b.udur - a.udur || b.too - a.too)[0];
  const oroil = [...tsagaar].sort((a, b) => b.too - a.too)[0];

  if (erdseltei) {
    return {
      ner: 'Эрсдэлтэй цаг',
      tail: `${erdseltei.udur} өөр өдөр давтагдсан`,
      tsag: erdseltei.tsag_tool,
      erdsel: true,
    };
  }
  if (oroil) {
    return {
      ner: 'Хамгийн олон илрэл',
      tail: `${oroil.too} илрэл · давтагдаагүй`,
      tsag: oroil.tsag_tool,
      erdsel: false,
    };
  }
  return { ner: 'Эрсдэлтэй цаг', tail: 'өгөгдөл алга', tsag: null, erdsel: false };
}

export interface BaganaMur {
  tsag: number;
  too: number;
  udur: number;
  erdsel: boolean;
  /** 0..100 — баганын өндөр (хамгийн өндөр = 100) */
  undur: number;
}

/** 24 цагийн багана. Өгөгдөлгүй цаг тэг утгатай. */
export function tsagiinBagana(tsagaar: TsagaarMur[]): { bagana: BaganaMur[]; deed: number } {
  const map = new Map(tsagaar.map((r) => [r.tsag_tool, r]));
  const deed = Math.max(1, ...tsagaar.map((r) => r.too));
  const bagana = Array.from({ length: 24 }, (_, t): BaganaMur => {
    const r = map.get(t);
    const too = r ? r.too : 0;
    return {
      tsag: t, too, udur: r ? r.udur : 0, erdsel: r ? r.erdsel : false,
      undur: (too / deed) * 100,
    };
  });
  return { bagana, deed };
}
