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

O **Fireproof** é um banco de dados local-first que sincroniza automaticamente entre pares usando CRDTs.

- **Integridade de Dados:** Utiliza **Merkle CRDTs** e **Prolly Trees**. Cada alteração gera um novo CID (Content Identifier) imutável, permitindo auditoria e reconciliação sem conflitos.
- **Sincronização:** Os peers trocam apenas as "raízes" (roots) de seus bancos. O Fireproof identifica quais blocos de dados faltam e os solicita aos pares.
- **Local-First:** Os dados são lidos e gravados instantaneamente no disco local (IndexedDB) e sincronizados em background, garantindo latência zero para o usuário.
- **Adapters:** Suporta extensões para S3, IPFS, WebRTC e REST (Sinks). O uso de adapters nativos simplifica a integração, eliminando a necessidade de "pontes" manuais.
- **Documentação Oficial:** [Fireproof DB](https://use-fireproof.com/)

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
> Para mais detalhes sobre a integração destes componentes no app, consulte a [Documentação do App](file:///d:/Bridge/Codex/Agenda-Residencia/docs/documentacao_do_app.md).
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

O **Fireproof** é um banco de dados local-first que sincroniza automaticamente entre pares usando CRDTs.

- **Integridade de Dados:** Utiliza **Merkle CRDTs** e **Prolly Trees**. Cada alteração gera um novo CID (Content Identifier) imutável, permitindo auditoria e reconciliação sem conflitos.
- **Sincronização:** Os peers trocam apenas as "raízes" (roots) de seus bancos. O Fireproof identifica quais blocos de dados faltam e os solicita aos pares.
- **Local-First:** Os dados são lidos e gravados instantaneamente no disco local (IndexedDB) e sincronizados em background, garantindo latência zero para o usuário.
- **Adapters:** Suporta extensões para S3, IPFS, WebRTC e REST (Sinks). O uso de adapters nativos simplifica a integração, eliminando a necessidade de "pontes" manuais.
- **Documentação Oficial:** [Fireproof DB](https://use-fireproof.com/)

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
> Para mais detalhes sobre a integração destes componentes no app, consulte a [Documentação do App](file:///d:/Bridge/Codex/Agenda-Residencia/docs/documentacao_do_app.md).
