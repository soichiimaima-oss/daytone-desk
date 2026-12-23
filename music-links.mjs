const hosts = new Set(["music.youtube.com","youtube.com","www.youtube.com","m.youtube.com","youtu.be"]);
const videoPattern = /^[\w-]{11}$/;
const listPattern = /^[\w-]{2,160}$/;
const amazonHosts = new Set(["music.amazon.co.jp","music.amazon.com"]);
const amazonKinds = {albums:"アルバム",tracks:"曲",playlists:"プレイリスト","user-playlists":"プレイリスト"};
// Amazon Music の公式埋め込みは試聴（プレビュー）再生。全曲はアプリで開く。
function parseAmazon(url) {
  const [, kind, id] = url.pathname.match(/^\/([a-z-]+)\/([\w-]{8,80})\/?$/) || [];
  if (!amazonKinds[kind]) throw Error("Amazon Musicの曲・アルバム・プレイリストの共有リンクを貼り付けてください。");
  const track = url.searchParams.get("trackAsin") || "", hasTrack = /^[A-Z0-9]{10}$/.test(track);
  const base = "https://" + url.hostname;
  return {provider:"amazon",video:"",list:"",kind:hasTrack?"曲":amazonKinds[kind],
    link:base+"/"+kind+"/"+id+(hasTrack?"?trackAsin="+track:""),embed:base+"/embed/"+(hasTrack?track:id)};
}
export function parseMusicLink(value) {
  let url;
  try { url = new URL(value.trim()); } catch { throw Error("共有リンクを貼り付けてください。"); }
  if (url.protocol === "https:" && amazonHosts.has(url.hostname) && !url.username && !url.password && !url.port) return parseAmazon(url);
  if (url.protocol !== "https:" || !hosts.has(url.hostname) || url.username || url.password || url.port)
    throw Error("YouTube・YouTube Music・Amazon Musicの共有リンクを入力してください。");
  const list = url.searchParams.get("list") || "";
  let video = "";
  if (url.hostname === "youtu.be") video = url.pathname.slice(1);
  else if (url.pathname === "/watch") video = url.searchParams.get("v") || "";
  else if (/^\/(?:shorts|live)\//.test(url.pathname)) video = url.pathname.split("/")[2] || "";
  else if (url.pathname !== "/playlist") throw Error("曲の「共有」、またはプレイリストの「共有」からリンクをコピーしてください。");
  if ((video && !videoPattern.test(video)) || (list && !listPattern.test(list)) || (!video && !list))
    throw Error("曲またはプレイリストのIDを確認できませんでした。");
  const link = new URL(video ? "https://music.youtube.com/watch" : "https://music.youtube.com/playlist");
  const embed = new URL("https://www.youtube.com/embed/" + (video || "videoseries"));
  if (video) link.searchParams.set("v",video);
  if (list) { link.searchParams.set("list",list); embed.searchParams.set("list",list); }
  return {video,list,link:link.href,embed:embed.href};
}

