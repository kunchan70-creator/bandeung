// 설치형 웹앱용. 화면 파일은 새 것 먼저(안 되면 저장본), 자료는 항상 새로(안 되면 저장본).
const C = "bd-v9";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(["./", "app.css", "app.js", "chart.js", "manifest.json", "icons/icon-192.png"]).catch(() => {}))); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
// 11-27 푸시: 서버(Cloudflare bandeung-push)는 내용 없이 깨우기만 → 최신 알림을 받아서 띄움
const PUSH = "https://bandeung-push.kunchan70.workers.dev";
// 11-28 상태 표시줄 작은 아이콘(badge)은 안드로이드가 흰색 실루엣만 씀 → 투명 배경 흰 로고(badge-96.png). 색 아이콘을 넣으면 흰 네모로 보임
// 11-28 알림 v2: msg 가 종목별 주문 JSON 이면 '내 종목'만 골라 짧게(▲매수·▼매도, 계좌 n%) + 내 설정 한 줄. 자세한 건 앱 '할 일'
const usd = (v) => "$" + Number(v).toFixed(2);
const unitW = (u) => u === .5 ? "반 묶음" : u === 1 ? "한 묶음" : `${u}묶음`;
// 11-29 사용자 '알림에 몇 시부터 주문하라가 있어야(프리장 등) · 지정가 이하/이상' → 한국 시각으로 주문 가능 시간을 씀
function etDst(d) { const y = +d.slice(0, 4), sun = (mo, n) => 1 + (7 - new Date(Date.UTC(y, mo, 1)).getUTCDay()) % 7 + 7 * (n - 1), md = d.slice(5);
  return md >= `03-${String(sun(2, 2)).padStart(2, "0")}` && md < `11-${String(sun(10, 1)).padStart(2, "0")}`; }
const kHM = (d, m) => { const k = m + (d && etDst(d) ? 13 : 14) * 60; return `${String(Math.floor(k / 60) % 24).padStart(2, "0")}:${String(k % 60).padStart(2, "0")}`; };
function v2text(p, set) {
  const inst = (set.inst === "QQQM" ? "QQQ" : set.inst) || "TQQQ", lot = Number(set.lot) || 20, L = (p.per || {})[inst] || [];
  const md = (d) => d ? `${+d.slice(5, 7)}/${+d.slice(8, 10)}` : "";
  const open = `정규장 한국 ${kHM(p.sess, 570)}부터`, ahEnd = `애프터마켓 한국 ${kHM(p.close, 1200)}까지`;
  // 11-30 사용자 '알림 하나에 주문 5개 · 너무 많다' → part=am(장 마감 직후: 지금 애프터마켓) / pm(정규장 2시간 30분 전: 오늘 밤 정규장). 시각은 제목에, 줄은 짧게
  if (p.part === "am" || p.part === "pm") {
    const r2 = L.map(([k, s, px, v]) => k === "b" ? `▲ ${s} 매수 ${usd(px)} 이하 · 계좌 ${+(v * lot).toFixed(1)}%${p.part === "pm" ? `(${unitW(v)})` : ""}`
      : k === "s" ? `▼ ${s} 매도 ${usd(px)} 이상 · 보유 전량`
      : k === "e" ? `▼ ${s} 보유 전량 매도 · 오늘 장 마감 전(보유 기한)`
      : k === "fs" ? (p.part === "am" ? `▼ ${s} 매도 ${usd(px)} 이상 · 매수 자금(먼저)` : `▼ ${s} 시가 매도 · 매수 자금`)
      : k === "tb" ? `▲ ${s} 매수 ${usd(px)} 이하 · 200일선 위` : `▼ ${s} 매도 ${usd(px)} 이상 · 200일선 아래`);
    const t2 = p.part === "am" ? `피어바이 · 지금 애프터마켓(한국 ${kHM(p.close, 1200)}까지) · ${r2.length}건` : `피어바이 · 오늘 밤 정규장(한국 ${kHM(p.sess, 570)} 시작) · ${r2.length}건`;
    return {title: r2.length ? t2 : "피어바이 · 내 종목 주문 없음", body: (r2.length ? r2.join("\n") : `${inst}는 새 주문이 없습니다`) + `\n내 설정: ${inst} · 한 묶음 ${lot}%`, has: r2.length > 0};
  }
  const rows = L.map(([k, s, px, v, f]) => k === "b" ? (f === "ah" ? `▲ ${s} 매수 ${usd(px)} 이하 · ${ahEnd} · 계좌 ${+(v * lot).toFixed(1)}%` : `▲ ${s} 매수 ${usd(px)} 이하 · ${open} · 계좌 ${+(v * lot).toFixed(1)}%(${unitW(v)})`)
    : k === "s" ? `▼ ${s} 매도 ${usd(px)} 이상 · 보유 전량 · ${open}`
    : k === "e" ? `▼ ${s} 보유 전량 매도 · 보유 기한 · 한국 ${md(new Date(Date.parse(v + "T00:00:00Z") + 864e5).toISOString().slice(0, 10))} ${kHM(v, 950)} 장 마감 전`
    : k === "fs" ? (f === "ah" ? `▼ ${s} 매도 ${usd(px)} 이상 · ${ahEnd} · 단타 자금 마련(매수보다 먼저)` : `▼ ${s} 시가 매도 · 정규장 시작 한국 ${kHM(p.sess, 570)} · 단타 자금 마련`)
    : k === "tb" ? `▲ ${s} 매수 ${usd(px)} 이하 · ${open} · 200일선 위`
    : `▼ ${s} 매도 ${usd(px)} 이상 · ${open} · 200일선 아래`);
  const title = rows.length ? `피어바이 · ${md(p.sess)} 주문 ${rows.length}건 · 지금 걸어 두십시오` : "피어바이 · 내 종목 주문 없음";
  return {title, body: (rows.length ? rows.join("\n") : `${inst}는 새 주문이 없습니다`) + `\n내 설정: ${inst} · 한 묶음 ${lot}%`, has: rows.length > 0};
}
// 11-29 사용자 '알림이 강해야 하는 때도 · 사람이 정하게': 기본 / 강하게(긴 진동 · 누를 때까지 남음, 주문 있을 때만) / 조용히
const LV = (lv, has) => lv === "q" ? {silent: true} : lv === "s" && has ? {requireInteraction: true, renotify: true, vibrate: [700, 250, 700, 250, 1000, 400, 1000, 400, 1000]} : {vibrate: [200, 100, 200]};
const mySet = () => caches.open("bd-set").then((c) => c.match("./__set")).then((r) => r ? r.json() : {}).catch(() => ({}));
self.addEventListener("push", (e) => e.waitUntil(
  Promise.all([fetch(PUSH + "/latest", {cache: "no-store"}).then((r) => r.json()), mySet()])
    .then(([m, set]) => { let p = null; try { p = String(m.msg || "").startsWith("{") ? JSON.parse(m.msg) : null; } catch (x) {}
      const t = p && p.v === 2 ? v2text(p, set) : {title: m.title || "피어바이", body: m.msg || "", has: true};
      return self.registration.showNotification(t.title, Object.assign({body: t.body, icon: "icons/icon-192.png", badge: "icons/badge-96.png", tag: "bd-" + (m.t || 0), data: {url: m.url || "./?tab=todo"}}, LV(set.lv, t.has))); })
    .catch(() => self.registration.showNotification("피어바이", {body: "새 알림이 있습니다. 눌러서 확인하십시오.", icon: "icons/icon-192.png", badge: "icons/badge-96.png", data: {url: "./?tab=todo"}}))));
self.addEventListener("notificationclick", (e) => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || "./?tab=todo";
  e.waitUntil(self.clients.matchAll({type: "window", includeUncontrolled: true}).then((ws) => {
    for (const w of ws) if ("focus" in w) { w.navigate(url); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // 11-27: 화면 파일은 매번 서버에 새 버전 확인(no-cache) — 고친 화면이 설치된 앱에도 바로 반영되게
  const fresh = e.request.mode === "navigate" ? fetch(e.request.url, {cache: "no-cache"}) : fetch(new Request(e.request, {cache: "no-cache"}));
  e.respondWith(fresh.then((r) => { if (r.ok) { const cp = r.clone(); caches.open(C).then((c) => c.put(e.request, cp)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true})));
});
