import { describe, expect, it } from 'vitest';
import { aylalOrolt, huselteerHuvaah, yadargaaOrolt } from './huvaah';
import type { IlgeehGedeg } from './sanah';
import type { AylalMur, YadargaaMur } from './turul';

const aylal = (id: string, extra: Partial<AylalMur> = {}): AylalMur => ({
  id, jolooch_id: 'jolooch-0001', ehelsen: 1_700_000_000_000, ilgeesen: false,
  oorchlogdson: 5, ...extra,
});
const yad = (id: string, aylalId: string, i: number): YadargaaMur => ({
  id, aylal_id: aylalId, tsag: 1_700_000_000_000 + i, torol: 'evsheeh', zereg: 1,
  itgel: 0.7, lat: null, lon: null, ilgeesen: false,
});
const gedeg = (id: string, too: number): IlgeehGedeg => ({
  aylal: aylal(id),
  yadargaa: Array.from({ length: too }, (_, i) => yad(`${id}-y${i}`, id, i)),
});

describe('yadargaaOrolt / aylalOrolt', () => {
  it('null утгыг явуулахгүй (серверт optional)', () => {
    const o = yadargaaOrolt({ ...yad('y1', 'a1', 0), itgel: null, lat: 47.9, lon: 106.9 });
    expect(o).toEqual({ id: 'y1', tsag: 1_700_000_000_000, torol: 'evsheeh', zereg: 1, lat: 47.9, lon: 106.9 });
    expect('itgel' in o).toBe(false);
  });

  it('аяллын тодорхой талбаруудыг л явуулна', () => {
    const o = aylalOrolt(aylal('a1', { duussan: 1_700_000_100_000, ehleh_lat: 1 }), []);
    expect(o).toEqual({
      id: 'a1', ehelsen: 1_700_000_000_000, duussan: 1_700_000_100_000, ehleh_lat: 1, yadargaa: [],
    });
    expect('ilgeesen' in o).toBe(false);
    expect('oorchlogdson' in o).toBe(false);
  });
});

describe('huselteerHuvaah', () => {
  const niit = (h: ReturnType<typeof huselteerHuvaah>) =>
    h.map((x) => x.achaa.aylal.reduce((a, t) => a + (t.yadargaa?.length ?? 0), 0));

  it('хоосон жагсаалт → хүсэлтгүй', () => {
    expect(huselteerHuvaah('j', [])).toEqual([]);
  });

  it('үйл явдалгүй аялал ганц хүсэлт болно', () => {
    const h = huselteerHuvaah('jolooch-0001', [gedeg('a1', 0)]);
    expect(h).toHaveLength(1);
    expect(h[0].achaa.jolooch_id).toBe('jolooch-0001');
    expect(h[0].achaa.aylal).toHaveLength(1);
  });

  it('жижиг аяллууд нэг хүсэлтэд багтана', () => {
    const h = huselteerHuvaah('j', [gedeg('a1', 100), gedeg('a2', 200), gedeg('a3', 200)]);
    expect(h).toHaveLength(1);
    expect(niit(h)).toEqual([500]);
  });

  it('600 үйл явдал 2 хүсэлтэд хуваагдана, нэг нь ≤ 500', () => {
    const h = huselteerHuvaah('j', [gedeg('a1', 300), gedeg('a2', 300)]);
    expect(h).toHaveLength(2);
    expect(niit(h)).toEqual([500, 100]);
    // a2 хоёр хүсэлтэд хуваагдсан, a2-ийн мөр хоёуланд нь байна
    expect(h[0].achaa.aylal.map((a) => a.id)).toEqual(['a1', 'a2']);
    expect(h[1].achaa.aylal.map((a) => a.id)).toEqual(['a2']);
  });

  it('500-аас олон үйл явдалтай нэг аялал хуваагдана, үйл явдал алдагдахгүй, давхардахгүй', () => {
    const h = huselteerHuvaah('j', [gedeg('a1', 1203)]);
    expect(niit(h)).toEqual([500, 500, 203]);
    const ids = h.flatMap((x) => x.yadargaaIds);
    expect(ids).toHaveLength(1203);
    expect(new Set(ids).size).toBe(1203);
    for (const x of h) expect(x.achaa.aylal[0].id).toBe('a1');
  });

  it('яг 500 үйл явдал → нэг хүсэлт', () => {
    expect(niit(huselteerHuvaah('j', [gedeg('a1', 500)]))).toEqual([500]);
    expect(niit(huselteerHuvaah('j', [gedeg('a1', 501)]))).toEqual([500, 1]);
  });

  it('deedj параметр', () => {
    expect(niit(huselteerHuvaah('j', [gedeg('a1', 25)], 10))).toEqual([10, 10, 5]);
  });

  it('аяллын oorchlogdson-г хүсэлт бүрд нэг удаа тэмдэглэнэ', () => {
    const h = huselteerHuvaah('j', [gedeg('a1', 700)]);
    expect(h[0].aylal).toEqual([{ id: 'a1', oorchlogdson: 5 }]);
    expect(h[1].aylal).toEqual([{ id: 'a1', oorchlogdson: 5 }]);
  });
});
