/**
 * @file qrUtils.js
 * @description Utilitário centralizado para geração de QR Codes no sistema.
 * Substitui o uso direto da biblioteca QRCode, padronizando estilos e API.
 */

import { QRCode } from '../deps.js';

export const QRUtils = {
    /**
     * Estilos padrão para QR Codes da aplicação.
     */
    DEFAULT_OPTIONS: {
        width: 180,
        margin: 2,
        color: {
            dark: "#2258a9", // Cor primária (Azure Professional)
            light: "#ffffff"
        },
        errorCorrectionLevel: 'M'
    },

    /**
     * Gera um QR Code e injeta em um canvas.
     * @param {HTMLCanvasElement} canvas 
     * @param {string} text 
     * @param {Object} options Sobrescrita de estilos
     * @returns {Promise<void>}
     */
    async toCanvas(canvas, text, options = {}) {
        try {
            const finalOptions = { ...this.DEFAULT_OPTIONS, ...options };
            await QRCode.toCanvas(canvas, text, finalOptions);
        } catch (err) {
            console.error('[QRUtils] Erro ao gerar para canvas:', err);
            throw err;
        }
    },

    /**
     * Gera um QR Code e retorna como DataURL (Base64).
     * @param {string} text 
     * @param {Object} options 
     * @returns {Promise<string>}
     */
    async toDataURL(text, options = {}) {
        try {
            const finalOptions = { ...this.DEFAULT_OPTIONS, ...options };
            return await QRCode.toDataURL(text, finalOptions);
        } catch (err) {
            console.error('[QRUtils] Erro ao gerar DataURL:', err);
            throw err;
        }
    }
};
