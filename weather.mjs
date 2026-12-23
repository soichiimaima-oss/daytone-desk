import {day} from "./model.mjs";
import {offices} from "./weather-areas.mjs";

// 最初に表示する地域。220040 は静岡県西部（番号は weather-areas.mjs にあります）。
// 画面の「外観」→「天気の地域」で選ぶと、その端末ではそちらを優先します。
const DEFAULT_AREA = "220040";

const storageKey = "desk-weather-area";
const link = document.getElementById("weather");
const select = document.getElementById("weatherArea");
const areas = new Map(offices.flatMap(([office, , list]) => list.map(([code, name]) => [code, {code, name, office}])));

let saved = "";
try { saved = localStorage.getItem(storageKey) || ""; } catch {}
let current = areas.get(saved) || areas.get(DEFAULT_AREA);
let updatedAt = 0, updatedDay = "", request = 0;

function showName(title) {
  link.textContent = current.name + "の天気 ↗";
  link.title = title;
}
function short(text) {
  const kinds = [["晴", "晴れ"], ["くも", "くもり"], ["雨", "雨"], ["雪", "雪"]];
  return kinds.find(([head]) => text.startsWith(head))?.[1] || text.slice(0, 5);
}
async function load() {
  const id = ++request, area = current;
  link.href = "https://www.jma.go.jp/bosai/forecast/#area_type=offices&area_code=" + area.office;
  try {
    const response = await fetch("https://www.jma.go.jp/bosai/forecast/data/forecast/" + area.office + ".json", {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw Error();
    const series = (await response.json())[0].timeSeries[0];
    const index = series.timeDefines.findIndex(time => day(time) === day());
    const text = series.areas.find(item => item.area.code === area.code)?.weathers?.[index]?.replace(/\s+/g, "");
    if (!text) throw Error();
    if (id !== request) return; // 読み込み中に別の地域が選ばれた
    link.textContent = area.name + "　" + short(text);
    link.title = "気象庁予報 · " + area.name + " · " + text;
    updatedAt = Date.now(); updatedDay = day();
  } catch {
    if (id === request) showName("気象庁で予報を確認");
  }
}
export function refreshWeather() {
  if (Date.now() - updatedAt > 3600000 || updatedDay !== day()) load();
}

select.replaceChildren(...offices.map(([, group, list]) => {
  const node = document.createElement("optgroup");
  node.label = group;
  node.append(...list.map(([code, name]) => new Option(name, code)));
  return node;
}));
select.value = current.code;
select.onchange = () => {
  current = areas.get(select.value);
  try { localStorage.setItem(storageKey, current.code); } catch {}
  updatedAt = 0;
  showName("予報を読み込み中");
  load();
};
load();
