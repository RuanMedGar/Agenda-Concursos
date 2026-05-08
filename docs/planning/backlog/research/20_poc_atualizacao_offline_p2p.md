# 20 - 💡 Feature: PoC Atualização Offline (P2P Update)

**Labels:** `enhancement`, `research`, `architecture`

## 📝 Descrição da Funcionalidade
O objetivo é tornar a Agenda Residência resiliente a falhas de infraestrutura centralizada (Single Point of Failure), permitindo que PWAs já instalados recebam atualizações de código (JS/CSS/HTML) diretamente de outros pares (P2P) via WebRTC, sem depender exclusivamente do Netlify.

## 🛠️ Viabilidade Técnica (Como funcionaria?)
1.  **Endereçamento por Conteúdo (Hashes):** Utilizar uma estrutura de Merkle Tree ou apenas hashes SHA-256 para cada arquivo do bundle. O navegador não pede mais o "main.js", mas sim o arquivo cujo conteúdo resulta no hash `xyz`.
2.  **Assinatura Digital:** O manifesto de versão (`version.json`) seria assinado com a chave privada do desenvolvedor. O app validaria a assinatura com a chave pública embutida, garantindo que o "pacote" de atualização é oficial.
3.  **Service Worker Interceptor:** O Service Worker agiria como um proxy, buscando arquivos no cache local, depois no P2P e, por fim, no servidor central.

## ✅ Vantagens (Por que implementar?)
- **Resiliência Total:** O app sobrevive mesmo se o servidor de hospedagem for retirado do ar ou sofrer censura.
- **Economia de Banda:** Diminui o workload do Netlify, economizando custos de infraestrutura à medida que a rede cresce.
- **Velocidade:** Em redes locais (LAN), o download P2P pode ser muito mais rápido que buscar em servidores internacionais.

## ❌ Riscos e Desafios (Onde falha?)
- **Problema do Bootstrap:** Um novo usuário ainda precisa de um servidor central para baixar o "HTML semente" e instalar o Service Worker inicial.
- **Disponibilidade (Seeds):** Se nenhum peer com a versão nova estiver online, a atualização não propaga.
- **Complexidade de Segurança:** Proteger contra o envio de "lixo" (dados falsos) que, embora não corrompam o app (devido ao hash), podem consumir CPU e bateria tentando validar lixo.
- **Políticas de Navegador:** CSP (Content Security Policy) rígidas podem dificultar a execução de scripts carregados dinamicamente via WebRTC.

## 🎯 Proposta de Evolução: P2P Caching Híbrido
Em vez de substituir o Netlify, implementar um sistema híbrido:
1. O app tenta o servidor central primeiro.
2. Se o servidor falhar ou estiver lento, ele consulta a rede P2P.
3. Se um peer possuir um arquivo com o hash assinado correto, o Service Worker o instala.

## 📋 Passos para PoC
- [ ] Pesquisar sobre carregamento dinâmico P2P de bundles Web.
- [ ] Criar um gerador de manifesto de hashes assinado via WebCrypto API.
- [ ] Implementar interceptação de requisições no Service Worker para buscar blocos em canais Trystero.
