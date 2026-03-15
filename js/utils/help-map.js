/**
 * Central de mapeamento de termos técnicos e tópicos de ajuda do Agenda Residência.
 * Utilizado por InfoBubbles (tooltips) e pelo Onboarding para fornecer educação contextual.
 */
export const HelpMap = {
    'p2p': {
        title: 'O que é P2P?',
        summary: 'P2P (Peer-to-Peer) significa que você se conecta diretamente com outros navegadores. Não há um servidor central guardando seus dados particulares.',
        link: '#/ajuda?topic=p2p'
    },
    'identidade': {
        title: 'Sua Identificação Única',
        summary: 'Seu nome é apenas visual. Como não usamos e-mail ou senha, seus dados ficam salvos no seu aparelho. Você pode sincronizá-los diretamente com outro dispositivo se precisar.',
        link: '#/ajuda?topic=identidade'
    },
    'consenso': {
        title: 'Votação e Consenso',
        summary: 'Para evitar dados falsos, mudanças nos editais públicos só são aceitas quando a maioria dos médicos conectados concordam com a alteração.',
        link: '#/ajuda?topic=consenso'
    },
    'sincronia': {
        title: 'Sincronia QR Code',
        summary: 'Você pode levar seus favoritos para outro celular apenas lendo um código, sem precisar criar contas ou e-mails.',
        link: '#/ajuda?topic=sincronia'
    }
};
