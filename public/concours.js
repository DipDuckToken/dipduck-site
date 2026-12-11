// concours.html : présentation claire des concours (en cours + historique), séparée des mèmes et des NFT.
// Données : tirages/index.json + tirages/<id>.json (voir tools/TIRAGES.md). Champs utilisés en plus du
// tirage : theme, opens, closes, results [{ handle, tx }] (gagnants + transaction de paiement, ajoutés
// après le tirage). Aucun HTML injecté : textContent partout.
const LANGS = Object.keys(I18N);
const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;
const EXPLORER = "https://robinhoodchain.blockscout.com";

const T = {
  en: {
    pageTitle: "Contests — Dip Duck", back: "← Back to the pond", navDraws: "Draws",
    kicker: "Contests", title: "Dip Duck contests", loading: "Loading…",
    lead: "Make something with the duck, post it on X, and maybe win. Contests are just for fun: no purchase needed, and winners are drawn in a way anyone can check.",
    step1Title: "Create and post", step1: "Make your own art on the contest theme and post it on X with the hashtag, tagging @DipDuckToken.",
    step2Title: "Final list published", step2: "When the contest closes, the list of valid entries is published on this site before the draw.",
    step3Title: "Verifiable draw", step3: "Winners come from a future Robinhood Chain block and are announced publicly; each contest lists its own prize.",
    currentTitle: "Current contest", pastTitle: "Finished contests",
    noCurrent: "No contest right now. Follow @DipDuckToken on X so you don't miss the next one.",
    noPast: "No past contests yet.",
    open: "Open", closedDraw: "Closed · draw coming", drawn: "Drawn",
    theme: "Theme", dates: "Dates", prize: "Prize", drawAt: "Draw",
    entries: "Entries ({n})", showEntries: "See the {n} entries", entry: "see the art",
    winnersTitle: "Winners", paid: "paid", seeDraw: "See the verifiable draw", seePost: "Contest post on X",
    winnersSoon: "Winners will appear here after the draw.", winnersOnDraw: "Winners are on the draw page.",
    note: "Contests are just for fun. Winners are only contacted publicly on X, never by DM, and nobody from Dip Duck will ever ask for your keys or a payment."
  },
  fr: {
    pageTitle: "Concours — Dip Duck", back: "← Retour à l'étang", navDraws: "Tirages",
    kicker: "Concours", title: "Les concours Dip Duck", loading: "Chargement…",
    lead: "Crée quelque chose avec le canard, publie-le sur X, et gagne peut-être. Les concours sont juste pour le plaisir : aucun achat requis, et les gagnants sont tirés d'une façon que tout le monde peut vérifier.",
    step1Title: "Créer et publier", step1: "Fais ta propre création sur le thème du concours et publie-la sur X avec le hashtag, en identifiant @DipDuckToken.",
    step2Title: "Liste finale publiée", step2: "À la fermeture du concours, la liste des participations valides est publiée sur ce site, avant le tirage.",
    step3Title: "Tirage vérifiable", step3: "Les gagnants sont tirés d'un futur bloc de Robinhood Chain et annoncés publiquement ; chaque concours indique son propre prix.",
    currentTitle: "Concours en cours", pastTitle: "Concours terminés",
    noCurrent: "Aucun concours pour le moment. Suis @DipDuckToken sur X pour ne pas rater le prochain.",
    noPast: "Pas encore de concours passé.",
    open: "Ouvert", closedDraw: "Fermé · tirage à venir", drawn: "Tiré",
    theme: "Thème", dates: "Dates", prize: "Prix", drawAt: "Tirage",
    entries: "Participations ({n})", showEntries: "Voir les {n} participations", entry: "voir la création",
    winnersTitle: "Gagnants", paid: "payé", seeDraw: "Voir le tirage vérifiable", seePost: "Post du concours sur X",
    winnersSoon: "Les gagnants apparaîtront ici après le tirage.", winnersOnDraw: "Les gagnants sont sur la page du tirage.",
    note: "Les concours sont juste pour le plaisir. Les gagnants sont contactés uniquement en public sur X, jamais en message privé, et personne de Dip Duck ne te demandera jamais tes clés ni un paiement."
  },
  es: {
    pageTitle: "Concursos — Dip Duck", back: "← Volver al estanque", navDraws: "Sorteos",
    kicker: "Concursos", title: "Los concursos de Dip Duck", loading: "Cargando…",
    lead: "Crea algo con el pato, publícalo en X y quizá ganes. Los concursos son solo por diversión: sin compra, y los ganadores se sortean de forma que cualquiera puede comprobar.",
    step1Title: "Crea y publica", step1: "Haz tu propia creación sobre el tema y publícala en X con el hashtag, mencionando a @DipDuckToken.",
    step2Title: "Lista final publicada", step2: "Al cerrar el concurso, la lista de participaciones válidas se publica en este sitio antes del sorteo.",
    step3Title: "Sorteo verificable", step3: "Los ganadores salen de un bloque futuro de Robinhood Chain y se anuncian públicamente; cada concurso indica su propio premio.",
    currentTitle: "Concurso actual", pastTitle: "Concursos terminados",
    noCurrent: "No hay concurso ahora. Sigue a @DipDuckToken en X para no perderte el próximo.",
    noPast: "Aún no hay concursos anteriores.",
    open: "Abierto", closedDraw: "Cerrado · sorteo próximo", drawn: "Sorteado",
    theme: "Tema", dates: "Fechas", prize: "Premio", drawAt: "Sorteo",
    entries: "Participaciones ({n})", showEntries: "Ver las {n} participaciones", entry: "ver la creación",
    winnersTitle: "Ganadores", paid: "pagado", seeDraw: "Ver el sorteo verificable", seePost: "Post del concurso en X",
    winnersSoon: "Los ganadores aparecerán aquí después del sorteo.", winnersOnDraw: "Los ganadores están en la página del sorteo.",
    note: "Los concursos son solo por diversión. Los ganadores solo son contactados en público en X, nunca por mensaje privado, y nadie de Dip Duck te pedirá tus claves ni un pago."
  },
  zh: {
    pageTitle: "比赛 — Dip Duck", back: "← 返回池塘", navDraws: "抽奖",
    kicker: "比赛", title: "Dip Duck 比赛", loading: "加载中…",
    lead: "用小鸭创作，发布到 X，也许就能获奖。比赛纯属娱乐：无需购买，获奖者的抽取方式任何人都能验证。",
    step1Title: "创作并发布", step1: "按比赛主题创作你自己的作品，在 X 上带话题标签发布，并 @DipDuckToken。",
    step2Title: "公布最终名单", step2: "比赛结束后，有效作品名单会在抽奖前公布在本网站上。",
    step3Title: "可验证抽奖", step3: "获奖者由未来的 Robinhood Chain 区块抽出并公开宣布；每个比赛都会注明各自的奖品。",
    currentTitle: "当前比赛", pastTitle: "已结束的比赛",
    noCurrent: "目前没有比赛。在 X 上关注 @DipDuckToken，别错过下一场。",
    noPast: "还没有往期比赛。",
    open: "进行中", closedDraw: "已截止 · 即将抽奖", drawn: "已抽奖",
    theme: "主题", dates: "日期", prize: "奖品", drawAt: "抽奖",
    entries: "参赛作品（{n}）", showEntries: "查看 {n} 件作品", entry: "查看作品",
    winnersTitle: "获奖者", paid: "已发放", seeDraw: "查看可验证抽奖", seePost: "X 上的比赛帖子",
    winnersSoon: "抽奖后，获奖者将显示在这里。", winnersOnDraw: "获奖者见抽奖页面。",
    note: "比赛纯属娱乐。获奖者只会在 X 上被公开联系，绝不私信；Dip Duck 的任何人都不会向你索要私钥或付款。"
  }
};

let lang = "en";
const t = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replaceAll(`{${a}}`, String(b)), (T[lang] && T[lang][k]) ?? T.en[k] ?? "");
const loc = (o) => (o && (o[lang] ?? o.en)) || "";
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const link = (href, text, cls) => { const a = el("a", cls, text); a.href = href; if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; } return a; };
const safeX = (u) => (typeof u === "string" && /^https:\/\/(x|twitter)\.com\//.test(u) ? u : null);
const fmt = (iso, withTime) => new Date(iso).toLocaleString(lang === "zh" ? "zh-CN" : lang, withTime ? { dateStyle: "long", timeStyle: "short" } : { dateStyle: "long" });

function status(d, now = Date.now()) {
  if (d.closes && now < Date.parse(d.closes)) return "open";
  if (now < Date.parse(d.drawAt)) return "closedDraw";
  return "drawn";
}

function card(d, featured) {
  const st = status(d);
  const c = el("article", "ct-card" + (featured ? " ct-featured" : ""));
  const head = el("div", "ct-head");
  head.append(el("span", "dr-badge" + (st === "drawn" ? " done" : ""), t(st)), el("h3", null, loc(d.title)));
  c.append(head);

  const facts = el("dl", "dr-facts");
  const add = (k, v) => { if (!v) return; facts.append(el("dt", null, k), el("dd", null, v)); };
  add(t("theme"), loc(d.theme));
  if (d.opens && d.closes) add(t("dates"), `${fmt(d.opens)} → ${fmt(d.closes, true)}`);
  add(t("prize"), loc(d.prize));
  add(t("drawAt"), fmt(d.drawAt, true));
  c.append(facts);

  // Gagnants (après le tirage) : noms + lien de la transaction de paiement quand elle est ajoutée.
  if (st === "drawn") {
    const box = el("div", "ct-winners");
    box.append(el("h4", null, "🏆 " + t("winnersTitle")));
    const res = Array.isArray(d.results) ? d.results.filter((r) => HANDLE_RE.test(r.handle)) : [];
    if (res.length) {
      const ul = el("ul", "ct-win-list");
      for (const r of res) {
        const li = el("li");
        li.append(link("https://x.com/" + r.handle, "@" + r.handle, "dr-handle"));
        if (typeof r.tx === "string" && /^0x[0-9a-fA-F]{64}$/.test(r.tx)) li.append(" · ", link(`${EXPLORER}/tx/${r.tx}`, t("paid") + " ✓", "ct-paid"));
        ul.append(li);
      }
      box.append(ul);
    } else box.append(el("p", "dr-meta", t("winnersOnDraw")));
    c.append(box);
  } else if (st === "closedDraw") {
    c.append(el("p", "dr-ok", t("winnersSoon")));
  }

  const actions = el("div", "dr-actions");
  actions.append(link(`tirage.html?c=${encodeURIComponent(d.id)}`, t("seeDraw"), "btn primary small"));
  const post = safeX(d.contestPost);
  if (post) actions.append(link(post, t("seePost"), "btn ghost small"));
  c.append(actions);

  // Participations (repliées par défaut, ouvertes pour le concours mis en avant).
  const ok = d.participants.filter((p) => HANDLE_RE.test(p.handle));
  const det = el("details", "ct-entries");
  if (featured) det.open = true;
  det.append(el("summary", null, t("showEntries", { n: ok.length })));
  const ol = el("ul", "dr-list");
  for (const p of [...ok].sort((a, b) => (a.handle.toLowerCase() < b.handle.toLowerCase() ? -1 : 1))) {
    const li = el("li");
    li.append(link("https://x.com/" + p.handle, "@" + p.handle, "dr-handle"));
    const e = safeX(p.entry);
    if (e) li.append(link(e, t("entry"), "dr-entry"));
    ol.append(li);
  }
  det.append(ol);
  c.append(det);
  return c;
}

async function load() {
  const cur = document.getElementById("ct-current"), past = document.getElementById("ct-past");
  try {
    const { draws } = await (await fetch("tirages/index.json", { cache: "no-cache" })).json();
    const all = [];
    for (const id of draws) {
      const d = await (await fetch(`tirages/${encodeURIComponent(id)}.json`, { cache: "no-cache" })).json();
      if (d && Array.isArray(d.participants) && !Number.isNaN(Date.parse(d.drawAt))) all.push(d);
    }
    const now = Date.now();
    // « En cours » = ouvert, ou fermé et pas encore tiré. Dès l'heure du tirage, il passe
    // automatiquement dans « terminés » (les gagnants et « payé ✓ » s'y affichent).
    const isCurrent = (d) => status(d, now) !== "drawn";
    const current = all.filter(isCurrent).sort((a, b) => Date.parse(a.drawAt) - Date.parse(b.drawAt));
    const older = all.filter((d) => !isCurrent(d)).sort((a, b) => Date.parse(b.drawAt) - Date.parse(a.drawAt));
    cur.replaceChildren(...(current.length ? current.map((d) => card(d, true)) : [el("p", "section-lead", t("noCurrent"))]));
    past.replaceChildren(...(older.length ? older.map((d) => card(d, false)) : [el("p", "dr-meta", t("noPast"))]));
  } catch {
    cur.replaceChildren(el("p", "dr-warn", t("noCurrent")));
  }
}

function applyStatic() {
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  document.title = t("pageTitle");
  for (const e of document.querySelectorAll("[data-t]")) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll("[data-i18n]")) e.textContent = I18N[lang][e.dataset.i18n] ?? I18N.en[e.dataset.i18n] ?? "";
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
}
function pickLanguage() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  const saved = localStorage.getItem("lang");
  const browser = (navigator.language || "en").slice(0, 2).toLowerCase();
  return [fromUrl, saved, browser].find((l) => LANGS.includes(l)) || "en";
}
for (const b of document.querySelectorAll("[data-lang]")) {
  b.addEventListener("click", () => { lang = b.dataset.lang; localStorage.setItem("lang", lang); applyStatic(); load(); });
}
lang = pickLanguage();
applyStatic();
load();
