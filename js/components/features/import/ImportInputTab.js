/**
 * @file ImportInputTab.js
 * @description Componente para renderização da aba de entrada da importação em lote.
 */

export const ImportInputTab = {
    render(props) {
        const { inputMethod, uploadedFiles, rawInput } = props;

        return `
            <!-- Card de Explicação Breve -->
            <div class="card bg-primary-light" style="border-color: var(--primary-200);">
                <div class="card-body">
                    <div class="flex items-center gap-4" style="margin-bottom: 1rem; flex-wrap: wrap;">
                        <div style="font-size: 2rem; color: var(--primary);">
                            <i class="ph-bold ph-lightning"></i>
                        </div>
                        <div style="flex: 1; min-width: 200px;">
                            <h4 class="font-bold text-lg" style="margin-bottom: 0.25rem;">Transforme editais em dados de forma automática</h4>
                            <p class="text-sm text-muted" style="margin: 0;">A Agenda utiliza Inteligência Artificial para processar editais de concursos e residências automaticamente.</p>
                        </div>
                    </div>
                    
                    <div class="bg-danger-light text-danger" style="padding: 1rem; border-radius: var(--radius-md); border: 1px dashed var(--danger); font-size: 0.85rem;">
                        <p class="font-bold" style="margin-bottom: 0.5rem;">
                            <i class="ph-bold ph-info"></i> Importante para o sucesso:
                        </p>
                        <p style="margin: 0; line-height: 1.5;">
                            • Envie o <strong>edital na íntegra</strong> e anexos (cronogramas e vagas).<br>
                            • <i class="ph-bold ph-warning"></i> A IA não é perfeita: <strong>revise sempre</strong> os dados gerados antes de confirmar.<br>
                            • Não é possível editar certames já aprovados por votação usando essa ferramenta. Revise cuidadosamente antes de confirmar pois depois, cada mínima mudança deverá ser votada.
                        </p>
                    </div>
                </div>
            </div>

            <!-- Seletor de Método -->
            <div class="flex gap-2" style="margin-bottom: 2.5rem; background: var(--slate-100); padding: 0.5rem; border-radius: var(--radius-full); flex-wrap: wrap;">
                <button class="btn ${inputMethod === 'manual' ? 'btn-primary' : 'btn-ghost'}" data-method="manual" style="border-radius: var(--radius-full); flex: 1; min-width: 150px;">
                    <i class="ph-bold ph-keyboard"></i> Sua IA favorita
                </button>
                <button class="btn ${inputMethod === 'integrated' ? 'btn-primary' : 'btn-ghost'}" data-method="integrated" style="border-radius: var(--radius-full); flex: 1; min-width: 150px;">
                    <i class="ph-bold ph-magic-wand"></i> Extração Nativa (Beta)
                </button>
            </div>

            ${inputMethod === 'integrated' ? this.renderIntegratedMethod(uploadedFiles) : this.renderManualMethod(rawInput)}
        `;
    },

    renderIntegratedMethod(uploadedFiles) {
        const byokConfig = JSON.parse(localStorage.getItem('batch_byok_keys')) || {};
        const isConfigured = Object.values(byokConfig).some(k => k && k.length > 0);

        const fileListHTML = uploadedFiles.length > 0
            ? uploadedFiles.map((f, i) => `
                <div class="flex items-center justify-between p-3" style="border: 1px solid var(--border); border-radius: var(--radius-md); margin-bottom: 0.5rem; background: var(--surface);">
                    <div class="flex items-center gap-4">
                        <i class="ph-fill ph-file-${f.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'text'}" style="color: ${f.name.toLowerCase().endsWith('.pdf') ? '#ef4444' : 'var(--primary)'}; font-size: 1.5rem;"></i>
                        <div>
                            <p class="font-semibold text-sm" style="margin: 0; color: var(--text-color);">${f.name}</p>
                            <p class="text-xs text-muted" style="margin: 0;">${(f.size / 1024).toFixed(1)} KB</p>
                        </div>
                    </div>
                    <button class="btn btn-ghost btn-sm text-danger btn-remove-file" data-index="${i}">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
            `).join('')
            : '<p class="text-sm text-muted" style="text-align: center; margin: 1.5rem 0; font-style: italic;">Nenhum arquivo selecionado ainda.</p>';

        return `
            <div id="method-integrated">
                <div class="card" style="border-left: 4px solid var(--primary);">
                    <div class="card-header" style="align-items: center;">
                        <div class="flex items-center gap-2">
                            <i class="ph-bold ph-key text-primary text-xl"></i>
                            <h3 class="card-title text-lg">1. Configurar Chaves de API</h3>
                        </div>
                    </div>
                    <div class="card-body">
                        <div class="flex items-center justify-between flex-wrap gap-4" style="background: var(--slate-50); padding: 1rem; border-radius: var(--radius-md); margin-bottom: 1rem;">
                            <div class="flex items-center gap-4">
                                <div style="width: 12px; height: 12px; border-radius: 50%; background: ${isConfigured ? 'var(--success)' : 'var(--danger)'};"></div>
                                <div>
                                    <span class="font-semibold text-sm">Status: IA ${isConfigured ? 'Pronta para Uso' : 'Offline'}</span>
                                    <p class="text-xs text-muted" style="margin: 0;">${isConfigured ? 'Chaves detectadas localmente.' : 'As Chaves de API funcionam como uma senha para usar a IA diretamente.'}</p>
                                </div>
                            </div>
                            <button id="btn-config-byok" class="btn btn-outline btn-sm">Configurar Chaves</button>
                        </div>
                        <p class="text-xs text-muted">A extração acontece no seu navegador. Suas chaves ficam seguras no seu dispositivo.</p>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header" style="align-items: center;">
                        <div class="flex items-center gap-2">
                            <i class="ph-bold ph-files text-primary text-xl"></i>
                            <h3 class="card-title text-lg">2. Arquivos do Edital (PDF, Imagens, Documentos)</h3>
                        </div>
                    </div>
                    <div class="card-body">
                        <p class="text-sm text-muted" style="margin-bottom: 1.5rem;">Selecione um ou mais arquivos (PDF do edital, retificações, cronogramas anexos) para a IA analisar de forma combinada.</p>
                        
                        <div id="dropzone" style="border: 2px dashed var(--slate-300); border-radius: var(--radius-lg); padding: 3rem 1.5rem; text-align: center; background: var(--slate-50); cursor: pointer; transition: all 0.2s ease;">
                            <i class="ph-bold ph-cloud-arrow-up text-primary" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                            <p class="font-bold text-lg" style="margin: 0; color: var(--text-color);">Arraste os arquivos aqui</p>
                            <p class="text-sm text-muted" style="margin-top: 0.5rem;">ou clique para selecionar do seu computador</p>
                            <input type="file" multiple id="batch-file-upload" class="hidden" accept=".pdf,.txt,.doc,.docx,.jpg,.png">
                        </div>

                        <div id="file-list-container" style="margin-top: 2rem;">
                            <h4 class="font-bold text-xs text-muted uppercase tracking-wide" style="letter-spacing: 0.05em; margin-bottom: 1rem;">Arquivos Preparados</h4>
                            ${fileListHTML}
                        </div>
                        
                        <div class="flex justify-end mt-4 pt-4" style="border-top: 1px solid var(--border);">
                            <button id="btn-process-input-integrated" class="btn btn-primary" ${uploadedFiles.length === 0 ? 'disabled' : ''}>
                                <i class="ph-bold ph-magic-wand"></i> Iniciar Processamento IA
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    renderManualMethod(rawInput) {
        return `
            <div id="method-manual">
                <div class="card" style="border-left: 4px solid #10a37f;">
                    <div class="card-header" style="align-items: center;">
                        <div class="flex items-center gap-2">
                            <i class="ph-bold ph-robot text-xl" style="color: #10a37f;"></i>
                            <h3 class="card-title text-lg">1. Usar sua IA de preferência</h3>
                        </div>
                    </div>
                    <div class="card-body">
                        <p class="text-sm text-muted" style="margin-bottom: 1.5rem;">Se você já tem acesso a um modelo avançado de inteligência artificial, pode usá-lo para gerar o código. Copie nossa instrução mestre:</p>
                        
                        <div class="flex items-center justify-between flex-wrap gap-4" style="background: var(--slate-50); padding: 1rem; border-radius: var(--radius-md); border: 1px dashed var(--slate-300);">
                            <div class="text-sm text-muted" style="font-family: monospace; flex: 1; min-width: 200px;">
                                "Atue como um extrator estrito de editais médicos. Analise o texto seguinte e gere um JSON seguindo este esquema..."
                            </div>
                            <button id="btn-copy-prompt" class="btn btn-primary" style="background: #10a37f; border-color: #10a37f; white-space: nowrap;">
                                <i class="ph-bold ph-copy"></i> Copiar Prompt
                            </button>
                        </div>
                    </div>
                </div>

                <div class="card" id="manual-drop-area" style="transition: all 0.2s;">
                    <div class="card-header" style="align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem;">
                        <div class="flex items-center gap-2">
                            <i class="ph-bold ph-code text-xl" style="color: #10a37f;"></i>
                            <h3 class="card-title text-lg">2. Colar Código ou Enviar Arquivo</h3>
                        </div>
                        <button class="btn btn-ghost btn-sm" id="btn-upload-json" style="color: #10a37f;">
                            <i class="ph-bold ph-upload"></i> Carregar .json
                        </button>
                        <input type="file" id="batch-json-file-upload" class="hidden" accept=".json">
                    </div>
                    <div class="card-body">
                        <p class="text-sm text-muted" style="margin-bottom: 1rem;">Cole o código gerado ou arraste um arquivo <strong>.json</strong> para este campo.</p>
                        <textarea id="batch-raw-input" class="form-textarea" rows="12" placeholder='{ "instituicao": "...", "cronograma": [...] }' style="font-family: monospace; font-size: 0.85rem;">${rawInput}</textarea>
                        
                        <div class="flex justify-end mt-4 pt-4" style="border-top: 1px solid var(--border);">
                            <button id="btn-process-input-manual" class="btn btn-primary" style="background: #10a37f; border-color: #10a37f;">
                                <i class="ph-bold ph-check"></i> Validar & Avançar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
};
