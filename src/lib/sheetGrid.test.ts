import { describe, expect, it } from "vitest";
import { DEFAULT_GRID, cellRect, moveBox, moveCorner, nudgeRows, parseGrid, resetRows, rowRange, rowRect, sheetCount, type SheetGrid } from "./sheetGrid";

/** Số đo thật từ một tờ luyện viết 25×12 (ảnh 1078×1531): các dòng cách đều
 * khoảng 45.8px, riêng dòng cuối thấp hơn chừng 10px. */
const W = 1078;
const H = 1531;
const TOPS = [662, 708, 753, 800, 845, 891, 937, 983, 1029, 1075, 1121, 1176];
const PITCH = (1121 - 662) / 10;
const base: SheetGrid = {
  cols: 25,
  rows: 12,
  x: 155.5 / W,
  y: 662 / H,
  w: 766.5 / W,
  h: (PITCH * 11 + 35) / H,
  gap: 1 - 35 / PITCH,
  offsets: [],
};

describe("cellRect", () => {
  it("khớp tờ giấy thật trong vòng 1px sau khi chỉnh riêng dòng cuối", () => {
    const g = nudgeRows(base, new Set([11]), (1176 - (662 + PITCH * 11)) / H);
    TOPS.forEach((top, r) => {
      expect(Math.abs(cellRect(g, r, 0).y * H - top)).toBeLessThan(1);
      expect(cellRect(g, r, 0).h * H).toBeCloseTo(35);
    });
    const last = cellRect(g, 0, 24);
    expect((last.x + last.w) * W).toBeCloseTo(922);
  });

  it("không có khoảng hở thì dòng này nối liền dòng kia và lấp đúng khung", () => {
    const g = DEFAULT_GRID;
    expect(rowRect(g, 0).y + rowRect(g, 0).h).toBeCloseTo(rowRect(g, 1).y);
    expect(rowRect(g, 9).y + rowRect(g, 9).h).toBeCloseTo(g.y + g.h);
  });

  it("có khoảng hở thì đáy dòng cuối vẫn chạm đáy khung", () => {
    const g = { ...DEFAULT_GRID, gap: 0.4 };
    expect(rowRect(g, 9).y + rowRect(g, 9).h).toBeCloseTo(g.y + g.h);
  });
});

describe("sheetCount", () => {
  it("sang tờ mới khi vượt số ô của một tờ", () => {
    expect(sheetCount(base, 0)).toBe(1);
    expect(sheetCount(base, 300)).toBe(1);
    expect(sheetCount(base, 301)).toBe(2);
    expect(sheetCount(base, 700)).toBe(3);
  });
});

describe("kéo khung", () => {
  it("kéo một góc thì góc đối diện đứng yên", () => {
    const g = moveCorner(DEFAULT_GRID, "nw", 0.05, 0.02);
    expect(g.x).toBeCloseTo(0.15);
    expect(g.x + g.w).toBeCloseTo(0.9);
    expect(g.y + g.h).toBeCloseTo(0.9);
  });

  it("không lộn ngược và không ra ngoài ảnh", () => {
    expect(moveCorner(DEFAULT_GRID, "nw", 5, 5).w).toBeGreaterThan(0);
    const out = moveCorner(DEFAULT_GRID, "se", 5, 5);
    expect(out.x + out.w).toBeCloseTo(1);
    expect(moveBox(DEFAULT_GRID, -5, 5)).toMatchObject({ x: 0 });
    expect(moveBox(DEFAULT_GRID, -5, 5).y).toBeCloseTo(0.2);
  });
});

describe("dời nhiều dòng", () => {
  it("chỉ dời các dòng được chọn, cùng một đoạn", () => {
    const g = nudgeRows(DEFAULT_GRID, new Set([2, 5, 9]), 0.01);
    for (let r = 0; r < 10; r++) {
      expect(rowRect(g, r).y - rowRect(DEFAULT_GRID, r).y).toBeCloseTo([2, 5, 9].includes(r) ? 0.01 : 0);
    }
  });

  it("chạm mép ảnh thì cả nhóm dừng, không dồn các dòng vào nhau", () => {
    const g = nudgeRows(DEFAULT_GRID, new Set([8, 9]), 5);
    expect(rowRect(g, 9).y + rowRect(g, 9).h).toBeCloseTo(1);
    expect(rowRect(g, 9).y - rowRect(g, 8).y).toBeCloseTo(0.08);
  });

  it("đặt lại riêng các dòng được chọn", () => {
    const g = resetRows(nudgeRows(DEFAULT_GRID, new Set([1, 2]), 0.01), new Set([1]));
    expect(g.offsets[1]).toBe(0);
    expect(g.offsets[2]).toBeCloseTo(0.01);
  });

  it("chọn một dải theo cả hai chiều", () => {
    expect(rowRange(2, 4)).toEqual([2, 3, 4]);
    expect(rowRange(4, 2)).toEqual([2, 3, 4]);
  });
});

describe("parseGrid", () => {
  it("giữ nguyên lưới hợp lệ, bù đủ offsets", () => {
    expect(parseGrid(JSON.parse(JSON.stringify(base)))).toEqual({ ...base, offsets: Array(12).fill(0) });
  });
  it("từ chối dữ liệu hỏng", () => {
    for (const bad of [null, {}, { ...base, cols: 0 }, { ...base, rows: 2.5 }, { ...base, w: Number.NaN }, { ...base, gap: 1 }]) {
      expect(parseGrid(bad)).toBeNull();
    }
  });
});
