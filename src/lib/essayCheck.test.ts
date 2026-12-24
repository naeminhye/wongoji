import { describe, expect, it } from "vitest";
import { checkEssay, missingFigures, type EssayCheckInput } from "./essayCheck";

const run = (text: string, extra: Partial<EssayCheckInput> = {}) =>
  checkEssay({ text, mode: "free", counted: text.length, min: 0, max: 0, ...extra });
const ids = (text: string, extra: Partial<EssayCheckInput> = {}) => run(text, extra).map((i) => i.id);

describe("checkEssay", () => {
  it("bài trống hoặc bài văn viết sạch → không báo gì", () => {
    expect(run("  \n")).toEqual([]);
    expect(run("실패는 성장의 기회가 될 수 있다. 그것은 약점이 아니다. 노력이 필요하기 때문이다.")).toEqual([]);
  });

  it("bắt đuôi 합쇼체 và 해요체, vị trí trỏ đúng vào chữ", () => {
    const text = "실패는 필요합니다. 저도 그래요. 좋죠";
    const polite = run(text).find((i) => i.id === "polite")!;
    expect(polite.spots.map((s) => s.text)).toEqual(["필요합니다", "그래요", "좋죠"]);
    for (const s of polite.spots) expect(text.slice(s.from, s.to)).toBe(s.text);
  });

  it("không báo nhầm 아니다, 지니다, danh từ …요 và lời trích trong ngoặc kép", () => {
    expect(ids("답이 아니다. 의미를 지니다. 노력이 필요")).not.toContain("polite");
    expect(ids('그는 "좋아요. 갑니다."라고 말했다.')).not.toContain("polite");
  });

  it("từ văn nói chỉ khớp khi đứng riêng", () => {
    expect(ids("근데 이유가 있다.")).toContain("spoken-근데");
    expect(ids("문제가 되게 했다.")).toContain("spoken-되게");
    expect(ids("문제가 있다. 이게임은 어렵다.").filter((i) => i.startsWith("spoken"))).toEqual([]);
  });

  it("thiếu dấu cách ở 수 있다 / 것 / 때문", () => {
    const spots = (t: string) => run(t).find((i) => i.id === "spacing")?.spots.length ?? 0;
    expect(spots("할수있다")).toBe(1);
    expect(spots("할수 있다")).toBe(1);
    expect(spots("할 수있다")).toBe(1);
    expect(spots("할 수 있다")).toBe(0);
    expect(spots("실수 있는 사람")).toBe(0);
    expect(spots("노력하는것이 중요하기때문이다")).toBe(2);
  });

  it("độ dài", () => {
    expect(ids("가", { mode: "q53", counted: 150, min: 200, max: 300 })).toContain("under");
    expect(ids("가", { mode: "q53", counted: 301, min: 200, max: 300 })).toContain("over");
  });

  it("câu 54: chưa chia đoạn, chép đề, dòng trống", () => {
    const promptBody = "사람은 누구나 실패를 경험한다. 그러나 태도에 따라 결과는 달라진다.";
    const q54 = { mode: "q54" as const, counted: 400, promptBody };
    expect(ids("우리는 사람은 누구나 실패를 경험한다. 라고 본다.", q54)).toEqual(expect.arrayContaining(["paragraphs", "copied"]));
    const ok = ids("나는 실패를 좋게 본다.\n\n그 까닭은 많다.", q54);
    expect(ok).not.toContain("paragraphs");
    expect(ok).not.toContain("copied");
    expect(ok).toContain("blank-row");
  });

  it("lặp từ nối đầu câu từ 3 lần", () => {
    expect(ids("또한 가다. 또한 오다.")).not.toContain("repeat-또한");
    expect(ids("또한 가다. 또한 오다. 또한 보다.")).toContain("repeat-또한");
  });
});

describe("missingFigures", () => {
  const body = "'1인 가구'에 대한 글을 200~300자로 쓰시오.\n· 2000년 15% → 2010년 24%\n· 직장인 1,000명\n· 이유 1위: 휴식";
  it("bỏ qua 200~300자 và 1위, coi 1,000 và 1000 là một", () => {
    expect(missingFigures("", body)).toEqual(["2000년", "15%", "2010년", "24%", "1,000명"]);
    expect(missingFigures("2000년 15%, 1000명", body)).toEqual(["2010년", "24%"]);
  });
});
