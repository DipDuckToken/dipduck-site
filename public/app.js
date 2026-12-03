// ─── À remplir après le lancement (voir README.md) ──────────────────────────
// Laisse une valeur vide tant qu'elle n'existe pas : la section correspondante
// reste masquée ou le bouton désactivé.
const CONFIG = {
  // Adresse du token (deployments/robinhood.json → token.address)
  contract: "0x36384B0e1BE39EAaf2Ac36BdC53DF5123566139C",
  // Adresse du contrat de blocage (deployments/robinhood.json → vesting.address)
  vesting: "0x2C9f048336dD03B66aD3e8bCA4e84c3C3aC7bbB6",
  // Adresse du contrat de lancement LaunchPool (deployments/robinhood.json → launcher.address) :
  // section « Lancement » (achat / revente dans le pool Uniswap v3) ; vide = section masquée
  launcher: "0xbDd74deFe1D289Af77ED1E41cc5b05661ABE36F2",
  // Bloc de déploiement de LaunchPool (deployments/robinhood.json → launcher.blockNumber) :
  // départ de la liste des transactions ; 0 = seulement les blocs récents
  launchFromBlock: 109757519,
  // Lien Uniswap (page de swap avec l'adresse du token), une fois testé : bouton
  // « Ouvrir sur Uniswap » de la section Lancement
  buyUrl: "https://app.uniswap.org/swap?chain=robinhood&inputCurrency=ETH&outputCurrency=0x36384B0e1BE39EAaf2Ac36BdC53DF5123566139C",
  // Lien du graphique ; vide = la page DexScreener trouvée automatiquement
  chartUrl: "",
  // Wallet de la réserve communauté (launch.config.ts → community.beneficiary)
  communityWallet: "0x14aaC4b3072022142a2Fd597ED29FDC7bF602CFF",
  // Wallet qui a déployé les contrats (deployments/robinhood.json → deployer) :
  // « Vérifie toi-même » montre qu'il ne garde aucun token
  deployer: "0xf919a3f0ae458b899fde8Fc14196425fBB887060",
  // Date et heure du lancement, en UTC, pour le compte à rebours
  // (ex. "2026-11-20T20:00:00Z"). Vide = pas de compte à rebours.
  launchAt: "2026-11-12T00:00:00Z",
  // Dépôt public du code des contrats : ligne « Tout le code source » de « Vérifie toi-même »
  source: "https://github.com/DipDuckToken/dipduck-contracts",
  x: "https://x.com/DipDuckToken",
  telegram: "https://t.me/DipDuckToken",
};
// ────────────────────────────────────────────────────────────────────────────

const EXPLORER = "https://robinhoodchain.blockscout.com";

// Jeu d'aventure : avant l'ouverture, le bouton propose seulement l'intro (bande-annonce).
{
  const advLabel = document.getElementById("adv-play");
  if (advLabel && Date.now() < Date.parse(CONFIG.launchAt)) advLabel.dataset.i18n = "advTeaser";
}
const LANGS = Object.keys(I18N);
const isAddress = (value) => /^0x[0-9a-fA-F]{40}$/.test(value);
const launched = isAddress(CONFIG.contract);
let currentLang = "en";
let market; // dernières données DexScreener

const t = (key) => I18N[currentLang][key] ?? I18N.en[key] ?? "";

function pickLanguage() {
  const fromUrl = new URLSearchParams(location.search).get("lang");
  if (fromUrl && LANGS.includes(fromUrl)) return fromUrl;
  const saved = localStorage.getItem("lang");
  if (saved && LANGS.includes(saved)) return saved;
  const browser = (navigator.language || "en").slice(0, 2).toLowerCase();
  return LANGS.includes(browser) ? browser : "en";
}

function renderMarquee() {
  const track = document.getElementById("marquee");
  const words = t("marquee").split("|");
  track.replaceChildren();
  // Deux copies : l'animation défile de -50 % pour boucler sans saut.
  for (let copy = 0; copy < 2; copy++) {
    for (let i = 0; i < 3; i++) {
      for (const word of words) {
        const span = document.createElement("span");
        span.textContent = word;
        track.append(span);
      }
    }
  }
}

function applyLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const button of document.querySelectorAll("[data-lang]")) {
    button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
  }
  document.getElementById("ca-value").textContent = launched ? CONFIG.contract : t("contractPending");
  renderMarquee();
  renderStats();
  localStorage.setItem("lang", lang);
  document.dispatchEvent(new Event("langchange"));
}

function setLinks(selector, url) {
  for (const el of document.querySelectorAll(selector)) {
    if (url) {
      el.href = url;
      el.removeAttribute("aria-disabled");
    } else {
      el.removeAttribute("href");
      el.setAttribute("aria-disabled", "true");
    }
  }
}

function applyConfig() {
  document.getElementById("ca").classList.toggle("pending", !launched);
  setLinks(".buy-link", launched ? CONFIG.buyUrl : "");
  setLinks(".chart-link", launched ? CONFIG.chartUrl || `${EXPLORER}/token/${CONFIG.contract}` : "");

  if (isAddress(CONFIG.vesting)) {
    const link = document.getElementById("vesting-link");
    link.href = `${EXPLORER}/address/${CONFIG.vesting}`;
    link.textContent = CONFIG.vesting;
    document.getElementById("vesting-line").hidden = false;
  }
  if (isAddress(CONFIG.communityWallet)) {
    const link = document.getElementById("community-link");
    link.href = `${EXPLORER}/address/${CONFIG.communityWallet}`;
    link.textContent = CONFIG.communityWallet;
    document.getElementById("community-line").hidden = false;
  }
  for (const [id, url] of [["x-link", CONFIG.x], ["tg-link", CONFIG.telegram]]) {
    const el = document.getElementById(id);
    el.hidden = !url;
    if (url) el.href = url;
  }
}

// ─── Vérifie toi-même : un lien Blockscout par promesse ──────────────────────
// Chaque ligne reste masquée tant que son adresse n'est pas dans CONFIG. Les lignes de la
// position (NFT), du pool et des frais (deux Safe) sont remplies par launch.js (adresses lues
// dans LaunchPool).
function showVerify(id, url) {
  const row = document.getElementById(id);
  if (!row) return;
  row.querySelector("a").href = url;
  row.hidden = false;
  document.getElementById("verify-empty").hidden = true;
}

function applyVerify() {
  const lines = [
    ["v-launcher", CONFIG.launcher, (a) => `${EXPLORER}/address/${a}?tab=contract`],
    ["v-token", CONFIG.contract, (a) => `${EXPLORER}/address/${a}?tab=contract`],
    ["v-vesting", CONFIG.vesting, (a) => `${EXPLORER}/address/${a}?tab=tokens`],
    ["v-safe", CONFIG.communityWallet, (a) => `${EXPLORER}/address/${a}?tab=read_proxy`],
    ["v-deployer", CONFIG.deployer, (a) => `${EXPLORER}/address/${a}?tab=tokens`],
  ];
  for (const [id, address, url] of lines) if (isAddress(address)) showVerify(id, url(address));
  if (launched && CONFIG.source) showVerify("v-source", CONFIG.source);
}

// ─── Chiffres en direct (DexScreener, API publique) ─────────────────────────
function money(value, compact) {
  if (!Number.isFinite(value)) return "—";
  const locale = currentLang === "zh" ? "zh-CN" : currentLang;
  if (compact) {
    return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 }).format(value);
  }
  // Prix minuscules : chiffres significatifs plutôt que décimales fixes.
  return new Intl.NumberFormat(locale, { style: "currency", currency: "USD", maximumSignificantDigits: 4 }).format(value);
}

let onchain; // chiffres lus sur la chaîne par launch.js (en ETH)
let ethUsd; // cours de l'ETH en dollars (Coinbase), pour convertir
async function loadEthUsd() {
  try {
    const response = await fetch("https://api.coinbase.com/v2/prices/ETH-USD/spot");
    if (!response.ok) return;
    const value = Number((await response.json())?.data?.amount);
    if (Number.isFinite(value) && value > 0) { ethUsd = value; renderStats(); }
  } catch {
    // Pas de cours : les chiffres restent en ETH.
  }
}
window.addEventListener("dipduck:onchain", (event) => {
  onchain = event.detail;
  renderStats();
});

function renderStats() {
  const note = document.getElementById("stats-note");
  // Chiffres lus sur la chaîne en priorité : DexScreener suit le prix « instantané » du pool, qui
  // part à une valeur extrême quand le prix sort de la plage de liquidité. On ne garde de lui que le volume.
  if (onchain) {
    const eth = (value, compact) => {
      if (ethUsd) return money(value * ethUsd, compact);
      const locale = currentLang === "zh" ? "zh-CN" : currentLang;
      return `${new Intl.NumberFormat(locale, compact ? { maximumSignificantDigits: 3 } : { maximumSignificantDigits: 4 }).format(value)} ETH`;
    };
    document.getElementById("s-price").textContent = eth(onchain.priceEth * 1e6, false); // prix pour 1 M de tokens : lisible
    document.getElementById("s-mcap").textContent = eth(onchain.mcapEth, true);
    document.getElementById("s-liq").textContent = eth(onchain.liquidityEth, true);
    document.getElementById("s-vol").textContent = market?.volume?.h24 !== undefined ? money(market.volume.h24, true)
      : onchain.feedKnown ? eth(onchain.vol24Eth, true) : "—";
    note.textContent = t("statsChain");
    return;
  }
  if (!market) {
    note.textContent = t("statsSoon");
    return;
  }
  document.getElementById("s-price").textContent = money(Number(market.priceUsd) * 1e6, false); // prix pour 1 M de tokens
  document.getElementById("s-mcap").textContent = money(market.marketCap ?? market.fdv, true);
  document.getElementById("s-liq").textContent = money(market.liquidity?.usd, true);
  document.getElementById("s-vol").textContent = money(market.volume?.h24, true);
  note.textContent = t("statsLive");
}

async function loadMarket() {
  try {
    const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${CONFIG.contract}`);
    if (!response.ok) return;
    const data = await response.json();
    const pairs = (data.pairs ?? []).filter(
      (pair) => pair.chainId === "robinhood" && pair.baseToken?.address?.toLowerCase() === CONFIG.contract.toLowerCase(),
    );
    if (pairs.length === 0) return;
    market = pairs.sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
    // Seulement un lien DexScreener : on ne met jamais sur le site une URL venue d'ailleurs.
    if (!CONFIG.chartUrl && /^https:\/\/dexscreener\.com\//.test(market.url || "")) setLinks(".chart-link", market.url);
    renderStats();
  } catch {
    // Pas de données : les tirets restent affichés.
  }
}

// Détenteurs : le compteur de Blockscout (l'explorateur officiel de la chaîne).
async function loadHolders() {
  try {
    const response = await fetch(`${EXPLORER}/api/v2/tokens/${CONFIG.contract}`);
    if (!response.ok) return;
    const { holders_count: holders } = await response.json();
    if (holders === undefined || holders === null) return;
    const locale = currentLang === "zh" ? "zh-CN" : currentLang;
    document.getElementById("s-holders").textContent = new Intl.NumberFormat(locale).format(Number(holders));
  } catch {
    // Pas de données : le tiret reste affiché.
  }
}

// ─── Compte à rebours ───────────────────────────────────────────────────────
function startCountdown() {
  const target = Date.parse(CONFIG.launchAt);
  const box = document.getElementById("countdown");
  if (Number.isNaN(target) || launched) return;
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    const left = Math.max(0, Math.floor((target - Date.now()) / 1000));
    box.hidden = left === 0;
    document.getElementById("cd-d").textContent = Math.floor(left / 86_400);
    document.getElementById("cd-h").textContent = pad(Math.floor((left % 86_400) / 3_600));
    document.getElementById("cd-m").textContent = pad(Math.floor((left % 3_600) / 60));
    document.getElementById("cd-s").textContent = pad(left % 60);
    if (left > 0) setTimeout(tick, 1000);
  };
  tick();
}

// ─── Interactions ───────────────────────────────────────────────────────────
document.getElementById("kit-banner").addEventListener("click", async () => {
  DD.download(await DD.banner(), "dipduck-banner-x-1500x500.png");
});

document.getElementById("copy").addEventListener("click", async (event) => {
  const label = event.currentTarget.querySelector("[data-i18n]");
  await navigator.clipboard.writeText(CONFIG.contract);
  label.textContent = t("copied");
  setTimeout(() => (label.textContent = t("copy")), 1500);
});

for (const button of document.querySelectorAll("[data-lang]")) {
  button.addEventListener("click", () => applyLanguage(button.dataset.lang));
}

// Apparition des sections au défilement (désactivée si l'animation est réduite).
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12 });
  for (const el of document.querySelectorAll(".section > *, .stats, .cta-band")) {
    el.classList.add("reveal");
    observer.observe(el);
  }
}

applyConfig();
applyVerify();
applyLanguage(pickLanguage());
startCountdown();
if (launched) {
  loadMarket();
  loadEthUsd();
  loadHolders();
  setInterval(loadMarket, 60_000);
  setInterval(loadHolders, 120_000);
}
