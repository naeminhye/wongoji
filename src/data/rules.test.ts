import { describe, expect, it } from "vitest";
import { layoutWongoji } from "../lib/wongojiLayout";
import { buildStrip } from "../lib/ruleStrip";
import { PROOF_RULES, RULE_SECTIONS } from "./rules";

const examples = RULE_SECTIONS.flatMap((s) => s.rules.flatMap((r) => r.examples.map((ex) => ({ name: `${r.ko} ${ex.text ?? ex.rows?.join("/")}`, ex }))));
const find = (text: string) => buildStrip(examples.find((e) => e.ex.text === text)!.ex).rows.map((r) => r.map((c) => c?.t ?? "").join("|"));

describe("ví dụ trong bảng quy tắc", () => {
  it.each(examples)("$name: các dòng đủ ô, ô đánh dấu nằm trong hình", ({ ex }) => {
    const s = buildStrip(ex);
    expect(s.cols).toBeLessThanOrEqual(16);
    for (const row of s.rows) expect(row.length).toBe(s.cols);
    for (const m of ex.mark ?? []) expect(m).toBeLessThan(s.cols * s.rows.length);
  });

  it("số và chữ Latin ghép cặp đúng như lời giải thích", () => {
    expect(find("10,000")).toEqual(["10|,0|00"]);
    expect(find("17.7%")).toEqual(["17|.7|%"]);
    expect(find("1.37%")).toEqual(["1.|37|%"]);
    expect(find("1,000mℓ")).toEqual(["1,|00|0|mℓ"]);
    expect(find("Korea")).toEqual(["K|or|ea"]);
    expect(find("3만 4천5백 명")).toEqual(["3|만||4|천|5|백||명"]);
  });

  it("các ví dụ ở mép dòng thật sự rơi đúng vào mép dòng", () => {
    expect(layoutWongoji("나는 학교에 간다. 집에서 쉰다.", 10).cells.get(9)?.side).toBe(".");
    expect(layoutWongoji("우리는 매일 책을 읽는다.", 10).cells.get(10)?.t).toBe("읽");
    const open = layoutWongoji("그는 친구에게 “오라”고 했다.", 10);
    expect(open.cells.has(9)).toBe(false);
    expect(open.cells.get(10)?.t).toBe("“");
  });

  it("교정부호 nào cũng có nét vẽ và kết quả khác lúc trước khi sửa", () => {
    for (const p of PROOF_RULES) {
      expect(p.ink).toMatch(/^M/);
      expect(p.after).not.toEqual(p.before);
    }
  });
});
