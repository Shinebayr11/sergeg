/**
 * Камерын танилт — нүд, эвшээлт, толгойн байрлалаас ядаргааны оноо бодож
 * дуут дохио өгнө.
 *
 * ОНООГ МАГАДЛАЛ ГЭЖ ОЙЛГОЖ БОЛОХГҮЙ. Энэ бол жиндсэн эвристик оноо.
 * Жинхэнэ магадлал гаргахын тулд нойрмоглосон хүмүүсийн шошготой
 * өгөгдөл дээр тохируулсан байх шаардлагатай — тийм өгөгдөл бидэнд алга.
 */
import { FaceLandmarker, FilesetResolver }
  from 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/vision_bundle.mjs';

const WASM  = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

const $ = (id) => document.getElementById(id);
const video = $('video'), canvas = $('canvas'), ctx = canvas.getContext('2d');

// MediaPipe-ийн нүүрний цэгийн дугаар. EAR томьёоны 6 цэг нүд тус бүрд.
const ZUUN   = { p1: 33,  p2: 160, p3: 158, p4: 133, p5: 153, p6: 144 };
const BARUUN = { p1: 362, p2: 385, p3: 387, p4: 263, p5: 373, p6: 380 };

const ANIVCH_DEEDJ   = 400;    // мс — үүнээс богино анилт бол зүгээр анивчсан
const PERCLOS_TSONH  = 60000;  // мс — PERCLOS бодох цонх
const EVSHEE_TSONH   = 300000; // мс — эвшээлт тоолох цонх (5 мин)
const YAVDAL_TSONH   = 120000; // мс — урт анилт, толгой унал тоолох цонх
const EVSHEE_BOSGO   = 0.5;    // jawOpen blendshape
const EVSHEE_URGELJ  = 900;    // мс — энэ хугацаанд ам нээлттэй бол эвшээлт
const TOLGOI_BOSGO   = 12;     // градус — суурийн байрлалаас хазайлт
const TOLGOI_URGELJ  = 800;    // мс

const BLINK_BOSGO_DOOD = 0.40;  // eyeBlink blendshape-ийн доод босго
const CHIMEE_TSONH     = 10000; // мс — хэлбэлзэл хэмжих цонх
const CHIMEE_DOOD_TOO  = 30;    // үүнээс цөөн дээжтэй бол дүгнэхгүй

const ONOO_ANHAARAL = 35;
const ONOO_DOHIO    = 65;

// ── Дуут дохио ───────────────────────────────────────────────────────
// Хөтөч хэрэглэгчийн товшилтоос өмнө дуу гаргахыг зөвшөөрдөггүй тул
// AudioContext-ыг «Камер асаах» дарахад үүсгэнэ.
const dohio = {
  ac: null,
  davtalt: null,
  duugui: false,

  belteh() {
    if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ac.state === 'suspended') this.ac.resume();
  },

  /** Нэг дуугаралт. */
  beep(davtamj, urgelj, changa, hishig = 'square') {
    if (!this.ac || this.duugui) return;
    const t = this.ac.currentTime;
    const osc = this.ac.createOscillator();
    const gain = this.ac.createGain();
    osc.type = hishig;
    osc.frequency.value = davtamj;
    // Товшилтын хурц чимээ гаргахгүйн тулд ирмэгийг зөөлрүүлэв
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(changa, t + 0.01);
    gain.gain.setValueAtTime(changa, t + urgelj - 0.02);
    gain.gain.linearRampToValueAtTime(0, t + urgelj);
    osc.connect(gain).connect(this.ac.destination);
    osc.start(t);
    osc.stop(t + urgelj);
  },

  /** Зөөлөн анхааруулга — оноо дунд түвшинд хүрэхэд. */
  anhaaruulah() {
    this.beep(660, 0.12, 0.18, 'sine');
    setTimeout(() => this.beep(660, 0.12, 0.18, 'sine'), 180);
  },

  /** Хурц дохио — зогсоох хүртэл давтана. */
  sereeh() {
    if (this.davtalt) return;
    const neg = () => { this.beep(950, 0.22, 0.45, 'square'); };
    neg();
    this.davtalt = setInterval(neg, 600);
  },

  zogsooh() {
    if (this.davtalt) { clearInterval(this.davtalt); this.davtalt = null; }
  },
};

// ── Төлөв ────────────────────────────────────────────────────────────
let landmarker = null, urshuul = null, ajillaj = false;
let bosgo = 0.21, urgeljBosgo = 500;
let dohioSongolt = 'ear';        // аль дохио илрүүлэлтийг жолоодох вэ
let earSuuri = null, blinkSuuri = null, blinkBosgo = 0.5;
let aniltEhelsen = null, medegdsen = false;
let nuurgui = null, nuurguiMedegdsen = false;
let amNeelttei = null, evsheeMedegdsen = false;
let tolgoiHazsan = null, tolgoiMedegdsen = false;
let tolgoiSuuri = null;
let anivch = 0, yavdalToo = 0;
let tureeSuuli = 0;

const ilreltTuuh = [];        // сүүлийн 100 фрэйм: нүүр олдсон эсэх
const aniltTuuh = [];         // {t, anisan} — PERCLOS-д
const anivchUrgelj = [];      // сүүлийн анивчилтын үргэлжлэл
const evsheeltuud = [];       // эвшээлтийн цаг
const urtAniltuud = [];       // урт анилтын цаг
const tolgoiUnaltuud = [];    // толгой унасан цаг
const chimeeTuuh = [];        // нүд нээлттэй үеийн хоёр дохионы хэлбэлзэл

let suulchiinFrame = performance.now(), fpsDund = 0;
let tohiruulj = null;

// ── Тооцоолол ────────────────────────────────────────────────────────

/** EAR — нүдний босоо/хэвтээ харьцаа. Нүд анихад тэг рүү унана. */
function ear(lm, e, W, H) {
  const P = (i) => [lm[i].x * W, lm[i].y * H];
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  return (d(P(e.p2), P(e.p6)) + d(P(e.p3), P(e.p5))) / (2 * d(P(e.p1), P(e.p4)));
}

/**
 * Дохиог 0..1 хуваарьт буулгана: 0 = нүд бүрэн нээлттэй (суурь),
 * 1 = босгонд хүрсэн.
 *
 * EAR буурч, blendshape өсдөг — тэмдэг нь эсрэг. Гэхдээ хоёр зөрүүг
 * хуваах тул томьёо хоёуланд нь адилхан ажиллана. Ингэснээр огт өөр
 * хуваарьтай хоёр дохиог шууд харьцуулж болно.
 */
function hevsheelt(utga, suuri, bosgoUtga) {
  if (suuri === null || bosgoUtga === suuri) return null;
  return (utga - suuri) / (bosgoUtga - suuri);
}

/** Стандарт хазайлт — хэлбэлзлийн хэмжүүр. Бага нь тогтвортой. */
function hazailt(too) {
  if (too.length < 2) return null;
  const dund = too.reduce((a, b) => a + b, 0) / too.length;
  const zuruu = too.reduce((a, b) => a + (b - dund) ** 2, 0) / (too.length - 1);
  return Math.sqrt(zuruu);
}

/**
 * Толгойн өнцөг хувиргалтын матрицаас. Багана эрэмбэтэй 4x4.
 *
 * Тэмдгийн чиглэлийг шалгах: толгойгоо доошлуулахад дэлгэц дээрх
 * «хазайлт» эерэг болох ёстой. Эсрэгээр байвал доорх тэмдгийг сольно.
 */
function tolgoiOntsog(matrix) {
  const m = matrix;
  return Math.atan2(m[6], m[10]) * 180 / Math.PI;
}

const tsonhSuuri = (arr, tsonh, odoo) => {
  while (arr.length && odoo - arr[0] > tsonh) arr.shift();
  return arr.length;
};

/** Сүүлийн 60 секундэд нүд хэдэн хувь хугацаанд анилттай байсан бэ. */
function perclos(odoo) {
  while (aniltTuuh.length && odoo - aniltTuuh[0].t > PERCLOS_TSONH) aniltTuuh.shift();
  if (aniltTuuh.length < 10) return null;
  const anisan = aniltTuuh.reduce((a, r) => a + (r.anisan ? 1 : 0), 0);
  return 100 * anisan / aniltTuuh.length;
}

/**
 * Ядаргааны оноо 0..100. Дөрвөн шинжийг жиндэж нэмнэ.
 * Жин нь судалгаанаас биш, эвристик — тохируулах шаардлагатай.
 */
function onooBodoh(odoo, pc) {
  const hesguud = {
    perclos: pc === null ? 0 : Math.max(0, Math.min(1, (pc - 8) / 22)) * 40,
    urtAnilt: Math.min(tsonhSuuri(urtAniltuud, YAVDAL_TSONH, odoo), 3) / 3 * 30,
    evshee: Math.min(tsonhSuuri(evsheeltuud, EVSHEE_TSONH, odoo), 3) / 3 * 15,
    tolgoi: Math.min(tsonhSuuri(tolgoiUnaltuud, YAVDAL_TSONH, odoo), 3) / 3 * 15,
  };
  const niit = Object.values(hesguud).reduce((a, b) => a + b, 0);
  return { onoo: Math.round(niit), hesguud };
}

// ── Дэлгэц ───────────────────────────────────────────────────────────

function tolowTavih(bichig, angi = '') {
  const el = $('tolow');
  el.className = 'tolow ' + angi;
  el.querySelector('span').textContent = bichig;
}

function yavdalNemeh(torol, tail) {
  if (yavdalToo === 0) $('log').innerHTML = '';
  yavdalToo++;
  $('yavdal-too').textContent = yavdalToo;

  const t = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const mur = document.createElement('div');
  mur.className = 'log-mur';
  mur.innerHTML =
    `<span class="log-tsag">${p(t.getHours())}:${p(t.getMinutes())}:${p(t.getSeconds())}</span>` +
    `<span class="log-torol anhaaral">${torol}</span>` +
    `<span class="log-tail">${tail}</span>`;
  $('log').prepend(mur);
}

const HESEG_NER = {
  perclos: 'Нүд анилттай хугацаа (PERCLOS)',
  urtAnilt: 'Урт анилт',
  evshee: 'Эвшээлт',
  tolgoi: 'Толгой унал',
};
const HESEG_DEEDJ = { perclos: 40, urtAnilt: 30, evshee: 15, tolgoi: 15 };

function onooHaruulah(onoo, hesguud) {
  const el = $('onoo');
  el.textContent = onoo;
  el.className = 'tile-utga ' +
    (onoo >= ONOO_DOHIO ? 'anhaaral' : onoo >= ONOO_ANHAARAL ? '' : 'zugeer');
  $('onoo-tail').textContent =
    onoo >= ONOO_DOHIO ? 'дохио өгч байна'
    : onoo >= ONOO_ANHAARAL ? 'анхаарал'
    : 'хэвийн';

  $('zadargaa').innerHTML = Object.entries(hesguud).map(([tur, utga]) => `
    <div class="mur">
      <span class="mur-ner">${HESEG_NER[tur]}</span>
      <div class="zurvas"><div class="duurgelt" style="width:${(utga / HESEG_DEEDJ[tur]) * 100}%"></div></div>
      <span class="mur-too">${Math.round(utga)}</span>
    </div>`).join('');
}

/**
 * Хоёр дохионы харьцуулалт.
 *
 * Шалгуур нь: нүд нээлттэй үед аль нь бага ганхаж байна вэ. Толгой
 * хөдлөхөд EAR нь хоёр хэмжээст тусгалын улмаас хэлбэлздэг; blendshape
 * үүнийг загвар дотроо тооцсон гэж таамаглаж байгаа — тоо нь батална.
 */
function haritsuulaltHaruulah(hEar, hBlink) {
  $('h-ear').textContent = hEar === null ? '—' : hEar.toFixed(2);
  $('h-blink').textContent = hBlink === null ? '—' : hBlink.toFixed(2);

  const hazEar = hazailt(chimeeTuuh.map((r) => r.ear));
  const hazBlink = hazailt(chimeeTuuh.map((r) => r.blink));
  $('ch-ear').textContent = hazEar === null ? '—' : hazEar.toFixed(3);
  $('ch-blink').textContent = hazBlink === null ? '—' : hazBlink.toFixed(3);
  $('chimee-too').textContent = chimeeTuuh.length;

  const el = $('dugnelt');
  if (earSuuri === null) {
    el.textContent = 'Эхлээд «Тохируулах» дарна уу — хоёр дохионы суурийг хэмжинэ.';
    return;
  }
  if (chimeeTuuh.length < CHIMEE_DOOD_TOO) {
    el.textContent = `Дээж цуглуулж байна (${chimeeTuuh.length}/${CHIMEE_DOOD_TOO}). ` +
      'Толгойгоо эргүүлж, доош дээш хазайлгаж үзээрэй.';
    return;
  }
  if (!hazEar || !hazBlink) {
    el.textContent = 'Хэлбэлзэл хэмжигдсэнгүй.';
    return;
  }
  const hars = hazEar / hazBlink;
  if (hars > 1.3) {
    el.innerHTML = `<b>eyeBlink</b> нь ${hars.toFixed(1)} дахин тогтвортой байна.`;
  } else if (hars < 0.77) {
    el.innerHTML = `<b>EAR</b> нь ${(1 / hars).toFixed(1)} дахин тогтвортой байна.`;
  } else {
    el.textContent = 'Хоёулаа ойролцоо — ялгаа мэдэгдэхүйц биш.';
  }
}

// ── Дүрсийн гэрэлтүүлэг ──────────────────────────────────────────────
const gerelCanvas = document.createElement('canvas');
gerelCanvas.width = 32; gerelCanvas.height = 24;
const gerelCtx = gerelCanvas.getContext('2d', { willReadFrequently: true });

function gerelHemjih() {
  gerelCtx.drawImage(video, 0, 0, 32, 24);
  const { data } = gerelCtx.getImageData(0, 0, 32, 24);
  let niit = 0;
  for (let i = 0; i < data.length; i += 4) {
    niit += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  }
  return (niit / (data.length / 4)) / 2.55;
}

function zurah(lm, W, H) {
  ctx.drawImage(video, 0, 0, W, H);
  if (!lm) return;
  ctx.fillStyle = '#3987e5';
  for (const e of [ZUUN, BARUUN]) {
    for (const i of Object.values(e)) {
      ctx.beginPath();
      ctx.arc(lm[i].x * W, lm[i].y * H, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ── Гол давталт ──────────────────────────────────────────────────────

function frame() {
  if (!ajillaj) return;
  const odoo = performance.now();

  if (video.readyState >= 2) {
    const W = canvas.width, H = canvas.height;
    let ur = null;
    try {
      ur = landmarker.detectForVideo(video, odoo);
    } catch { /* нэг фрэйм алдвал цааш үргэлжилнэ */ }

    const lm = ur?.faceLandmarks?.[0] ?? null;
    const bs = ur?.faceBlendshapes?.[0]?.categories ?? null;
    const mx = ur?.facialTransformationMatrixes?.[0]?.data ?? null;

    zurah(lm, W, H);

    ilreltTuuh.push(lm ? 1 : 0);
    if (ilreltTuuh.length > 100) ilreltTuuh.shift();
    const huv = Math.round(100 * ilreltTuuh.reduce((a, b) => a + b, 0) / ilreltTuuh.length);
    $('ilrelt').textContent = huv + '%';
    $('ilrelt').className = 'tile-utga ' + (huv >= 90 ? 'zugeer' : huv < 50 ? 'anhaaral' : '');

    const gerel = gerelHemjih();
    $('gerel').textContent = Math.round(gerel) + '%';
    $('gerel-tail').textContent = gerel < 15 ? 'хэт харанхуй' : gerel < 30 ? 'бүдэг' : 'хангалттай';
    $('gerel').className = 'tile-utga ' + (gerel < 15 ? 'anhaaral' : '');

    if (lm) {
      nuurgui = null; nuurguiMedegdsen = false;
      const bsUtga = (ner) => bs?.find((c) => c.categoryName === ner)?.score ?? 0;

      // Хоёр дохиог зэрэг тооцно. EAR нь 2 хэмжээст дүрснээс шууд
      // бодогддог тул камерын өнцгөөс хамаарна; blendshape-ыг загвар
      // өөрөө толгойн байрлалыг тооцоод гаргадаг. Аль нь тогтвортойг
      // доорх харьцуулалт хэмжинэ.
      const e = (ear(lm, ZUUN, W, H) + ear(lm, BARUUN, W, H)) / 2;
      const blink = (bsUtga('eyeBlinkLeft') + bsUtga('eyeBlinkRight')) / 2;
      $('ear').textContent = e.toFixed(3);
      $('blink').textContent = blink.toFixed(3);

      const anisan = dohioSongolt === 'blink' ? blink > blinkBosgo : e < bosgo;
      aniltTuuh.push({ t: odoo, anisan });

      // Нүд тод нээлттэй байх үеийн хэлбэлзлийг цуглуулна. Толгой
      // хөдлөхөд аль дохио бага ганхаж байгаа нь илүү найдвартай.
      const hEar = hevsheelt(e, earSuuri, bosgo);
      const hBlink = hevsheelt(blink, blinkSuuri, blinkBosgo);
      if (hEar !== null && hBlink !== null && hEar < 0.5 && hBlink < 0.5) {
        chimeeTuuh.push({ t: odoo, ear: hEar, blink: hBlink });
      }
      while (chimeeTuuh.length && odoo - chimeeTuuh[0].t > CHIMEE_TSONH) chimeeTuuh.shift();
      haritsuulaltHaruulah(hEar, hBlink);

      // ── Тохируулга ──
      if (tohiruulj) {
        tohiruulj.ear.push(e);
        tohiruulj.blink.push(blink);
        if (mx) tohiruulj.tolgoi.push(tolgoiOntsog(mx));
        if (odoo - tohiruulj.ehelsen > 2000) {
          const dundaj = (arr) => {
            const emh = arr.slice().sort((a, b) => a - b);
            return emh[Math.floor(emh.length / 2)];
          };
          const dund = dundaj(tohiruulj.ear);
          earSuuri = dund;
          bosgo = +(dund * 0.72).toFixed(3);
          $('bosgo').value = bosgo;
          $('bosgo-utga').textContent = bosgo.toFixed(3);
          $('ear-tail').textContent = `таны суурь ≈ ${dund.toFixed(3)}`;

          blinkSuuri = dundaj(tohiruulj.blink);
          blinkBosgo = +Math.max(BLINK_BOSGO_DOOD, blinkSuuri + 0.35).toFixed(3);
          $('blink-tail').textContent = `босго ${blinkBosgo.toFixed(2)}`;
          chimeeTuuh.length = 0;
          if (tohiruulj.tolgoi.length) {
            const t = tohiruulj.tolgoi.slice().sort((a, b) => a - b);
            tolgoiSuuri = t[Math.floor(t.length / 2)];
          }
          $('tohiruulah').disabled = false;
          $('tohiruulah').textContent = 'Тохируулах';
          tohiruulj = null;
        }
      }

      // ── Нүд ──
      if (anisan) {
        if (aniltEhelsen === null) aniltEhelsen = odoo;
        const urgelj = odoo - aniltEhelsen;
        if (urgelj >= urgeljBosgo && !medegdsen) {
          medegdsen = true;
          urtAniltuud.push(odoo);
          yavdalNemeh('Нүд анилт', `${Math.round(urgelj)}мс · EAR ${e.toFixed(3)}`);
          dohio.sereeh();   // урт анилт бол цочмог — оноо хүлээхгүй
        }
      } else {
        if (aniltEhelsen !== null) {
          const urgelj = odoo - aniltEhelsen;
          if (urgelj < ANIVCH_DEEDJ) {
            anivch++;
            $('anivch').textContent = anivch;
            anivchUrgelj.push(urgelj);
            if (anivchUrgelj.length > 20) anivchUrgelj.shift();
          }
          if (medegdsen) dohio.zogsooh();   // нүд нээгдмэгц дуугаралт зогсоно
        }
        aniltEhelsen = null; medegdsen = false;
      }

      // ── Эвшээлт (jawOpen blendshape) ──
      const jaw = bsUtga('jawOpen');
      $('jaw').textContent = jaw.toFixed(2);
      if (jaw > EVSHEE_BOSGO) {
        if (amNeelttei === null) amNeelttei = odoo;
        else if (odoo - amNeelttei > EVSHEE_URGELJ && !evsheeMedegdsen) {
          evsheeMedegdsen = true;
          evsheeltuud.push(odoo);
          yavdalNemeh('Эвшээлт', `${Math.round((odoo - amNeelttei) / 100) / 10}с`);
        }
      } else { amNeelttei = null; evsheeMedegdsen = false; }

      // ── Толгойн байрлал ──
      if (mx) {
        const ont = tolgoiOntsog(mx);
        const hazailt = tolgoiSuuri === null ? 0 : ont - tolgoiSuuri;
        $('tolgoi').textContent = Math.round(hazailt) + '°';
        $('tolgoi-tail').textContent = tolgoiSuuri === null
          ? 'тохируулаагүй' : `суурь ${Math.round(tolgoiSuuri)}°`;

        if (tolgoiSuuri !== null && Math.abs(hazailt) > TOLGOI_BOSGO) {
          if (tolgoiHazsan === null) tolgoiHazsan = odoo;
          else if (odoo - tolgoiHazsan > TOLGOI_URGELJ && !tolgoiMedegdsen) {
            tolgoiMedegdsen = true;
            tolgoiUnaltuud.push(odoo);
            yavdalNemeh('Толгой унал', `${Math.round(hazailt)}°`);
          }
        } else { tolgoiHazsan = null; tolgoiMedegdsen = false; }
      }

      // ── Оноо ба дохио ──
      const pc = perclos(odoo);
      $('perclos').textContent = pc === null ? '—' : Math.round(pc) + '%';
      const { onoo, hesguud } = onooBodoh(odoo, pc);
      onooHaruulah(onoo, hesguud);

      if (onoo >= ONOO_DOHIO) {
        dohio.sereeh();
        tolowTavih('Ядаргаа өндөр — дохио', 'anhaaral');
      } else if (onoo >= ONOO_ANHAARAL) {
        dohio.zogsooh();
        if (odoo - tureeSuuli > 20000) { tureeSuuli = odoo; dohio.anhaaruulah(); }
        tolowTavih('Ядаргааны шинж', '');
      } else {
        if (!medegdsen) dohio.zogsooh();
        tolowTavih('Нүүр илэрч байна', 'zugeer');
      }
    } else {
      $('ear').textContent = '—';
      aniltTuuh.push({ t: odoo, anisan: false });
      if (nuurgui === null) nuurgui = odoo;
      else if (odoo - nuurgui > 2000 && !nuurguiMedegdsen) {
        nuurguiMedegdsen = true;
        yavdalNemeh('Нүүр алдагдсан', `${Math.round((odoo - nuurgui) / 1000)}с`);
      }
      tolowTavih('Нүүр олдохгүй байна', 'anhaaral');
    }

    const zuruu = odoo - suulchiinFrame;
    suulchiinFrame = odoo;
    fpsDund = fpsDund ? fpsDund * 0.9 + (1000 / zuruu) * 0.1 : 1000 / zuruu;
    $('fps').textContent = Math.round(fpsDund);
  }
  requestAnimationFrame(frame);
}

// ── Эхлүүлэх / зогсоох ───────────────────────────────────────────────

async function ehluuleh() {
  const tovch = $('ehleh');
  tovch.disabled = true;
  try {
    dohio.belteh();   // товшилтын мөчид үүсгэнэ, эс бөгөөс хөтөч дуу гаргуулахгүй

    tolowTavih('Загвар ачааллаж байна…');
    const fileset = await FilesetResolver.forVisionTasks(WASM);
    const songolt = (delegate) => ({
      baseOptions: { modelAssetPath: MODEL, delegate },
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true,
      outputFacialTransformationMatrixes: true,
    });
    try {
      landmarker = await FaceLandmarker.createFromOptions(fileset, songolt('GPU'));
    } catch {
      landmarker = await FaceLandmarker.createFromOptions(fileset, songolt('CPU'));
    }

    tolowTavih('Камер хүсэж байна…');
    urshuul = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: 'user' }, audio: false,
    });
    video.srcObject = urshuul;
    await video.play();

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    ajillaj = true;
    $('tohiruulah').disabled = false;
    tovch.textContent = 'Зогсоох';
    tovch.disabled = false;
    tovch.onclick = zogsooh;
    tolowTavih('Ажиллаж байна', 'zugeer');
    requestAnimationFrame(frame);
  } catch (aldaa) {
    tovch.disabled = false;
    tolowTavih(aldaa?.name === 'NotAllowedError'
      ? 'Камерын зөвшөөрөл өгөгдсөнгүй'
      : `Эхлүүлж чадсангүй: ${aldaa?.message || aldaa}`, 'anhaaral');
  }
}

function zogsooh() {
  ajillaj = false;
  dohio.zogsooh();
  urshuul?.getTracks().forEach((t) => t.stop());
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const tovch = $('ehleh');
  tovch.textContent = 'Камер асаах';
  tovch.onclick = ehluuleh;
  $('tohiruulah').disabled = true;
  tolowTavih('Камер унтраалттай');
}

// ── Хяналт ───────────────────────────────────────────────────────────

$('ehleh').onclick = ehluuleh;
$('bosgo').oninput = (e) => {
  bosgo = +e.target.value;
  $('bosgo-utga').textContent = bosgo.toFixed(3);
};
$('urgelj').oninput = (e) => {
  urgeljBosgo = +e.target.value;
  $('urgelj-utga').textContent = urgeljBosgo + 'мс';
};
$('tohiruulah').onclick = () => {
  tohiruulj = { ehelsen: performance.now(), ear: [], blink: [], tolgoi: [] };
  $('tohiruulah').disabled = true;
  $('tohiruulah').textContent = 'Хэмжиж байна…';
  tolowTavih('Нүдээ нээлттэй, толгойгоо шулуун байлга…');
};
$('dohio-songolt').onchange = (e) => {
  dohioSongolt = e.target.value;
  aniltEhelsen = null; medegdsen = false;
  dohio.zogsooh();
};
$('duu-turshih').onclick = () => { dohio.belteh(); dohio.anhaaruulah(); };
$('duu-serem').onclick = () => {
  dohio.belteh();
  dohio.sereeh();
  setTimeout(() => dohio.zogsooh(), 2500);
};
$('duugui').onchange = (e) => {
  dohio.duugui = e.target.checked;
  if (dohio.duugui) dohio.zogsooh();
};

// Камер асахаас өмнө задаргаа хоосон харагдахгүйн тулд тэгээр зурав
onooHaruulah(0, { perclos: 0, urtAnilt: 0, evshee: 0, tolgoi: 0 });
haritsuulaltHaruulah(null, null);
