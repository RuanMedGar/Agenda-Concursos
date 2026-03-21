/**
 * @file ImportInputTab.js
 * @description Componente para renderização da aba de entrada da importação em lote.
 */

export const ImportInputTab = {
    render(props) {
        const { inputMethod, uploadedFiles, rawInput } = props;

        return `
            <!-- Card de Explicação Breve -->
            <div class="card" style="margin-bottom: 2rem; background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 1px solid #bfdbfe;">
                <div class="card-body" style="padding: 1.5rem; display: flex; flex-direction: column; gap: 1.25rem;">
                    <div style="display: flex; gap: 1.25rem; align-items: flex-start;">
                        <div style="background: var(--primary); color: white; padding: 0.75rem; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; box-shadow: 0 4px 10px rgba(99, 102, 241, 0.3); flex-shrink: 0;">
                            <i class="ph-bold ph-lightning"></i>
                        </div>
                        <div>
                            <h4 style="color: #1e40af; font-family: 'Outfit', sans-serif; font-weight: 700; margin-bottom: 0.25rem;">Transforme editais em dados de forma automática</h4>
                            <p style="color: #1e40af; opacity: 0.8; font-size: 0.95rem; line-height: 1.4; margin: 0;">A Agenda utiliza Inteligência Artificial para processar editais de concursos e residências automaticamente.</p>
                        </div>
                    </div>
                    
                    <div style="background: rgba(255,255,255,0.5); padding: 0.75rem 1rem; border-radius: 10px; border: 1px solid rgba(30, 64, 175, 0.1); width: 100%;">
                        <p style="color: #1e40af; font-size: 0.85rem; font-weight: 600; margin: 0; display: flex; align-items: center; gap: 0.5rem;">
                            <i class="ph-bold ph-info"></i> Importante para o sucesso:
                        </p>
                        <p style="color: #1e40af; font-size: 0.85rem; margin: 0.25rem 0 0 0; opacity: 0.9;">
                            • Envie o <strong>edital na íntegra</strong> e anexos (cronogramas e vagas).<br>
                            • <i class="ph-bold ph-warning"></i> A IA não é perfeita: <strong>revise sempre</strong> os dados gerados antes de confirmar.<br>
                            • Não é possível editar certames já aprovados por votação usando essa ferramenta. Revise cuidadosamente antes de confirmar pois depois, cada mínima mudança deverá ser votada.
                        </p>
                    </div>
                </div>
            </div>

            <!-- Seletor de Método -->
            <div class="method-selector" style="background: #f1f5f9; padding: 5px; border-radius: 14px; display: flex; gap: 5px; margin-bottom: 2.5rem; flex-wrap: wrap;">
                <button class="tab-pill ${inputMethod === 'manual' ? 'active' : ''}" 
                        data-method="manual" 
                        style="flex: 1; min-width: 140px; padding: 12px; border: none; background: transparent; border-radius: 10px; font-weight: 600; font-size: 0.95rem; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; transition: all 0.2s; font-family: inherit;">
                    <i class="ph-bold ph-keyboard"></i> Sua IA favorita
                </button>
                <button class="tab-pill ${inputMethod === 'integrated' ? 'active' : ''}" 
                        data-method="integrated" 
                        style="flex: 1; min-width: 140px; padding: 12px; border: none; background: transparent; border-radius: 10px; font-weight: 600; font-size: 0.95rem; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; transition: all 0.2s; font-family: inherit;">
                    <i class="ph-bold ph-magic-wand"></i> Extração Nativa (Beta)
                </button>
            </div>

            <style>
                .tab-pill.active { background: white !important; color: var(--primary) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                .tab-pill:not(.active):hover { background: rgba(0,0,0,0.05); color: var(--text-main); }
                
                #dropzone:hover { border-color: var(--primary) !important; background: #f0f9ff !important; }
                .btn-remove-file:hover { color: #ef4444 !important; }
            </style>

            ${inputMethod === 'integrated' ? this.renderIntegratedMethod(uploadedFiles) : this.renderManualMethod(rawInput)}
        `;
    },

    renderIntegratedMethod(uploadedFiles) {
        const byokConfig = JSON.parse(localStorage.getItem('batch_byok_keys')) || {};
        const isConfigured = Object.values(byokConfig).some(k => k && k.length > 0);

        const fileListHTML = uploadedFiles.length > 0
            ? uploadedFiles.map((f, i) => `
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; margin-bottom: 0.75rem;">
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <i class="ph-fill ph-file-${f.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'text'}" style="color: ${f.name.toLowerCase().endsWith('.pdf') ? '#ef4444' : 'var(--primary)'}; font-size: 1.5rem;"></i>
                        <div>
                            <p style="font-size: 0.85rem; font-weight: 600; margin: 0; color: var(--text-main);">${f.name}</p>
                            <p style="font-size: 0.7rem; color: var(--text-muted); margin: 0;">${(f.size / 1024).toFixed(1)} KB</p>
                        </div>
                    </div>
                    <button class="btn-remove-file" data-index="${i}" style="background: none; border: none; color: #94a3b8; cursor: pointer; font-size: 1.1rem; transition: color 0.2s;">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
            `).join('')
            : '<p style="text-align: center; color: var(--text-muted); font-size: 0.85rem; margin: 1.5rem 0; font-style: italic;">Nenhum arquivo selecionado ainda.</p>';

        return `
            <div id="method-integrated">
                <div class="card" style="border-left: 5px solid var(--primary); margin-bottom: 1.5rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px dashed var(--border-color);">
                        <i class="ph-bold ph-key" style="color: var(--primary);"></i>
                        <h3 style="font-size: 1.1rem; font-weight: 700;">1. Configurar Chaves de API</h3>
                    </div>
                    
                    <div style="display: flex; align-items: center; gap: 1rem; background: #fdfdfd; border: 1px solid #eee; padding: 1rem; border-radius: 10px; margin-bottom: 1rem;">
                        <div style="width: 10px; height: 10px; border-radius: 50%; background: ${isConfigured ? '#10b981' : '#cbd5e1'}; ${isConfigured ? 'box-shadow: 0 0 8px #10b981;' : ''}"></div>
                        <div style="flex: 1;">
                            <span style="font-size: 0.85rem; font-weight: 600;">Status: IA ${isConfigured ? 'Pronta para Uso' : 'Offline'}</span>
                            <p style="font-size: 0.75rem; color: var(--text-muted); margin: 0;">${isConfigured ? 'Chaves detectadas localmente.' : 'As Chaves de API funcionam como uma senha para usar a IA diretamente.'}</p>
                        </div>
                        <button id="btn-config-byok" class="btn btn-outline btn-sm" style="font-size: 0.85rem;">Configurar Chaves</button>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted);">A extração acontece no seu navegador. Suas chaves ficam seguras no seu dispositivo.</p>
                </div>

                <div class="card">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px dashed var(--border-color);">
                        <i class="ph-bold ph-files" style="color: var(--primary);"></i>
                        <h3 style="font-size: 1.1rem; font-weight: 700;">2. Arquivos do Edital (PDF, Imagens, Documentos)</h3>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">Selecione um ou mais arquivos (PDF do edital, retificações, cronogramas anexos) para a IA analisar de forma combinada.</p>
                    
                    <div id="dropzone" style="border: 2px dashed var(--border-color); border-radius: 12px; padding: 3rem 2rem; text-align: center; background: #fafafa; cursor: pointer; transition: all 0.2s;">
                        <i class="ph-bold ph-cloud-arrow-up" style="font-size: 3rem; color: var(--primary-light); margin-bottom: 1rem;"></i>
                        <p style="font-weight: 700; margin: 0;">Arraste os arquivos aqui</p>
                        <p style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.25rem;">ou clique para selecionar do seu computador</p>
                        <input type="file" multiple id="batch-file-upload" class="hidden" accept=".pdf,.txt,.doc,.docx,.jpg,.png">
                    </div>

                    <div id="file-list-container" style="margin-top: 1.5rem;">
                        <h4 style="font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 0.75rem;">Arquivos Preparados</h4>
                        ${fileListHTML}
                    </div>
                    
                    <div style="display: flex; justify-content: flex-end; border-top: 1px dashed var(--border-color); padding-top: 1.5rem; margin-top: 1.5rem;">
                        <button id="btn-process-input-integrated" class="btn btn-primary" ${uploadedFiles.length === 0 ? 'disabled' : ''} style="display: flex; align-items: center; gap: 0.5rem; font-size: 1.1rem; padding: 0.75rem 2rem;">
                            <i class="ph-bold ph-magic-wand"></i> Iniciar Processamento IA
                        </button>
                    </div>
                </div>
            </div>
        `;
    },

    renderManualMethod(rawInput) {
        return `
            <div id="method-manual">
                <div class="card" style="border-left: 5px solid #10a37f; margin-bottom: 1.5rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px dashed var(--border-color);">
                        <i class="ph-bold ph-robot" style="color: #10a37f;"></i>
                        <h3 style="font-size: 1.1rem; font-weight: 700;">1. Usar sua IA de preferência</h3>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">Se você já tem acesso a um modelo avançado de inteligência artificial, pode usá-lo para gerar o código. Copie nossa instrução mestre:</p>
                    
                    <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem; display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem; flex-wrap: wrap;">
                        <div style="flex: 1; min-width: 200px; font-family: monospace; color: var(--text-muted); font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            "Atue como um extrator estrito de editais médicos. Analise o texto seguinte e gere um JSON seguindo este esquema..."
                        </div>
                        <button id="btn-copy-prompt" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.85rem; background: #10a37f; border-color: #10a37f; white-space: nowrap;">
                            <i class="ph-bold ph-copy"></i> Copiar Prompt
                        </button>
                    </div>
                </div>

                <div class="card" id="manual-drop-area" style="transition: all 0.2s; border: 1px solid var(--border-color);">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px dashed var(--border-color);">
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            <i class="ph-bold ph-code" style="color: #10a37f;"></i>
                            <h3 style="font-size: 1.1rem; font-weight: 700;">2. Colar Código ou Enviar Arquivo</h3>
                        </div>
                        <button class="btn btn-ghost btn-sm" id="btn-upload-json" style="color: #10a37f; font-weight: 600;">
                            <i class="ph-bold ph-upload"></i> Carregar .json
                        </button>
                        <input type="file" id="batch-json-file-upload" class="hidden" accept=".json">
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">Cole o código gerado ou arraste um arquivo <strong>.json</strong> para este campo.</p>
                    <textarea id="batch-raw-input" class="form-control hover-focus-ring" rows="12" placeholder='{ "instituicao": "...", "cronograma": [...] }' style="width: 100%; font-family: 'JetBrains Mono', monospace; font-size: 0.9rem; border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem; resize: vertical; margin-bottom: 1.5rem; background: #fafafa;">${rawInput}</textarea>
                    
                    <div style="display: flex; justify-content: flex-end; border-top: 1px dashed var(--border-color); padding-top: 1.5rem;">
                        <button id="btn-process-input-manual" class="btn btn-primary" style="background: #10a37f; border-color: #10a37f; display: flex; align-items: center; gap: 0.5rem; font-size: 1.1rem; padding: 0.75rem 2rem;">
                            <i class="ph-bold ph-check"></i> Validar & Avançar
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
};
