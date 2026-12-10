import { useEffect, useState } from 'react';
import { joloochAvah, sanahSonsoh } from '../sync/sanah';
import type { JoloochMur } from '../sync/turul';

/** Энэ төхөөрөмжийн жолооч (бүртгэгдээгүй бол undefined). `ачаалж байна` үед null. */
export function useJolooch(): JoloochMur | undefined | null {
  const [j, setJ] = useState<JoloochMur | undefined | null>(null);
  useEffect(() => {
    let hudal = false;
    const ach = () => { void joloochAvah().then((x) => { if (!hudal) setJ(x); }); };
    ach();
    const off = sanahSonsoh(ach);
    return () => { hudal = true; off(); };
  }, []);
  return j;
}
