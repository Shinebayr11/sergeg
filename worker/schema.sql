-- Сэргэг — D1 өгөгдлийн бүтэц
-- Бүх цаг нь unix миллисекунд (INTEGER).
-- Бүх id нь төхөөрөмж дээр үүсгэсэн UUID (Ш-2 шийдвэр).

DROP TABLE IF EXISTS yadargaa;
DROP TABLE IF EXISTS aylal;
DROP TABLE IF EXISTS jolooch;
DROP TABLE IF EXISTS holboos;
DROP TABLE IF EXISTS zangilaa;
DROP TABLE IF EXISTS juram;

-- ── Үндсэн хүснэгтүүд ────────────────────────────────────────────────

CREATE TABLE jolooch (
  id            TEXT PRIMARY KEY,
  ner           TEXT NOT NULL,
  utas          TEXT,
  baiguullaga   TEXT,
  uusgesen      INTEGER NOT NULL
);

CREATE TABLE aylal (
  id             TEXT PRIMARY KEY,
  jolooch_id     TEXT NOT NULL REFERENCES jolooch(id),
  ehelsen        INTEGER NOT NULL,   -- төхөөрөмжийн цаг
  duussan        INTEGER,            -- аялал үргэлжилж байвал NULL
  ehleh_lat      REAL,
  ehleh_lon      REAL,
  duusah_lat     REAL,
  duusah_lon     REAL,
  km             REAL,
  hureelen_irsen INTEGER NOT NULL    -- сервер хүлээж авсан цаг
);

CREATE TABLE yadargaa (
  id             TEXT PRIMARY KEY,
  aylal_id       TEXT NOT NULL REFERENCES aylal(id),
  -- jolooch_id-г давхардуулан хадгалав: хэв маягийн дүн шинжилгээ
  -- (цаг тутмын тархалт) бүхэлдээ энэ хүснэгт дээр явдаг тул
  -- аялал руу JOIN хийхгүй байх нь хамаагүй хурдан.
  jolooch_id     TEXT NOT NULL REFERENCES jolooch(id),
  tsag           INTEGER NOT NULL,
  torol          TEXT NOT NULL,      -- nud_aniult | evsheeh | tolgoi_unah | nuur_aldagdsan
  zereg          INTEGER NOT NULL,   -- 1=сануулга 2=анхааруул 3=зогс
  itgel          REAL,               -- 0..1, загварын итгэл
  lat            REAL,
  lon            REAL,
  bichleg_tlhuur TEXT,               -- R2 түлхүүр, байхгүй байж болно
  hureelen_irsen INTEGER NOT NULL
);

CREATE INDEX idx_aylal_jolooch  ON aylal(jolooch_id, ehelsen);
CREATE INDEX idx_yadargaa_aylal ON yadargaa(aylal_id, tsag);
CREATE INDEX idx_yadargaa_jol   ON yadargaa(jolooch_id, tsag);

-- ── Мэдлэгийн граф ───────────────────────────────────────────────────
-- Жолооч ↔ маршрут ↔ цагийн бүс ↔ үйл явдлын хэв маяг.
-- Вектор хайлтаар гардаггүй асуултад зориулав, жишээ нь:
-- "энэ маршрут дээр ямар цагт хамгийн олон үйл явдал болдог вэ"

CREATE TABLE zangilaa (
  id     TEXT PRIMARY KEY,
  torol  TEXT NOT NULL,   -- jolooch | marshrut | tsag_bus | hev_mayag
  ner    TEXT NOT NULL,
  shinj  TEXT             -- JSON, нэмэлт шинж чанар
);

CREATE TABLE holboos (
  eh     TEXT NOT NULL REFERENCES zangilaa(id),
  chig   TEXT NOT NULL REFERENCES zangilaa(id),
  torol  TEXT NOT NULL,   -- yavsan | yadarsan | davtagdsan
  jin    REAL NOT NULL DEFAULT 1,   -- зөвхөн тоо: эрэмбэлэхэд ашиглана
  shinj  TEXT,                      -- JSON дэлгэрэнгүй
  PRIMARY KEY (eh, chig, torol)
);

CREATE INDEX idx_holboos_chig ON holboos(chig, torol);

-- ── Журмын эх (RAG) ──────────────────────────────────────────────────
-- Embedding нь Vectorize дээр, энд зөвхөн текст ба эх сурвалж.
-- Хариулт бүр эх сурвалжийн заалтыг заах ёстой.

CREATE TABLE juram (
  id          TEXT PRIMARY KEY,
  eh_surwalj  TEXT NOT NULL,   -- "Замын хөдөлгөөний дүрэм"
  zuil        TEXT,            -- "10.4"
  gartsag     TEXT,
  teksg       TEXT NOT NULL
);

CREATE INDEX idx_juram_eh ON juram(eh_surwalj, zuil);
