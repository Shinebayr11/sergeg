/** Хэрэглэгчийн тохиргоо — localStorage-д хадгална. */
import { useCallback, useState } from 'react';
import type { DohioSongolt } from '../engine/tohirgoo';

export interface HeregleegchTohirgoo {
  dohioSongolt: DohioSongolt;
  urgeljBosgo: number;
  duugui: boolean;
}

const TYLK = 'sergeg.tohirgoo';
const ANHDAGCH: HeregleegchTohirgoo = { dohioSongolt: 'ear', urgeljBosgo: 500, duugui: false };

function unshih(): HeregleegchTohirgoo {
  try {
    const s = localStorage.getItem(TYLK);
    if (s) {
      const o = JSON.parse(s) as Partial<HeregleegchTohirgoo>;
      return {
        dohioSongolt: o.dohioSongolt === 'blink' ? 'blink' : 'ear',
        urgeljBosgo: typeof o.urgeljBosgo === 'number' ? o.urgeljBosgo : ANHDAGCH.urgeljBosgo,
        duugui: false, // дуугүйг хадгалахгүй — үргэлж асаалттай эхэлнэ
      };
    }
  } catch { /* эвдэрсэн утга — анхдагчаар */ }
  return { ...ANHDAGCH };
}

export function useTohirgoo(): [HeregleegchTohirgoo, (p: Partial<HeregleegchTohirgoo>) => void] {
  const [t, setT] = useState<HeregleegchTohirgoo>(unshih);
  const oorchloh = useCallback((p: Partial<HeregleegchTohirgoo>) => {
    setT((omno) => {
      const shine = { ...omno, ...p };
      // Дуугүй (duugui) сонголтыг ХАДГАЛАХГҮЙ: дахин ачаалахад дуу асаалттай болно
      const { duugui: _d, ...hadgalah } = shine;
      try { localStorage.setItem(TYLK, JSON.stringify(hadgalah)); } catch { /* хадгалж чадсангүй */ }
      return shine;
    });
  }, []);
  return [t, oorchloh];
}
