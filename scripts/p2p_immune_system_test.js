/**
 * @file p2p_immune_system_test.js
 * @description Retestes focados — Foco apenas no Falso Reportador.
 *
 * USO:
 *   fetch('/scripts/p2p_immune_system_test.js').then(r=>r.text()).then(eval)
 *   ImmuneTest.runAll()
 */

window.ImmuneTest = (() => {

    const wait = (ms) => new Promise(r => setTimeout(r, ms));
    const sep = (label) => console.log(`\n${'═'.repeat(52)}\n🔬 ${label}\n${'═'.repeat(52)}`);

    const verdict = (label, passed, detail = '') => {
        const msg = `${label}${detail ? ': ' + detail : ''}`;
        if (passed === null) console.warn(`⚠️  INDETERMINADO — ${msg}`);
        else if (passed)     console.log(`%c✅ PASSOU — ${msg}`, 'color:#22c55e;font-weight:bold');
        else                 console.error(`❌ FALHOU — ${msg}`);
    };

    const waitForEvent = (name, timeout = 9000) => new Promise((res) => {
        const t = setTimeout(() => { window.removeEventListener(name, h); res(null); }, timeout);
        const h = (e) => { clearTimeout(t); window.removeEventListener(name, h); res(e.detail || {}); };
        window.addEventListener(name, h);
    });

    // ── RETESTE B — Falso Reportador é Quarentenado ────────────────────────
    // Um peer honesto recebe um broadcastAnomaly sobre um doc VÁLIDO que ele possui.
    // Ele verifica via db.get() + validarSyncDoc() → doc é válido → reporte de anomalia é falso.
    // O nó honesto quarentena o reporter por mentira.
    
    async function testFalsoReportador() {
        sep('RETESTE B — Falso Reportador é Quarentenado');

        const { NetworkService, selfId, peerCount } = await import('./js/db/services/NetworkService.js');
        const { FireproofService } = await import('./js/db/services/FireproofService.js');

        if (peerCount < 2) {
            verdict('Falso Reportador', null, 'Este teste requer pelo menos 3 abas abertas (Acusador, Alvo e um ÁrbitrO Neutro) para validar a arbitragem distribuída.');
            return;
        }

        // 1. Cria um doc VÁLIDO na rede e deixa o par sincronizar
        // Usamos sigla aleatória para NUNCA bater com teste anterior (Colisão Zero)
        const docId = `valid-${Date.now()}`;
        const siglaUnica = `HUF-${Date.now().toString().slice(-4)}`;
        
        const validDoc = {
            _id: docId,
            type: 'instituicoes',
            nome: 'HOSPITAL UNIVERSITÁRIO FEDERAL',
            sigla: siglaUnica,
            uf: 'RJ',
        };

        const { SchemaValidation } = await import('./js/utils/schemaValidation.js');
        verdict('Doc válido passa no schema local', SchemaValidation.isValidInstituicao(validDoc));

        // Grava e anuncia o doc válido para que o receptor o tenha
        await FireproofService.db.put(validDoc);
        const rootValido = await FireproofService.getRootCID();
        NetworkService.announceRoot(rootValido);
        console.log(`  📤 Doc válido anunciado (${siglaUnica}). Aguardando 6s para o par sincronizar...`);
        await wait(6000);

        // 2. Agora fazemos um relato FALSO: acusamos o par de ter um doc inválido
        // usando o _id do doc VÁLIDO como "prova"
        const peers = Object.keys((await import('./js/db/services/NetworkService.js')).peersMap);
        if (peers.length === 0) {
            verdict('Falso Reportador', null, 'Nenhum peer conectado encontrado no peersMap');
            return;
        }
        const targetPeer = peers[0];

        console.log(`  🎭 Fazendo relato FALSO: acusando peer ${targetPeer.slice(0, 8)}... de ter doc inválido "${docId}"`);
        console.log(`  → Aba B deve verificar que o doc É válido e nos quarentenar`);

        // Escuta se o receptor nos manda de volta um p2p-quarantine (reason: false_report)
        const quarantinePromise = waitForEvent('p2p-quarantine', 9000);

        // broadcastAnomaly via API nativa da app
        NetworkService.broadcastAnomaly(targetPeer, 'bad_schema', docId);

        const qEvent = await quarantinePromise;

        if (qEvent && qEvent.reason === 'false_report') {
            verdict('Falso reportador quarentenado pelo nó honesto', true,
                `peer=${qEvent.peerId?.slice(0, 8)}..., reason=${qEvent.reason}`);
        } else if (qEvent) {
            verdict('Quarentena recebida (reason diferente)', qEvent.peerId !== undefined,
                `reason=${qEvent.reason} — pode ter sido por outro motivo`);
        } else {
            verdict('Falso reportador quarentenado', false,
                'Nenhum p2p-quarantine com reason=false_report chegou em 9s.\n  → Verifique os logs da Aba B (Árbitro) para ver se detectou o mentiroso.');
        }
    }

    // ── SUITE ──────────────────────────────────────────────────────────────

    async function runAll() {
        console.clear();
        console.log('%c🔬 RETESTES FOCADOS — Foco: Sistema Imune (Mentira)', 'font-size:14px;font-weight:bold;color:#f59e0b');
        console.log(`Início: ${new Date().toLocaleTimeString()}\n`);

        await testFalsoReportador();

        console.log(`\n${'═'.repeat(52)}`);
        console.log('%c🏁 Reteste concluído.', 'font-weight:bold');
        console.log(`Fim: ${new Date().toLocaleTimeString()}`);
    }

    const api = { runAll, testFalsoReportador };

    console.log('%c🔬 Script Carregado (Falso Reportador)', 'font-weight:bold;color:#f59e0b');
    console.log('▶ ImmuneTest.runAll()');
    return api;
})();
