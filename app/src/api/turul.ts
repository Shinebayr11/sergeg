/**
 * Серверийн API-ийн төрлүүд — worker/src/index.ts-ийн гэрээтэй таарна.
 * Серверийн кодыг өөрчилбөл энд мөн засна.
 */
import type { YadargaaTorol } from '../engine/tohirgoo';

export interface YadargaaOrolt {
  id: string;
  tsag: number;
  torol: YadargaaTorol;
  zereg: number;
  itgel?: number;
  lat?: number;
  lon?: number;
  bichleg_tlhuur?: string;
}

export interface AylalOrolt {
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

export interface SyncOrolt {
  jolooch_id: string;
  aylal: AylalOrolt[];
}

export interface JoloochBurtgel {
  id: string;
  ner: string;
  utas?: string;
  baiguullaga?: string;
}

// ── Самбар ───────────────────────────────────────────────────────────

export interface JoloochJagsaalt {
  id: string;
  ner: string;
  baiguullaga: string | null;
  yadargaa: number;
}

export interface TsagaarMur {
  tsag_tool: number;
  too: number;
  udur: number;
  erdsel: boolean;
}

export interface TorloorMur {
  torol: string;
  too: number;
}

export interface Toim {
  jolooch_id: string;
  honog: number;
  bosgo: number;
  niit: { yadargaa: number; aylal: number };
  tsagaar: TsagaarMur[];
  torlooor: TorloorMur[];
}

export interface ErdselHolboos {
  torol: string;
  ner: string;
  holboos: string;
  jin: number;
  shinj: { too: number; udur: number } | null;
}

export interface Erdsel {
  jolooch_id: string;
  holboos: ErdselHolboos[];
}
