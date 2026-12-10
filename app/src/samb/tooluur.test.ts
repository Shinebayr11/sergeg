import { describe, expect, it } from 'vitest';
import { sonirholtoiTsag, tsagiinBagana } from './tooluur';

describe('sonirholtoiTsag', () => {
  it('давтагдсан хэв маяг байвал "Эрсдэлтэй цаг" — хамгийн олон өдөртэйг сонгоно', () => {
    const r = sonirholtoiTsag([
      { tsag_tool: 3, too: 4, udur: 4, erdsel: true },
      { tsag_tool: 15, too: 9, udur: 3, erdsel: true },
      { tsag_tool: 9, too: 30, udur: 1, erdsel: false },
    ]);
    expect(r).toEqual({ ner: 'Эрсдэлтэй цаг', tail: '4 өөр өдөр давтагдсан', tsag: 3, erdsel: true });
  });

  it('тэнцүү өдөртэй бол илрэл олонг сонгоно', () => {
    const r = sonirholtoiTsag([
      { tsag_tool: 3, too: 4, udur: 3, erdsel: true },
      { tsag_tool: 15, too: 9, udur: 3, erdsel: true },
    ]);
    expect(r.tsag).toBe(15);
  });

  it('давтагдаагүй бол "эрсдэлтэй" гэж нэрлэхгүй — "Хамгийн олон илрэл"', () => {
    const r = sonirholtoiTsag([
      { tsag_tool: 9, too: 2, udur: 2, erdsel: false },
      { tsag_tool: 14, too: 5, udur: 2, erdsel: false },
    ]);
    expect(r).toEqual({ ner: 'Хамгийн олон илрэл', tail: '5 илрэл · давтагдаагүй', tsag: 14, erdsel: false });
  });

  it('өгөгдөл байхгүй', () => {
    expect(sonirholtoiTsag([])).toEqual({
      ner: 'Эрсдэлтэй цаг', tail: 'өгөгдөл алга', tsag: null, erdsel: false,
    });
  });
});

describe('tsagiinBagana', () => {
  it('24 багана, хамгийн өндөр нь 100%', () => {
    const { bagana, deed } = tsagiinBagana([
      { tsag_tool: 3, too: 5, udur: 4, erdsel: true },
      { tsag_tool: 15, too: 10, udur: 2, erdsel: false },
    ]);
    expect(bagana).toHaveLength(24);
    expect(deed).toBe(10);
    expect(bagana[15].undur).toBe(100);
    expect(bagana[3].undur).toBe(50);
    expect(bagana[3].erdsel).toBe(true);
    expect(bagana[0]).toMatchObject({ too: 0, undur: 0, erdsel: false });
  });

  it('хоосон өгөгдөлд 0-д хуваахгүй', () => {
    const { bagana, deed } = tsagiinBagana([]);
    expect(deed).toBe(1);
    expect(bagana.every((b) => b.undur === 0)).toBe(true);
  });
});
