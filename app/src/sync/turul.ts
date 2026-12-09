/** IndexedDB-д хадгалах мөрүүд. Серверийн мөрөөс ялгаатай нь синкийн төлөвтэй. */
import type { YadargaaTorol } from '../engine/tohirgoo';

export interface JoloochMur {
  id: string;
  ner: string;
  utas?: string;
  baiguullaga?: string;
  uusgesen: number;
  /** Сервер дээр бүртгэгдсэн эсэх (POST /api/jolooch амжилттай болсон) */
  burtgegdsen: boolean;
  /** Сүүлд амжилттай синк хийсэн цаг */
  suuld_ilgeesen?: number;
  /** Бүртгэлийн алдаа (сервер 400 өгсөн) */
  aldaa?: string;
}

export interface AylalMur {
  id: string;
  jolooch_id: string;
  ehelsen: number;
  duussan?: number;
  ehleh_lat?: number;
  ehleh_lon?: number;
  duusah_lat?: number;
  duusah_lon?: number;
  km?: number;
  /** Аяллын мөр сервер дээр хамгийн сүүлийн өөрчлөлтөөрөө байгаа эсэх */
  ilgeesen: boolean;
  /** Өөрчлөлт бүрд өсдөг тоо — илгээж байх үед өөрчлөгдсөнийг таних */
  oorchlogdson: number;
  /** Аялал явж байх үеийн "амьд" тэмдэг — апп гэнэт хаагдсан үед дуусах цагийг тааж болно */
  suuld_idevhtei?: number;
  /** Сервер 400 өгсөн бол тэр алдаа — автомат синк үүнийг алгасна */
  aldaa?: string;
}

export interface YadargaaMur {
  id: string;
  aylal_id: string;
  tsag: number;
  torol: YadargaaTorol;
  zereg: number;
  itgel: number | null;
  lat: number | null;
  lon: number | null;
  /** Дэлгэц дээр харуулах товч тайлбар (серверт явуулахгүй) */
  tail?: string;
  ilgeesen: boolean;
}
