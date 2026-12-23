import {DAY, midnight} from "./model.mjs";

const minutesKey = "desk-focus-minutes";
export const validMinutes = n => Number.isInteger(n) && n >= 1 && n <= 180;
export function savedMinutes() {
  try {
    const n = Number(localStorage.getItem(minutesKey));
    return validMinutes(n) ? n : 25;
  } catch { return 25; }
}
export function saveMinutes(n) { localStorage.setItem(minutesKey, String(n)); }
// ＋−ボタン：5分きざみで 5〜180分
export function stepMinutes(n, direction) {
  const next = direction > 0 ? (Math.floor(n / 5) + 1) * 5 : (Math.ceil(n / 5) - 1) * 5;
  return Math.max(5, Math.min(180, next));
}

// 一時停止：動いていた区間を segments に残し、残り時間 left を覚えておく
export const isOver = (active, now) => !active.pausedAt && active.end <= now;
export const timeLeft = (active, now) => active.pausedAt ? active.left : Math.max(0, active.end - now);
export function pause(active, now) {
  if (active.pausedAt || active.end <= now) return active;
  const segments = [...(active.segments || []), {start: active.from ?? active.start, end: now}];
  return {...active, total: active.total ?? active.end - active.start, segments, left: active.end - now, pausedAt: now};
}
export function resume(active, now) {
  if (!active.pausedAt) return active;
  const {pausedAt, left, ...rest} = active;
  return {...rest, from: now, end: now + left};
}
export function sessionRecord(active, now) {
  if (active.pausedAt) return {start: active.start, end: active.pausedAt, segments: active.segments};
  const from = active.from ?? active.start, end = Math.min(active.end, Math.max(from, now));
  return {start: active.start, end, segments: [...(active.segments || []), {start: from, end}]};
}

export function deadline(choice, now, next, time, minutes) {
  if (choice === "minutes") return validMinutes(minutes) ? now + minutes * 60000 : null;
  if (choice === "next") return Number.isFinite(next) && next > now ? next : null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [h,m] = time.split(":").map(Number);
  const end = midnight(now) + (60*h+m)*60000;
  return end > now ? end : null;
}

export function todayRecord(sessions, now) {
  const start = midnight(now), end = start + DAY;
  let ms = 0, count = 0;
  for (const s of sessions) {
    if (!Number.isFinite(s.start) || !Number.isFinite(s.end) || s.end < s.start) continue;
    for (const part of Array.isArray(s.segments) ? s.segments : [s])
      ms += Math.max(0, Math.min(part.end, end, now) - Math.max(part.start, start)) || 0;
    if (s.end >= start && s.end <= now && s.end < end) count++;
  }
  return {minutes: Math.floor(ms / 60000), count};
}
