import {DAY, midnight} from "./model.mjs";

// 取り込む文字の形（区切りは @@ ）：予定@@開始@@終了@@タイトル@@場所
// 先頭に「DAYTONE予定」があれば、0件でも前回の内容と入れ替える。
export function parseDate(text) {
  const value = String(text || "").trim();
  if (/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/.test(value)) return Date.parse(value);
  const m = value.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})(?:\D+(\d{1,2}):(\d{2}))?/);
  if (!m) return NaN;
  const [y, mo, d, h = "0", mi = "0"] = m.slice(1);
  const two = n => n.padStart(2, "0");
  return Date.parse(`${y}-${two(mo)}-${two(d)}T${two(h)}:${two(mi)}:00+09:00`);
}
const clean = text => String(text || "").replace(/\s+/g, " ").trim().slice(0, 300);

// 予定が見つからなければ events は null
export function parseImport(text) {
  const source = String(text || "").replace(/\r/g, "").replace(/＠/g, "@");
  const events = new Map();
  let skipped = 0;
  for (const part of source.split(/(?=予定@@)/)) {
    if (!part.startsWith("予定@@")) continue;
    const fields = part.split("@@").slice(1);
    const start = parseDate(fields[0]), end = parseDate(fields[1]), title = clean(fields[2]) || "予定あり";
    if (!(end >= start)) { skipped++; continue; }
    const length = end - start;
    const allDay = start === midnight(start) && length >= DAY - 60000 && (length + 60000) % DAY <= 60000;
    const id = "apple-" + start + "-" + title;
    events.set(id, {id, title, location: clean(fields[3]), start, end, allDay});
  }
  const found = events.size || source.includes("DAYTONE予定");
  return {events: found ? [...events.values()].sort((a, b) => a.start - b.start) : null, skipped};
}
