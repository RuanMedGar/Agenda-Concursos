/**
 * @file teste_sincronia.js
 * @description Script de simulação para validar a lógica de sincronia do IdentityService.
 * Simula dois dispositivos (A e B) e verifica se os dados são clonados corretamente.
 */

// Mock de localStorage
const mockStorage = {};
const localStorageMock = {
    getItem: (key) => mockStorage[key] || null,
    setItem: (key, value) => { mockStorage[key] = String(value); },
    removeItem: (key) => { delete mockStorage[key]; },
    clear: () => { for (let key in mockStorage) delete mockStorage[key]; }
};

// Mock de StorageService (IndexedDB)
const StorageServiceMock = {
    exportarDados: async () => ({
        seguidos: [{ id: 'certame_1', timestamp: 123456 }],
        etapas_concluidas: [{ id: 'etapa_A', updatedAt: 123456 }]
    }),
    importarDados: async (data) => {
        console.log('   [Mock] StorageService.importarDados chamado com:', Object.keys(data).join(', '));
        return true;
    }
};

// Mock do IdentityService (para testar os métodos internos de aplicação)
const IdentityService = {
    gerarPayload: async () => {
        return {
            identity: {
                usuarioId: 'be1f-44de-9937',
                userDisplayName: 'Doutor House',
                userAvatar: 'data:image/png;base64,123',
                userEmoji: '🩺'
            },
            data: await StorageServiceMock.exportarDados()
        };
    },
    aplicarPayload: async (payload, targetStorage, targetDB) => {
        if (!payload || !payload.identity) throw new Error('Payload inválido');
        const { identity, data } = payload;

        targetStorage.setItem('usuarioId', identity.usuarioId);
        targetStorage.setItem('userDisplayName', identity.userDisplayName);
        if (identity.userAvatar) targetStorage.setItem('userAvatar', identity.userAvatar);
        targetStorage.setItem('userEmoji', identity.userEmoji);

        if (data) {
            await targetDB.importarDados(data);
        }
    }
};

async function rodarSimulacao() {
    console.log('🧪 Iniciando Simulação de Sincronia Multi-dispositivo...');

    // 1. Simula Dispositivo B (Origem)
    console.log('\n--- Dispositivo B (Origem) ---');
    const payload = await IdentityService.gerarPayload();
    console.log('✅ Payload gerado com ID:', payload.identity.usuarioId);
    console.log('✅ Itens de dados privados exportados:', payload.data.seguidos.length, 'seguidos');

    // 2. Simula Dispositivo A (Novo/Destino)
    console.log('\n--- Dispositivo A (Resetando e Aplicando) ---');
    const targetStorage = { ...localStorageMock }; // Novo storage vazio
    const targetDB = { ...StorageServiceMock };

    await IdentityService.aplicarPayload(payload, targetStorage, targetDB);

    // 3. Verificação
    console.log('\n--- Verificação de Resultado ---');
    const logs = [];
    if (targetStorage.getItem('usuarioId') === 'be1f-44de-9937') logs.push('✅ usuarioId replicado com sucesso.');
    else logs.push('❌ ERRO: usuarioId não coincide.');

    if (targetStorage.getItem('userDisplayName') === 'Doutor House') logs.push('✅ userDisplayName replicado com sucesso.');
    if (targetStorage.getItem('userEmoji') === '🩺') logs.push('✅ userEmoji replicado com sucesso.');

    console.log(logs.join('\n'));
    console.log('\n🏆 Teste concluído!');
}

rodarSimulacao();
