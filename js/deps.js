/**
 * @file deps.js
 * @description Centralização de dependências externas via Import Map.
 * Este arquivo serve como a SSOT (Single Source of Truth) para as bibliotecas do projeto.
 */

// Core do Banco de Dados (v0.24 Modular)
import { fireproof, index } from 'fireproof';

export { fireproof, index };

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

// Dependências de IPLD / Merkle DAG (Fase Delta Sync)
export { CID } from 'multiformats/cid';
export * as DagCBOR from '@ipld/dag-cbor';
export { CarWriter } from '@ipld/car/writer';
export { CarReader } from '@ipld/car/reader';
