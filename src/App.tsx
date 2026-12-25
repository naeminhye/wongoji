import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { MODES, SAMPLES_ENABLED, SAMPLE_PROMPTS, type WongojiPrompt } from "./data/prompts";
import { DEFAULT_FONT_ID, FONT_OPTIONS, resolveFont } from "./data/fonts";
import { CELL_STYLE_OPTIONS, DEFAULT_CELL_STYLE } from "./data/cellStyle";
import { COLOR_OPTIONS, DEFAULT_INK_COLOR, DEFAULT_LINE_COLOR } from "./data/inkColors";
import type { StageKey } from "./data/trainingStages";
import { checkEssay } from "./lib/essayCheck";
import {
  IDLE_TEST,
  addEssay,
  browserStore,
  loadEssays,
  loadWorkspace,
  saveEssays,
  saveWorkspace,
  type Mode,
  type PracticeMode,
  type SaveResult,
  type SavedEssay,
  type TestState,
  type Workspace,
} from "./lib/storage";
import { useSheets, type Sheet } from "./lib/useSheets";
import { secsLeft } from "./lib/time";
import { countWongoji, type WongojiLayout } from "./lib/wongojiLayout";
import ActivePromptCard from "./components/ActivePromptCard";
import ConfirmDialog from "./components/ConfirmDialog";
import CountMeter from "./components/CountMeter";
import DraftPad from "./components/DraftPad";
import EssaysModal from "./components/EssaysModal";
import Icon from "./components/Icon";
import ImageViewer from "./components/ImageViewer";
import LookSettings, { type Look, type Theme } from "./components/LookSettings";
import PhraseBankPanel from "./components/PhraseBankPanel";
import Popover from "./components/Popover";
import PracticeModeToggle from "./components/PracticeModeToggle";
import PrintPaper from "./components/PrintPaper";
import PromptPanel from "./components/PromptPanel";
import ReviewPanel from "./components/ReviewPanel";
import RulesModal from "./components/RulesModal";
import SheetsModal from "./components/SheetsModal";
import SideSplitter from "./components/SideSplitter";
import Switch from "./components/Switch";
import TestResultCard from "./components/TestResultCard";
import TestTimerPanel from "./components/TestTimerPanel";
import TimerPanel from "./components/TimerPanel";
import TrainingTimeline from "./components/TrainingTimeline";
import WongojiPaper, { type JumpTarget } from "./components/WongojiPaper";

const MODE_KEYS: Mode[] = ["q53", "q54", "free"];
const THEME_KEY = "wg-theme";
const store = browserStore();

/** đề có ảnh cần cột rộng hơn đề chữ, nên mỗi loại nhớ một bề rộng riêng */
type SideKind = "text" | "image";
const SIDE_KEY: Record<SideKind, string> = { text: "wg-side-text", image: "wg-side-image" };
const SIDE_DEFAULT: Record<SideKind, string> = { text: "372px", image: "42%" };
const loadSideWidth = (kind: SideKind) => Number(store.getItem(SIDE_KEY[kind])) || null;

type SideTab = "prompt" | "draft" | "phrases" | "review";
const TAB_LABEL: Record<SideTab, string> = { prompt: "Đề bài", draft: "Nháp", phrases: "Cụm từ", review: "Rà soát" };
/** bước luyện nào thì mở công cụ nấy */
const STAGE_TAB: Record<StageKey, SideTab> = { brainstorm: "draft", outline: "draft", write: "prompt", review: "review" };

interface ConfirmRequest {
  title: string;
  message: string;
  label: string;
  danger?: boolean;
  run: () => void;
}

function resolveInitialTheme(): Theme {
  const saved = store.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

/** id đã lưu có thể không còn trong danh sách tuỳ chọn hiện tại → về mặc định */
function resolveLook(saved: Workspace["look"]): Look {
  return {
    fontId: FONT_OPTIONS.find((f) => f.id === saved.fontId)?.id ?? DEFAULT_FONT_ID,
    cellStyle: CELL_STYLE_OPTIONS.find((o) => o.id === saved.cellStyle)?.id ?? DEFAULT_CELL_STYLE,
    sheetId: saved.sheetId,
    sheetGuides: saved.sheetGuides,
    printPrompt: saved.printPrompt,
    lineColorId: COLOR_OPTIONS.find((c) => c.id === saved.lineColorId)?.id ?? DEFAULT_LINE_COLOR,
    inkColorId: COLOR_OPTIONS.find((c) => c.id === saved.inkColorId)?.id ?? DEFAULT_INK_COLOR,
    showRaw: saved.showRaw,
  };
}

export default function App() {
  const [initial] = useState(() => loadWorkspace(store));
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>(initial.practiceMode);
  const [textByMode, setTextByMode] = useState(initial.text);
  const [draftByMode, setDraftByMode] = useState(initial.draft);
  const [promptByMode, setPromptByMode] = useState(initial.prompt);
  const [test, setTest] = useState<TestState>(initial.test);
  const [look, setLook] = useState<Look>(() => resolveLook(initial.look));
  const [theme, setTheme] = useState<Theme>(resolveInitialTheme);
  const [essays, setEssays] = useState<SavedEssay[]>(() => loadEssays(store));

  const [sideTab, setSideTab] = useState<SideTab>("prompt");
  const [picking, setPicking] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [essaysOpen, setEssaysOpen] = useState(false);
  /** null = đóng; `align` = mở thẳng màn hình căn ô của tờ đó */
  const [sheetsModal, setSheetsModal] = useState<{ align?: Sheet } | null>(null);
  const { sheets, save: saveSheet, setPrintPrompt: setSheetPrintPrompt, remove: removeSheet } = useSheets();
  const closeSheets = useCallback(() => setSheetsModal(null), []);
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const [saveResult, setSaveResult] = useState<SaveResult>("ok");
  const [jump, setJump] = useState<JumpTarget | null>(null);
  const [printBlank, setPrintBlank] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [sideWidth, setSideWidth] = useState<Record<SideKind, number | null>>(() => ({ text: loadSideWidth("text"), image: loadSideWidth("image") }));
  const sideRef = useRef<HTMLElement>(null);
  const [lastLayout, setLastLayout] = useState<WongojiLayout | null>(null);

  const cfg = MODES[mode];
  const text = textByMode[mode];
  const counted = useMemo(() => countWongoji(text), [text]);
  const prompt = mode === "free" ? null : promptByMode[mode];
  const isTest = mode !== "free" && practiceMode === "test";
  const testRunning = isTest && test.status === "running";
  const testDone = isTest && test.status === "done";
  // tờ đã chọn không còn (bị xoá, trình duyệt dọn bộ nhớ) → lưới chuẩn
  const activeSheet = look.cellStyle === "sheet" ? sheets.find((s) => s.id === look.sheetId) : undefined;
  // giấy tự tải lên thường có sẵn đề trong ảnh, không bắt nhập lại
  const needsPrompt = cfg.requiresPrompt && !prompt && !activeSheet;

  const setText = (t: string) => setTextByMode((prev) => ({ ...prev, [mode]: t }));
  const notify = useCallback((message: string) => setToast({ id: Date.now(), message }), []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      store.setItem(THEME_KEY, theme);
    } catch {
      /* không lưu được lựa chọn theme thì thôi, không ảnh hưởng bài viết */
    }
  }, [theme]);

  const images = prompt?.imageDataUrls ?? [];
  const sideKind: SideKind = images.length > 0 ? "image" : "text";
  const resizeSide = (width: number | null) => setSideWidth((prev) => ({ ...prev, [sideKind]: width }));
  useEffect(() => {
    try {
      for (const kind of ["text", "image"] as const) store.setItem(SIDE_KEY[kind], String(sideWidth[kind] ?? ""));
    } catch {
      /* không nhớ được bề rộng cột thì lần sau về mặc định */
    }
  }, [sideWidth]);

  /* ── tự lưu: gom các lần gõ liền nhau, và ghi ngay khi rời/ẩn trang ── */
  const workspace: Workspace = useMemo(
    () => ({ mode, practiceMode, text: textByMode, draft: draftByMode, prompt: promptByMode, test, look }),
    [mode, practiceMode, textByMode, draftByMode, promptByMode, test, look],
  );
  const workspaceRef = useRef(workspace);
  useEffect(() => {
    workspaceRef.current = workspace;
    const id = setTimeout(() => setSaveResult(saveWorkspace(store, workspace)), 400);
    return () => clearTimeout(id);
  }, [workspace]);
  useEffect(() => {
    const flush = () => saveWorkspace(store, workspaceRef.current);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
    };
  }, []);

  /* Cmd/Ctrl+P sau khi "In giấy trống" phải in ra bài viết như thường */
  useEffect(() => {
    const reset = () => setPrintBlank(false);
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);

  /* ── cất bài ── */
  const archive = (m: Mode, extra: Partial<SavedEssay> = {}): boolean => {
    const essay: SavedEssay = {
      id: crypto.randomUUID?.() ?? String(Date.now()),
      savedAt: Date.now(),
      mode: m,
      kind: m === "free" ? "free" : "training",
      prompt: m === "free" ? null : promptByMode[m],
      text: textByMode[m],
      counted: countWongoji(textByMode[m]),
      ...extra,
    };
    // đọc lại từ bộ nhớ trước khi ghi: có thể đang mở app ở một tab khác
    const next = addEssay(loadEssays(store), essay);
    if (!saveEssays(store, next)) return false;
    setEssays(next);
    return true;
  };

  /** Cất bài đang viết rồi mới làm việc khác cần giấy trống; không cất được thì hỏi. */
  const stashThen = (m: Mode, run: () => void) => {
    if (textByMode[m].trim() === "") {
      run();
    } else if (archive(m)) {
      run();
      notify("Bài trước đã được cất vào Bài đã viết.");
    } else {
      setConfirm({
        title: "Không cất được bài đang viết",
        message: "Trình duyệt không còn chỗ lưu. Nếu tiếp tục, bài trên giấy sẽ mất. Hãy sao chép bài ra ngoài trước.",
        label: "Vẫn tiếp tục",
        danger: true,
        run,
      });
    }
  };

  /** Việc làm huỷ bài thi đang chạy thì phải hỏi trước. */
  const leaveTestThen = (run: () => void) => {
    if (!testRunning) {
      run();
      return;
    }
    setConfirm({
      title: "Bỏ dở bài thi?",
      message: "Đồng hồ sẽ bị huỷ và bài này không được tính là một lần thi. Chữ đã viết không bị mất.",
      label: "Bỏ dở",
      danger: true,
      run,
    });
  };

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    leaveTestThen(() => {
      setMode(m);
      setTest(IDLE_TEST);
      setPicking(false);
      setSideTab("prompt");
    });
  };

  const changePracticeMode = (m: PracticeMode) => {
    if (m === practiceMode) return;
    leaveTestThen(() => {
      setPracticeMode(m);
      setTest(IDLE_TEST);
    });
  };

  const activatePrompt = (next: WongojiPrompt) => {
    if (mode === "free") return;
    const apply = () => {
      setPromptByMode((prev) => ({ ...prev, [mode]: next }));
      setPicking(false);
    };
    if (prompt?.id === next.id) {
      apply(); // chọn lại hoặc sửa đề tự nhập: giữ nguyên bài đang viết
      return;
    }
    leaveTestThen(() =>
      stashThen(mode, () => {
        apply();
        setText("");
        setTest(IDLE_TEST);
      }),
    );
  };

  /** Đưa người học tới form nhập đề — trên điện thoại nó nằm ngoài màn hình. */
  const goToPromptForm = () => {
    setSideTab("prompt");
    requestAnimationFrame(() => {
      const field = document.getElementById("wg-prompt-body");
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    });
  };

  const writtenIds = useMemo(() => new Set(essays.flatMap((e) => (e.prompt ? [e.prompt.id] : []))), [essays]);
  const activateRandom = () => {
    if (mode === "free") return;
    const others = SAMPLE_PROMPTS[mode].filter((s) => s.id !== prompt?.id);
    const fresh = others.filter((s) => !writtenIds.has(s.id));
    const pool = fresh.length > 0 ? fresh : others;
    if (pool.length > 0) activatePrompt(pool[Math.floor(Math.random() * pool.length)]);
  };

  /* ── thi thử ── */
  const startTest = () =>
    stashThen(mode, () => {
      setText("");
      setPicking(false);
      setTest({ status: "running", endsAt: Date.now() + cfg.timer * 1000, left: cfg.timer });
      setJump({ id: Date.now(), from: 0, to: 0 });
    });
  const finishTest = () => {
    const left = secsLeft(test.endsAt, Date.now());
    setTest({ status: "done", endsAt: 0, left });
    setSideTab("review");
    setConfirm(null);
    if (text.trim() !== "" && !archive(mode, { kind: "test", usedSecs: cfg.timer - left })) {
      notify("Trình duyệt không còn chỗ lưu nên bài thi này chưa được cất.");
    }
  };
  const requestSubmit = () => {
    const short = cfg.min - counted;
    setConfirm({
      title: "Nộp bài?",
      message: short > 0 ? `Bài còn thiếu ${short}자. Nộp rồi thì không viết tiếp được nữa.` : "Nộp rồi thì không viết tiếp được nữa.",
      label: "Nộp bài",
      run: finishTest,
    });
  };
  const retryTest = () =>
    stashThen(mode, () => {
      setText("");
      setTest(IDLE_TEST);
      setSideTab("prompt");
    });

  /* ── bài đã viết ── */
  const reopenEssay = (e: SavedEssay) => {
    setEssaysOpen(false);
    leaveTestThen(() =>
      stashThen(e.mode, () => {
        setMode(e.mode);
        setPracticeMode("training");
        setTest(IDLE_TEST);
        setTextByMode((prev) => ({ ...prev, [e.mode]: e.text }));
        if (e.mode !== "free") {
          const m = e.mode;
          // bản cất không kèm ảnh đề → nếu vẫn đang mở đúng đề đó thì giữ bản có ảnh
          setPromptByMode((prev) => ({ ...prev, [m]: prev[m]?.id === e.prompt?.id ? prev[m] : e.prompt }));
        }
        setPicking(false);
      }),
    );
  };
  const deleteEssay = (id: string) => {
    const next = loadEssays(store).filter((e) => e.id !== id);
    if (saveEssays(store, next)) setEssays(next);
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      notify("Đã sao chép bài viết.");
    } catch {
      notify("Trình duyệt không cho sao chép. Hãy bôi chọn bài rồi bấm Ctrl/Cmd+C.");
    }
  };

  const print = (blank: boolean) => {
    setPrintBlank(blank);
    requestAnimationFrame(() => window.print());
  };

  /* rà soát chạy trên giá trị trễ để không làm chậm lúc gõ */
  const deferredText = useDeferredValue(text);
  const promptBody = prompt?.body;
  const issues = useMemo(
    () =>
      checkEssay({
        text: deferredText,
        mode,
        counted: countWongoji(deferredText),
        min: MODES[mode].min,
        max: MODES[mode].max,
        promptBody,
      }),
    [deferredText, mode, promptBody],
  );
  /** thiếu 자 là chuyện đương nhiên khi đang viết dở nên không tính vào số báo trên tab */
  const issueCount = issues.filter((i) => i.level === "fix" && i.id !== "under").length;

  const tabs: SideTab[] =
    mode === "free" ? ["draft", "review"] : !isTest ? ["prompt", "draft", "phrases", "review"] : testDone ? ["prompt", "review"] : ["prompt"];
  const tab = tabs.includes(sideTab) ? sideTab : tabs[0];
  const font = resolveFont(look.fontId);
  const paperLook = {
    fontFamily: font.family,
    fontScale: font.scale,
    cellStyle: look.cellStyle,
    sheet: activeSheet,
    lineColorId: look.lineColorId,
    inkColorId: look.inkColorId,
    minCells: cfg.minCells,
    maxCells: cfg.maxCells,
  };

  // có tờ giấy đã in sẵn đề, có tờ chỉ có ô trống → mỗi tờ nhớ lựa chọn riêng
  const printPrompt = activeSheet ? activeSheet.printPrompt === true : look.printPrompt;
  const changePrintPrompt = (on: boolean) => {
    if (!activeSheet) setLook((prev) => ({ ...prev, printPrompt: on }));
    else setSheetPrintPrompt(activeSheet, on).catch(() => notify("Lựa chọn này chỉ dùng được cho lần mở này, vì trình duyệt không cho lưu."));
  };

  return (
    <>
      <div className="wg-app no-print">
        <header className="wg-header">
          <h1>
            <span lang="ko">원고지</span> <small>Luyện viết TOPIK II</small>
          </h1>
          <nav className="wg-modes" aria-label="Câu hỏi">
            {MODE_KEYS.map((k) => (
              <button key={k} aria-current={mode === k ? "page" : undefined} onClick={() => switchMode(k)}>
                {MODES[k].label}
              </button>
            ))}
          </nav>
          {mode !== "free" && <PracticeModeToggle value={practiceMode} onChange={changePracticeMode} />}
          <div className="wg-tools">
            <button className="wg-btn quiet" onClick={() => setEssaysOpen(true)}>
              <Icon name="notebook" />
              <span>Bài đã viết</span> {essays.length > 0 && <span className="wg-badge soft">{essays.length}</span>}
            </button>
            <button className="wg-btn quiet" onClick={() => setRulesOpen(true)}>
              <Icon name="grid" />
              <span>Quy tắc 원고지</span>
            </button>
            <Popover label="In" icon="printer">
              {(close) => (
                <>
                  <button
                    className="wg-menu-item"
                    disabled={text.trim() === ""}
                    onClick={() => {
                      close();
                      print(false);
                    }}
                  >
                    In bài viết
                  </button>
                  <button
                    className="wg-menu-item"
                    onClick={() => {
                      close();
                      print(true);
                    }}
                  >
                    In giấy trống
                  </button>
                  {prompt && (
                    <div className="wg-menu-option">
                      <Switch
                        label="In kèm đề bài"
                        hint={activeSheet ? "Tắt nếu giấy của bạn đã có sẵn đề." : "Đề nằm phía trên bài viết."}
                        checked={printPrompt}
                        onChange={changePrintPrompt}
                      />
                    </div>
                  )}
                </>
              )}
            </Popover>
            <Popover label="Hiển thị" icon="sliders">
              {(close) => (
                <LookSettings
                  look={look}
                  theme={theme}
                  sheets={sheets}
                  onManageSheets={() => {
                    close();
                    setSheetsModal({});
                  }}
                  onAlignSheet={(align) => {
                    close();
                    setSheetsModal({ align });
                  }}
                  onLook={(patch) => setLook((prev) => ({ ...prev, ...patch }))}
                  onTheme={setTheme}
                />
              )}
            </Popover>
          </div>
        </header>

        <div className="wg-desk" style={{ "--side-w": sideWidth[sideKind] ? `${sideWidth[sideKind]}px` : SIDE_DEFAULT[sideKind] } as CSSProperties}>
          {/* ── bên trái: đề và công cụ, luôn nằm cạnh trang giấy ── */}
          <aside className="wg-side" ref={sideRef}>
            <div className="wg-side-tabs" role="tablist" aria-label="Đề bài và công cụ">
              {tabs.map((t) => (
                <button key={t} role="tab" id={`wg-tab-${t}`} aria-selected={tab === t} aria-controls="wg-side-body" onClick={() => setSideTab(t)}>
                  {TAB_LABEL[t]}
                  {t === "review" && issueCount > 0 && <span className="wg-badge">{issueCount}</span>}
                </button>
              ))}
            </div>
            <div className="wg-side-body" id="wg-side-body" role="tabpanel" aria-labelledby={`wg-tab-${tab}`} key={`${mode}-${tab}`}>
              {tab === "prompt" &&
                mode !== "free" &&
                (prompt && !picking ? (
                  <>
                    <div className="wg-prompt-head">
                      <p className="wg-spec">{cfg.desc}</p>
                      <div>
                        {images.length > 0 && (
                          <button className="wg-btn small quiet" onClick={() => setViewing(0)}>
                            <Icon name="expand" />
                            Xem lớn
                          </button>
                        )}
                        {!testRunning && (
                          <button className="wg-btn small quiet" onClick={() => setPicking(true)}>
                            <Icon name="swap" />
                            {prompt.id.startsWith("custom-") ? "Sửa hoặc đổi đề" : "Đổi đề khác"}
                          </button>
                        )}
                      </div>
                    </div>
                    <ActivePromptCard prompt={prompt} onZoom={setViewing} />
                  </>
                ) : (
                  <PromptPanel
                    samples={SAMPLE_PROMPTS[mode]}
                    active={prompt}
                    writtenIds={writtenIds}
                    onActivate={activatePrompt}
                    onRandom={activateRandom}
                    onCancel={prompt ? () => setPicking(false) : undefined}
                  />
                ))}
              {tab === "draft" && <DraftPad mode={mode} value={draftByMode[mode]} onChange={(value) => setDraftByMode((prev) => ({ ...prev, [mode]: value }))} />}
              {tab === "phrases" && mode !== "free" && (
                <PhraseBankPanel
                  mode={mode}
                  onInsert={(kr) => {
                    setDraftByMode((prev) => ({ ...prev, [mode]: prev[mode].trim() ? `${prev[mode]}\n${kr}` : kr }));
                    notify(`Đã thêm vào nháp: ${kr}`);
                  }}
                />
              )}
              {tab === "review" && (
                <ReviewPanel
                  issues={issues}
                  fixes={lastLayout?.fixes ?? {}}
                  empty={deferredText.trim() === ""}
                  onJump={(s) => setJump({ id: Date.now(), from: s.from, to: s.to })}
                  header={testDone && <TestResultCard counted={counted} min={cfg.min} max={cfg.max} timeUsedSecs={cfg.timer - test.left} />}
                />
              )}
            </div>
          </aside>
          <SideSplitter measure={() => sideRef.current?.offsetWidth ?? 0} onResize={resizeSide} />

          {/* ── bên phải: trang giấy ── */}
          <main className="wg-main">
            <div className="wg-strip">
              <div className="wg-strip-row">
                <CountMeter counted={counted} min={cfg.min} max={cfg.max} rowsUsed={lastLayout?.rowsUsed ?? 1} />
                {mode === "free" && <TimerPanel totalSecs={cfg.timer} />}
                {isTest && (
                  <TestTimerPanel
                    test={test}
                    totalSecs={cfg.timer}
                    canStart={!needsPrompt}
                    onStart={startTest}
                    onSubmit={requestSubmit}
                    onTimeUp={finishTest}
                    onRetry={retryTest}
                  />
                )}
              </div>
              {mode !== "free" && !isTest && (
                <TrainingTimeline key={`${mode}-${prompt?.id ?? "none"}`} mode={mode} onStageStart={(s) => setSideTab(STAGE_TAB[s])} onStageEnd={notify} />
              )}
            </div>

            <WongojiPaper
              key={mode}
              text={text}
              onChange={setText}
              {...paperLook}
              sheetGuides={look.sheetGuides}
              disabled={needsPrompt || (isTest && test.status === "idle")}
              readOnly={testDone}
              lockedMessage={needsPrompt ? SAMPLES_ENABLED ? "Chọn một đề để bắt đầu viết." : "Nhập đề để bắt đầu viết, bằng chữ hoặc bằng ảnh." : `Đồng hồ chạy liên tục ${cfg.timer / 60} phút và không tạm dừng được, như khi thi thật.`}
              lockedAction={needsPrompt ? (SAMPLES_ENABLED ? { label: "Lấy đề ngẫu nhiên", onClick: activateRandom } : { label: "Nhập đề", onClick: goToPromptForm }) : { label: "Bắt đầu làm bài", onClick: startTest }}
              jump={jump}
              onLayout={setLastLayout}
            />

            {look.showRaw && (
              <textarea
                className="wg-input wg-raw"
                lang="ko"
                value={text}
                disabled={needsPrompt || (isTest && test.status === "idle")}
                readOnly={testDone}
                onChange={(e) => setText(e.target.value)}
                placeholder="Gõ tiếng Hàn ở đây, chữ sẽ hiện trong ô ở trên."
                aria-label="Ô nhập văn bản thường"
              />
            )}

            <footer className="wg-paper-foot">
              {saveResult === "ok" ? (
                <p>Bài được tự lưu trên trình duyệt này.</p>
              ) : (
                <p className="bad" role="alert">
                  {saveResult === "no-images"
                    ? "Bài đã lưu, nhưng ảnh đề quá nặng nên sẽ mất khi tải lại trang."
                    : "Không tự lưu được vì trình duyệt hết chỗ hoặc đang chặn lưu trữ. Hãy sao chép bài trước khi đóng trang."}
                </p>
              )}
              <div className="wg-actions">
                <button className="wg-btn small quiet" disabled={text === ""} onClick={() => void copyText()}>
                  <Icon name="copy" />
                  Sao chép
                </button>
                {!isTest && (
                  <button
                    className="wg-btn small quiet"
                    disabled={text.trim() === ""}
                    title="Giữ một bản trong Bài đã viết, bài trên giấy vẫn còn"
                    onClick={() => notify(archive(mode) ? "Đã cất một bản vào Bài đã viết." : "Trình duyệt không còn chỗ lưu. Hãy xoá bớt bài cũ.")}
                  >
                    <Icon name="archive" />
                    Cất bài
                  </button>
                )}
                {!testDone && (
                  <button
                    className="wg-btn small quiet danger"
                    disabled={text === ""}
                    onClick={() =>
                      setConfirm({
                        title: "Xoá bài trên giấy?",
                        message: "Toàn bộ chữ đang có trên giấy sẽ mất. Muốn giữ lại thì bấm Cất bài trước.",
                        label: "Xoá bài",
                        danger: true,
                        run: () => setText(""),
                      })
                    }
                  >
                    <Icon name="trash" />
                    Xoá bài
                  </button>
                )}
              </div>
            </footer>
          </main>
        </div>
      </div>

      {/* Bản in: đề bài + lưới cỡ mm cố định, tách khỏi mọi thứ trên màn hình */}
      <div className="wg-print">
        {prompt && printPrompt && <ActivePromptCard prompt={prompt} />}
        <PrintPaper text={printBlank ? "" : text} {...paperLook} />
      </div>

      <ImageViewer images={images} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      {sheetsModal && (
        <SheetsModal
          sheets={sheets}
          alignFirst={sheetsModal.align}
          activeId={paperLook.sheet?.id ?? ""}
          onSave={saveSheet}
          onRemove={async (sheet) => {
            await removeSheet(sheet);
            if (look.sheetId === sheet.id) setLook((prev) => ({ ...prev, sheetId: "", cellStyle: prev.cellStyle === "sheet" ? DEFAULT_CELL_STYLE : prev.cellStyle }));
          }}
          onUse={(sheetId) => {
            setLook((prev) => ({ ...prev, sheetId, cellStyle: "sheet" }));
            closeSheets();
          }}
          onClose={closeSheets}
        />
      )}
      <EssaysModal open={essaysOpen} essays={essays} onClose={() => setEssaysOpen(false)} onReopen={reopenEssay} onDelete={deleteEssay} />
      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ""}
        message={confirm?.message ?? ""}
        confirmLabel={confirm?.label}
        danger={confirm?.danger}
        onConfirm={() => {
          setConfirm(null);
          confirm?.run();
        }}
        onCancel={() => setConfirm(null)}
      />
      <div className="wg-toast no-print" role="status">
        {toast && <span key={toast.id}>{toast.message}</span>}
      </div>
    </>
  );
}
