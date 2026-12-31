# Radar Clima — Projeto v4

## Incluído
- Painel web responsivo para Android.
- Pesquisa periódica no Mercado Livre por várias categorias de ar-condicionado.
- Filtro de anúncios novos com preço até R$ 9.000.
- Histórico local de preços observados e deduplicação de anúncios.
- Adaptador experimental de WhatsApp Web via Baileys, desligado por padrão.
- Configuração de deploy em serviço Node.js com disco persistente.

## Limites e segurança
- Somente Mercado Livre está realmente integrado. Shopee, Amazon, Magalu, Casas Bahia, Ponto, Frigelar, Dufrio e Webcontinental aparecem como pendentes; não há coleta ativa dessas lojas.
- O histórico começa quando o bot é instalado. Não comprova desconto real anterior nem valida reputação do vendedor.
- Baileys é uma biblioteca não oficial. O WhatsApp pode desconectar ou restringir a conta. Não há garantia de funcionamento.
- O envio automático exige `AUTO_SEND_WHATSAPP=true` e conexão do WhatsApp. A primeira conexão imprime um QR no log do serviço. Não compartilhe esse QR nem a pasta `data/wa-session`.
- O nome do grupo precisa corresponder exatamente ao título do grupo e o número conectado precisa participar dele.
- O painel usa senha simples por variável de ambiente; publique somente com HTTPS e senha forte.
- Não coloque senha de conta, código SMS ou credenciais pessoais no repositório.

## Deploy pelo Android
1. Crie um repositório privado no GitHub e envie os arquivos deste ZIP.
2. No provedor de hospedagem Node.js, crie um serviço ligado ao repositório.
3. Configure as variáveis de ambiente com base em `.env.example`.
4. Configure disco persistente em `/opt/render/project/src/data`.
5. Para apenas pesquisar, deixe `CONNECT_WHATSAPP=false` e `AUTO_SEND_WHATSAPP=false`.
6. Para testar WhatsApp, configure `CONNECT_WHATSAPP=true`, faça o pareamento apenas pelo log privado do serviço e mantenha `AUTO_SEND_WHATSAPP=false` até confirmar o grupo.
7. Só depois de testar, considere `AUTO_SEND_WHATSAPP=true`.

## Variáveis
- `DASHBOARD_PASSWORD`: senha do painel.
- `MAX_PRICE`: teto em reais (padrão 9000).
- `SCAN_INTERVAL_MINUTES`: intervalo entre pesquisas (padrão 60; mínimo 5).
- `WHATSAPP_GROUP_NAME`: nome exato do grupo.
- `CONNECT_WHATSAPP`: conecta sessão não oficial se `true`.
- `AUTO_SEND_WHATSAPP`: envia novas ofertas automaticamente se `true`.

## Execução
Requer Node.js 18 ou superior:
```bash
npm install
cp .env.example .env
npm start
```
