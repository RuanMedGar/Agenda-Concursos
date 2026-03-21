/**
 * @file p2p_immune_system_test.js
 * @description Retestes focados — usando apenas APIs nativas do Fireproof e Trystero.
 * Sem chamar handlers internos de serviços diretamente.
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

    // ── RETESTE A — Filtro Zero via fluxo nativo ───────────────────────────
    // Usa db.put() + announceRoot() exatamente como qualquer peer faz em produção.
    // O receptor roda importFromCAR → db.get(change.key) → validarSyncDoc → rejeita.
    // Evidência em Aba A: ausência de QuorumACK para o root infectado.
    // Evidência em Aba B: "[Ignifugus] 🛡️ SYNC REJEITADO"

    async function testFiltroZero() {
        sep('RETESTE A — Filtro Zero (fluxo 100% nativo)');

        const { NetworkService, selfId, peerCount } = await import('./js/db/services/NetworkService.js');
        const { FireproofService } = await import('./js/db/services/FireproofService.js');

        if (peerCount === 0) {
            verdict('Filtro Zero', null, 'Sem peers — abra outra aba com o app e o script carregados');
            return;
        }

        const docId = `infect-native-${Date.now()}`;
        const badDoc = {
            _id: docId,
            type: 'instituicoes',
            nome: 'INSTITUIÇÃO INFECTADA — FILTRO ZERO',
            // propositalmente sem: sigla, uf → isValidInstituicao() = false
        };

        // Confirma que o schema local rejeita o doc
        const { SchemaValidation } = await import('./js/utils/schemaValidation.js');
        verdict('Schema rejeita o doc localmente', !SchemaValidation.isValidInstituicao(badDoc));

        // Grava o root infectado via Fireproof nativo e anuncia via Trystero nativo
        await FireproofService.db.put(badDoc);
        const rootInfectado = await FireproofService.getRootCID();
        console.log(`  🔑 Root infectado: ${rootInfectado?.slice(0, 28)}...`);

        // Monitora: se chegar QuorumACK para este root = peer ACEITOU = Filtro Zero falhou
        let ackRecebido = false;
        const ackListener = (e) => { if (e.detail?.root === rootInfectado) ackRecebido = true; };
        window.addEventListener('p2p-quorum-reached', ackListener);

        // Anuncia via Trystero (API nativa da app)
        NetworkService.announceRoot(rootInfectado);
        console.log('  ⏳ Aguardando 9s — receptor roda importFromCAR com db.get() fix...');
        console.log(`  → Aba B deve mostrar: "[Ignifugus] 🛡️ SYNC REJEITADO: ..."`);

        await wait(9000);
        window.removeEventListener('p2p-quorum-reached', ackListener);

        verdict(
            'Filtro Zero: receptor não enviou QuorumACK para root infectado',
            !ackRecebido,
            ackRecebido
                ? 'QuorumACK chegou → peer ACEITOU o doc infectado → Filtro Zero ainda falhou'
                : 'Sem QuorumACK → rejeição ocorreu. Confirme "[SYNC REJEITADO]" nos logs da Aba B'
        );
    }

    // ── RETESTE B — Falso Reportador é Quarentenado ────────────────────────
    // Um peer honesto recebe um broadcastAnomaly sobre um doc VÁLIDO que ele possui.
    // Ele verifica via db.get() + validarSyncDoc() → doc é válido → reporter está mentindo.
    // O nó honesto quarentena o reporter e faz counter-broadcast.
    // Evidência em Aba A (que fez o falso relato): recebe p2p-quarantine com reason='false_report'

    async function testFalsoReportador() {
        sep('RETESTE B — Falso Reportador é Quarentenado');

        const { NetworkService, selfId, peerCount } = await import('./js/db/services/NetworkService.js');
        const { FireproofService } = await import('./js/db/services/FireproofService.js');

        if (peerCount === 0) {
            verdict('Falso Reportador', null, 'Sem peers — precisa de outra aba');
            return;
        }

        // 1. Cria um doc VÁLIDO na rede e deixa o par sincronizar
        const docId = `doc-valido-${Date.now()}`;
        const validDoc = {
            _id: docId,
            type: 'instituicoes',
            nome: 'HOSPITAL UNIVERSITÁRIO FEDERAL',
            sigla: 'HUF',
            uf: 'RJ',
        };

        const { SchemaValidation } = await import('./js/utils/schemaValidation.js');
        verdict('Doc válido passa no schema local', SchemaValidation.isValidInstituicao(validDoc));

        // Grava e anuncia o doc válido para que o receptor o tenha
        await FireproofService.db.put(validDoc);
        const rootValido = await FireproofService.getRootCID();
        NetworkService.announceRoot(rootValido);
        console.log('  📤 Doc válido anunciado. Aguardando 4s para o par sincronizar...');
        await wait(4000);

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
                'Nenhum p2p-quarantine com reason=false_report chegou em 9s.\n  → Verifique se Aba B mostra: "[NetworkService] ⚠️ Alerta FALSO de ..."');
        }
    }

    // ── SUITE ──────────────────────────────────────────────────────────────

    async function runAll() {
        console.clear();
        console.log('%c🔬 RETESTES FOCADOS — APIs Nativas Trystero + Fireproof', 'font-size:14px;font-weight:bold;color:#f59e0b');
        console.log(`Início: ${new Date().toLocaleTimeString()}\n`);

        await testFiltroZero();
        await wait(2000);
        await testFalsoReportador();

        console.log(`\n${'═'.repeat(52)}`);
        console.log('%c🏁 Retestes concluídos.', 'font-weight:bold');
        console.log(`Fim: ${new Date().toLocaleTimeString()}`);
    }

    const api = { runAll, testFiltroZero, testFalsoReportador };

    console.log('%c🔬 Retestes Focados (APIs Nativas)', 'font-weight:bold;color:#f59e0b');
    console.log('▶ ImmuneTest.runAll()');
    return api;
})();
