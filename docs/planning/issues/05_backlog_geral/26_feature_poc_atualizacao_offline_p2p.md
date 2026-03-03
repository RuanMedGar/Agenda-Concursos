# 26 - 💡 Feature: PoC Atualização Offline (P2P Update)

**Labels:** `enhancement`, `research`, `architecture`

## Descrição da Funcionalidade
Ser capaz de distribuir atualizações para outros PWA já instalados mesmo que não houvesse acesso ao site Netlify.

{ou mesmo distribuir a atualização para pwas já instalados através dos lares, a fim de diminuir o workload do netlify. se isso ocorresse, o netlify ficaria restrito a novos usuários. usuários antigos receberiam atualização da própria rede. um diff. resta saber os problemas de segurança que isso tem.}

O Netlify, querendo ou não, é um 'single point of failure'. Será que não seria possível criar um HTML que funcionaria como uma implementação mínima apenas para pedir de outros pares o restante do código necessário para montar a aplicação no navegador sem necessidade de conexão a um servidor central/hospedagem?

## Requisitos Técnicos
1. Pesquisar sobre carregamento dinâmico P2P de bundles Web.
2. Criar uma prova de conceito onde um "seed" HTML mínimo adquire arquivos de código da aplicação através de WebRTC para completar a instalação e execução do PWA.
