/* ────────────────────────────────────────────────────────────────────────────
   Rà soát bài viết bằng QUY TẮC (không phải AI, không gọi mạng): chỉ bắt các
   lỗi hình thức hay mất điểm ở câu 53/54 mà regex nhận ra được chắc chắn. Ưu
   tiên ít báo nhầm hơn là bắt cho hết — không chấm ngữ pháp hay nội dung.
   Hàm thuần, có test riêng.
   ──────────────────────────────────────────────────────────────────────────── */

export interface EssaySpot {
  /** đoạn [from, to) trong chuỗi gốc, để nhảy tới đúng chỗ trên giấy */
  from: number;
  to: number;
  text: string;
}

export interface EssayIssue {
  id: string;
  /** "fix": nên sửa; "note": xem lại, có thể vẫn đúng */
  level: "fix" | "note";
  title: string;
  hint: string;
  spots: EssaySpot[];
}

export interface EssayCheckInput {
  text: string;
  mode: "q53" | "q54" | "free";
  counted: number;
  min: number;
  max: number;
  /** nội dung chữ của đề (nếu có) */
  promptBody?: string;
}

/** 받침 của một âm tiết Hangul (0 = không có), -1 nếu không phải Hangul. */
function finalConsonant(ch: string): number {
  const code = ch.charCodeAt(0) - 0xac00;
  return code >= 0 && code < 11172 ? code % 28 : -1;
}
const FINAL_RIEUL = 8;
const FINAL_BIEUP = 17;
const FINAL_SSANG_BIEUP_SIOT = 18;

/** Lời trích trong ngoặc kép được phép dùng văn nói → che bằng dấu cách, giữ nguyên độ dài. */
function maskQuotes(text: string): string {
  return text.replace(/“[^”\n]*”|"[^"\n]*"/g, (m) => " ".repeat(m.length));
}

function findAll(text: string, re: RegExp, accept: (m: RegExpExecArray) => boolean = () => true): EssaySpot[] {
  const out: EssaySpot[] = [];
  for (const m of text.matchAll(re)) {
    if (accept(m)) out.push({ from: m.index, to: m.index + m[0].length, text: m[0] });
  }
  return out;
}

/** Danh từ kết thúc bằng 요, đứng cuối câu không phải đuôi 해요체. */
const NOUN_YO = /(?:필요|중요|수요|주요|소요|개요|동요|강요)$/;

const SPOKEN: [word: string, better: string][] = [
  ["근데", "그런데"],
  ["그치만", "그렇지만"],
  ["되게", "매우"],
  ["엄청", "매우"],
  ["이게", "이것이"],
  ["이거", "이것"],
  ["그거", "그것"],
  ["저는", "나는"],
  ["제가", "내가"],
  ["저의", "나의"],
];

const CONNECTORS = ["그리고", "그래서", "하지만", "그러나", "또한", "그런데", "따라서"];

const LONG_SENTENCE = 100;
/** chép lại đề: chuỗi giống nhau liên tục từ ngần này ký tự trở lên */
const COPY_MIN = 18;

function sentences(text: string): EssaySpot[] {
  return findAll(text, /[^.!?\n]+[.!?]*/g, (m) => m[0].trim().length > 0).map((s) => {
    const lead = s.text.length - s.text.trimStart().length;
    return { from: s.from + lead, to: s.to, text: s.text.trim() };
  });
}

function longestCopied(text: string, source: string): EssaySpot | null {
  let best = 0;
  let endAt = 0;
  let prev = new Uint16Array(source.length + 1);
  for (let i = 1; i <= text.length; i++) {
    const cur = new Uint16Array(source.length + 1);
    for (let j = 1; j <= source.length; j++) {
      if (text[i - 1] === source[j - 1] && text[i - 1] !== "\n") {
        cur[j] = prev[j - 1] + 1;
        if (cur[j] > best) {
          best = cur[j];
          endAt = i;
        }
      }
    }
    prev = cur;
  }
  return best >= COPY_MIN ? { from: endAt - best, to: endAt, text: text.slice(endAt - best, endAt) } : null;
}

/** Số liệu của đề câu 53 (năm, %, số lượng) chưa xuất hiện trong bài. */
export function missingFigures(text: string, promptBody: string): string[] {
  const plain = (s: string) => s.replace(/,/g, "");
  const inEssay = new Set(plain(text).match(/\d+(?:\.\d+)?/g) ?? []);
  const out: string[] = [];
  for (const m of promptBody.matchAll(/\d[\d,]*(?:\.\d+)?\s?(?:%|년|만\s?명|만|억|명|원|시간|개|배)/g)) {
    const num = plain(m[0]).match(/\d+(?:\.\d+)?/)![0];
    if (!inEssay.has(num) && !out.includes(m[0])) out.push(m[0]);
  }
  return out;
}

export function checkEssay({ text, mode, counted, min, max, promptBody }: EssayCheckInput): EssayIssue[] {
  if (text.trim() === "") return [];
  const issues: EssayIssue[] = [];
  const add = (issue: EssayIssue) => issues.push(issue);
  const body = maskQuotes(text);

  if (max > 0 && counted > max) {
    add({ id: "over", level: "fix", title: `Vượt ${counted - max}자`, hint: `Giới hạn là ${max}자. Rút bớt ý phụ hoặc gộp câu.`, spots: [] });
  } else if (min > 0 && counted < min) {
    add({ id: "under", level: "fix", title: `Còn thiếu ${min - counted}자`, hint: `Yêu cầu từ ${min}자. Thêm lý do hoặc ví dụ cho ý đang có.`, spots: [] });
  }

  const polite = [
    ...findAll(body, /[가-힣]+니(?:다|까)(?=[\s.!?,]|$)/g, (m) => {
      const f = finalConsonant(m[0][m[0].length - 3] ?? "");
      return f === FINAL_BIEUP || f === FINAL_SSANG_BIEUP_SIOT;
    }),
    ...findAll(body, /[가-힣]+(?:요|죠)(?=\s*(?:[.!?\n]|$))/g, (m) => !NOUN_YO.test(m[0])),
  ].sort((a, b) => a.from - b.from);
  if (polite.length > 0) {
    add({
      id: "polite",
      level: "fix",
      title: "Đuôi câu văn nói hoặc kính ngữ",
      hint: "Bài viết TOPIK dùng văn viết: -다, -ㄴ/는다, -았/었다, -(으)ㄹ 것이다.",
      spots: polite,
    });
  }

  for (const [word, better] of SPOKEN) {
    const spots = findAll(body, new RegExp(`(?<![가-힣])${word}(?![가-힣])`, "g"));
    if (spots.length > 0) {
      add({ id: `spoken-${word}`, level: "fix", title: `${word} → ${better}`, hint: "Từ dùng khi nói, trong bài viết nên thay.", spots });
    }
  }
  const hante = findAll(body, /[가-힣]+한테(?![가-힣])/g);
  if (hante.length > 0) add({ id: "hante", level: "fix", title: "한테 → 에게", hint: "한테 là văn nói.", spots: hante });
  const casual = findAll(body, /(?<![가-힣])(?:너무|진짜)(?![가-힣])/g);
  if (casual.length > 0) {
    add({ id: "casual", level: "note", title: "너무, 진짜", hint: "Nếu dùng để nhấn mạnh, 매우 hoặc 상당히 hợp văn viết hơn.", spots: casual });
  }

  const spacing = [
    // -(으)ㄹ 수 있다/없다
    ...findAll(body, /[가-힣]\s?수\s?[있없]/g, (m) => finalConsonant(m[0][0]) === FINAL_RIEUL && !/^[가-힣] 수 /.test(m[0]) && !m[0].startsWith("실수")),
    ...findAll(body, /[가-힣]*(?:는|한|할|된|될)것/g),
    ...findAll(body, /[가-힣]+때문/g),
  ].sort((a, b) => a.from - b.from);
  if (spacing.length > 0) {
    add({ id: "spacing", level: "fix", title: "Thiếu dấu cách", hint: "Viết rời: -ㄹ 수 있다, -는 것, 때문.", spots: spacing });
  }

  const blankRows = findAll(text, /\n[ \t]*\n/g);
  if (blankRows.length > 0) {
    add({ id: "blank-row", level: "fix", title: "Có dòng trống giữa hai đoạn", hint: "Trên 원고지 chỉ xuống dòng và lùi một ô, không bỏ trống cả dòng.", spots: blankRows });
  }

  if (mode === "q54") {
    const paragraphs = text.split("\n").filter((p) => p.trim() !== "").length;
    if (paragraphs === 1 && counted >= 300) {
      add({ id: "paragraphs", level: "fix", title: "Bài chưa chia đoạn", hint: "Tách thành 서론, 본론, 결론 để người chấm thấy rõ bố cục.", spots: [] });
    }
    const copied = promptBody ? longestCopied(text, promptBody) : null;
    if (copied) {
      add({ id: "copied", level: "fix", title: "Chép nguyên văn từ đề", hint: "Đề câu 54 yêu cầu không chép lại. Diễn đạt bằng câu của bạn.", spots: [copied] });
    }
  }

  if (mode === "q53" && promptBody) {
    const missing = missingFigures(text, promptBody);
    if (missing.length > 0) {
      add({ id: "figures", level: "note", title: "Số liệu trong đề chưa nhắc tới", hint: missing.join(", "), spots: [] });
    }
  }

  const all = sentences(text);
  const long = all.filter((s) => s.text.length > LONG_SENTENCE);
  if (long.length > 0) {
    add({
      id: "long",
      level: "note",
      title: `Câu dài hơn ${LONG_SENTENCE} ký tự`,
      hint: "Tách làm hai để tránh lệch chủ ngữ và vị ngữ.",
      spots: long.map((s) => ({ ...s, text: `${s.text.slice(0, 12)}…` })),
    });
  }

  for (const word of CONNECTORS) {
    const starts = all.filter((s) => s.text.startsWith(word)).map((s) => ({ from: s.from, to: s.from + word.length, text: word }));
    if (starts.length >= 3) {
      add({ id: `repeat-${word}`, level: "note", title: `${word} mở đầu ${starts.length} câu`, hint: "Đổi sang từ nối khác cho đỡ lặp.", spots: starts });
    }
  }

  return issues.sort((a, b) => (a.level === b.level ? 0 : a.level === "fix" ? -1 : 1));
}
