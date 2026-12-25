import { describe, expect, it } from "vitest";
import { addEssay, emptyWorkspace, loadEssays, loadWorkspace, saveEssays, saveWorkspace, type SavedEssay } from "./storage";

function fakeKv(limit = Infinity) {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > limit) throw new Error("QuotaExceededError");
      m.set(k, v);
    },
  };
}
const essay = (over: Partial<SavedEssay> = {}): SavedEssay => ({
  id: "a", savedAt: 1, mode: "free", kind: "free", prompt: null, text: "가나", counted: 2, ...over,
});

describe("workspace", () => {
  it("khứ hồi", () => {
    const kv = fakeKv();
    const w = { ...emptyWorkspace(), mode: "q54" as const, text: { q53: "가", q54: "나\n다", free: "" }, test: { status: "running" as const, endsAt: 99, left: 0 } };
    expect(saveWorkspace(kv, w)).toBe("ok");
    expect(loadWorkspace(kv)).toEqual(w);
  });
  it("chưa có gì, JSON hỏng hoặc sai kiểu → về mặc định từng trường", () => {
    const kv = fakeKv();
    expect(loadWorkspace(kv)).toEqual(emptyWorkspace());
    kv.setItem("wg-workspace-v1", "{oops");
    expect(loadWorkspace(kv)).toEqual(emptyWorkspace());
    kv.setItem("wg-workspace-v1", JSON.stringify({ mode: "x", text: { q53: 5, free: "giữ" }, prompt: { q53: "?" } }));
    expect(loadWorkspace(kv)).toEqual({ ...emptyWorkspace(), text: { q53: "", q54: "", free: "giữ" } });
  });
  it("hết dung lượng vì ảnh → bỏ ảnh, giữ bài", () => {
    const kv = fakeKv(2000);
    const w = emptyWorkspace();
    w.text.q53 = "bài viết";
    w.prompt.q53 = { id: "c", title: "t", body: "", vn: "", source: "image", imageDataUrls: ["data:image/png;base64," + "A".repeat(5000)] };
    expect(saveWorkspace(kv, w)).toBe("no-images");
    expect(loadWorkspace(kv).text.q53).toBe("bài viết");
    expect(saveWorkspace(fakeKv(10), w)).toBe("failed");
  });
});

describe("essays", () => {
  it("khứ hồi, bỏ mục hỏng", () => {
    const kv = fakeKv();
    saveEssays(kv, [essay(), { bad: true } as unknown as SavedEssay]);
    expect(loadEssays(kv)).toEqual([essay()]);
  });
  it("lưu lại bài đang viết tiếp thì thay bản cũ, viết bài khác thì thêm mới", () => {
    const one = addEssay([], essay());
    expect(addEssay(one, essay({ id: "b", text: "가나다" })).map((e) => e.id)).toEqual(["b"]);
    expect(addEssay(one, essay({ id: "b", text: "라마" })).map((e) => e.id)).toEqual(["b", "a"]);
  });
  it("không bao giờ thay bài thi", () => {
    const t = addEssay([], essay({ kind: "test", usedSecs: 60 }));
    expect(addEssay(t, essay({ id: "b" }))).toEqual(t);
    expect(addEssay(t, essay({ id: "b", text: "가나다" })).map((e) => e.id)).toEqual(["b", "a"]);
  });
});

describe("in kèm đề bài", () => {
  const load = (look: unknown) => loadWorkspace({ getItem: () => JSON.stringify({ look }), setItem: () => {} }).look.printPrompt;
  it("bản lưu cũ chưa có mục này thì vẫn in kèm đề; đã tắt thì giữ tắt", () => {
    expect(load({})).toBe(true);
    expect(load({ printPrompt: false })).toBe(false);
  });
});
