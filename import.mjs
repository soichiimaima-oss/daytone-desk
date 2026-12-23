import {parseImport} from "./import-model.mjs";

const key = "desk-imported";
export function imported() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return {events: Array.isArray(saved?.events) ? saved.events : [], eventsAt: saved?.eventsAt};
  } catch { return {events: []}; }
}
function accept(text) {
  const {events, skipped} = parseImport(text);
  if (!events) throw Error("予定が見つかりません。先に予定をコピーしてから、もう一度押してください。");
  localStorage.setItem(key, JSON.stringify({events, eventsAt: Date.now()}));
  return "予定 " + events.length + "件を取り込みました。" + (skipped ? "（読めなかったもの " + skipped + "件）" : "");
}
export function importPanel(root, status, onDone) {
  root.innerHTML = `
    <p class="note">Appleカレンダーの予定を、ショートカットでコピーした文字から取り込みます。内容はこの端末の中だけに保存します。</p>
    <button type="button" class="primaryaction" id="importClipboard">コピーした内容を取り込む</button>
    <details><summary>うまくいかないとき（手で貼り付ける）</summary>
    <label class="field">ここに貼り付け<textarea id="importText" rows="5"></textarea></label>
    <button type="button" class="secondary" id="importManual">この文字を取り込む</button></details>
    <button type="button" class="secondary" id="importClear">取り込んだ予定を消す</button>`;
  const $ = id => root.querySelector("#" + id);
  const run = text => {
    try { status.textContent = accept(text); onDone(); }
    catch (e) { status.textContent = e.message; }
  };
  $("importClipboard").onclick = async () => {
    let text;
    try { text = await navigator.clipboard.readText(); }
    catch { status.textContent = "コピーした内容を読み取れません。「手で貼り付ける」を使ってください。"; root.querySelector("details").open = true; return; }
    run(text);
  };
  $("importManual").onclick = () => run($("importText").value);
  $("importClear").onclick = () => { localStorage.removeItem(key); status.textContent = "取り込んだ予定を消しました。"; onDone(); };
}
