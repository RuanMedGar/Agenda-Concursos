/**
 * @file constants.js
 * @description Centralização de constantes, configurações e limites do sistema.
 */

// ── Banco de Dados (Fireproof) ───────────────────────────────────────────
export const DB_NAME = 'agenda-residencia-v024';

// Garbage Collection (Limpeza física de dados deletados)
export const GC_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 horas
export const GC_TOMBSTONE_TTL_MS = 3 * 365 * 24 * 60 * 60 * 1000; // 3 anos

// Limite de tamanho de documento individual (Integridade)
export const DOC_PAYLOAD_LIMIT_BYTES = 50000; // 50KB

// ── Rede P2P (Trystero) ──────────────────────────────────────────────────
export const APP_ID = 'agenda-residencia';
export const ROOM_NAME = 'main-room';

// Limites e Timeouts
export const P2P_PROPOSAL_LIMIT_BYTES = 500000; // 500KB
export const P2P_ISOLATION_TIMEOUT_MS = 60000; // 60s sem pares aciona Modo Nuvem
export const P2P_ISOLATION_HEALTH_FACTOR_MS = 300; // Fator elástico por ponto de saúde da rede
export const P2P_HEARTBEAT_INTERVAL_MS = 60000; // 1 minuto
export const P2P_WAKEUP_GAP_LIMIT_MS = 300000; // 5 minutos (gap para reconexão mobile)
export const P2P_RECONNECT_LOCKOUT_MS = 60000; // 1 minuto entre tentativas manuais

// 📱 Mobile Shield
export const P2P_MAX_CONNECTIONS_MOBILE = 6;      // Tier 1
export const P2P_MAX_CONNECTIONS_DESKTOP = 12;     // Tier 2

// 📊 Saturação e Sharding (Onda 2.1)
export const P2P_DENSITY_SPLIT = 25;               // Limite para fragmentar o lobby
export const P2P_DENSITY_MERGE = 3;                // Limite para fusão
export const P2P_SUPERNODE_MIN_SPLIT = 1;          // Mínimo supernodes para shard


// 🛡️ Sistema Imune (Rate Limiting)
export const P2P_MAX_MPS = 10;                     // Máximo de mensagens/mutações por janela
export const P2P_RATE_LIMIT_WINDOW_MS = 30000;      // Janela de tempo de 30 segundos
export const P2P_QUARANTINE_DURATION_MS = 300000;   // 5 minutos de quarentena se exceder limite

// 🗳️ Consenso (Quorum)
export const P2P_QUORUM_SIZE = 3;                  // Quantidade de Supernodes para considerar dado "Safe" (Imune)

// 🗳️ Regras de Votação (VotacaoService)
export const VOTACAO_MINIMO_VOTOS = 5;             // Votos mínimos para conclusão (antes 3, agora 5)
export const VOTACAO_EXPIRACAO_SEGUNDOS = 24 * 60 * 60; // 24 horas
export const VOTACAO_QUORUM_CRIAR = 0.5;           // 50% + 1
export const VOTACAO_QUORUM_EDITAR = 1 / 3;        // 33% (Mais fácil editar)
export const VOTACAO_QUORUM_DELETAR = 2 / 3;       // 66% (Mais difícil deletar)

// 🛡️ Anti-Spam (VotacaoService Local)
export const VOTACAO_ANTI_SPAM_LIMIT = 5;          // Propostas/Votos por janela
export const VOTACAO_ANTI_SPAM_WINDOW_MS = 60000;   // 1 minuto


// ── Resiliência (Supabase) ───────────────────────────────────────────────
export const SUPABASE_URL = 'https://ylxrlzrcueqfpqhcbrgz.supabase.co';
export const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlseHJsenJjdWVxZnBxaGNicmd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0MTIzOTMsImV4cCI6MjA4Nzk4ODM5M30.2KKTHA57BeNPnKt2bO1izlpF8aIgRLy0VFNq9dmYSe4';

// Cooldown para escrita preventina (Backup na Nuvem)
export const CLOUD_WRITE_COOLDOWN_MS = 3 * 60 * 1000; // 3 minutos padrão
export const CLOUD_WRITE_COOLDOWN_MOBILE_MS = 5 * 60 * 1000; // 5 minutos mobile
export const CLOUD_WRITE_COOLDOWN_DESKTOP_MS = 2 * 60 * 1000; // 2 minutos desktop (se isolado)

// ── Domínio e Regras de Negócio ──────────────────────────────────────────
export const QUALQUER_ESPECIALIDADE_ID = 'any-specialty';
export const QUALQUER_ESPECIALIDADE_LABEL = 'Qualquer Especialidade Médica';
