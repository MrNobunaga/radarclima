import express from "express";
import dotenv from "dotenv";
import { searchMercadoLivre, marketplaceStatus } from "./marketplaces.js";
import { loadDb, saveDb } from "./store.js";
import { connectWhatsApp, whatsappStatus, sendOffer } from "./whatsapp.js";

dotenv.config();
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

const PORT = Number(process.env.PORT || 3000);
const MAX_PRICE = Number(process.env.MAX_PRICE || 9000);
const INTERVAL = Math.max(5, Number(process.env.SCAN_INTERVAL_MINUTES || 60));
const PASSWORD = process.env.DASHBOARD_PASSWORD || "troque-por-uma-senha-forte";
const GROUP = process.env.WHATSAPP_GROUP_NAME || "❄️ Radar Clima — Ofertas";
const AUTO_SEND = process.env.AUTO_SEND_WHATSAPP === "true";

function auth(req, res, next) {
  const supplied = req.headers["x-dashboard-password"] || req.query.password || req.body.password;
  if (supplied !== PASSWORD) return res.status(401).send("Senha incorreta. Use /?password=SUA_SENHA");
  next();
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

async function scan() {
  const db = loadDb();
  const found = await searchMercadoLivre(MAX_PRICE);
  const fresh = [];
  for (const item of found) {
    const previous = db.history[item.id] || [];
    db.history[item.id] = [...previous, { price: item.price, at: new Date().toISOString() }].slice(-60);
    if (db.seen[item.id]) {
      const old = db.offers.find(o => o.id === item.id);
      if (old) { old.price = item.price; old.history = db.history[item.id]; }
      continue;
    }
    const offer = { ...item, firstSeenAt: new Date().toISOString(), history: db.history[item.id] };
    db.seen[item.id] = true;
    db.offers.unshift(offer);
    fresh.push(offer);
  }
  db.offers = db.offers.slice(0, 1000);
  saveDb(db);
  if (AUTO_SEND && fresh.length) {
    for (const offer of fresh.slice(0, 5)) {
      try { await sendOffer(offer); }
      catch (e) { console.error("Falha ao publicar:", e.message); break; }
    }
  }
  return { found: found.length, new: fresh.length };
}

app.get("/health", (_req, res) => res.json({ ok: true }));
app.get("/", auth, (_req, res) => {
  const db = loadDb();
  const wa = whatsappStatus();
  const rows = db.offers.slice(0, 150).map(o =>
    `<tr><td>${esc(o.title)}</td><td>R$ ${Number(o.price).toLocaleString("pt-BR")}</td><td><a href="${esc(o.url)}" target="_blank" rel="noopener">Abrir</a></td><td>${esc(o.seller)}</td></tr>`
  ).join("");
  const sources = marketplaceStatus.map(s => `<li><b>${esc(s.name)}:</b> ${esc(s.status)}</li>`).join("");
  res.type("html").send(`<!doctype html><html lang="pt-br"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Radar Clima</title><style>body{font:16px system-ui;margin:16px;background:#f2f5f8;color:#17212b}main{max-width:980px;margin:auto}section{background:white;padding:16px;border-radius:14px;margin:12px 0;overflow:auto}button{padding:12px 16px;border:0;border-radius:9px;background:#075985;color:white;font-weight:700}table{border-collapse:collapse;width:100%;min-width:620px}td,th{padding:9px;border-bottom:1px solid #ddd;text-align:left}a{color:#075985}</style><main><h1>❄️ Radar Clima — Ofertas</h1><p>Limite: R$ ${MAX_PRICE.toLocaleString("pt-BR")} · Novos · Pesquisa a cada ${INTERVAL} minutos</p><section><h2>WhatsApp</h2><p>Estado: ${wa.connected ? "Conectado" : "Desconectado"} · Grupo: ${esc(wa.selectedGroup?.subject || "não selecionado")}</p><p>${esc(wa.lastError || "A conexão depende de pareamento no servidor.")}</p><p>Envio automático: ${AUTO_SEND ? "ativado" : "desativado"}</p></section><section><form method="post" action="/scan"><input type="hidden" name="password" value="${esc(PASSWORD)}"><button>Pesquisar agora</button></form><p>${db.offers.length} anúncios no histórico.</p></section><section><h2>Fontes</h2><ul>${sources}</ul></section><section><h2>Ofertas</h2><table><tr><th>Produto</th><th>Preço</th><th>Anúncio</th><th>Vendedor</th></tr>${rows}</table></section><p>Confirme reputação, garantia e condições no site antes de comprar.</p></main></html>`);
});
app.post("/scan", auth, async (_req, res) => { await scan(); res.redirect("/"); });
app.listen(PORT, () => console.log(`Radar Clima na porta ${PORT}`));

setTimeout(() => scan().catch(e => console.error("Pesquisa inicial:", e.message)), 5000);
setInterval(() => scan().catch(e => console.error("Pesquisa agendada:", e.message)), INTERVAL * 60_000);

if (process.env.AUTO_SEND_WHATSAPP === "true" || process.env.CONNECT_WHATSAPP === "true") {
  connectWhatsApp(GROUP).catch(e => console.error("WhatsApp:", e.message));
}
