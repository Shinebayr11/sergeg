/**
 * MediaPipe Face Landmarker — tanilt.js-тэй ижил 1.0.1 хувилбар.
 *
 * WASM нь jsdelivr, загвар нь googleapis-аас ирнэ. Service worker энэ хоёрыг
 * CacheFirst-ээр хадгалдаг тул анх нэг удаа ачаалсны дараа офлайн ажиллана.
 * Сан том тул динамик import — апп-ын анхны ачаалалд орохгүй.
 */
import type { FaceLandmarker } from '@mediapipe/tasks-vision';

export const MEDIAPIPE_VERSION = '1.0.1';
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

let ajillagaa: Promise<FaceLandmarker> | null = null;

export function landmarkerAvah(): Promise<FaceLandmarker> {
  ajillagaa ??= (async () => {
    const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
    const fileset = await FilesetResolver.forVisionTasks(WASM);
    const songolt = (delegate: 'GPU' | 'CPU') => ({
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: 'VIDEO' as const,
      numFaces: 1,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    });
    try {
      return await FaceLandmarker.createFromOptions(fileset, songolt('GPU'));
    } catch {
      return await FaceLandmarker.createFromOptions(fileset, songolt('CPU'));
    }
  })();
  // Алдаатай бол дараагийн оролдлогод дахин ачаална
  ajillagaa.catch(() => { ajillagaa = null; });
  return ajillagaa;
}
