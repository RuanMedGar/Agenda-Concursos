# 14 - ✨ Sistema de Educação do Usuário (Onboarding + Manual)

**Labels:** `enhancement`, `ux`, `documentation`, `onboarding`

## 🎯 Motivação
O Agenda Residência utiliza conceitos inovadores e descentralizados (P2P, Votação, Fireproof) que podem ser complexos para o usuário comum. Para garantir a adoção e a soberania dos dados, precisamos de um sistema de educação em duas camadas:
1. **Onboarding Interativo**: Um guia rápido para o primeiro acesso ("explicar sem cansar").
2. **Manual de Uso (Central de Ajuda)**: Documentação detalhada para consulta profunda e FAQ.

---

## 🚀 Camada 1: Onboarding Interativo
Um "Overlay Tutorial" para guiar o usuário nos primeiros passos.

### Requisitos Técnicos
1. **Engine de Tour**: Implementar um sistema simples (Shepherd.js, Intro.js ou customizado).
2. **Passos do Tour**:
    - **Identidade**: O nome é visual, o UUID (Chave) é seu acesso real.
    - **Estado da Rede**: Como o ícone de P2P indica a conexão com outros médicos.
    - **Colaboração**: Como sugerir alterações em editais.
3. **Persistência**: Lembrar no `localStorage` que o usuário já concluiu o tour.
4. **Reinício**: Permitir rodar o tutorial novamente via página "Sobre" ou "Ajuda".

---

## 📄 Camada 2: Manual de Uso (Central de Ajuda)
Uma página dedicada (`/ajuda` ou `/manual`) com conteúdo educativo.

### Tópicos Críticos
1. **O que é P2P?**: Explicação sobre a ausência de servidor central.
2. **Soberania e Backups**: Explicar o formato `.car` e como o usuário é o dono real do banco.
3. **Fluxo de Consenso**: Como funciona a votação e a validação comunitária.
4. **Sincronia QR Code**: Como migrar dados entre dispositivos sem criar contas.
5. **FAQ**: 
    - "Onde ficam meus dados?"
    - "E se eu limpar o cache do navegador?"
    - "Como o app sobrevive sem financiamento central?"

---

## 🎨 Design e Recursos
- **Ilustrações**: Utilizar recursos visuais educativos (Ex: [Recursos Frontend](https://github.com/yurimutti/recursos-frontend)).
- **Tooltips contextuais (Educação JIT - Just-in-Time)**:
    - **Conceito**: Implementar ícones discretos `(?)` ao lado de termos que podem gerar dúvida no momento do uso (ex: ao lado do status de rede, no campo de Root CID, etc).
    - **Comportamento**: 
        - **Hover/Toque**: Exibe um micro-card com uma definição de 1 parágrafo (via `Toast` minimalista ou `PopOver`).
        - **Click/Ação**: Botão "Saiba Mais" dentro do tooltip que redireciona o usuário para a âncora específica no Manual (ex: `/ajuda#o-que-e-p2p`).
    - **Principais Termos**: `P2P`, `Root CID`, `Consenso`, `Epistulae Oedipae` (Trystero), `IndexedDB`, `Formatos .car`.
    - **Implementação Técnica**: Criar um componente utilitário `InfoBubble(termId)` que busca a definição e o link de um mapeamento centralizado (`js/utils/help-map.js`), facilitando a manutenção do conteúdo sem espalhar strings pelo código.


## ✅ Critérios de Aceite
- [ ] Implementar a rota `/ajuda`.
- [ ] Adicionar "Central de Ajuda" na Sidebar.
- [ ] Criar o componente `UserOnboarding` que dispara no primeiro acesso.
- [ ] Garantir que o conteúdo do manual seja a "leitura complementar" após o tour.
