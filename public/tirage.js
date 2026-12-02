// tirage.html : tirages au sort vérifiables pour tous les concours Dip Duck.
//
// Un concours = un fichier tirages/<id>.json (voir tools/TIRAGES.md), listé dans tirages/index.json.
// Règle, identique pour chaque concours (et refaite par tools/verifier-tirage.py) :
//   1. participants triés par pseudo (minuscules, ordre des caractères), numérotés à partir de 0 ;
//   2. bloc de départ B = premier bloc de Robinhood Chain dont l'horodatage est >= drawAt ;
//   3. gagnant i (i = 0, 1, 2…) : bloc B + i, empreinte lue comme un entier,
//      numéro = empreinte modulo (nombre de participants restants) ; on retire le gagnant et on recommence.
// Lecture seule de la chaîne (gratuit, sans portefeuille). Aucun HTML injecté : textContent partout.

const RPC = "https://rpc.mainnet.chain.robinhood.com";
const EXPLORER = "https://robinhoodchain.blockscout.com";
const LANGS = Object.keys(I18N);
const HANDLE_RE = /^[A-Za-z0-9_]{1,15}$/;

const T = {
  en: {
    pageTitle: "Prize draws — Dip Duck",
    back: "← Back to the pond",
    kicker: "Verifiable draw",
    listTitle: "Contest draws",
    listLead: "Every Dip Duck contest is drawn from a future Robinhood Chain block. Nobody can pick the winners, not even us.",
    loading: "Loading…",
    notFound: "This draw doesn't exist.",
    prize: "Prize",
    winners: "Winners",
    drawAt: "Draw time",
    contestPost: "Contest post",
    participants: "Participants",
    provisional: "Provisional list: entries may still be added. The final list is published before the draw.",
    final: "Final list, published before the draw.",
    countdown: "Draw in {t}",
    dayShort: "d",
    soon: "Draw coming up",
    upcoming: "Upcoming",
    drawnBadge: "Drawn",
    waiting: "Waiting for the draw block…",
    start: "Start the draw",
    rewatch: "Watch the draw again",
    drawnSummary: "Draw done. Winners: {w}",
    skip: "Show the results now",
    replay: "Replay",
    round: "Winner {i} of {k}",
    block: "Block",
    hash: "Block hash",
    calc: "hash mod {n} = {r}",
    winnerIs: "Winner {i}: @{h}",
    done: "Draw complete. Congratulations!",
    entry: "entry",
    rpcError: "Can't read the chain right now. Retrying in a few seconds…",
    tooFew: "Not enough participants for this number of winners: everyone wins.",
    howTitle: "How it works (and how to check it)",
    how1: "Participants are sorted by username (lowercase, character order) and numbered from 0. The list is published before the draw; every change is visible in the site's public history on GitHub.",
    how2: "The draw starts with the first Robinhood Chain block whose timestamp is at or after the draw time. Nobody can know that block's hash in advance, not even us.",
    how3: "Winner 1: the block hash, read as a number, is divided by the number of participants. The remainder is the winner's number.",
    how4: "That winner is removed and the others are renumbered. Winner 2 uses the next block, winner 3 the block after that, and so on.",
    how5: "Anyone can redo it: open the block on Blockscout, copy its hash, and type BigInt(\"0x…hash\") % 7n in any browser console (7 = number of participants left).",
    drawNote: "Contests are just for fun: no purchase needed, prizes are sent publicly from the community Safe. Winners are only contacted publicly on X, never by DM."
  },
  fr: {
    pageTitle: "Tirages au sort — Dip Duck",
    back: "← Retour à l'étang",
    kicker: "Tirage vérifiable",
    listTitle: "Tirages des concours",
    listLead: "Chaque concours Dip Duck est tiré à partir d'un bloc futur de Robinhood Chain. Personne ne peut choisir les gagnants, pas même nous.",
    loading: "Chargement…",
    notFound: "Ce tirage n'existe pas.",
    prize: "Prix",
    winners: "Gagnants",
    drawAt: "Heure du tirage",
    contestPost: "Post du concours",
    participants: "Participants",
    provisional: "Liste provisoire : des participations peuvent encore s'ajouter. La liste finale est publiée avant le tirage.",
    final: "Liste finale, publiée avant le tirage.",
    countdown: "Tirage dans {t}",
    dayShort: "j",
    soon: "Tirage imminent",
    upcoming: "À venir",
    drawnBadge: "Tiré",
    waiting: "En attente du bloc du tirage…",
    start: "Lancer le tirage",
    rewatch: "Revoir le tirage",
    drawnSummary: "Tirage effectué. Gagnants : {w}",
    skip: "Voir les résultats tout de suite",
    replay: "Rejouer",
    round: "Gagnant {i} sur {k}",
    block: "Bloc",
    hash: "Empreinte du bloc",
    calc: "empreinte mod {n} = {r}",
    winnerIs: "Gagnant {i} : @{h}",
    done: "Tirage terminé. Bravo aux gagnants !",
    entry: "participation",
    rpcError: "Impossible de lire la chaîne pour l'instant. Nouvel essai dans quelques secondes…",
    tooFew: "Pas assez de participants pour ce nombre de gagnants : tout le monde gagne.",
    howTitle: "Comment ça marche (et comment le vérifier)",
    how1: "Les participants sont triés par pseudo (en minuscules, ordre des caractères) et numérotés à partir de 0. La liste est publiée avant le tirage ; chaque modification est visible dans l'historique public du site sur GitHub.",
    how2: "Le tirage part du premier bloc de Robinhood Chain dont l'horodatage est égal ou postérieur à l'heure du tirage. Personne ne peut connaître son empreinte à l'avance, pas même nous.",
    how3: "Gagnant 1 : l'empreinte du bloc, lue comme un nombre, est divisée par le nombre de participants. Le reste de la division est le numéro du gagnant.",
    how4: "Ce gagnant est retiré et les autres sont renumérotés. Le gagnant 2 utilise le bloc suivant, le gagnant 3 le bloc d'après, et ainsi de suite.",
    how5: "N'importe qui peut refaire le calcul : ouvrir le bloc sur Blockscout, copier son empreinte, puis taper BigInt(\"0x…empreinte\") % 7n dans la console d'un navigateur (7 = nombre de participants restants).",
    drawNote: "Les concours sont juste pour le plaisir : aucun achat requis, les prix sont envoyés publiquement depuis le Safe de la communauté. Les gagnants sont contactés uniquement en public sur X, jamais en message privé."
  },
  es: {
    pageTitle: "Sorteos — Dip Duck",
    back: "← Volver al estanque",
    kicker: "Sorteo verificable",
    listTitle: "Sorteos de los concursos",
    listLead: "Cada concurso de Dip Duck se sortea con un bloque futuro de Robinhood Chain. Nadie puede elegir a los ganadores, ni siquiera nosotros.",
    loading: "Cargando…",
    notFound: "Este sorteo no existe.",
    prize: "Premio",
    winners: "Ganadores",
    drawAt: "Hora del sorteo",
    contestPost: "Post del concurso",
    participants: "Participantes",
    provisional: "Lista provisional: aún pueden añadirse participaciones. La lista final se publica antes del sorteo.",
    final: "Lista final, publicada antes del sorteo.",
    countdown: "Sorteo en {t}",
    dayShort: "d",
    soon: "Sorteo inminente",
    upcoming: "Próximo",
    drawnBadge: "Sorteado",
    waiting: "Esperando el bloque del sorteo…",
    start: "Iniciar el sorteo",
    rewatch: "Volver a ver el sorteo",
    drawnSummary: "Sorteo realizado. Ganadores: {w}",
    skip: "Ver los resultados ya",
    replay: "Repetir",
    round: "Ganador {i} de {k}",
    block: "Bloque",
    hash: "Hash del bloque",
    calc: "hash mod {n} = {r}",
    winnerIs: "Ganador {i}: @{h}",
    done: "Sorteo terminado. ¡Felicidades!",
    entry: "participación",
    rpcError: "No se puede leer la cadena ahora. Reintentando en unos segundos…",
    tooFew: "No hay suficientes participantes para este número de ganadores: todos ganan.",
    howTitle: "Cómo funciona (y cómo comprobarlo)",
    how1: "Los participantes se ordenan por usuario (minúsculas, orden de caracteres) y se numeran desde 0. La lista se publica antes del sorteo; cada cambio es visible en el historial público del sitio en GitHub.",
    how2: "El sorteo usa el primer bloque de Robinhood Chain cuya marca de tiempo es igual o posterior a la hora del sorteo. Nadie puede conocer su hash de antemano, ni siquiera nosotros.",
    how3: "Ganador 1: el hash del bloque, leído como número, se divide entre el número de participantes. El resto es el número del ganador.",
    how4: "Ese ganador se retira y los demás se renumeran. El ganador 2 usa el bloque siguiente, el ganador 3 el siguiente, y así sucesivamente.",
    how5: "Cualquiera puede repetirlo: abre el bloque en Blockscout, copia su hash y escribe BigInt(\"0x…hash\") % 7n en la consola de un navegador (7 = participantes restantes).",
    drawNote: "Los concursos son solo por diversión: sin compra, los premios se envían públicamente desde el Safe de la comunidad. Los ganadores solo son contactados en público en X, nunca por mensaje privado."
  },
  zh: {
    pageTitle: "抽奖 — Dip Duck",
    back: "← 返回池塘",
    kicker: "可验证抽奖",
    listTitle: "比赛抽奖",
    listLead: "每场 Dip Duck 比赛都使用 Robinhood Chain 未来区块抽奖。没有人能挑选获奖者，包括我们。",
    loading: "加载中…",
    notFound: "该抽奖不存在。",
    prize: "奖品",
    winners: "获奖人数",
    drawAt: "抽奖时间",
    contestPost: "比赛帖子",
    participants: "参与者",
    provisional: "临时名单：仍可能有新的参与。最终名单将在抽奖前公布。",
    final: "最终名单，已在抽奖前公布。",
    countdown: "距抽奖 {t}",
    dayShort: "天",
    soon: "即将抽奖",
    upcoming: "即将进行",
    drawnBadge: "已抽奖",
    waiting: "等待抽奖区块…",
    start: "开始抽奖",
    rewatch: "重看抽奖",
    drawnSummary: "抽奖已完成。获奖者：{w}",
    skip: "直接查看结果",
    replay: "重播",
    round: "第 {i} 位获奖者（共 {k} 位）",
    block: "区块",
    hash: "区块哈希",
    calc: "哈希 mod {n} = {r}",
    winnerIs: "第 {i} 位获奖者：@{h}",
    done: "抽奖完成，恭喜！",
    entry: "作品",
    rpcError: "暂时无法读取链上数据，几秒后重试…",
    tooFew: "参与人数不足，所有人都获奖。",
    howTitle: "原理（以及如何验证）",
    how1: "参与者按用户名排序（小写，按字符顺序），从 0 开始编号。名单在抽奖前公布，每次修改都可在网站的 GitHub 公开历史中查看。",
    how2: "抽奖从时间戳等于或晚于抽奖时间的第一个 Robinhood Chain 区块开始。任何人都无法提前知道它的哈希，包括我们。",
    how3: "第 1 位获奖者：把区块哈希当作数字，除以参与人数，余数就是获奖者编号。",
    how4: "移除该获奖者后重新编号。第 2 位使用下一个区块，第 3 位再用下一个，依此类推。",
    how5: "任何人都可以复算：在 Blockscout 打开区块，复制哈希，然后在浏览器控制台输入 BigInt(\"0x…哈希\") % 7n（7 = 剩余人数）。",
    drawNote: "比赛纯属娱乐：无需购买，奖品从社区 Safe 公开发放。获奖者只会在 X 上被公开联系，绝不会私信。"
  }
};

let lang = "en";
let current = null; // { draw, sorted, steps, b0 }
const t = (key, vars = {}) => {
  let s = (T[lang] && T[lang][key]) ?? T.en[key] ?? "";
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
};
const localized = (obj) => (obj && (obj[lang] ?? obj.en)) || "";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// ── Chaîne (lecture seule) ───────────────────────────────
async function rpc(method, params) {
  const res = await fetch(RPC, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`RPC ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || "RPC error");
  return json.result;
}
const blockCache = new Map();
async function getBlock(n) {
  if (blockCache.has(n)) return blockCache.get(n);
  const b = await rpc("eth_getBlockByNumber", [n === "latest" ? "latest" : "0x" + n.toString(16), false]);
  if (!b) return null;
  const out = { number: parseInt(b.number, 16), timestamp: parseInt(b.timestamp, 16), hash: b.hash };
  if (n !== "latest") blockCache.set(n, out);
  return out;
}
// Premier bloc dont l'horodatage est >= ts (les horodatages ne décroissent jamais).
async function firstBlockAtOrAfter(ts) {
  const latest = await getBlock("latest");
  if (latest.timestamp < ts) return null;
  let hi = latest.number; // horodatage >= ts
  let step = 1024;
  let lo = Math.max(0, hi - step);
  while (lo > 0 && (await getBlock(lo)).timestamp >= ts) {
    hi = lo;
    step *= 2;
    lo = Math.max(0, hi - step);
  }
  if ((await getBlock(lo)).timestamp >= ts) return lo; // tout début de chaîne
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if ((await getBlock(mid)).timestamp >= ts) hi = mid; else lo = mid;
  }
  return hi;
}

// ── Règle du tirage ──────────────────────────────────────
function sortParticipants(list) {
  return [...list].sort((a, b) => {
    const x = a.handle.toLowerCase(), y = b.handle.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  });
}
async function computeSteps(sorted, b0, k) {
  const remaining = [...sorted];
  const steps = [];
  for (let i = 0; i < k && remaining.length > 0; i++) {
    let blk = await getBlock(b0 + i);
    while (!blk) { await sleep(500); blk = await getBlock(b0 + i); } // bloc pas encore produit
    const n = remaining.length;
    const r = Number(BigInt(blk.hash) % BigInt(n));
    const pool = [...remaining];
    const winner = remaining.splice(r, 1)[0];
    steps.push({ i: i + 1, block: blk.number, hash: blk.hash, n, r, pool, winner });
  }
  return steps;
}

// ── Données ──────────────────────────────────────────────
async function loadJson(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}
function validDraw(d) {
  return d && typeof d.id === "string" && Array.isArray(d.participants) && Number.isInteger(d.winners)
    && d.winners > 0 && !Number.isNaN(Date.parse(d.drawAt))
    && d.participants.every((p) => HANDLE_RE.test(p.handle));
}
const safeUrl = (u) => (typeof u === "string" && /^https:\/\/(x|twitter)\.com\//.test(u) ? u : null);

// ── Affichage ────────────────────────────────────────────
const root = () => document.getElementById("draw-root");
const fmtDate = (iso) => new Date(iso).toLocaleString(lang === "zh" ? "zh-CN" : lang, { dateStyle: "full", timeStyle: "short" });
function fmtLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (d ? `${d} ${t("dayShort")} ` : "") + `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
function handleLink(p) {
  const a = el("a", "dr-handle", "@" + p.handle);
  a.href = "https://x.com/" + p.handle;
  a.target = "_blank";
  a.rel = "noopener";
  return a;
}
function participantList(pool, opts = {}) {
  const ol = el("ol", "dr-list");
  pool.forEach((p, idx) => {
    const li = el("li");
    li.dataset.idx = String(idx);
    li.append(el("span", "dr-num", "#" + idx), handleLink(p));
    const entry = safeUrl(p.entry);
    if (entry && opts.entries !== false) {
      const a = el("a", "dr-entry", t("entry"));
      a.href = entry; a.target = "_blank"; a.rel = "noopener";
      li.append(a);
    }
    ol.append(li);
  });
  return ol;
}

async function renderIndex() {
  const box = root();
  box.replaceChildren(el("p", "kicker", t("kicker")), el("h2", null, t("listTitle")), el("p", "section-lead", t("listLead")));
  const grid = el("div", "dr-index");
  box.append(grid);
  try {
    const { draws } = await loadJson("tirages/index.json");
    for (const id of [...draws].reverse()) {
      const d = await loadJson(`tirages/${encodeURIComponent(id)}.json`);
      if (!validDraw(d)) continue;
      const a = el("a", "dr-card");
      a.href = `tirage.html?c=${encodeURIComponent(d.id)}`;
      const past = Date.parse(d.drawAt) <= Date.now();
      a.append(el("span", past ? "dr-badge done" : "dr-badge", past ? t("drawnBadge") : t("upcoming")),
        el("strong", null, localized(d.title)), el("span", "dr-meta", fmtDate(d.drawAt)),
        el("span", "dr-meta", `${t("participants")}: ${d.participants.length} · ${t("winners")}: ${d.winners}`));
      grid.append(a);
    }
  } catch (e) {
    grid.append(el("p", "dr-warn", t("rpcError")));
  }
}

function renderHeader(d) {
  const box = root();
  box.replaceChildren(el("p", "kicker", t("kicker")), el("h2", null, localized(d.title)));
  const facts = el("dl", "dr-facts");
  const add = (k, v) => { facts.append(el("dt", null, k)); const dd = el("dd"); typeof v === "string" ? dd.textContent = v : dd.append(v); facts.append(dd); };
  add(t("prize"), localized(d.prize));
  add(t("winners"), String(d.winners));
  add(t("drawAt"), fmtDate(d.drawAt));
  const post = safeUrl(d.contestPost);
  if (post) { const a = el("a", null, "x.com"); a.href = post; a.target = "_blank"; a.rel = "noopener"; add(t("contestPost"), a); }
  box.append(facts);
  return box;
}

async function renderDraw(d) {
  const sorted = sortParticipants(d.participants);
  current = { draw: d, sorted, steps: null, b0: null };
  const box = renderHeader(d);
  const listBox = el("div", "dr-panel");
  listBox.append(el("h3", null, `${t("participants")} (${sorted.length})`),
    el("p", d.participantsFinal ? "dr-ok" : "dr-warn", d.participantsFinal ? t("final") : t("provisional")),
    participantList(sorted));
  const stage = el("div", "dr-stage");
  box.append(listBox, stage);

  const drawTs = Math.floor(Date.parse(d.drawAt) / 1000);
  const status = el("p", "dr-status");
  stage.append(status);
  // Avant l'heure : compte à rebours.
  let sawCountdown = false;
  while (Date.now() / 1000 < drawTs) {
    sawCountdown = true;
    if (current.draw !== d) return;
    const left = drawTs * 1000 - Date.now();
    status.textContent = left > 0 ? t("countdown", { t: fmtLeft(left) }) : t("soon");
    await sleep(1000);
  }
  // Page ouverte après l'heure : le tirage a déjà eu lieu, on propose de le revoir.
  const alreadyDrawn = !sawCountdown;
  // Après l'heure : on attend le bloc, puis on calcule.
  status.textContent = t("waiting");
  let b0 = null;
  while (b0 == null) {
    try { b0 = await firstBlockAtOrAfter(drawTs); if (b0 == null) await sleep(1500); }
    catch { status.textContent = t("rpcError"); await sleep(4000); status.textContent = t("waiting"); }
  }
  let steps = null;
  while (!steps) {
    try { steps = await computeSteps(sorted, b0, Math.min(d.winners, sorted.length)); }
    catch { status.textContent = t("rpcError"); await sleep(4000); }
  }
  if (current.draw !== d) return;
  current.steps = steps; current.b0 = b0;
  status.textContent = d.winners >= sorted.length ? t("tooFew") : "";
  if (alreadyDrawn) {
    status.textContent = t("drawnSummary", { w: steps.map((s) => "@" + s.winner.handle).join(", ") });
  }
  const actions = el("div", "dr-actions");
  const go = el("button", "btn primary", t(alreadyDrawn ? "rewatch" : "start"));
  const skip = el("button", "btn ghost", t("skip"));
  go.type = skip.type = "button";
  actions.append(go, skip);
  stage.append(actions);
  const results = el("div", "dr-results");
  stage.append(results);
  go.addEventListener("click", () => playSteps(results, steps, true, actions));
  skip.addEventListener("click", () => playSteps(results, steps, false, actions));
}

async function playSteps(results, steps, animate, actions) {
  actions.hidden = true;
  results.replaceChildren();
  for (const s of steps) {
    const card = el("div", "dr-step");
    card.append(el("h3", null, t("round", { i: s.i, k: steps.length })));
    const list = participantList(s.pool, { entries: false });
    card.append(list);
    results.append(card);
    card.scrollIntoView({ behavior: animate ? "smooth" : "auto", block: "center" });
    const items = [...list.children];
    if (animate) {
      // Le surligneur tourne de plus en plus lentement et s'arrête sur le numéro calculé.
      const total = items.length * 3 + s.r;
      for (let k = 0; k <= total; k++) {
        items.forEach((li) => li.classList.remove("dr-hi"));
        items[k % items.length].classList.add("dr-hi");
        await sleep(60 + Math.pow(k / total, 3) * 380);
      }
    }
    items.forEach((li) => li.classList.remove("dr-hi"));
    items[s.r].classList.add("dr-win");
    const proof = el("div", "dr-proof");
    const blockLink = el("a", null, `${t("block")} #${s.block.toLocaleString("en-US")}`);
    blockLink.href = `${EXPLORER}/block/${s.block}`; blockLink.target = "_blank"; blockLink.rel = "noopener";
    proof.append(blockLink, el("span", "dr-label", t("hash")), el("code", "dr-hash", s.hash),
      el("code", "dr-calc", t("calc", { n: s.n, r: s.r })));
    card.append(proof, el("p", "dr-winner", "🦆 " + t("winnerIs", { i: s.i, h: s.winner.handle })));
    if (animate) await sleep(900);
  }
  results.append(el("p", "dr-done", t("done")));
  const replay = el("button", "btn ghost small", t("rewatch"));
  replay.type = "button";
  replay.addEventListener("click", () => playSteps(results, steps, true, actions));
  results.append(replay);
}

// ── Langue + démarrage ───────────────────────────────────
function pickLanguage() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  const saved = localStorage.getItem("lang");
  const browser = (navigator.language || "en").slice(0, 2).toLowerCase();
  return [fromUrl, saved, browser].find((l) => LANGS.includes(l)) || "en";
}
function applyStatic() {
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  document.title = t("pageTitle");
  for (const e of document.querySelectorAll("[data-t]")) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll("[data-i18n]")) e.textContent = I18N[lang][e.dataset.i18n] ?? I18N.en[e.dataset.i18n] ?? "";
  for (const b of document.querySelectorAll("[data-lang]")) b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
}
async function start() {
  applyStatic();
  const id = new URLSearchParams(location.search).get("c");
  if (!id) return renderIndex();
  if (!/^[a-z0-9-]{1,60}$/.test(id)) { root().replaceChildren(el("p", "dr-warn", t("notFound"))); return; }
  try {
    const d = await loadJson(`tirages/${id}.json`);
    if (!validDraw(d) || d.id !== id) throw new Error("invalid");
    renderDraw(d);
  } catch {
    root().replaceChildren(el("p", "kicker", t("kicker")), el("p", "dr-warn", t("notFound")));
  }
}
for (const b of document.querySelectorAll("[data-lang]")) {
  // Changer de langue recharge la page (le calcul est refait à l'identique, la chaîne ne change pas).
  b.addEventListener("click", () => {
    localStorage.setItem("lang", b.dataset.lang);
    const url = new URL(location.href);
    url.searchParams.delete("lang");
    location.replace(url);
  });
}
lang = pickLanguage();
start();
