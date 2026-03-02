/**
 * @file SupabaseService.js
 * @description Camada de persistência híbrida e signaling fallback via Supabase.
 * Focado em economia de recursos e resiliência máxima.
 */

// NOTA: Estas credenciais devem ser preenchidas para ativar o modo híbrido.
const SUPABASE_URL = 'https://ylxrlzrcueqfpqhcbrgz.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlseHJsenJjdWVxZnBxaGNicmd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0MTIzOTMsImV4cCI6MjA4Nzk4ODM5M30.2KKTHA57BeNPnKt2bO1izlpF8aIgRLy0VFNq9dmYSe4';

export const SupabaseService = {
    client: null,
    supabaseUrl: SUPABASE_URL,
    supabaseKey: SUPABASE_KEY,
    initialized: false,
    lastWrite: 0,
    WRITE_COOLDOWN: 2 * 60 * 1000, // 2 minutos entre backups (mais seguro e ainda econômico)

    /**
     * Inicializa o cliente Supabase apenas quando necessário.
     */
    async init() {
        if (!SUPABASE_URL || !SUPABASE_KEY) return false;
        if (this.initialized) return true;

        try {
            const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
            this.client = createClient(SUPABASE_URL, SUPABASE_KEY);
            this.initialized = true;
            console.log('[Supabase] ✅ Camada de resiliência inicializada.');
            return true;
        } catch (e) {
            console.error('[Supabase] ❌ Erro ao inicializar:', e);
            return false;
        }
    },

    /**
     * Salva o Root CID no Supabase como um "Beacon" de estado global
     * E faz o upload do arquivo consolidado (.car) para o Storage.
     */
    async saveSnapshot(rootCID, carBlob = null) {
        if (!await this.init()) return;

        const now = Date.now();
        if (now - this.lastWrite < this.WRITE_COOLDOWN) {
            return;
        }

        try {
            // 1. Atualiza o Índice (Tabela)
            const { error: dbError } = await this.client
                .from('snapshots')
                .insert([{
                    cid: rootCID,
                    created_at: new Date().toISOString()
                }]);

            if (dbError) throw dbError;

            // 2. Faz o Upload do Arquivo (Storage) se fornecido
            if (carBlob) {
                const fileName = `${rootCID}.car`;
                const { error: storageError } = await this.client
                    .storage
                    .from('snapshots')
                    .upload(fileName, carBlob, {
                        cacheControl: '3600',
                        upsert: true
                    });

                if (storageError) {
                    console.warn('[Supabase Storage] Nota:', storageError.message);
                } else {
                    console.log(`[Supabase Storage] 📦 Arquivo persistido: ${fileName}`);
                }
            }

            this.lastWrite = now;
            console.log(`[Supabase] ⚓ Backup global atualizado: ${rootCID}`);
        } catch (e) {
            console.warn('[Supabase] Falha ao salvar backup completo:', e.message);
        }
    },

    /**
     * Busca o Root CID mais recente da comunidade.
     */
    async getLatestRoot() {
        if (!await this.init()) return null;

        try {
            const { data, error } = await this.client
                .from('snapshots')
                .select('cid')
                .order('created_at', { ascending: false })
                .limit(1)
                .single();

            if (error && error.code !== 'PGRST116') throw error;
            return data?.cid || null;
        } catch (e) {
            console.error('[Supabase] Erro ao buscar root recente:', e.message);
            return null;
        }
    },

    /**
     * Baixa o arquivo .car do Storage para um Root CID específico.
     * @async
     * @param {string} rootCID 
     * @returns {Promise<Blob|null>}
     */
    async downloadSnapshot(rootCID) {
        if (!await this.init()) return null;

        try {
            const fileName = `${rootCID}.car`;
            const { data, error } = await this.client
                .storage
                .from('snapshots')
                .download(fileName);

            if (error) throw error;
            return data;
        } catch (e) {
            console.warn(`[Supabase Storage] Falha ao baixar snapshot ${rootCID}:`, e.message);
            return null;
        }
    }
};
