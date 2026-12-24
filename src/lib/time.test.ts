import { describe, expect, it } from "vitest";
import { fmtClock, secsLeft } from "./time";

describe("time", () => {
  it("fmtClock", () => {
    expect(fmtClock(0)).toBe("00:00");
    expect(fmtClock(725)).toBe("12:05");
    expect(fmtClock(-3)).toBe("00:00");
  });
  it("secsLeft bám giờ thật dù tick bị bỏ lỡ", () => {
    expect(secsLeft(60_000, 0)).toBe(60);
    expect(secsLeft(60_000, 45_000)).toBe(15);
    expect(secsLeft(60_000, 999_000)).toBe(0);
  });
});
