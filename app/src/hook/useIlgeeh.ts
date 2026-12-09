/**
 * Синкийг хэзээ ажиллуулахыг шийднэ:
 *   - апп нээгдэхэд (эхлээд дуусаагүй аяллыг хаана)
 *   - `online` үйл явдал
 *   - аялал дуусахад (дуудагч `odoo()` дуудна)
 *   - аялал явж байхад 60 сек тутамд (сүлжээ байвал)
 *   - гар товчоор
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ilgeeh, ilgeehYawjSonsoh, type IlgeehUr } from '../sync/ilgeeh';
import {
  duusaaguiAylalHaah, ilgeehTooluurAvah, sanahSonsoh, type IlgeehTooluur,
} from '../sync/sanah';
import { useOnline } from './useOnline';

const ILGEEH_HOROO_MS = 60_000;

export interface IlgeehTuluvUtga {
  online: boolean;
  yawj: boolean;
  tooluur: IlgeehTooluur;
  suuldUr: IlgeehUr | null;
  odoo: (daahinOroldoh?: boolean) => Promise<void>;
}

export function useIlgeeh(aylalYawj: boolean): IlgeehTuluvUtga {
  const online = useOnline();
  const [yawj, setYawj] = useState(false);
  const [tooluur, setTooluur] = useState<IlgeehTooluur>({ yadargaa: 0, aylal: 0, aldaatai: 0 });
  const [suuldUr, setSuuldUr] = useState<IlgeehUr | null>(null);
  const onlineRef = useRef(online);
  onlineRef.current = online;

  const shinechleh = useCallback(async () => {
    setTooluur(await ilgeehTooluurAvah());
  }, []);

  // Хадгалалт өөрчлөгдөх бүрд тоолуурыг шинэчилнэ
  useEffect(() => {
    void shinechleh();
    return sanahSonsoh(() => { void shinechleh(); });
  }, [shinechleh]);

  useEffect(() => ilgeehYawjSonsoh(setYawj), []);

  const odoo = useCallback(async (daahinOroldoh = false) => {
    if (!navigator.onLine && !daahinOroldoh) return;
    const ur = await ilgeeh({ daahinOroldoh });
    if (ur.tuluv !== 'yawj_baina') setSuuldUr(ur);
    await shinechleh();
  }, [shinechleh]);

  // Апп нээгдэхэд: дуусаагүй аяллыг хаагаад илгээнэ
  useEffect(() => {
    void (async () => {
      await duusaaguiAylalHaah();
      await odoo();
    })();
  }, [odoo]);

  // Сүлжээ орж ирэхэд
  useEffect(() => {
    if (online) void odoo();
  }, [online, odoo]);

  // Аялал явж байхад 60 сек тутамд
  useEffect(() => {
    if (!aylalYawj) return;
    const t = setInterval(() => {
      if (onlineRef.current) void odoo();
    }, ILGEEH_HOROO_MS);
    return () => clearInterval(t);
  }, [aylalYawj, odoo]);

  return { online, yawj, tooluur, suuldUr, odoo };
}
