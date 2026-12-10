import { useEffect, useState } from 'react';
import { aylalTailanAvah, sanahSonsoh, type AylalTailan } from '../sync/sanah';

/** Локалд хадгалсан аяллууд. Хадгалалт өөрчлөгдөх бүрд шинэчлэгдэнэ. */
export function useAylalJagsaalt(): AylalTailan[] {
  const [jagsaalt, setJagsaalt] = useState<AylalTailan[]>([]);
  useEffect(() => {
    let hudal = false;
    const ach = () => {
      void aylalTailanAvah().then((j) => { if (!hudal) setJagsaalt(j); });
    };
    ach();
    const off = sanahSonsoh(ach);
    return () => { hudal = true; off(); };
  }, []);
  return jagsaalt;
}
