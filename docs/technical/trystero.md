# 🧲 Trystero (Epistulae Oedipae) — P2P Connectivity

O **Trystero** é a camada de transporte P2P que permite a comunicação serverless entre navegadores no Agenda Residência.

---

## 1. Funcionamento e Protocolo
- **Mecanismo de Matchmaking:** Utiliza canais descentralizados (BitTorrent Trackers, Nostr, MQTT) apenas para o "aperto de mão" (signaling) inicial. Dados reais nunca passam por estes serviços.
- **Protocolo:** Baseia-se em **WebRTC Data Channels**. Uma vez estabelecida a conexão, os pares trocam dados criptografados de ponta a ponta.
- **Estratégia BitTorrent:** Piggybacking em trackers públicos. É a estratégia padrão de fallback quando relays específicos (como Nostr) falham.

## 2. Configuração no Projeto
A sala de comunicação é instanciada no `NetworkService.js` utilizando IDs únicos do projeto para garantir o isolamento da rede.

## 3. Limitações e Comportamento
- **Handshake Inicial:** A velocidade de conexão inicial pode variar conforme a saúde dos trackers públicos (normalmente entre 5 e 15 segundos).
- **Restrições de Rede:** Em redes corporativas restritas, pode exigir servidores TURN (não incluídos por padrão).
- **Payload Limits:** Implementamos uma mitigação de 500KB para evitar ataques de inundação via P2P.

---
[« Voltar ao Índice Master](../README.md) | [🏗️ Arquitetura](arquitetura.md) | [🔥 Fireproof](fireproof.md) | [📑 Resumos Técnicos](resumos_tecnicos.md)

> [!TIP]
> Para detalhes sobre a integração desta camada com o banco de dados, consulte o [Documento do Fireproof](fireproof.md).
