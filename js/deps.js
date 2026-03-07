/**
 * @file deps.js
 * @description Centralização de dependências externas via Import Map.
 * Este arquivo serve como a SSOT (Single Source of Truth) para as bibliotecas do projeto.
 */

// Core do Banco de Dados e Conectores
import { fireproof, index, connect } from 'fireproof';
export { fireproof, index, connect };

// Camadas de Rede P2P (Trystero)
import * as trysteroBase from 'trystero';
import * as trysteroTorrent from 'trystero/torrent';
import * as trysteroSupabase from 'trystero/supabase';

export const Trystero = {
    ...trysteroBase,
    torrent: trysteroTorrent,
    supabase: trysteroSupabase
};

// Utilitários de QR Code
import QRCode from 'qrcode';
export { QRCode };

// Backend as a Service (Supabase)
import { createClient } from 'supabase';
export { createClient };
