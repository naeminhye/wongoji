import { describe, expect, it } from "vitest";
import { layoutWongoji } from "./wongojiLayout";
import { moveByRow, posAtSrc, rowEdge, selectedCells, srcAtPos } from "./caretNav";

/* cols=5, thụt đầu dòng 1 ô:
   dòng 0: _ 가 나 다 라
   dòng 1: 마 바 사 아 자
   dòng 2: 차 */
const L = layoutWongoji("가나다라마바사아자차", 5);

describe("srcAtPos / posAtSrc", () => {
  it("khứ hồi đúng với mọi vị trí", () => {
    for (let i = 0; i <= 10; i++) expect(srcAtPos(L, posAtSrc(L, i))).toBe(i);
  });
  it("ô thụt đầu dòng → chữ đầu tiên; ô trống sau bài → cuối bài", () => {
    expect(srcAtPos(L, 0)).toBe(0);
    expect(srcAtPos(L, 14)).toBe(10);
    expect(srcAtPos(L, 40)).toBe(10);
  });
  it("khoảng trống cuối đoạn → trước dấu xuống dòng, không nhảy sang đoạn sau", () => {
    const P = layoutWongoji("가나\n다라", 5);
    expect(srcAtPos(P, 4)).toBe(2);
    expect(srcAtPos(P, 5)).toBe(3);
  });
});

describe("moveByRow", () => {
  it("lên/xuống đúng một dòng lưới, giữ cột", () => {
    expect(moveByRow(L, 5, -1, 1)).toBe(0); // 바(1,1) → 가(0,1)
    expect(moveByRow(L, 1, 1, 2)).toBe(6); // 나(0,2) → 사(1,2)
  });
  it("dòng dưới ngắn hơn → cuối dòng đó", () => {
    expect(moveByRow(L, 7, 1, 3)).toBe(10);
  });
  it("vượt mép trên/dưới → đầu/cuối bài", () => {
    expect(moveByRow(L, 2, -1, 3)).toBe(0);
    expect(moveByRow(L, 9, 1, 0)).toBe(10);
  });
});

describe("rowEdge", () => {
  it("Home/End theo dòng lưới", () => {
    expect(rowEdge(L, 6, "start")).toBe(4);
    expect(rowEdge(L, 6, "end")).toBe(8);
  });
});

describe("selectedCells", () => {
  it("tô cả ô dấu cách", () => {
    const S = layoutWongoji("가 나", 5);
    expect([...selectedCells(S, 0, 3)]).toEqual([1, 2, 3]);
  });
  it("dấu xuống dòng chỉ tô một ô, không tô hết dòng", () => {
    const P = layoutWongoji("가\n나", 10);
    expect([...selectedCells(P, 0, 3)]).toEqual([1, 2, 11]);
  });
  it("không chọn gì → rỗng", () => {
    expect(selectedCells(L, 3, 3).size).toBe(0);
  });
});
