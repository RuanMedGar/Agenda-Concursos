# 19 - 💡 Feature: PoC com M-LD & Arquitetura Datalog

**Labels:** `enhancement`, `research`, `architecture`, `p2p`, `local-first`

## 🏗️ Pesquisa Técnica: O que é o m-ld?

O [m-ld](https://m-ld.org/) é um componente de compartilhamento de dados descentralizado que permite que aplicações colaborem em dados estruturados sem um banco de dados central. Diferente do Fireproof, que foca na estrutura de documentos e snapshots Merkle (IPLD), o m-ld trata os dados como um **Grafo de Conhecimento (JSON-LD)**.

### Principais Pilares:
1. **Grafo JSON-LD**: Os dados são nativamente interconectados. Cada entrada é um "Sujeito" com propriedades que podem apontar para outros sujeitos.
2. **json-rql**: Uma linguagem de consulta baseada em **Datalog** e SPARQL, expressa inteiramente em JSON.
3. **Eventual Consistency (CRDT)**: Utiliza protocolos de convergência lógica para garantir que todos os "clones" cheguem ao mesmo estado sem conflitos manuais.
4. **Independência de Transporte**: Pode rodar sobre WebRTC (Trystero), MQTT, ou Gateways específicos.

---

## 📊 Comparativo Técnico: Fireproof vs. m-ld

| Característica | Fireproof (Atual) | m-ld (PoC) |
| :--- | :--- | :--- |
| **Modelo de Dados** | Documentos JSON (NoSQL tradicional) | Grafo Semântico (Linked Data / JSON-LD) |
| **Integridade** | Merkle CRDT (Hambúrguer de Hashes/IPLD) | Protocolo m-ld (Operacional/State-based) |
| **Consultas** | Índices Map/Reduce (Views) e Busca de Chave | **Datalog Nativo (json-rql)** |
| **Sincronia** | Full Sync de Delta-DAGs p2p | Sincronia de Grafo baseada em Domínios |
| **Armazenamento** | Eficiente (Deduplicação de blocos via Content Addressing) | Dependente da implementação do motor (LSM trees/Memory) |
| **Portabilidade** | Extremamente leve (focado em Edge/Browser) | Médio (requer um motor de busca/grafo local) |

---

## 🧐 O Caso de Uso: Banco de Questões Massivo

O desafio levantado é: **"Como sincronizar 50.000 questões sem explodir a memória do mobile?"**

### 1. A Abordagem Datalog (m-ld)
O m-ld permite o que chamamos de **Sincronização Orientada a Consulta (Query-driven Sync)**. 
- Em vez de baixar o banco inteiro, o clone declara interesse: `?questoes onde instituicao = 'USP'`.
- O protocolo m-ld tenta manter a consistência apenas do grafo que você está "observando".
- **Vantagem**: Redução drástica de carga. Você só "puxa" o que o usuário está estudando no momento.
- **Datalog**: Permite recursão. Ex: Puxar todas as questões de "Cirurgia" e também de seus sub-temas automaticamente através de regras lógicas.

### 2. A Abordagem Merkle (Fireproof)
Atualmente, o Fireproof puxa o estado atual completo (ou snapshots progressivos).
- Para 50k questões, isso poderia resultar em megabytes de dados IPLD.
- **Vantagem**: Funciona 100% offline após o primeiro sync e tem proveniência criptográfica (você pode provar que a questão não foi alterada maliciosamente).

---

## �️ Integração com Trystero: A Ponte P2P

O **m-ld** é agnóstico ao transporte, o que o torna 100% compatível com a nossa infraestrutura atual baseada em **Trystero**.

### Como funciona a união:
Para integrar os dois, utiliza-se o conceito de `Remotes` do m-ld. Criamos um "Adapter" que mapeia as operações do m-ld para os métodos do Trystero:

1.  **Broadcast**: O motor m-ld solicita o envio de uma atualização para a rede -> Chamamos `room.broadcast()`.
2.  **Direct Messaging**: Para trocas de estado iniciais entre dois clones específicos -> Chamamos `room.send(peerId)`.
3.  **Signaling**: Aproveitamos os mesmos provedores de signaling (Firebase/Nostr/Supabase) que o Trystero já gerencia.

### Benefícios:
- **Infraestrutura Reutilizada**: Não precisamos de novos servidores de sinalização.
- **Salas Unificadas**: O tráfego Datalog do m-ld pode viajar pelo mesmo túnel WebRTC que os dados do Fireproof.
- **Eficiência**: O Trystero cuida da serialização e das conexões, deixando o m-ld focado apenas na lógica de convergência dos dados.

---

## �🚀 Proposta de Arquitetura de Integração (Hybrid Sync)

Para o projeto Agenda Residência, se avançarmos para um banco de questões, a melhor arquitetura seria **Híbrida**:

1. **Fireproof (Core)**: Mantém os dados críticos do usuário (cronograma, progresso, notas pessoais, votos em certames). Pequeno, rápido e super seguro.
2. **m-ld / Datalog (Static Sync)**: Usado apenas para o "Grande Arquivo" de questões.
   - O usuário faria "assinaturas" de temas.
   - O m-ld agiria como um cache inteligente: "Traga apenas questões de Ginecologia da banca X".
   - As respostas do usuário e o progresso voltariam para o **Fireproof** para persistência global resiliente.

## 📝 Próximos Passos para a PoC
- [ ] **Prototipar o TrysteroRemotes**: Criar a classe de adapter para ponte m-ld <-> Trystero.
- [ ] **Implementar um pequeno clone m-ld**: Usar `@m-ld/m-ld` em um Worker ou aba separada para testar a sincronia.
- [ ] **Validar a sintaxe `json-rql`**: Testar filtros complexos para certames.
- [ ] **Benchmark de memória**: Avaliar o custo de manter um Grafo de 1.000+ itens no navegador mobile via WebRTC.

---
*Nota: A integração com Datalog via m-ld resolve o problema semântico (relacionar provas, editais e matérias) que hoje é feito via "Join manual" no código JS.*

