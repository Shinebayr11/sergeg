import { tsagHH } from '../api/format';
import { TOROL_NER } from '../engine/tohirgoo';
import type { YavdalLogMur } from '../hook/useAylal';

/** Энэ аяллын үйл явдлууд (шинэ нь дээрээ). */
export function YavdalLog({ log }: { log: YavdalLogMur[] }) {
  if (log.length === 0) return <p className="hooson-medee">Илрэл бүртгэгдээгүй.</p>;
  return (
    <div className="log">
      {log.map((y) => (
        <div className="log-mur" key={y.id}>
          <span className="log-tsag">{tsagHH(y.tsag)}</span>
          <span className="log-torol anhaaral">{TOROL_NER[y.torol]} · зэрэг {y.zereg}</span>
          <span className="log-tail">{y.tail}</span>
        </div>
      ))}
    </div>
  );
}
