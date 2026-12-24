import { useEffect, useRef, useState } from "react";
import { secsLeft } from "./time";

/**
 * Số giây còn lại tới `endsAt` (null = đang dừng). State nằm trong hook để chỉ
 * component đồng hồ vẽ lại mỗi giây, không kéo theo cả trang 원고지.
 */
export function useSecsLeft(endsAt: number | null, onEnd: () => void): number | null {
  const [now, setNow] = useState(() => Date.now());
  const onEndRef = useRef(onEnd);
  useEffect(() => {
    onEndRef.current = onEnd;
  });

  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= endsAt) {
        clearInterval(id);
        onEndRef.current();
      }
    }, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  return endsAt === null ? null : secsLeft(endsAt, now);
}
