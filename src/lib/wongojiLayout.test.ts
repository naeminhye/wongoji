import { describe, expect, it } from "vitest";
import { countWongoji, layoutWongoji } from "./wongojiLayout";

function textOf(cell: { t: string } | undefined) {
  return cell?.t;
}

describe("layoutWongoji — quy tắc cơ bản", () => {
  it("rejects a non-positive cols", () => {
    expect(() => layoutWongoji("가", 0)).toThrow();
  });

  it("mỗi âm tiết Hangul chiếm đúng 1 ô, dòng đầu thụt 1 ô", () => {
    const L = layoutWongoji("가나다", 20);
    // pos bắt đầu ở 1 (ô 0 để trống — 들여쓰기)
    expect(L.cells.get(0)).toBeUndefined();
    expect(textOf(L.cells.get(1))).toBe("가");
    expect(textOf(L.cells.get(2))).toBe("나");
    expect(textOf(L.cells.get(3))).toBe("다");
    expect(L.counted).toBe(3);
  });

  it("số Ả Rập: 2 ký tự / ô, ghép trái sang phải", () => {
    const L = layoutWongoji("20", 20);
    expect(textOf(L.cells.get(1))).toBe("20");
    const L2 = layoutWongoji("365", 20);
    expect(textOf(L2.cells.get(1))).toBe("36");
    expect(textOf(L2.cells.get(2))).toBe("5");
  });

  it("chữ Latin HOA: 1 ký tự/ô; Latin thường: 2 ký tự/ô", () => {
    const L = layoutWongoji("ABC", 20);
    expect(textOf(L.cells.get(1))).toBe("A");
    expect(textOf(L.cells.get(2))).toBe("B");
    expect(textOf(L.cells.get(3))).toBe("C");

    const L2 = layoutWongoji("abcde", 20);
    expect(textOf(L2.cells.get(1))).toBe("ab");
    expect(textOf(L2.cells.get(2))).toBe("cd");
    expect(textOf(L2.cells.get(3))).toBe("e");
  });

  it("dấu cách chiếm 1 ô và được tính vào 자", () => {
    const L = layoutWongoji("가 나", 20);
    expect(textOf(L.cells.get(1))).toBe("가");
    expect(L.cells.get(2)).toBeUndefined(); // ô dấu cách để trống, không glyph
    expect(textOf(L.cells.get(3))).toBe("나");
    expect(L.counted).toBe(3); // 가 + space + 나
  });

  it("dấu cách rơi đúng ô đầu dòng thì bị bỏ, không lùi dòng, và bản thân dấu cách đó không được tính vào counted của layout này", () => {
    // cols=3, indent chiếm ô0 -> "가나" lấp ô1,2 (hết dòng) -> tiếp theo là space tại ô đầu dòng2 (ô3)
    const L = layoutWongoji("가나 다", 3);
    expect(textOf(L.cells.get(1))).toBe("가");
    expect(textOf(L.cells.get(2))).toBe("나");
    // dấu cách rơi vào col 0 của dòng tiếp theo (pos 3) -> bị bỏ
    expect(textOf(L.cells.get(3))).toBe("다");
    expect(L.fixes["Bỏ dấu cách rơi vào ô đầu dòng"]).toBe(1);
    // 가(1) + 나(1) + 다(1) = 3; dấu cách bị bỏ nên KHÔNG cộng thêm
    expect(L.counted).toBe(3);
  });

  it("mỗi đoạn mới (sau \\n) chừa trống ô đầu tiên của dòng mới", () => {
    const L = layoutWongoji("가\n나", 20);
    expect(textOf(L.cells.get(1))).toBe("가");
    // dòng 2 bắt đầu tại pos 20, ô đầu (20) để trống, "나" ở pos 21
    expect(L.cells.get(20)).toBeUndefined();
    expect(textOf(L.cells.get(21))).toBe("나");
  });
});

describe("layoutWongoji — số thập phân, dấu phẩy hàng nghìn, đơn vị, phân số", () => {
  const cellsOf = (src: string, from: number, n: number) => {
    const L = layoutWongoji(src, 20);
    return Array.from({ length: n }, (_, k) => textOf(L.cells.get(from + k)));
  };

  it("dấu . trong số thập phân ghép cặp như một chữ số", () => {
    expect(cellsOf("25.5%", 1, 3)).toEqual(["25", ".5", "%"]);
    expect(cellsOf("1.2%", 1, 3)).toEqual(["1.", "2", "%"]);
    expect(cellsOf("3.33이다", 1, 3)).toEqual(["3.", "33", "이"]);
    expect(cellsOf("10.03", 1, 3)).toEqual(["10", ".0", "3"]);
    expect(cellsOf("100.3", 1, 3)).toEqual(["10", "0.", "3"]);
  });

  it("dấu , hàng nghìn ghép cặp: 51|,7|32|,5|86", () => {
    expect(cellsOf("51,732,586명", 1, 6)).toEqual(["51", ",7", "32", ",5", "86", "명"]);
  });

  it("dấu . / , cuối số (không có chữ số theo sau) vẫn là dấu câu riêng", () => {
    expect(cellsOf("2020.", 1, 3)).toEqual(["20", "20", "."]);
    expect(cellsOf("1000mℓ, 1", 1, 5)).toEqual(["10", "00", "mℓ", ",", "1"]);
  });

  it("đơn vị viết gộp trong 1 ô", () => {
    expect(cellsOf("1kg은", 1, 3)).toEqual(["1", "kg", "은"]);
    expect(cellsOf("1MHz는 백만Hz", 1, 7)).toEqual(["1", "MHz", "는", undefined, "백", "만", "Hz"]);
    expect(cellsOf("30°C", 1, 2)).toEqual(["30", "°C"]);
    expect(cellsOf("100km/h", 1, 3)).toEqual(["10", "0", "km/h"]);
  });

  it("chữ Latin không phải đơn vị vẫn theo quy tắc cũ", () => {
    expect(cellsOf("kgs", 1, 2)).toEqual(["kg", "s"]);
    expect(cellsOf("MHzX", 1, 4)).toEqual(["M", "H", "z", "X"]);
  });

  it("phân số 1/2 viết trong 1 ô", () => {
    expect(cellsOf("달의 1/2", 1, 4)).toEqual(["달", "의", undefined, "1/2"]);
    expect(cellsOf("달의 ½", 4, 1)).toEqual(["½"]);
  });
});

describe("layoutWongoji — dấu câu", () => {
  it(". , : ; chiếm 1 ô, không chừa ô trống phía sau", () => {
    const L = layoutWongoji("가,나.", 20);
    expect(textOf(L.cells.get(1))).toBe("가");
    expect(textOf(L.cells.get(2))).toBe(",");
    expect(textOf(L.cells.get(3))).toBe("나");
    expect(textOf(L.cells.get(4))).toBe(".");
    expect(L.cells.get(5)).toBeUndefined();
  });

  it("! ? bắt buộc chừa đúng 1 ô trống phía sau (tự chèn nếu thiếu)", () => {
    const L = layoutWongoji("가!나", 20);
    expect(textOf(L.cells.get(1))).toBe("가");
    expect(textOf(L.cells.get(2))).toBe("!");
    expect(L.cells.get(3)).toBeUndefined(); // ô trống tự chèn
    expect(textOf(L.cells.get(4))).toBe("나");
    expect(L.fixes["Chèn ô trống sau ! hoặc ?"]).toBe(1);
  });

  it("! ? theo sau đã có sẵn dấu cách thì không chèn thêm", () => {
    const L = layoutWongoji("가? 나", 20);
    expect(textOf(L.cells.get(2))).toBe("?");
    expect(L.cells.get(3)).toBeUndefined();
    expect(textOf(L.cells.get(4))).toBe("나");
    expect(L.fixes["Chèn ô trống sau ! hoặc ?"]).toBeUndefined();
  });

  it("dấu câu rơi vào ô đầu dòng mới → viết tràn ra ngoài lề ô cuối dòng trên", () => {
    // cols=3: indent ô0, "가나" lấp ô1-2 hết dòng, dấu "." lẽ ra rơi ô đầu dòng2
    const L = layoutWongoji("가나.", 3);
    expect(textOf(L.cells.get(2))).toBe("나");
    expect(L.cells.get(2)?.side).toBe(".");
    expect(L.cells.get(3)).toBeUndefined(); // không có ô mới bị chiếm cho dấu câu
  });
});

describe("layoutWongoji — 말줄임표", () => {
  it("…… chiếm 2 ô", () => {
    const L = layoutWongoji("가……나", 20);
    expect(textOf(L.cells.get(2))).toBe("…");
    expect(textOf(L.cells.get(3))).toBe("…");
    expect(textOf(L.cells.get(4))).toBe("나");
    expect(L.counted).toBe(4); // 가 + … + … + 나
  });

  it("... (3 dấu chấm liền) được nhận diện như 말줄임표", () => {
    const L = layoutWongoji("가...", 20);
    expect(textOf(L.cells.get(2))).toBe("…");
    expect(textOf(L.cells.get(3))).toBe("…");
  });

  it("...... (6 dấu chấm) là một 말줄임표, không phải hai", () => {
    const cells = (text: string) => [...layoutWongoji(text, 20).cells.values()].map((c) => c.t).join("|");
    expect(cells("가......나")).toBe("가|…|…|나");
    expect(cells("가.......")).toBe("가|…|…|."); // dấu thứ 7 kết câu
    expect(cells("가....")).toBe("가|…|…|."); // dấu thứ 4 kết câu
    expect(layoutWongoji("가......나", 20).counted).toBe(layoutWongoji("가……나", 20).counted);
  });

  it("dấu chấm sau …… viết riêng ở ô kế tiếp: 에|…|…|.|”", () => {
    const L = layoutWongoji('"오후에…….”', 20);
    const row = [1, 2, 3, 4, 5, 6, 7, 8].map((p) => textOf(L.cells.get(p)));
    expect(row).toEqual(["“", "오", "후", "에", "…", "…", ".", "”"]);
  });
});

describe("layoutWongoji — hết ô ở cuối dòng", () => {
  const rowsOf = (text: string, cols: number) => {
    const L = layoutWongoji(text, cols);
    return Array.from({ length: L.rowsUsed }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const cell = L.cells.get(r * cols + c);
        return cell ? cell.t + (cell.side ? `»${cell.side}` : "") : "";
      }).join("|"),
    );
  };

  it("…… rơi vào ô cuối dòng chỉ chiếm 1 ô, dòng sau viết tiếp ngay", () => {
    expect(rowsOf("가나……다", 4)).toEqual(["|가|나|…", "다|||"]);
    expect(layoutWongoji("가나……다", 4).counted).toBe(4);
    expect(rowsOf("가나…….", 4)).toEqual(["|가|나|…»."]);
  });

  it("số dư đúng 1 ô → phần dư ra lề, dấu câu theo sau cũng ra lề", () => {
    expect(rowsOf("약 51,732,586명", 7)).toEqual(["|약||51|,7|32|,5»86", "명||||||"]);
    expect(rowsOf("가나 365.", 5)).toEqual(["|가|나||36»5."]);
  });

  it("số dư từ 2 ô trở lên → chuyển cả số xuống đầu dòng sau, không thụt vào", () => {
    expect(rowsOf("약 51,732,586명", 6)).toEqual(["|약||||", "51|,7|32|,5|86|명"]);
  });

  it("số vừa khít dòng thì giữ nguyên", () => {
    expect(rowsOf("약 2026년", 5)).toEqual(["|약||20|26", "년||||"]);
  });

  it("từ Latin theo cùng quy tắc; số rời một ô không bị kéo ra lề", () => {
    expect(rowsOf("가나 book은", 5)).toEqual(["|가|나||bo»ok", "은||||"]);
    expect(rowsOf("가나 KOREA", 6)).toEqual(["|가|나|||", "K|O|R|E|A|"]);
    expect(rowsOf("가나다 12명", 5)).toEqual(["|가|나|다|", "12|명|||"]);
  });

  it("cụm dài hơn cả dòng thì đành viết nối dòng, không mất chữ", () => {
    const L = layoutWongoji("ABCDEFGHIJ", 4);
    const all = [...L.cells.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c.t + (c.side ?? ""));
    expect(all.join("")).toBe("ABCDEFGHIJ");
  });

  it("con trỏ trước cụm bị chuyển dòng nằm ở đầu dòng mới, các mốc vẫn tăng dần", () => {
    const L = layoutWongoji("약 51,732,586명", 6);
    expect(L.caretMap.find((e) => e.src === 2)?.pos).toBe(6);
    for (let i = 1; i < L.caretMap.length; i++) expect(L.caretMap[i].pos).toBeGreaterThanOrEqual(L.caretMap[i - 1].pos);
  });

  it("mọi chữ gõ vào đều hiện ra ở mọi số cột", () => {
    const text = "2017년 GNP는 27,000$이고 book 51,732,586권……이다. MHz";
    const want = "2017년GNP는27,000$이고book51,732,586권이다.MHz";
    for (let cols = 3; cols <= 25; cols++) {
      const L = layoutWongoji(text, cols);
      const got = [...L.cells.entries()].sort((a, b) => a[0] - b[0]).map(([, c]) => c.t + (c.side ?? "")).join("").replaceAll("…", "");
      expect(got).toBe(want);
    }
  });
});

describe("layoutWongoji — 줄표", () => {
  it("—— chiếm 2 ô (gõ — hoặc -- cũng vậy)", () => {
    for (const src of ["가——아", "가—아", "가--아"]) {
      const L = layoutWongoji(src, 20);
      expect([1, 2, 3, 4].map((p) => textOf(L.cells.get(p)))).toEqual(["가", "—", "—", "아"]);
    }
  });
});

describe("layoutWongoji — ngoặc kép/ngoặc đơn", () => {
  it("dấu chấm và ngoặc đóng mỗi dấu 1 ô riêng: 라|.|”", () => {
    // dấu " đầu tiên là mở (dq: false->true), dấu " thứ hai là đóng (true->false)
    const L = layoutWongoji('가"나."', 20);
    expect([1, 2, 3, 4, 5].map((p) => textOf(L.cells.get(p)))).toEqual(["가", "“", "나", ".", "”"]);
  });

  it("ngoặc đóng rơi vào ô đầu dòng → theo dấu chấm ra ngoài lề", () => {
    // cols=4: ô0 indent, “ 가 나 lấp ô1-3; "." và ” đều rơi đầu dòng 2
    const L = layoutWongoji('"가나."', 4);
    expect(L.cells.get(3)?.side).toBe(".”");
    expect(L.cells.get(4)).toBeUndefined();
  });

  it("ngoặc mở không được đứng ở ô cuối dòng → đẩy xuống đầu dòng sau", () => {
    // cols=3: ô0 indent, ô1='가', ô2 là ô cuối dòng (col cols-1=2) -> ngoặc mở phải đẩy xuống dòng sau
    const L = layoutWongoji('가"나', 3);
    expect(textOf(L.cells.get(1))).toBe("가");
    expect(L.cells.get(2)).toBeUndefined(); // bị đẩy xuống, ô cuối dòng bỏ trống
    expect(textOf(L.cells.get(3))).toBe("“");
    expect(textOf(L.cells.get(4))).toBe("나");
    expect(L.fixes["Ngoặc mở cuối dòng → đẩy xuống dòng dưới"]).toBe(1);
  });
});

describe("layoutWongoji — responsive re-layout theo cols khác nhau", () => {
  it("rowsUsed thay đổi thật sự theo cols (không phải CSS wrap)", () => {
    const text = "가나다라마바사아자차";
    const L20 = layoutWongoji(text, 20);
    const L5 = layoutWongoji(text, 5);
    expect(L20.rowsUsed).toBe(1);
    expect(L5.rowsUsed).toBeGreaterThan(1);
  });

  it("quy tắc phụ thuộc vị trí cột (VD: dấu cách ở đầu dòng bị bỏ) thật sự áp dụng lại theo cols mới, khiến cells khác nhau", () => {
    // "가나다라" lấp 4 ô đầu (pos1-4), theo sau là dấu cách rồi "마".
    // cols=20: pos5 không phải đầu dòng (5%20=5) -> giữ dấu cách -> 마 ở pos6.
    // cols=5 : pos5 LÀ đầu dòng mới (5%5=0) -> dấu cách bị bỏ -> 마 ở pos5.
    const text = "가나다라 마";
    const L20 = layoutWongoji(text, 20);
    const L5 = layoutWongoji(text, 5);
    expect(L20.cells.get(6)?.t).toBe("마");
    expect(L5.cells.get(5)?.t).toBe("마");
    expect(L5.fixes["Bỏ dấu cách rơi vào ô đầu dòng"]).toBe(1);
    expect(L20.fixes["Bỏ dấu cách rơi vào ô đầu dòng"]).toBeUndefined();
  });
});

describe("countWongoji — bộ đếm 자 tổng, ổn định bất kể cols render", () => {
  it("không đổi khi cols của lưới hiển thị đổi (chỉ layoutWongoji(text, cols) mới đổi theo cols)", () => {
    const text = "가나다라 마바!사 \"아자\".차카 20명, ABCdef... 파하";
    const a = countWongoji(text);
    const b = countWongoji(text);
    expect(a).toBe(b);
    // và khác với việc lấy trực tiếp .counted từ một layout ở cols nhỏ dễ bị
    // rơi vào ca "dấu cách đầu dòng" (minh hoạ tại sao cần hàm riêng)
    const tinyColsCounted = layoutWongoji(text, 3).counted;
    expect(typeof tinyColsCounted).toBe("number"); // (giá trị này CÓ THỂ khác a — đúng như spec yêu cầu tách biệt)
  });

  it("đếm cả dấu cách, không đếm ô thụt đầu đoạn", () => {
    // "가 나" : 가(1) + space(1) + 나(1) = 3; ô thụt đầu bài (pos0) không tính
    expect(countWongoji("가 나")).toBe(3);
  });
});

describe("layoutWongoji — caretMap tồn tại và tăng dần", () => {
  it("caretMap các mốc src tăng dần hoặc bằng nhau", () => {
    const L = layoutWongoji("가나다.라마!바", 20);
    for (let i = 1; i < L.caretMap.length; i++) {
      expect(L.caretMap[i].src).toBeGreaterThanOrEqual(L.caretMap[i - 1].src);
    }
  });
});
