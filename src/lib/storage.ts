/* ────────────────────────────────────────────────────────────────────────────
   Lưu bài đang viết + các bài đã cất vào localStorage. Mọi thứ nằm trên máy
   người dùng, không gửi đi đâu. Dữ liệu đọc ra luôn được kiểm lại từng trường:
   bản lưu cũ/hỏng chỉ làm mất đúng trường đó chứ không làm trắng trang.
   ──────────────────────────────────────────────────────────────────────────── */
import type { WongojiPrompt } from "../data/prompts";

export type Mode = "q53" | "q54" | "free";
export type PracticeMode = "training" | "test";

export interface TestState {
  status: "idle" | "running" | "done";
  /** mốc hết giờ (epoch ms) khi đang làm — nhờ vậy tải lại trang vẫn đúng giờ */
  endsAt: number;
  /** giây còn lại lúc nộp */
  left: number;
}

export const IDLE_TEST: TestState = { status: "idle", endsAt: 0, left: 0 };

export interface Workspace {
  mode: Mode;
  practiceMode: PracticeMode;
  text: Record<Mode, string>;
  draft: Record<Mode, string>;
  prompt: Record<"q53" | "q54", WongojiPrompt | null>;
  test: TestState;
  look: { fontId: string; cellStyle: string; sheetId: string; sheetGuides: boolean; printPrompt: boolean; lineColorId: string; inkColorId: string; showRaw: boolean };
}

export interface SavedEssay {
  id: string;
  savedAt: number;
  mode: Mode;
  kind: PracticeMode | "free";
  prompt: WongojiPrompt | null;
  text: string;
  counted: number;
  /** giây đã dùng — chỉ có ở bài thi */
  usedSecs?: number;
}

type KV = Pick<Storage, "getItem" | "setItem">;

/** localStorage, hoặc bộ nhớ tạm khi trình duyệt chặn lưu trữ (app vẫn viết được, chỉ không lưu). */
export function browserStore(): KV {
  try {
    localStorage.getItem(WORKSPACE_KEY);
    return localStorage;
  } catch {
    return {
      getItem: () => null,
      setItem: () => {
        throw new Error("storage unavailable");
      },
    };
  }
}

const WORKSPACE_KEY = "wg-workspace-v1";
const ESSAYS_KEY = "wg-essays-v1";
export const MAX_ESSAYS = 100;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const num = (v: unknown, fallback = 0) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);
const MODE_KEYS = ["q53", "q54", "free"] as const;

function readJson(kv: KV, key: string): unknown {
  try {
    return JSON.parse(kv.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function parsePrompt(v: unknown): WongojiPrompt | null {
  if (!isObj(v) || typeof v.id !== "string") return null;
  const images = Array.isArray(v.imageDataUrls) ? v.imageDataUrls.filter((s): s is string => typeof s === "string" && s.startsWith("data:image/")) : [];
  return {
    id: v.id,
    title: str(v.title),
    body: str(v.body),
    vn: str(v.vn),
    source: oneOf(v.source, ["sample", "text", "image", "mixed"], "text"),
    ...(images.length > 0 ? { imageDataUrls: images } : {}),
  };
}

export function emptyWorkspace(): Workspace {
  return {
    mode: "q53",
    practiceMode: "training",
    text: { q53: "", q54: "", free: "" },
    draft: { q53: "", q54: "", free: "" },
    prompt: { q53: null, q54: null },
    test: IDLE_TEST,
    look: { fontId: "", cellStyle: "", sheetId: "", sheetGuides: false, printPrompt: true, lineColorId: "", inkColorId: "", showRaw: false },
  };
}

export function loadWorkspace(kv: KV): Workspace {
  const base = emptyWorkspace();
  const v = readJson(kv, WORKSPACE_KEY);
  if (!isObj(v)) return base;
  const text = isObj(v.text) ? v.text : {};
  const draft = isObj(v.draft) ? v.draft : {};
  const prompt = isObj(v.prompt) ? v.prompt : {};
  const test = isObj(v.test) ? v.test : {};
  const look = isObj(v.look) ? v.look : {};
  return {
    mode: oneOf(v.mode, MODE_KEYS, "q53"),
    practiceMode: oneOf(v.practiceMode, ["training", "test"], "training"),
    text: { q53: str(text.q53), q54: str(text.q54), free: str(text.free) },
    draft: { q53: str(draft.q53), q54: str(draft.q54), free: str(draft.free) },
    prompt: { q53: parsePrompt(prompt.q53), q54: parsePrompt(prompt.q54) },
    test: { status: oneOf(test.status, ["idle", "running", "done"], "idle"), endsAt: num(test.endsAt), left: num(test.left) },
    look: {
      fontId: str(look.fontId),
      cellStyle: str(look.cellStyle),
      sheetId: str(look.sheetId),
      sheetGuides: look.sheetGuides === true,
      printPrompt: look.printPrompt !== false, // bản lưu cũ chưa có mục này: vẫn in kèm đề như trước
      lineColorId: str(look.lineColorId),
      inkColorId: str(look.inkColorId),
      showRaw: look.showRaw === true,
    },
  };
}

const withoutImages = (p: WongojiPrompt | null): WongojiPrompt | null => {
  if (!p?.imageDataUrls) return p;
  const { imageDataUrls: _drop, ...rest } = p;
  return rest;
};

/**
 * "no-images": hết dung lượng (localStorage ~5MB) nên đã lưu bài nhưng phải bỏ
 * ảnh đề — chữ người học viết ra luôn được ưu tiên hơn ảnh.
 */
export type SaveResult = "ok" | "no-images" | "failed";

export function saveWorkspace(kv: KV, w: Workspace): SaveResult {
  try {
    kv.setItem(WORKSPACE_KEY, JSON.stringify(w));
    return "ok";
  } catch {
    try {
      kv.setItem(WORKSPACE_KEY, JSON.stringify({ ...w, prompt: { q53: withoutImages(w.prompt.q53), q54: withoutImages(w.prompt.q54) } }));
      return "no-images";
    } catch {
      return "failed";
    }
  }
}

export function loadEssays(kv: KV): SavedEssay[] {
  const v = readJson(kv, ESSAYS_KEY);
  if (!Array.isArray(v)) return [];
  return v.flatMap((e): SavedEssay[] => {
    if (!isObj(e) || typeof e.id !== "string" || typeof e.text !== "string") return [];
    return [
      {
        id: e.id,
        savedAt: num(e.savedAt),
        mode: oneOf(e.mode, MODE_KEYS, "free"),
        kind: oneOf(e.kind, ["training", "test", "free"], "free"),
        prompt: parsePrompt(e.prompt),
        text: e.text,
        counted: num(e.counted),
        ...(typeof e.usedSecs === "number" ? { usedSecs: e.usedSecs } : {}),
      },
    ];
  });
}

/**
 * Thêm bài vào đầu danh sách. Bấm lưu nhiều lần khi đang viết cùng một bài
 * không tạo bản trùng: bài mới nhất cùng câu, cùng đề mà bản mới chỉ viết tiếp
 * (hoặc y hệt) thì được thay chỗ. Bài thi không bao giờ bị thay.
 */
export function addEssay(list: SavedEssay[], essay: SavedEssay): SavedEssay[] {
  const same = list.findIndex(
    (e) =>
      e.mode === essay.mode &&
      e.prompt?.id === essay.prompt?.id &&
      (e.text === essay.text || (e.kind !== "test" && essay.kind !== "test" && essay.text.startsWith(e.text))),
  );
  if (same >= 0 && list[same].kind === "test") return list;
  const rest = same >= 0 ? list.filter((_, i) => i !== same) : list;
  return [{ ...essay, prompt: withoutImages(essay.prompt) }, ...rest].slice(0, MAX_ESSAYS);
}

export function saveEssays(kv: KV, list: SavedEssay[]): boolean {
  try {
    kv.setItem(ESSAYS_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
