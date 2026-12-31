import makeWASocket, {
  DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion
} from "@whiskeysockets/baileys";
import pino from "pino";
import qrcode from "qrcode-terminal";
import fs from "node:fs";

let sock;
let connected = false;
let selectedGroup = null;
let lastError = null;

export function whatsappStatus() {
  return { connected, selectedGroup, lastError };
}

export async function connectWhatsApp(groupName) {
  const { state, saveCreds } = await useMultiFileAuthState("data/wa-session");
  const { version } = await fetchLatestBaileysVersion();
  sock = makeWASocket({
    version, auth: state, logger: pino({ level: "silent" }),
    printQRInTerminal: false, browser: ["Radar Clima", "Chrome", "1.0"]
  });
  sock.ev.on("creds.update", saveCreds);
  sock.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("Escaneie este QR somente no seu próprio WhatsApp:");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      connected = true; lastError = null;
      const groups = await sock.groupFetchAllParticipating();
      const match = Object.values(groups).find(g =>
        (g.subject || "").trim().toLowerCase() === groupName.trim().toLowerCase()
      );
      selectedGroup = match ? { id: match.id, subject: match.subject } : null;
      if (!match) lastError = `Grupo "${groupName}" não encontrado entre os grupos acessíveis.`;
      console.log("WhatsApp conectado. Grupo:", selectedGroup?.subject || "não selecionado");
    }
    if (connection === "close") {
      connected = false;
      const code = lastDisconnect?.error?.output?.statusCode;
      lastError = `Conexão encerrada (${code ?? "desconhecido"}).`;
      if (code !== DisconnectReason.loggedOut) {
        setTimeout(() => connectWhatsApp(groupName).catch(e => lastError = e.message), 5000);
      }
    }
  });
}

export async function sendOffer(offer) {
  if (!connected || !sock || !selectedGroup) throw new Error("WhatsApp ou grupo ainda não conectado.");
  const message = `❄️ *RADAR CLIMA — OFERTA*\n\n${offer.title}\n💰 *R$ ${offer.price.toLocaleString("pt-BR")}*\n🏪 ${offer.source}\n👤 Vendedor: ${offer.seller}\n\n🔗 ${offer.url}\n\nConfira as condições, garantia e reputação no anúncio.`;
  await sock.sendMessage(selectedGroup.id, { text: message });
}
