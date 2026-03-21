/**
 * @file p2p_immune_system_test.js
 * @description Script de automação para testar o Sistema Imune P2P do Agenda Residência.
 * Pode ser colado no console do navegador em diferentes abas.
 */

window.ImmuneTest = {
    /**
     * TESTE 1: Disparo de SPAM (Rate Limiting)
     * Tenta inserir 50 itens rapidamente para forçar a quarentena no par.
     */
    async runSpamTest(count = 50) {
        console.log(`🚀 Iniciando teste de SPAM: ${count} propostas...`);
        const { VotacaoService } = await import('./js/db/services/VotacaoService.js');
        const selfId = localStorage.getItem('p2p_self_id') || 'tester';

        for (let i = 1; i <= count; i++) {
            try {
                // Usamos ProgramasDAO.criar indiretamente via VotacaoService para simular tráfego P2P real
                await VotacaoService.propor(
                    'programas', 
                    'criar', 
                    { nome: `Spam Item #${i}`, tipo: 'Residência Médica' },
                    null,
                    selfId,
                    `Justificativa de teste de carga #${i}`
                );
                console.log(`[Tester] ✅ Item #${i} enviado.`);
            } catch (e) {
                console.warn(`[Tester] ⚠️ Falha controlada no item #${i}: ${e.message}`);
                // Se o próprio rate limit local do VotacaoService barrar, tudo bem.
                // O objetivo é ver se o RECEPTOR em outra aba entra em quarentena.
            }
            // Pequeno delay para não travar a própria aba, mas rápido o suficiente para estourar o MPS (10/30s)
            await new Promise(r => setTimeout(r, 100)); 
        }
    },

    /**
     * TESTE 2: Injeção de Dados Infectados (Schema Incorreto)
     * Envia um documento que não segue o padrão para testar o Filtro Zero.
     */
    async runInfectionTest() {
        console.log('🛡️ Iniciando teste de INFECÇÃO (Schema Inválido)...');
        const { NetworkService } = await import('./js/db/services/NetworkService.js');
        const { FireproofService } = await import('./js/db/services/FireproofService.js');

        // Cria um documento deliberadamente quebrado (faltando campos obrigatórios como 'esfera' ou 'sigla')
        const badDoc = {
            _id: `infect-${Date.now()}`,
            type: 'instituicoes',
            nome: 'INSTITUIÇÃO MALICIOSA SEM SIGLA',
            campo_aleatorio: 'lixo'
        };

        console.log('[Tester] 📤 Injetando root infectado via P2P...');
        // Para simular isso, precisamos que o Fireproof gere um CAR com esse dado e o NetworkService anuncie.
        // Como o FireproofService.db.put() validaria localmente, vamos tentar injetar via broadcast direto
        // simulando um peer malicioso que burlou seu próprio IntegridadeService.
        
        const root = await FireproofService.db.put(badDoc);
        const rootCID = root.id || root.toString();
        
        // Anuncia o root para que todos tentem baixar esse delta "venenoso"
        NetworkService.announceRoot(rootCID);
        
        console.log(`[Tester] 📢 Root infectado anunciado: ${rootCID}. Verifique os Toasts nas outras abas!`);
    },

    /**
     * TESTE 3: Disparo de Alerta Manual (Anticorpos)
     * Simula a detecção de um peer chato e espalha o alerta.
     */
    async runAlertTest(targetId) {
        if (!targetId) {
            console.error('Forneça o ID do peer alvo (pode ser visto no modal de rede).');
            return;
        }
        const { NetworkService } = await import('./js/db/services/NetworkService.js');
        console.log(`📢 Enviando ALERTA DE ANOMALIA contra ${targetId}...`);
        NetworkService.broadcastAnomaly(targetId, 'bad_schema', 'manual-audit-test');
    },

    /**
     * TESTE 4: Consulta de Consenso (Autocura)
     * Força uma consulta sobre um documento específico.
     */
    async runHealingQuery(docId) {
        if (!docId) {
            console.error('Forneça o ID do documento suspeito.');
            return;
        }
        const { NetworkService } = await import('./js/db/services/NetworkService.js');
        console.log(`🔍 Iniciando consulta de cura para o doc ${docId}...`);
        NetworkService.broadcastValidationQuery(docId, 'current-cid');
    }
};

console.log('🛡️ Script de Teste do Sistema Imune Carregado!');
console.log('Comandos disponíveis:');
console.log(' - ImmuneTest.runSpamTest(50)');
console.log(' - ImmuneTest.runInfectionTest()');
console.log(' - ImmuneTest.runAlertTest("peer-id")');
console.log(' - ImmuneTest.runHealingQuery("doc-id")');
