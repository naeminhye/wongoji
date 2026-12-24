import { useState } from "react";
import { TRAINING_PRESETS, TRAINING_STAGES, splitStageSeconds, type StageKey } from "../data/trainingStages";
import { fmtClock, nowMs, secsLeft } from "../lib/time";
import { useSecsLeft } from "../lib/useSecsLeft";
import Icon from "./Icon";
import Popover from "./Popover";

export interface TrainingTimelineProps {
  mode: "q53" | "q54";
  /** bắt đầu một bước → App mở đúng công cụ của bước đó ở bảng bên cạnh */
  onStageStart: (stage: StageKey) => void;
  onStageEnd: (message: string) => void;
}

/**
 * Bốn bước của chế độ luyện, mỗi bước một đồng hồ. Bấm một bước để chạy, bấm
 * lại để dừng; không ép thứ tự và không khoá bài khi hết giờ (chỉ gợi nhịp độ).
 * App.tsx remount bằng `key` khi đổi câu/đề để về lại mốc mặc định.
 */
export default function TrainingTimeline({ mode, onStageStart, onStageEnd }: TrainingTimelineProps) {
  const presets = TRAINING_PRESETS[mode];
  const [presetIdx, setPresetIdx] = useState(0);
  const [secsByStage, setSecsByStage] = useState<Record<StageKey, number>>(() => splitStageSeconds(presets[0].totalSecs));
  const [running, setRunning] = useState<{ stage: StageKey; endsAt: number } | null>(null);

  const ticking = useSecsLeft(running?.endsAt ?? null, () => {
    if (!running) return;
    setSecsByStage((prev) => ({ ...prev, [running.stage]: 0 }));
    setRunning(null);
    const i = TRAINING_STAGES.findIndex((s) => s.key === running.stage);
    const next = TRAINING_STAGES[i + 1];
    onStageEnd(`Hết giờ: ${TRAINING_STAGES[i].label}.${next ? ` Bước tiếp theo: ${next.label}.` : ""}`);
  });

  const toggle = (stage: StageKey) => {
    // chốt lại số giây của bước đang chạy trước khi dừng/chuyển
    if (running) {
      const left = secsLeft(running.endsAt, nowMs());
      setSecsByStage((prev) => ({ ...prev, [running.stage]: left }));
    }
    if (running?.stage === stage) {
      setRunning(null);
      return;
    }
    setRunning({ stage, endsAt: nowMs() + secsByStage[stage] * 1000 });
    onStageStart(stage);
  };

  const applyPreset = (idx: number) => {
    setPresetIdx(idx);
    setRunning(null);
    setSecsByStage(splitStageSeconds(presets[idx].totalSecs));
  };

  const fullSecs = splitStageSeconds(presets[presetIdx].totalSecs);

  return (
    <div className="wg-stages">
      <ol>
        {TRAINING_STAGES.map((s) => {
          const isRunning = running?.stage === s.key;
          const secs = isRunning ? Math.min(ticking ?? secsByStage[s.key], secsByStage[s.key]) : secsByStage[s.key];
          return (
            <li key={s.key}>
              <button
                className={`wg-stage ${isRunning ? "running" : ""}`}
                aria-pressed={isRunning}
                disabled={secs === 0}
                title={secs === 0 ? "Đã hết giờ bước này" : isRunning ? "Bấm để tạm dừng" : "Bấm để tính giờ bước này"}
                onClick={() => toggle(s.key)}
              >
                <Icon name={secs === 0 ? "check" : isRunning ? "pause" : "play"} />
                <span className="wg-stage-label">{s.label}</span>
                <span className="wg-stage-time">{secs === 0 ? "Xong" : fmtClock(secs)}</span>
                <span className="wg-stage-bar" style={{ transform: `scaleX(${1 - secs / fullSecs[s.key]})` }} />
              </button>
            </li>
          );
        })}
      </ol>
      <Popover label={`${presets[presetIdx].totalSecs / 60} phút`} icon="clock" title="Đổi tổng thời gian luyện">
        {(close) => (
          <>
            {presets.map((p, i) => (
              <button
                key={p.label}
                className="wg-menu-item"
                aria-pressed={i === presetIdx}
                onClick={() => {
                  applyPreset(i);
                  close();
                }}
              >
                {p.label}
                {i === presetIdx && <Icon name="check" />}
              </button>
            ))}
            <button
              className="wg-menu-item separated"
              onClick={() => {
                applyPreset(presetIdx);
                close();
              }}
            >
              Đặt lại đồng hồ
              <Icon name="reset" />
            </button>
          </>
        )}
      </Popover>
    </div>
  );
}
