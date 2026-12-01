// Bannière « tirage » en haut de l'accueil : s'affiche seule quand un tirage de tirages/*.json
// approche (21 jours avant) ou vient d'avoir lieu (7 jours après), puis disparaît.
// Même langue que le site (relit <html lang> après app.js). Aucun HTML injecté.
(() => {
  const banner = document.getElementById("draw-banner");
  if (!banner) return;
  const BEFORE = 21 * 86400e3, AFTER = 7 * 86400e3, LIVE = 2 * 3600e3;
  const TXT = {
    en: { soon: "Draw {when}", left: "in {t}", live: "The draw is happening now", done: "Winners drawn", watch: "Watch it live →", see: "See the results →", day: "d" },
    fr: { soon: "Tirage {when}", left: "dans {t}", live: "Le tirage a lieu maintenant", done: "Les gagnants sont tirés", watch: "Voir en direct →", see: "Voir les résultats →", day: "j" },
    es: { soon: "Sorteo {when}", left: "en {t}", live: "El sorteo es ahora", done: "Ganadores sorteados", watch: "Verlo en directo →", see: "Ver los resultados →", day: "d" },
    zh: { soon: "抽奖时间 {when}", left: "还有 {t}", live: "抽奖正在进行", done: "获奖者已抽出", watch: "观看直播 →", see: "查看结果 →", day: "天" },
  };
  let draw = null;
  const lang = () => { const l = (document.documentElement.lang || "en").slice(0, 2); return TXT[l] ? l : "en"; };
  const tx = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, b), TXT[lang()][k]);
  const left = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400);
    const hms = [Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
    return (d ? `${d} ${tx("day")} ` : "") + hms;
  };
  function render() {
    if (!draw) return;
    const at = Date.parse(draw.drawAt), now = Date.now();
    if (now > at + AFTER || at - now > BEFORE) { banner.hidden = true; return; }
    const l = lang();
    const title = (draw.title && (draw.title[l] || draw.title.en)) || draw.id;
    const when = new Date(at).toLocaleString(l === "zh" ? "zh-CN" : l, { weekday: "long", hour: "numeric", minute: "2-digit" });
    let state, cta;
    if (now < at) { state = `${tx("soon", { when })} · ${tx("left", { t: left(at - now) })}`; cta = tx("watch"); }
    else if (now < at + LIVE) { state = tx("live"); cta = tx("watch"); }
    else { state = tx("done"); cta = tx("see"); }
    const parts = [["db-icon", "🏆"], ["db-title", title], ["db-state", state], ["db-cta", cta]].map(([c, t]) => {
      const s = document.createElement("span"); s.className = c; s.textContent = t; return s;
    });
    banner.replaceChildren(...parts);
    banner.href = `tirage.html?c=${encodeURIComponent(draw.id)}`;
    banner.hidden = false;
  }
  async function load() {
    try {
      const { draws } = await (await fetch("tirages/index.json", { cache: "no-cache" })).json();
      const now = Date.now();
      const list = [];
      for (const id of draws) {
        const d = await (await fetch(`tirages/${encodeURIComponent(id)}.json`, { cache: "no-cache" })).json();
        const at = Date.parse(d.drawAt);
        if (!Number.isNaN(at) && now <= at + AFTER && at - now <= BEFORE) list.push(d);
      }
      // Le tirage à venir le plus proche, sinon le plus récent.
      const upcoming = list.filter((d) => Date.parse(d.drawAt) > now).sort((a, b) => Date.parse(a.drawAt) - Date.parse(b.drawAt));
      const past = list.filter((d) => Date.parse(d.drawAt) <= now).sort((a, b) => Date.parse(b.drawAt) - Date.parse(a.drawAt));
      draw = upcoming[0] || past[0] || null;
      render();
      if (draw) setInterval(render, 1000);
    } catch { banner.hidden = true; }
  }
  // app.js change <html lang> au clic sur une langue : on réaffiche après lui.
  for (const b of document.querySelectorAll("[data-lang]")) b.addEventListener("click", () => setTimeout(render, 0));
  load();
})();
