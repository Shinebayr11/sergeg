/**
 * Жолоочийн апп ("/") — аялал эхлүүлэх, илрүүлэлт, синкийн төлөв.
 */
import { Anhaaruulga } from '../components/Anhaaruulga';
import { AylalJagsaalt } from '../components/AylalJagsaalt';
import { BurtgelForm } from '../components/BurtgelForm';
import { IlgeehKarta } from '../components/IlgeehKarta';
import { Nav } from '../components/Nav';
import { Onoo } from '../components/Onoo';
import { TohirgooKarta } from '../components/TohirgooKarta';
import { YavdalLog } from '../components/YavdalLog';
import { useAylal } from '../hook/useAylal';
import { useAylalJagsaalt } from '../hook/useAylalJagsaalt';
import { useIlgeeh } from '../hook/useIlgeeh';
import { useJolooch } from '../hook/useJolooch';
import { useCallback, useRef } from 'react';
import { useTohirgoo } from '../hook/tohirgoo';

export function Jolooch({ harah }: { harah: boolean }) {
  const [tohirgoo, oorchloh] = useTohirgoo();
  const aylalJagsaalt = useAylalJagsaalt();

  const jolooch = useJolooch();
  // Аялал дуусахад синк ажиллуулна. useAylal ба useIlgeeh хоорондоо
  // хамаарахгүйн тулд ref-ээр холбоно.
  const duussanRef = useRef<() => void>(() => {});
  const a = useAylal(
    jolooch?.id, tohirgoo, () => duussanRef.current(),
    useCallback(() => oorchloh({ duugui: false }), [oorchloh]),
  );
  const ilgeeh = useIlgeeh(a.tuluv === 'yawj');
  duussanRef.current = () => { void ilgeeh.odoo(); };

  const yawj = a.tuluv === 'yawj';
  const achaalj = a.tuluv === 'achaalj';
  const h = a.haragdah;

  return (
    <div className="jolooch-huudas" hidden={!harah}>
      <main>
        <header>
          <h1>Сэргэг</h1>
          <div className="controls">
            <Nav />
          </div>
        </header>

        <Anhaaruulga />

        {jolooch === null ? null : !jolooch ? (
          <BurtgelForm />
        ) : (
          <>
            <section className="card">
              <div className={`harah ${yawj ? '' : 'baihgui'}`}>
                <canvas ref={a.canvasRef} width={640} height={480} />
              </div>
              <video ref={a.videoRef} className="nuugdsan" playsInline muted />

              <div className={`tolow ${yawj ? h.tolow.angi : ''}`} role="status">
                <i />
                <span>
                  {achaalj ? 'Загвар, камер бэлдэж байна…'
                    : yawj ? h.tolow.bichig
                    : `Сайн байна уу, ${jolooch.ner}. Аялал эхлэхэд бэлэн.`}
                </span>
              </div>

              {yawj && tohirgoo.duugui && (
                <div className="duugui-bannar" role="alert">
                  <b>Дуут дохио унтарсан байна — ядаргааны дохио дуугарахгүй.</b>
                  <button onClick={() => oorchloh({ duugui: false })}>Асаах</button>
                </div>
              )}

              {yawj && (
                <>
                  <Onoo onoo={h.onoo} hesguud={h.hesguud} />
                  <div className="toonuud">
                    <div><b>{h.yavdalToo}</b><span>үйл явдал</span></div>
                    <div><b>{h.anivch}</b><span>анивчилт</span></div>
                    <div><b>{h.perclos === null ? '—' : `${Math.round(h.perclos)}%`}</b><span>PERCLOS</span></div>
                  </div>
                  {a.bairshilBaigaa === false && (
                    <p className="hint">Байршил өгөгдөөгүй — үйл явдал байршилгүй хадгалагдана.</p>
                  )}
                </>
              )}

              {a.aldaa && <p className="sereemj-aldaa" role="alert">{a.aldaa}</p>}

              {yawj ? (
                <button className="tom duusgah" onClick={() => void a.duusgah()}>Аялал дуусгах</button>
              ) : (
                <button className="tom" disabled={achaalj} onClick={a.ehluuleh}>
                  {achaalj ? 'Бэлдэж байна…' : 'Аялал эхлүүлэх'}
                </button>
              )}
              {!yawj && !achaalj && (
                <p className="shiidver-harah">Камер асна, нүүр тань төхөөрөмж дээр л боловсруулагдана —
                  видео серверт явахгүй.</p>
              )}
            </section>

            {yawj && (
              <section className="card">
                <h2>Энэ аяллын илрэл</h2>
                <YavdalLog log={a.log} />
              </section>
            )}

            <IlgeehKarta s={ilgeeh} jolooch={jolooch} />

            <TohirgooKarta h={h} gerel={a.gerel} yawj={yawj} tohirgoo={tohirgoo}
              oorchloh={oorchloh} dohio={a.dohio}
              tohiruulah={a.tohiruulah} bosgoTavih={a.bosgoTavih} />

            <AylalJagsaalt aylal={aylalJagsaalt} />
          </>
        )}
      </main>
    </div>
  );
}
