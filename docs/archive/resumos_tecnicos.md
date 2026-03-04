# 📚 Resumos Técnicos de Infraestrutura

Este documento consolida o conhecimento técnico sobre as tecnologias fundamentais que sustentam o **Agenda Residência**. Ele serve como base para desenvolvedores e IAs entenderem os limites e capacidades de cada biblioteca.

---

## 1. 🧲 Trystero (Epistulae Oedipae)

O **Trystero** é a camada de transporte P2P que permite a comunicação serverless entre navegadores.

- **Mecanismo de Matchmaking:** Utiliza canais descentralizados (BitTorrent Trackers, Nostr, MQTT) apenas para o "aperto de mão" (signaling) inicial. Dados reais nunca passam por estes serviços.
- **Protocolo:** Baseia-se em **WebRTC Data Channels**. Uma vez estabelecida a conexão, os pares trocam dados criptografados de ponta a ponta.
- **Estratégia BitTorrent:** Piggybacking em trackers públicos. É a estratégia padrão de fallback quando relays específicos (como Nostr) falham.
- **Documentação Oficial:** [GitHub - Trystero](https://github.com/dmotz/trystero)
- **Limitações:** A velocidade de conexão inicial pode variar conforme a saúde dos trackers públicos. Em redes corporativas restritas, pode exigir servidores TURN (não incluídos por padrão).

## 2. 🔥 Fireproof (Ignifugus)

> Resumo técnico completo em [`docs/technical/fireproof_overview.md`](fireproof_overview.md).

## 3. 💾 IndexedDB

O **IndexedDB** é a base de armazenamento persistente dentro do navegador.

- **Natureza:** Banco de dados NoSQL transacional e orientado a objetos. Permite armazenar grandes volumes de dados (JSON, Blobs) que persistem mesmo após fechar o navegador.
- **Papel no Projeto:**
  - O **Fireproof** o utiliza como camada de persistência para os dados comunitários.
  - O **App** o utiliza diretamente (via DAOs internos) para dados privados, como o `deviceId`, preferências de interface e cache de certames.
- **Documentação Oficial:** [MDN Web Docs - IndexedDB API](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- **Segurança:** Segue a *Same-Origin Policy* (SOP). O acesso é restrito apenas ao domínio que criou os dados.

---

> [!NOTE]
> Para mais detalhes sobre a integração destes componentes no app, consulte [`docs/technical/arquitetura.md`](arquitetura.md).
