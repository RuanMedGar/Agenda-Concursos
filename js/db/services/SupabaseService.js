/**
 * @file SupabaseService.js
 * @description Camada de persistência híbrida e signaling fallback via Supabase.
 * Focado em economia de recursos e resiliência máxima.
 */

import { createClient } from '../../deps.js';

export const SUPABASE_CONFIG = {
    url: 'https://ylxrlzrcueqfpqhcbrgz.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlseHJsenJjdWVxZnBxaGNicmd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI0MTIzOTMsImV4cCI6MjA4Nzk4ODM5M30.2KKTHA57BeNPnKt2bO1izlpF8aIgRLy0VFNq9dmYSe4'
};

export const SupabaseService = {
    client: null,
    initialized: false,
    lastWrite: 0,
    WRITE_COOLDOWN: 2 * 60 * 1000, // 2 minutos entre backups

    /**
     * Inicializa o cliente Supabase apenas quando necessário.
     */
    async init() {
        if (!SUPABASE_CONFIG.url || !SUPABASE_CONFIG.key) return false;
        if (this.initialized) return true;

        try {
            this.client = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.key);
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
    /** @type {number|null} ID do timer para o salvamento agendado (debounce post-cooldown) */
    _scheduledTimer: null,

    async saveSnapshot(rootCID, carBlob = null, customCooldown = null) {
        if (!await this.init()) return;

        const now = Date.now();
        const cooldown = customCooldown !== null ? customCooldown : this.WRITE_COOLDOWN;

        // Se estivermos dentro da janela de cooldown, agendamos um salvamento "limpo" para o futuro
        if (now - this.lastWrite < cooldown) {
            if (this._scheduledTimer) return; // Já existe um agendamento para o futuro

            const remaining = cooldown - (now - this.lastWrite);
            console.log(`[Supabase] ⏳ Cooldown ativo. Salvamento agendado para daqui a ${Math.ceil(remaining / 1000)}s.`);

            this._scheduledTimer = setTimeout(() => {
                this._scheduledTimer = null;
                this.saveSnapshot(rootCID, carBlob, 0); // Força o salvamento agora que o tempo passou
            }, remaining + 100); // +100ms de margem de segurança

            return;
        }

        // Se houver um timer agendado e entramos aqui (por tempo ou força), limpamos o timer
        if (this._scheduledTimer) {
            clearTimeout(this._scheduledTimer);
            this._scheduledTimer = null;
        }

        // Deduplicação: não salva se o CID é idêntico ao último
        if (this.lastCID === rootCID) {
            console.log('[Supabase] ⏭️ CID idêntico ao último, pulando...');
            return;
        }

        // Verificação extra via banco (primeira vez ou se lastCID não foi preenchido)
        if (!this.lastCID) {
            const data = await this.getLatestRoot();
            this.lastCID = data?.cid || null;
            if (this.lastCID === rootCID) {
                console.log('[Supabase] ⏭️ CID já é o mais recente no banco, pulando...');
                return;
            }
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
            this.lastCID = rootCID;

            // 2. Faz o Upload do Arquivo (Storage) se fornecido
            if (carBlob) {
                const fileName = `${rootCID}.car`;
                console.log(`[Supabase] 📦 Subindo blob CAR (${carBlob.size} bytes)...`);
                const { error: storageError } = await this.client
                    .storage
                    .from('snapshots')
                    .upload(fileName, carBlob, {
                        contentType: 'application/car',
                        cacheControl: '3600',
                        upsert: true
                    });

                if (storageError) {
                    console.warn('[Supabase Storage] ❌ Falha no upload:', storageError.message);
                } else {
                    console.log(`[Supabase Storage] ✅ Arquivo persistido: ${fileName}`);
                }
            }

            this.lastWrite = now;
            console.log(`[Supabase] ⚓ Backup global atualizado: ${rootCID}`);
        } catch (e) {
            console.warn('[Supabase] Falha ao salvar backup completo:', e.message);
        }
    },

    /**
     * Solicita uma URL assinada para o S3 via Edge Function.
     * @param {string} path 
     * @param {'GET'|'PUT'} method 
     */
    async signS3Request(path, method = 'GET') {
        if (!await this.init()) throw new Error('Supabase not initialized');

        const { data, error } = await this.client.functions.invoke('fireproof-s3-sign', {
            body: { path, method }
        });

        if (error) throw error;
        if (!data) throw new Error('No signature received');

        // Retorna o objeto esperado pelo fireproof (signedUrl ou o objeto de upload)
        return data;
    },

    /**
     * Busca o Root CID mais recente da comunidade.
     */
    async getLatestRoot() {
        if (!await this.init()) return null;

        try {
            const { data, error } = await this.client
                .from('snapshots')
                .select('cid, created_at')
                .order('created_at', { ascending: false })
                .limit(1);

            if (error) throw error;
            return data?.[0] || null; // Retorna { cid, created_at }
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
