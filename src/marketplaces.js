import axios from "axios";

const terms = [
  "ar condicionado portátil", "ar condicionado split inverter",
  "ar condicionado split", "ar condicionado janela",
  "ar condicionado cassete", "ar condicionado piso teto",
  "ar condicionado parede"
];

export async function searchMercadoLivre(maxPrice) {
  const found = [];
  for (const term of terms) {
    try {
      const { data } = await axios.get("https://api.mercadolibre.com/sites/MLB/search", {
        params: { q: term, condition: "new", price: `0-${maxPrice}`, limit: 50 },
        timeout: 20000
      });
      for (const x of data.results || []) {
        if (x.condition !== "new" || Number(x.price) > maxPrice) continue;
        found.push({
          id: `MLB:${x.id}`, source: "Mercado Livre",
          title: x.title, price: Number(x.price), currency: x.currency_id,
          url: x.permalink, seller: x.seller?.nickname || "Não informado",
          condition: x.condition, itemId: String(x.id)
        });
      }
    } catch (e) {
      console.error("Mercado Livre:", e.message);
    }
  }
  return found;
}

// Adaptadores intencionalmente desligados: não simulam integrações que ainda
// dependem de APIs, credenciais e autorização de cada marketplace.
export const marketplaceStatus = [
  { name: "Mercado Livre", status: "integrado por API pública de busca" },
  { name: "Shopee", status: "aguarda integração autorizada" },
  { name: "Amazon Brasil", status: "aguarda integração autorizada" },
  { name: "Magazine Luiza", status: "aguarda integração autorizada" },
  { name: "Casas Bahia / Ponto", status: "aguarda integração autorizada" },
  { name: "Frigelar / Dufrio / Webcontinental", status: "aguarda integração autorizada" }
];
