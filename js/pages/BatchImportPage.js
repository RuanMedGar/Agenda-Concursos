import { InstituicoesDAO } from '../db/daos/InstituicoesDAO.js';
import { ProgramasDAO } from '../db/daos/ProgramasDAO.js';
import { PerfisDAO } from '../db/daos/PerfisDAO.js';
import { similaridade, normalizarString, soundex } from '../utils/stringUtils.js';
import { FileService } from '../db/services/FileService.js';
import { AIProcessorService } from '../db/services/AIProcessorService.js';
import { VotacaoService } from '../db/services/VotacaoService.js';
import { SchemaValidatorService } from '../db/services/SchemaValidatorService.js';
import { Toast } from '../components/Toast.js';
import { SearchableSelect } from '../components/SearchableSelect.js';
import { QUALQUER_ESPECIALIDADE_ID, QUALQUER_ESPECIALIDADE_LABEL } from '../utils/constants.js';

export class BatchImportPage {
    constructor() {
        this.id = 'batch-import-page';
        this.title = 'Importação em Lote';
        this.icon = 'ph-upload-simple';

        // Estado local da página
        this.activeTab = 'input'; // 'input', 'draft' ou 'validation'
        this.inputMethod = 'manual'; // 'manual' (Padrão para leigos) ou 'integrated' (Avançado)
        this.rawInput = '';
        this.uploadedFiles = []; // Lista de arquivos selecionados [{name, size, type, file}]
        this.parsedData = null;
        this.validationErrors = []; // Erros e sugestões detectados
        this.allProgramas = []; // Catálogo de referência para o SearchableSelect
    }

    mount(container, params = {}) {
        this.container = container;
        let contentHTML = '';

        if (this.isProcessing) {
            contentHTML = this.renderProcessingOverlay();
        } else if (this.activeTab === 'input') {
            contentHTML = this.renderInputTab();
        } else if (this.activeTab === 'draft') {
            contentHTML = this.renderDraftTab();
        } else if (this.activeTab === 'validation') {
            contentHTML = this.renderValidationTab();
        }

        container.innerHTML = `
            <div class="page-header" style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
                <h1 class="page-title"><i class="ph ${this.icon}"></i> ${this.title}</h1>
            </div>

            <div class="tabs" style="margin-bottom: 1.5rem; display: flex; gap: 0.5rem;">
                <button class="tab ${this.activeTab === 'input' ? 'active' : ''}" data-tab="input" style="flex: 1;">1. Entrada</button>
                <button class="tab ${this.activeTab === 'draft' ? 'active' : ''}" data-tab="draft" ${!this.parsedData ? 'disabled' : ''} style="flex: 1;">2. Rascunho</button>
                <button class="tab ${this.activeTab === 'validation' ? 'active' : ''}" data-tab="validation" ${!this.parsedData ? 'disabled' : ''} style="flex: 1;">3. Validação</button>
            </div>

            <div class="batch-content">
                ${contentHTML}
            </div>
        `;

        this.bindEvents(container);
    }

    renderInputTab() {
        return `
            <!-- Card de Explicação Breve -->
            <div class="card" style="margin-bottom: 2rem; background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%); border: 1px solid #bfdbfe;">
                <div class="card-body" style="padding: 1.5rem; display: flex; gap: 1.25rem; align-items: flex-start;">
                    <div style="background: var(--primary); color: white; padding: 0.75rem; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; box-shadow: 0 4px 10px rgba(99, 102, 241, 0.3);">
                        <i class="ph-bold ph-lightning"></i>
                    </div>
                    <div>
                        <h4 style="color: #1e40af; font-family: 'Outfit', sans-serif; font-weight: 700; margin-bottom: 0.25rem;">Transforme editais em dados de forma automática</h4>
                        <p style="color: #1e40af; opacity: 0.8; font-size: 0.95rem; line-height: 1.4; margin-bottom: 0.75rem;">A Agenda utiliza Inteligência Artificial para processar editais de concursos e residências automaticamente.</p>
                        
                        <div style="background: rgba(255,255,255,0.5); padding: 0.75rem 1rem; border-radius: 10px; border: 1px solid rgba(30, 64, 175, 0.1);">
                            <p style="color: #1e40af; font-size: 0.85rem; font-weight: 600; margin: 0; display: flex; align-items: center; gap: 0.5rem;">
                                <i class="ph-bold ph-info"></i> Importante para o sucesso:
                            </p>
                            <p style="color: #1e40af; font-size: 0.85rem; margin: 0.25rem 0 0 0; opacity: 0.9;">
                                • Envie o <strong>edital na íntegra</strong> e anexos (cronogramas e vagas).<br>
                                • <i class="ph-bold ph-warning"></i> A IA não é perfeita: <strong>revise sempre</strong> os dados gerados antes de confirmar.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Seletor de Método -->
            <div class="method-selector" style="background: #f1f5f9; padding: 5px; border-radius: 14px; display: flex; gap: 5px; margin-bottom: 2.5rem;">
                <button class="tab-pill ${this.inputMethod === 'manual' ? 'active' : ''}" 
                        data-method="manual" 
                        style="flex: 1; padding: 12px; border: none; background: transparent; border-radius: 10px; font-weight: 600; font-size: 0.95rem; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; transition: all 0.2s; font-family: inherit;">
                    <i class="ph-bold ph-keyboard"></i> Sua IA favorita
                </button>
                <button class="tab-pill ${this.inputMethod === 'integrated' ? 'active' : ''}" 
                        data-method="integrated" 
                        style="flex: 1; padding: 12px; border: none; background: transparent; border-radius: 10px; font-weight: 600; font-size: 0.95rem; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.5rem; transition: all 0.2s; font-family: inherit;">
                    <i class="ph-bold ph-magic-wand"></i> Extração Nativa (Beta)
                </button>
            </div>

            <style>
                .tab-pill.active { background: white !important; color: var(--primary) !important; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
                .tab-pill:not(.active):hover { background: rgba(0,0,0,0.05); color: var(--text-main); }
                
                #dropzone:hover { border-color: var(--primary) !important; background: #f0f9ff !important; }
                .btn-remove-file:hover { color: #ef4444 !important; }
            </style>

            ${this.inputMethod === 'integrated' ? this.renderIntegratedMethod() : this.renderManualMethod()}
        `;
    }

    renderIntegratedMethod() {
        const byokConfig = JSON.parse(localStorage.getItem('batch_byok_keys')) || {};
        const isConfigured = Object.values(byokConfig).some(k => k && k.length > 0);

        const fileListHTML = this.uploadedFiles.length > 0
            ? this.uploadedFiles.map((f, i) => `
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
                        <button id="btn-process-input-integrated" class="btn btn-primary" ${this.uploadedFiles.length === 0 ? 'disabled' : ''} style="display: flex; align-items: center; gap: 0.5rem; font-size: 1.1rem; padding: 0.75rem 2rem;">
                            <i class="ph-bold ph-magic-wand"></i> Iniciar Processamento IA
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderManualMethod() {
        return `
            <div id="method-manual">
                <div class="card" style="border-left: 5px solid #10a37f; margin-bottom: 1.5rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px dashed var(--border-color);">
                        <i class="ph-bold ph-robot" style="color: #10a37f;"></i>
                        <h3 style="font-size: 1.1rem; font-weight: 700;">1. Usar sua IA de preferência</h3>
                    </div>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">Se você já tem acesso a um modelo avançado de inteligência artificial, pode usá-lo para gerar o código. Copie nossa instrução mestre:</p>
                    
                    <div style="background: #f8fafc; border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem; display: flex; align-items: center; gap: 1rem; margin-bottom: 0.5rem;">
                        <div style="flex: 1; font-family: monospace; color: var(--text-muted); font-size: 0.85rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            "Atue como um extrator estrito de editais médicos. Analise o texto seguinte e gere um JSON seguindo este esquema..."
                        </div>
                        <button id="btn-copy-prompt" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.85rem; background: #10a37f; border-color: #10a37f;">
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
                    <textarea id="batch-raw-input" class="form-control hover-focus-ring" rows="12" placeholder='{ "instituicao": "...", "cronograma": [...] }' style="width: 100%; font-family: 'JetBrains Mono', monospace; font-size: 0.9rem; border: 1px solid var(--border-color); border-radius: 12px; padding: 1rem; resize: vertical; margin-bottom: 1.5rem; background: #fafafa;">${this.rawInput}</textarea>
                    
                    <div style="display: flex; justify-content: flex-end; border-top: 1px dashed var(--border-color); padding-top: 1.5rem;">
                        <button id="btn-process-input-manual" class="btn btn-primary" style="background: #10a37f; border-color: #10a37f; display: flex; align-items: center; gap: 0.5rem; font-size: 1.1rem; padding: 0.75rem 2rem;">
                            <i class="ph-bold ph-check"></i> Validar & Avançar
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    renderDraftTab() {
        if (!this.parsedData) return '<div class="empty-state">Nenhum dado processado.</div>';

        const data = this.parsedData;

        return `
            <div class="draft-container" style="display: flex; flex-direction: column; gap: 1.5rem;">
                <div class="card bg-surface" style="border-left: 4px solid var(--warning, #f59e0b);">
                    <div class="card-body">
                        <h3 style="margin-bottom: 0.25rem;"><i class="ph ph-magic-wand"></i> Revisão de Extração da IA</h3>
                        <p class="text-sm text-muted">Revise os dados antes de propor o cadastro em lote na rede. Os botões para avançar estão ao final da página.</p>
                    </div>
                </div>

                <div class="card">
                    <div class="card-body">
                        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                            <h3>1. Instituição Promotora</h3>
                            <span class="badge bg-warning" style="font-size: 0.75rem;">Ação Necessária</span>
                        </div>
                        ${this.renderDraftInstituicao(data.instituicao)}
                    </div>
                </div>

                <div class="card">
                    <div class="card-body">
                        <h3 style="margin-bottom: 1rem;">2. Programas (${data.programas?.length || 0})</h3>
                        ${this.renderDraftProgramas(data.programas)}
                    </div>
                </div>

                <div class="card">
                    <div class="card-body">
                        <h3 style="margin-bottom: 1rem;">3. Vagas (${data.vagas?.length || 0})</h3>
                        ${this.renderDraftVagas(data.vagas)}
                    </div>
                </div>

                <div class="card">
                    <div class="card-body">
                        <h3 style="margin-bottom: 1rem;">4. Cronograma (${data.cronograma?.length || 0})</h3>
                        ${this.renderDraftCronograma(data.cronograma)}
                    </div>
                </div>

                <div class="card" style="margin-top: 1rem; border-top: 2px solid var(--primary);">
                    <div class="card-body" style="display: flex; justify-content: space-between; align-items: center; gap: 1rem;">
                        <button id="btn-back-input" class="btn btn-outline" style="display: flex; align-items: center; gap: 0.5rem;">
                            <i class="ph ph-arrow-left"></i> Voltar para Edição RAW
                        </button>
                        ${(() => {
                const instOk = this.parsedData.instituicao?.id || this.parsedData.instituicao?.bancoId || this.parsedData.instituicao?.isNovo;
                const progsOk = (!this.parsedData.programas || this.parsedData.programas.length === 0) || this.parsedData.programas.every(p => p.matchedId || p.id);
                const isV = instOk && progsOk;
                const tooltipMsg = !instOk ? "A Instituição precisa ser vinculada ou criada." : (!progsOk ? "Todos os programas precisam ser vinculados aos registros existentes." : "");

                return `
                            <div class="alert alert-info" style="margin-bottom: 0; font-size: 0.8rem; background: var(--surface); border: 1px solid var(--border);">
                                <i class="ph ph-info"></i> Certifique-se de que todos os dados acima estão corretos.
                            </div>
                            <div title="${tooltipMsg}" style="cursor: ${!isV ? 'not-allowed' : 'pointer'}">
                                <button id="btn-go-validation" class="btn ${isV ? 'btn-primary' : 'btn-outline'}" 
                                        style="display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 2rem; pointer-events: ${!isV ? 'none' : 'auto'}; opacity: ${!isV ? '0.5' : '1'};">
                                    Continuar para Validação <i class="ph ph-arrow-right"></i>
                                </button>
                            </div>
                            `;
            })()}
                    </div>
                </div>
            </div>
    `;
    }

    renderDraftInstituicao(inst) {
        if (!inst) return '<p class="text-danger">Instituição não encontrada.</p>';

        const isOk = inst.id || inst.matchedId || inst.isNovo;
        let suggestionsHTML = '';
        if (inst.suggestions && inst.suggestions.length > 0) {
            suggestionsHTML = `
                <div class="mb-2" style="font-size: 0.75rem; color: var(--text-muted); background: #fffbeb; padding: 0.5rem; border-radius: 8px; border: 1px solid #fef3c7;">
                    <i class="ph ph-sparkle" style="color: #d97706;"></i> <strong>Dúvida na IA:</strong> Pode ser qualquer uma destas: 
                    ${inst.suggestions.map(s => `<span class="badge bg-white text-muted" style="border:1px solid #ddd; margin-left: 4px;">${s.nome} (${s.sigla})</span>`).join('')}
                </div>
            `;
        }

        const alerta = isOk ? `
                <div class="alert alert-success" style="margin-bottom: 0; background: rgba(16, 185, 129, 0.05); border: 1px dashed var(--success); padding: 0.75rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <i class="ph-bold ph-check-circle" style="color: var(--success); font-size: 1.1rem;"></i> 
                        <div style="flex: 1;">
                            <strong style="color: var(--success); font-size: 0.85rem;">Instituição Vinculada</strong>
                            <p class="text-xs mb-0" style="color: var(--text-muted); margin-top: 2px;">${inst.isNovo ? 'Esta instituição será cadastrada como nova na rede.' : 'Corresponde a um registro oficial no seu banco de dados.'}</p>
                        </div>
                        <button class="btn btn-ghost btn-sm text-primary" id="btn-rebind-inst" style="font-size: 0.7rem;">Mudar</button>
                    </div>
                </div>
            ` : `
                <div class="alert alert-warning" style="margin-bottom: 0; background: rgba(245, 158, 11, 0.05); border: 1px dashed var(--warning); padding: 1rem;">
                    <i class="ph ph-warning" style="font-size: 1.2rem; margin-bottom: 0.5rem; display: block;"></i> 
                    <strong style="display: block; margin-bottom: 0.25rem;">Vínculo Obrigatório</strong>
                    <p class="text-xs mb-3" style="color: var(--text-muted);">Não conseguimos ter certeza qual é a instituição no catálogo. Selecione abaixo ou marque como nova.</p>
                    
                    ${suggestionsHTML}

                    <div id="searchable-inst-container" class="mb-3"></div>

                    <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(0,0,0,0.05); padding-top: 0.75rem;">
                        <span class="text-xs text-muted">Não encontrou?</span>
                        <button class="btn btn-primary btn-sm" id="btn-create-inst" style="font-size: 0.75rem;">Criar Nova Instituição</button>
                    </div>
                </div>
            `;

        return `
            <div style="background: var(--background); padding: 1.25rem; border-radius: 16px; border: 1px solid var(--border-color); box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                <div style="display: grid; grid-template-columns: 1fr 120px; gap: 1rem; margin-bottom: 1rem;">
                    <div class="form-group">
                        <label class="form-label text-xs uppercase font-bold text-muted">Nome Extraído pela IA</label>
                        <input type="text" class="form-control" value="${inst.name || inst.nome || ''}" readonly style="background: #fcfcfc;">
                    </div>
                    <div class="form-group">
                        <label class="form-label text-xs uppercase font-bold text-muted">Sigla</label>
                        <input type="text" class="form-control" value="${inst.sigla || ''}" readonly style="background: #fcfcfc; text-align: center; font-weight: 700;">
                    </div>
                </div>
                ${alerta}
            </div>
            `;
    }

    renderDraftProgramas(programas) {
        if (!programas || !programas.length) return '<p class="text-muted">Nenhum programa extraído.</p>';
        return `
            <div class="table-responsive">
                <table class="table" style="font-size: 0.85rem;">
                    <thead>
                        <tr>
                            <th>Nome da Especialidade</th>
                            <th>Tipo Acesso</th>
                            <th width="50"></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${programas.map((p, i) => {
            const progOk = p.matchedId || p.id;
            let contentHTML = '';

            if (progOk) {
                contentHTML = `
                    <input type="text" class="form-control form-control-sm prog-name" value="${p.nome || ''}" readonly>
                    <div style="margin-top: 4px; display: flex; align-items: center; gap: 0.5rem; height: 20px;">
                        <span class="badge bg-success" style="padding: 2px 6px; font-size: 0.65rem;"><i class="ph-bold ph-link"></i> Vinculado</span>
                    </div>
                `;
            } else {
                let suggestionsHTML = '';
                if (p.suggestions && p.suggestions.length > 0) {
                    suggestionsHTML = `<div class="mb-1" style="font-size: 0.70rem; color: var(--text-muted); line-height: 1.2;">Sugestões IA: ${p.suggestions.map(s => `<strong style="color:var(--primary)">${s.especialidade}</strong>`).join(', ')}</div>`;
                }

                contentHTML = `
                    <div style="font-weight: 600; color: var(--text-main); margin-bottom: 0.25rem;">Extraído: <span class="bg-warning-light p-1 rounded text-xs">${p.nome || 'N/A'}</span></div>
                    ${suggestionsHTML}
                    <div id="searchable-prog-${i}" class="searchable-prog-container" data-idx="${i}" style="margin-top: 4px;"></div>
                    <div style="margin-top: 6px; display: flex; flex-direction: column; gap: 0.25rem;">
                        <div style="display: flex; align-items: center; gap: 0.5rem; height: 20px;">
                            <span class="badge bg-warning" style="padding: 2px 6px; font-size: 0.65rem;"><i class="ph-bold ph-warning"></i> Revisor Especializado Solicitado</span>
                        </div>
                        <div class="text-muted" style="font-size: 0.7rem; padding-left: 2px;">
                            <i class="ph ph-info"></i> Se não encontrar no catálogo, você precisará cadastrar este programa primeiro no menu <strong>Programas</strong>.
                        </div>
                    </div>
                `;
            }

            return `
                            <tr style="border-left: 3px solid ${progOk ? 'var(--success)' : 'var(--warning)'}; background: ${progOk ? 'transparent' : 'rgba(245, 158, 11, 0.02)'}">
                                <td>
                                    ${contentHTML}
                                </td>
                                <td style="vertical-align: top; padding-top: 10px;">
                                    ${progOk ? `<span class="badge ${p.tipo === 'acesso-direto' || (p.tipo && p.tipo.toLowerCase().includes('direto')) ? 'bg-success' : 'bg-info'}" style="font-size: 0.75rem;">${p.tipo === 'acesso-direto' || (p.tipo && p.tipo.toLowerCase().includes('direto')) ? 'Acesso Direto' : 'Pré-requisito'}</span>` : '<span class="badge bg-light text-muted" style="border: 1px dashed var(--border);">Aguardando vínculo</span>'}
                                </td>
                                <td style="vertical-align: top;"><button class="btn btn-ghost btn-sm text-danger btn-remove-prog" data-idx="${i}"><i class="ph ph-trash"></i></button></td>
                            </tr>
                        `}).join('')}
                    </tbody>
                </table>
            </div>
            `;
    }

    renderDraftVagas(vagas) {
        if (!vagas || !vagas.length) return '<p class="text-muted">Nenhuma vaga extraída.</p>';
        return `
            <div class="table-responsive">
                <table class="table" style="font-size: 0.85rem;">
                    <thead>
                        <tr>
                            <th>Programa</th>
                            <th>Perfil / Cota</th>
                            <th width="80">Qtd</th>
                            <th width="50"></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${vagas.map((v, i) => `
                            <tr>
                                <td><input type="text" class="form-control form-control-sm" value="${v.programa || ''}"></td>
                                <td><input type="text" class="form-control form-control-sm" value="${v.perfil || 'Ampla Concorrência'}"></td>
                                <td><input type="number" class="form-control form-control-sm" value="${v.quantidade || 0}"></td>
                                <td><button class="btn btn-ghost btn-sm text-danger"><i class="ph ph-trash"></i></button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            `;
    }

    renderDraftCronograma(crono) {
        if (!crono || !crono.length) return '<p class="text-muted">Nenhum cronograma extraído.</p>';
        return `
            <div class="table-responsive">
                <table class="table" style="font-size: 0.85rem;">
                    <thead>
                        <tr>
                            <th>Etapa / Subetapa</th>
                            <th width="150">Perfil / Público</th>
                            <th width="120">Início</th>
                            <th width="120">Fim</th>
                            <th width="50"></th>
                        </tr>
                    </thead>
                    <tbody>
                        ${crono.map((c, i) => `
                            <tr data-index="${i}">
                                <td>
                                    <div style="font-weight: 600;">${c.etapa || ''}</div>
                                    <div class="text-xs text-muted">${c.subetapa || ''}</div>
                                </td>
                                <td><input type="text" class="form-control form-control-sm edit-perfil" value="${c.perfil || ''}" placeholder="Geral"></td>
                                <td><input type="date" class="form-control form-control-sm edit-inicio" value="${c.dataInicio || ''}"></td>
                                <td><input type="date" class="form-control form-control-sm edit-fim" value="${c.dataFim || ''}"></td>
                                <td><button class="btn btn-ghost btn-sm text-danger btn-remove-etapa"><i class="ph ph-trash"></i></button></td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            `;
    }

    renderValidationTab() {
        if (!this.parsedData) return '<div class="empty-state">Nenhum dado processado.</div>';

        const data = this.parsedData;
        const totalVagas = (data.vagas || []).reduce((acc, v) => acc + (parseInt(v.quantidade) || 0), 0);

        // Validação via Serviço Centralizado
        const issues = SchemaValidatorService.validateBatch(data);

        return `
            <div class="validation-container" style="display: flex; flex-direction: column; gap: 1.5rem;">
                <!--Header Validação-->
                <div class="card" style="background: #f8fafc; border: 1px solid #e2e8f0;">
                    <div class="card-body" style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <h3 style="margin-bottom: 0.25rem;"><i class="ph-bold ph-shield-check" style="color: var(--success);"></i> Validação de Integridade</h3>
                            <p class="text-sm text-muted">Abaixo estão as sugestões de ajuste baseadas no schema esperado pelo sistema.</p>
                        </div>
                        <div style="display: flex; gap: 1rem;">
                            <button id="btn-back-draft" class="btn btn-outline" style="display: flex; align-items: center; gap: 0.5rem;">
                                <i class="ph ph-arrow-left"></i> Ajustar Rascunho
                            </button>
                            <button id="btn-submit-batch" class="btn btn-primary" style="display: flex; align-items: center; gap: 0.5rem; background: var(--success); border-color: var(--success);" ${issues.some(i => i.type === 'error') ? 'disabled' : ''}>
                                <i class="ph ph-paper-plane-tilt"></i> Finalizar & Enviar Lote
                            </button>
                        </div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 300px; gap: 1.5rem;">
                    <!-- Lista de Problemas/Sugestões -->
                    <div style="display: flex; flex-direction: column; gap: 1rem;">
                        <h4 style="font-weight: 700; color: var(--text-main);">Sugestões da Agenda</h4>
                        
                        ${issues.length === 0 ? `
                            <div class="card" style="border-left: 5px solid var(--success); background: #f0fdf4;">
                                <div class="card-body" style="display: flex; align-items: center; gap: 1rem;">
                                    <i class="ph-fill ph-check-circle" style="color: var(--success); font-size: 1.5rem;"></i>
                                    <div>
                                        <p style="font-weight: 700; color: #166534; margin: 0;">Tudo parece correto!</p>
                                        <p class="text-xs" style="color: #166534; margin: 0;">Os dados coincidem com os formatos aceitos pelo banco de dados.</p>
                                    </div>
                                </div>
                            </div>
                        ` : issues.map(issue => `
                            <div class="card" style="border-left: 5px solid ${issue.type === 'error' ? '#ef4444' : '#f59e0b'};">
                                <div class="card-body" style="display: flex; align-items: flex-start; gap: 1rem; padding: 1.25rem;">
                                    <i class="ph-bold ${issue.type === 'error' ? 'ph-x-circle' : 'ph-info'}" style="color: ${issue.type === 'error' ? '#ef4444' : '#f59e0b'}; font-size: 1.4rem;"></i>
                                    <div style="flex: 1;">
                                        <p style="font-weight: 700; margin: 0; color: var(--text-main);">${issue.msg}</p>
                                        <p class="text-xs text-muted" style="margin-top: 5px;">Este campo é obrigatório para que a votação e o ranking funcionem corretamente.</p>
                                    </div>
                                    <button class="btn btn-ghost btn-sm btn-quick-fix" 
                                            data-code="${issue.code}" 
                                            data-context='${JSON.stringify(issue.data || {})}'>
                                        <i class="ph ph-wrench"></i> Corrigir Agora
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Resumo Final -->
                    <div>
                        <div class="card" style="position: sticky; top: 1.5rem;">
                            <div class="card-body">
                                <h4 style="margin-bottom: 1rem; font-weight: 700;">Resumo do Lote</h4>
                                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                        <span class="text-muted">Instituição:</span>
                                        <span style="font-weight: 600;">${data.instituicao?.sigla || 'Não vinculada'}</span>
                                    </div>
                                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                        <span class="text-muted">Total de Vagas:</span>
                                        <span style="font-weight: 600;">${totalVagas}</span>
                                    </div>
                                    <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                        <span class="text-muted">Cronograma:</span>
                                        <span style="font-weight: 600;">${data.cronograma?.length || 0} datas</span>
                                    </div>
                                </div>
                                
                                <div style="margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid #eee;">
                                    <label class="form-label text-xs font-bold uppercase" style="color: var(--text-muted); margin-bottom: 0.5rem; display: block;">Justificativa (Opcional)</label>
                                    <textarea id="batch-justificativa" class="form-control" rows="3" placeholder="Ex: Informações extraídas do edital oficial publicado em..." style="font-size: 0.8rem; border-radius: 8px; margin-bottom: 1rem; width: 100%;"></textarea>
                                    <p class="text-xs text-muted italic">Ao clicar em Finalizar, esses dados serão enviados para análise da comunidade e votação pública.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            `;
    }

    bindEvents(container) {
        // Lógica das abas principais
        const tabs = container.querySelectorAll('.tab');
        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                if (e.target.disabled) return;
                this.activeTab = e.target.dataset.tab;
                this.mount(this.container);
            });
        });

        // Troca de sub-método (Integrated / Manual)
        const methodPills = container.querySelectorAll('.tab-pill');
        methodPills.forEach(pill => {
            pill.addEventListener('click', (e) => {
                this.inputMethod = pill.dataset.method;
                this.mount(this.container);
            });
        });

        if (this.activeTab === 'input') {
            // Eventos do Método Integrado (Dropzone e Arquivos)
            if (this.inputMethod === 'integrated') {
                const dropzone = container.querySelector('#dropzone');
                const fileInput = container.querySelector('#batch-file-upload');
                const btnProcessIntegrated = container.querySelector('#btn-process-input-integrated');

                if (dropzone && fileInput) {
                    dropzone.addEventListener('click', () => fileInput.click());
                    fileInput.addEventListener('change', (e) => {
                        const files = Array.from(e.target.files);
                        files.forEach(file => {
                            if (!this.uploadedFiles.find(f => f.name === file.name)) {
                                this.uploadedFiles.push({
                                    name: file.name,
                                    size: file.size,
                                    type: file.type,
                                    file: file
                                });
                            }
                        });
                        this.mount(this.container);
                    });

                    // Dropzone Drag & Drop
                    dropzone.addEventListener('dragover', (e) => {
                        e.preventDefault();
                        dropzone.style.borderColor = 'var(--primary)';
                        dropzone.style.background = '#f0f9ff';
                    });
                    dropzone.addEventListener('dragleave', () => {
                        dropzone.style.borderColor = 'var(--border-color)';
                        dropzone.style.background = '#fafafa';
                    });
                    dropzone.addEventListener('drop', (e) => {
                        e.preventDefault();
                        const files = Array.from(e.dataTransfer.files);
                        files.forEach(file => {
                            if (!this.uploadedFiles.find(f => f.name === file.name)) {
                                this.uploadedFiles.push({
                                    name: file.name,
                                    size: file.size,
                                    type: file.type,
                                    file: file
                                });
                            }
                        });
                        this.mount(this.container);
                    });
                }

                // Remover Arquivo
                container.querySelectorAll('.btn-remove-file').forEach(btn => {
                    btn.addEventListener('click', (e) => {
                        const index = parseInt(btn.dataset.index);
                        this.uploadedFiles.splice(index, 1);
                        this.mount(this.container);
                    });
                });

                if (btnProcessIntegrated) {
                    btnProcessIntegrated.addEventListener('click', async () => {
                        const byokConfig = JSON.parse(localStorage.getItem('batch_byok_keys')) || {};
                        const configuredProviders = Object.keys(byokConfig).filter(k => byokConfig[k]);

                        if (configuredProviders.length === 0) {
                            Toast.error('Configure uma API Key (BYOK) antes de processar.');
                            this.abrirModalBYOK();
                            return;
                        }

                        if (this.uploadedFiles.length === 0) {
                            Toast.error('Selecione pelo menos um arquivo.');
                            return;
                        }

                        try {
                            this.isProcessing = true;
                            this.processingLogs = [
                                { id: 'prep', step: 'Preparando arquivos...', status: 'active' },
                                { id: 'extract', step: 'Extraindo conteúdo textual...', status: 'pending' },
                                { id: 'ai', step: 'Analisando edital com IA...', status: 'pending' },
                                { id: 'normalize', step: 'Normalizando e vinculando registros...', status: 'pending' }
                            ];
                            this.mount(this.container);

                            // 1. Extração
                            this._updateStep('prep', 'success');
                            this._updateStep('extract', 'active');
                            this.mount(this.container);

                            const fullText = await FileService.extractTextFromFiles(this.uploadedFiles);
                            this._updateStep('extract', 'success');

                            // 2. IA
                            this._updateStep('ai', 'active');
                            this.mount(this.container);

                            const providerId = configuredProviders[0];
                            const apiKey = byokConfig[providerId];
                            const result = await AIProcessorService.process(fullText, providerId, apiKey);

                            this.parsedData = result;
                            this._updateStep('ai', 'success');

                            // 3. Normalização
                            this._updateStep('normalize', 'active');
                            this.mount(this.container);

                            await this.autoCorrectData();
                            this._updateStep('normalize', 'success');
                            this.mount(this.container);

                            // Finalização
                            setTimeout(() => {
                                this.isProcessing = false;
                                this.activeTab = 'draft';
                                this.mount(this.container);
                                Toast.success('Processamento e vínculo automático concluídos!');
                            }, 800);

                        } catch (err) {
                            this.isProcessing = false;
                            this.mount(this.container);
                            Toast.error('Erro no processamento: ' + err.message);
                            console.error(err);
                        }
                    });
                }
            }

            // Eventos do Método Manual (Clipboard e Textarea)
            if (this.inputMethod === 'manual') {
                const btnCopy = container.querySelector('#btn-copy-prompt');
                const btnProcessManual = container.querySelector('#btn-process-input-manual');
                const rawTextarea = container.querySelector('#batch-raw-input');

                if (rawTextarea) {
                    rawTextarea.addEventListener('input', (e) => {
                        this.rawInput = e.target.value;
                    });
                }

                if (btnCopy) {
                    btnCopy.addEventListener('click', () => {
                        const promptText = AIProcessorService.getMasterPrompt();

                        navigator.clipboard.writeText(promptText);
                        const originalHtml = btnCopy.innerHTML;
                        btnCopy.style.background = '#10b981';
                        btnCopy.innerHTML = '<i class="ph ph-check"></i> Copiado!';
                        setTimeout(() => {
                            btnCopy.style.background = '#10a37f';
                            btnCopy.innerHTML = originalHtml;
                        }, 2000);
                        Toast.success('Prompt copiado para a área de transferência!');
                    });
                }

                if (btnProcessManual) {
                    btnProcessManual.addEventListener('click', async () => {
                        if (!this.rawInput.trim()) {
                            Toast.error('Cole o código JSON gerado pela IA.');
                            return;
                        }
                        try {
                            let cleanInput = this.rawInput.trim();
                            if (cleanInput.startsWith('```')) {
                                cleanInput = cleanInput.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '').trim();
                            }
                            const raw = JSON.parse(cleanInput);

                            // Normalização básica do JSON para o padrão interno
                            this.parsedData = {
                                instituicao: typeof raw.instituicao === 'string' ? { nome: raw.instituicao, sigla: '' } : (raw.instituicao || {}),
                                programas: (raw.programas || raw.especialidades || []).map(p => ({
                                    nome: p.nome || p.especialidade || p,
                                    tipo: p.tipo || 'Acesso Direto',
                                    preRequisito: p.preRequisito || null
                                })),
                                vagas: (raw.vagas || raw.quadro_vagas || []).map(v => ({
                                    programa: v.programa || v.especialidade || '',
                                    quantidade: parseInt(v.quantidade || v.vagas || 0),
                                    perfil: v.perfil || v.cota || 'Ampla Concorrência'
                                })),
                                cronograma: (raw.cronograma || raw.agenda || []).map(c => ({
                                    etapa: c.etapa || c.evento || '',
                                    subetapa: c.subetapa || c.descricao || '',
                                    perfil: c.perfil || c.cota || '',
                                    dataInicio: c.dataInicio || c.data || '',
                                    dataFim: c.dataFim || c.data || ''
                                }))
                            };

                            await this.autoCorrectData();
                            this.activeTab = 'draft';
                            this.mount(this.container);
                        } catch (err) {
                            console.error('Erro no Parse:', err);
                            Toast.error('JSON inválido ou com formato desconhecido.');
                        }
                    });
                }

                // Eventos de Upload de Arquivo JSON no modo manual
                const btnUploadJson = container.querySelector('#btn-upload-json');
                const fileInputJson = container.querySelector('#batch-json-file-upload');
                const manualDropArea = container.querySelector('#manual-drop-area');

                if (btnUploadJson && fileInputJson) {
                    btnUploadJson.addEventListener('click', () => fileInputJson.click());
                    fileInputJson.addEventListener('change', (e) => {
                        const file = e.target.files[0];
                        if (file) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                                this.rawInput = event.target.result;
                                if (rawTextarea) rawTextarea.value = this.rawInput;
                                Toast.success('Arquivo JSON carregado!');
                            };
                            reader.readAsText(file);
                        }
                    });
                }

                if (manualDropArea) {
                    manualDropArea.addEventListener('dragover', (e) => {
                        e.preventDefault();
                        manualDropArea.style.borderColor = '#10a37f';
                        manualDropArea.style.background = '#f0fdf4';
                    });
                    manualDropArea.addEventListener('dragleave', () => {
                        manualDropArea.style.borderColor = 'var(--border-color)';
                        manualDropArea.style.background = 'white';
                    });
                    manualDropArea.addEventListener('drop', (e) => {
                        e.preventDefault();
                        manualDropArea.style.borderColor = 'var(--border-color)';
                        manualDropArea.style.background = 'white';
                        const file = e.dataTransfer.files[0];
                        if (file && file.type === "application/json" || file.name.endsWith('.json')) {
                            const reader = new FileReader();
                            reader.onload = (event) => {
                                this.rawInput = event.target.result;
                                if (rawTextarea) rawTextarea.value = this.rawInput;
                                Toast.success('Arquivo JSON carregado via arraste!');
                            };
                            reader.readAsText(file);
                        } else {
                            Toast.error('Por favor, envie apenas arquivos .json');
                        }
                    });
                }
            }

            // Ação BYOK
            const btnByok = container.querySelector('#btn-config-byok');
            if (btnByok) {
                btnByok.addEventListener('click', () => this.abrirModalBYOK());
            }

        } else if (this.activeTab === 'draft') {
            // Eventos do Rascunho
            const btnBack = container.querySelector('#btn-back-input');
            const btnGoVal = container.querySelector('#btn-go-validation');
            const btnRebindInst = container.querySelector('#btn-rebind-inst');

            if (btnBack) btnBack.addEventListener('click', () => {
                this.activeTab = 'input';
                this.mount(this.container);
            });

            if (btnGoVal) btnGoVal.addEventListener('click', () => {
                const isVinculada = this.parsedData.instituicao?.id || this.parsedData.instituicao?.isNovo;
                if (!isVinculada) {
                    Toast.error('Vínculo Obrigatório: A instituição deve ser vinculada ou criada antes de prosseguir.');
                    return;
                }
                this.activeTab = 'validation';
                this.mount(this.container);
            });

            if (btnRebindInst) {
                btnRebindInst.addEventListener('click', () => {
                    this.parsedData.instituicao.id = null;
                    this.parsedData.instituicao.matchedId = null;
                    this.parsedData.instituicao.isNovo = false;
                    this.mount(this.container);
                });
            }

            const searchInstContainer = container.querySelector('#searchable-inst-container');
            if (searchInstContainer) {
                const inst = this.parsedData.instituicao;
                const suggestionIds = inst.suggestions ? inst.suggestions.map(s => s.id) : [];

                let options = this.allInstituicoes.map(i => ({
                    id: i.id,
                    label: suggestionIds.includes(i.id) ? `⭐ ${i.nome} (${i.sigla})` : `${i.nome} (${i.sigla})`
                }));

                options.sort((a, b) => {
                    if (a.label.startsWith('⭐') && !b.label.startsWith('⭐')) return -1;
                    if (!a.label.startsWith('⭐') && b.label.startsWith('⭐')) return 1;
                    return a.label.localeCompare(b.label, 'pt-BR');
                });

                new SearchableSelect(searchInstContainer, {
                    options: options,
                    name: 'inst_select',
                    placeholder: 'Buscar instituição no catálogo...',
                    onChange: (selectedIds) => {
                        if (selectedIds && selectedIds.length > 0) {
                            const selectedId = selectedIds[0];
                            const selectedOption = this.allInstituicoes.find(i => i.id == selectedId);
                            if (selectedOption) {
                                this.parsedData.instituicao.id = selectedId;
                                this.parsedData.instituicao.matchedId = selectedId;
                                this.parsedData.instituicao.nome = selectedOption.nome;
                                this.parsedData.instituicao.sigla = selectedOption.sigla;
                                this.parsedData.instituicao.isNovo = false;
                                this.parsedData.instituicao.suggestions = null;
                                Toast.success(`Vínculo definido para: ${selectedOption.sigla}`);
                                this.mount(this.container);
                            }
                        }
                    }
                });
            }

            const btnCreateInst = container.querySelector('#btn-create-inst');
            if (btnCreateInst) {
                btnCreateInst.addEventListener('click', () => {
                    this.parsedData.instituicao.isNovo = true;
                    this.parsedData.instituicao.id = null;
                    this.parsedData.instituicao.matchedId = null;
                    Toast.success('Esta instituição será criada como um novo registro.');
                    this.mount(this.container);
                });
            }

            // Eventos dos Programas
            container.querySelectorAll('.searchable-prog-container').forEach(progContainer => {
                const idx = parseInt(progContainer.dataset.idx);
                const prog = this.parsedData.programas[idx];

                const suggestionIds = prog.suggestions ? prog.suggestions.map(s => s.id) : [];
                let options = this.allProgramas.map(pr => ({
                    id: pr.id,
                    label: suggestionIds.includes(pr.id) ? `⭐ ${pr.especialidade}` : pr.especialidade
                }));
                // Ordenar as sugestoes primeiro e dps alfabeticamente
                options.sort((a, b) => {
                    if (a.label.startsWith('⭐') && !b.label.startsWith('⭐')) return -1;
                    if (!a.label.startsWith('⭐') && b.label.startsWith('⭐')) return 1;
                    return a.label.localeCompare(b.label, 'pt-BR');
                });

                new SearchableSelect(progContainer, {
                    options: options,
                    name: `prog_${idx}`,
                    multiple: false,
                    placeholder: 'Buscar programa oficial...',
                    onChange: (selectedIds) => {
                        if (selectedIds && selectedIds.length > 0) {
                            const selectedId = selectedIds[0];
                            const selectedOption = this.allProgramas.find(pr => pr.id == selectedId);
                            if (selectedOption) {
                                this.parsedData.programas[idx].matchedId = selectedId;
                                this.parsedData.programas[idx].nome = selectedOption.especialidade;
                                this.parsedData.programas[idx].tipo = selectedOption.tipo || (selectedOption.acessoDireto ? 'acesso-direto' : 'pre-requisito');
                                this.parsedData.programas[idx].suggestions = null;
                                Toast.success(`Programa vinculado a: ${selectedOption.especialidade}`);
                                this.mount(this.container);
                            }
                        }
                    }
                });
            });

            container.querySelectorAll('.btn-remove-prog').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(btn.dataset.idx);
                    this.parsedData.programas.splice(idx, 1);
                    this.mount(this.container);
                });
            });

            // Sincronizar dados do rascunho com o estado parsedData
            container.querySelectorAll('.draft-container input, .draft-container select').forEach(el => {
                el.addEventListener('change', (e) => {
                    const tr = e.target.closest('tr');
                    const card = e.target.closest('.card');

                    if (tr) {
                        const rowIndex = Array.from(tr.parentNode.children).indexOf(tr);
                        const tableType = tr.closest('table').parentNode.previousElementSibling.textContent;

                        if (tableType.includes('Programas')) {
                            const field = e.target.tagName === 'SELECT' ? 'tipo' : 'nome';
                            this.parsedData.programas[rowIndex][field] = e.target.value;
                        } else if (tableType.includes('Vagas')) {
                            const field = e.target.type === 'number' ? 'quantidade' : (e.target.value.match(/^[0-9]+$/) ? 'quantidade' : 'perfil');
                            // Simples heurística de campo para o rascunho
                            if (e.target.value.match(/^[0-9]+$/)) this.parsedData.vagas[rowIndex].quantidade = parseInt(e.target.value);
                            else if (e.target.parentNode.cellIndex === 0) this.parsedData.vagas[rowIndex].programa = e.target.value;
                            else this.parsedData.vagas[rowIndex].perfil = e.target.value;
                        } else if (tableType.includes('Cronograma')) {
                            const val = e.target.value;
                            if (e.target.classList.contains('edit-perfil')) this.parsedData.cronograma[rowIndex].perfil = val;
                            else if (e.target.classList.contains('edit-inicio')) this.parsedData.cronograma[rowIndex].dataInicio = val;
                            else if (e.target.classList.contains('edit-fim')) this.parsedData.cronograma[rowIndex].dataFim = val;
                        }
                    } else if (card && card.querySelector('h3').textContent.includes('Instituição')) {
                        // Instituição não tem TR, está em inputs diretos
                        const label = e.target.previousElementSibling.textContent;
                        if (label.includes('Nome')) this.parsedData.instituicao.nome = e.target.value;
                        else if (label.includes('Sigla')) this.parsedData.instituicao.sigla = e.target.value;
                    }

                    console.log('parsedData atualizado:', this.parsedData);
                });
            });

        } else if (this.activeTab === 'validation') {
            const btnBackDraft = container.querySelector('#btn-back-draft');
            const btnSubmit = container.querySelector('#btn-submit-batch');

            if (btnBackDraft) btnBackDraft.addEventListener('click', () => {
                this.activeTab = 'draft';
                this.mount(this.container);
            });

            if (btnSubmit) {
                btnSubmit.addEventListener('click', async () => {
                    // Impede envio se houver erros críticos (UI já bloqueia o botão, mas fazemos check extra)
                    const errors = container.querySelectorAll('.ph-x-circle');
                    if (errors.length > 0) {
                        Toast.error('Corrija os erros críticos antes de enviar.');
                        return;
                    }

                    const justificativa = container.querySelector('#batch-justificativa')?.value || 'Inclusão de certame via extração automatizada.';
                    const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';

                    try {
                        btnSubmit.disabled = true;
                        btnSubmit.innerHTML = '<i class="ph-bold ph-spinner-gap anim-spin"></i> Enviando Lote...';

                        await VotacaoService.proporLote(this.parsedData, usuarioId, justificativa);

                        Toast.success('Lote enviado com sucesso para a rede de votação!');
                        setTimeout(() => {
                            window.location.hash = '#votacoes';
                        }, 2000);
                    } catch (err) {
                        Toast.error('Erro ao enviar lote: ' + err.message);
                    } finally {
                        btnSubmit.disabled = false;
                        btnSubmit.innerHTML = '<i class="ph ph-paper-plane-tilt"></i> Finalizar & Enviar Lote';
                    }
                });
            }

            // Lógica de "Corrigir Agora" (Quick Fixes)
            container.querySelectorAll('.btn-quick-fix').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const code = btn.dataset.code;
                    const context = JSON.parse(btn.dataset.context || '{}');

                    if (this.applyQuickFix(code, context)) {
                        this.mount(this.container);
                    } else {
                        // Fallback para auto-correção geral
                        await this.autoCorrectData();
                        this.mount(this.container);
                    }
                });
            });
        }
    }

    abrirModalBYOK() {
        const byokConfig = JSON.parse(localStorage.getItem('batch_byok_keys')) || {
            openai: '', anthropic: '', gemini: '', groq: '', mistral: '', deepseek: '', openrouter: ''
        };

        const providers = [
            { id: 'openai', name: 'OpenAI (GPT-4o)', icon: 'ph-open-ai', color: '#10a37f', link: 'https://platform.openai.com/api-keys' },
            { id: 'anthropic', name: 'Anthropic (Claude 3.5)', icon: 'ph-brain', color: '#d97757', link: 'https://console.anthropic.com/settings/keys' },
            { id: 'gemini', name: 'Google (Gemini 1.5)', icon: 'ph-google-logo', color: '#4285f4', link: 'https://aistudio.google.com/app/apikey' },
            { id: 'groq', name: 'Groq (Llama/Mixtral)', icon: 'ph-lightning', color: '#f59e0b', link: 'https://console.groq.com/keys' },
            { id: 'mistral', name: 'Mistral AI', icon: 'ph-wind', color: '#3b82f6', link: 'https://console.mistral.ai/api-keys/' },
            { id: 'deepseek', name: 'DeepSeek', icon: 'ph-smiley', color: '#6366f1', link: 'https://platform.deepseek.com/api_keys' },
            { id: 'openrouter', name: 'OpenRouter (Omnichannel)', icon: 'ph-arrows-merge', color: '#ec4899', link: 'https://openrouter.ai/settings/keys' }
        ];

        const body = `
            <div style = "max-width: 500px; margin: 0 auto;" >
                <div style="background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border: 1px solid #bae6fd; border-radius: 16px; padding: 1.25rem; margin-bottom: 2rem;">
                    <h4 style="color: #0369a1; font-size: 0.95rem; font-weight: 700; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
                        <i class="ph-fill ph-shield-check"></i> Configuração Segura
                    </h4>
                    <p style="color: #0c4a6e; font-size: 0.8rem; line-height: 1.4; margin: 0;">
                        Suas chaves são salvas apenas localmente. Escolha um provedor abaixo para configurar sua chave de acesso.
                    </p>
                </div>

                <div class="form-group mb-4">
                    <label class="form-label" style="font-weight: 700;">Selecione a Inteligência Artificial</label>
                    <select id="byok-provider-selector" class="form-select" style="padding: 0.75rem; border-radius: 12px; border: 1px solid #ddd; width: 100%; cursor: pointer;">
                        ${providers.map(p => `
                            <option value="${p.id}">${byokConfig[p.id] ? '✅ ' : ''}${p.name}</option>
                        `).join('')}
                    </select>
                </div>

                <div id="byok-input-container" style="background: white; border: 1px solid #eee; padding: 1.5rem; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.03); margin-bottom: 1rem;">
                    <!-- O conteúdo será injetado pelo JavaScript de eventos -->
                </div>

                <p style="text-align: center; font-size: 0.7rem; color: var(--text-muted); margin-top: 1.5rem; font-style: italic;">
                    <i class="ph ph-shield-check"></i> Armazenado localmente em seu navegador.
                </p>
            </div >
            `;

        const footer = `
            <div style = "display: flex; gap: 1rem; width: 100%;" >
                <button class="btn btn-outline" style="flex: 1;" onclick="document.getElementById('modal-close').click()">Cancelar</button>
                <button class="btn btn-primary" id="btn-save-byok" style="flex: 2; display: flex; align-items: center; gap: 0.5rem; justify-content: center;">
                    <i class="ph-bold ph-floppy-disk"></i> Salvar Todas as Chaves
                </button>
            </div >
            `;

        modal.open('<i class="ph-bold ph-key" style="color: var(--primary);"></i> Configuração de API Private', body, footer);

        const selector = document.getElementById('byok-provider-selector');
        const inputContainer = document.getElementById('byok-input-container');

        // Cache das chaves em edição (para não perder ao trocar no dropdown antes de salvar)
        const tempKeys = { ...byokConfig };

        const renderProviderInput = (providerId) => {
            const p = providers.find(x => x.id === providerId);
            inputContainer.innerHTML = `
            <div style = "display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;" >
                    <div style="display: flex; align-items: center; gap: 0.6rem;">
                        <i class="ph-bold ${p.icon}" style="color: ${p.color}; font-size: 1.5rem;"></i>
                        <span style="font-weight: 700; font-size: 1rem;">${p.name}</span>
                    </div>
                    <a href="${p.link}" target="_blank" style="font-size: 0.75rem; color: var(--primary); font-weight: 600; text-decoration: none;">Obter Chave <i class="ph ph-arrow-square-out"></i></a>
                </div >
                <div class="form-group">
                    <label class="form-label text-xs">Cole sua API Key aqui:</label>
                    <input type="password" id="current-api-key" class="form-control" placeholder="Chave de acesso..." value="${tempKeys[p.id] || ''}" style="border-radius: 10px; border: 1px solid #ddd; font-family: monospace;">
                </div>
                <p style="font-size: 0.7rem; color: var(--text-muted); margin-top: 0.75rem; line-height: 1.3;">
                    ${tempKeys[p.id] ? 'Sinalizado com ✅ no menu para indicar que já existe uma chave salva.' : 'Este provedor ainda não possui uma chave configurada.'}
                </p>
        `;

            // Atualiza tempKeys conforme o usuário digita
            const input = document.getElementById('current-api-key');
            input.addEventListener('input', (e) => {
                tempKeys[p.id] = e.target.value.trim();
            });
        };

        // Inicia com o primeiro
        renderProviderInput(selector.value);

        // Troca ao mudar dropdown
        selector.addEventListener('change', (e) => {
            renderProviderInput(e.target.value);
        });

        document.getElementById('btn-save-byok').addEventListener('click', () => {
            localStorage.setItem('batch_byok_keys', JSON.stringify(tempKeys));
            modal.close();
            Toast.success('Configurações de API salvas com sucesso!');
            this.mount(this.container);
        });
    }

    /**
     * Tenta normalizar automaticamente os nomes de programas e instituições
     * baseando-se no que já existe no banco de dados.
     */
    async autoCorrectData() {
        if (!this.parsedData) return;

        Toast.info('Limpando e normalizando dados...');

        const existingProgramas = await ProgramasDAO.listarTodos();
        const existingInstituicoes = await InstituicoesDAO.listarTodas();
        this.allProgramas = existingProgramas;
        this.allInstituicoes = existingInstituicoes;

        let correctionsCount = 0;

        // 1. Normalização de Programas
        if (this.parsedData.programas) {
            for (let p of this.parsedData.programas) {
                const originalName = p.nome;
                let matches = [];

                const normOrig = normalizarString(originalName);
                const soundexOrig = soundex(normOrig.substring(0, 10)); // Pega fonética inicial

                for (let existing of existingProgramas) {
                    const normExist = normalizarString(existing.especialidade);

                    // 1. Matches diretos absolutos
                    if (normOrig === normExist || normOrig.includes(normExist) || normExist.includes(normOrig)) {
                        matches.push({ score: 1.0, data: existing });
                        continue;
                    }

                    // 2. Cálculo fonético + similaridade híbrida
                    let sim = similaridade(originalName, existing.especialidade);
                    if (soundexOrig === soundex(normExist.substring(0, 10))) {
                        sim = Math.max(sim, 0.86); // Dá um "boost" forte se a fonética bater
                    }

                    if (sim >= 0.85) {
                        matches.push({ score: sim, data: existing });
                    }
                }

                matches.sort((a, b) => b.score - a.score);

                if (matches.length > 0) {
                    const topScore = matches[0].score;
                    const topMatches = matches.filter(m => m.score === topScore);

                    // Se houver apenas 1 vencedor na primeira colocação e passou no teste > 0.85
                    if (topMatches.length === 1 || topScore === 1.0) {
                        let bestMatch = topMatches[0].data;
                        if (p.nome !== bestMatch.especialidade) {
                            console.log(`[BatchIA] Programa: "${p.nome}" -> "${bestMatch.especialidade}"(${(topScore * 100).toFixed(0)}%)`);
                            p.nome = bestMatch.especialidade;
                            correctionsCount++;
                        }
                        p.matchedId = bestMatch.id;
                        p.tipo = bestMatch.tipo || (bestMatch.acessoDireto ? 'acesso-direto' : 'pre-requisito');
                    } else if (topMatches.length > 1) {
                        // Conflito fonético/similaridade! Tem 2 ou mais programas hiper semelhantes empatados na IA
                        console.log(`[BatchIA] Conflito de I.A em: "${p.nome}". Sugerindo ${topMatches.length} opções pro avaliador.`);
                        p.suggestions = topMatches.map(m => m.data);
                    }
                }

                // Normalização de Pré-requisito Genérico
                if (p.preRequisito && normalizarString(p.preRequisito).includes(normalizarString(QUALQUER_ESPECIALIDADE_LABEL))) {
                    p.preRequisitosIds = [QUALQUER_ESPECIALIDADE_ID];
                }
            }
        }

        // 2. Sincronização de Nomes entre Vagas e Programas
        if (this.parsedData.vagas && this.parsedData.programas) {
            for (let v of this.parsedData.vagas) {
                // Sincronizar nome do programa com o rascunho já normalizado (Case insensitive + similaridade alta)
                const progMatch = this.parsedData.programas.find(p =>
                    normalizarString(p.nome) === normalizarString(v.programa) ||
                    similaridade(p.nome, v.programa) > 0.9
                );

                if (progMatch && v.programa !== progMatch.nome) {
                    v.programa = progMatch.nome;
                    correctionsCount++;
                }

                // Limpeza básica de string de perfil
                if (v.perfil) v.perfil = v.perfil.trim();
            }
        }

        // 3. Normalização de Instituição (Híbrida: Sigla ou Nome)
        if (this.parsedData.instituicao) {
            const inst = this.parsedData.instituicao;
            let matches = [];

            for (let existing of existingInstituicoes) {
                // 1. Check por sigla (Match Total)
                if (inst.sigla && existing.sigla && inst.sigla.toUpperCase() === existing.sigla.toUpperCase()) {
                    matches.push({ score: 1.0, data: existing });
                    continue;
                }

                // 2. Check por nome (Similaridade)
                const sim = similaridade(inst.nome, existing.nome);
                if (sim >= 0.85) {
                    matches.push({ score: sim, data: existing });
                }
            }

            matches.sort((a, b) => b.score - a.score);

            if (matches.length > 0) {
                const topScore = matches[0].score;
                const topMatches = matches.filter(m => m.score === topScore);

                if (topMatches.length === 1 || topScore === 1.0) {
                    let bestMatch = topMatches[0].data;
                    if (inst.nome !== bestMatch.nome) {
                        console.log(`[BatchIA] Instituição: "${inst.nome}" -> "${bestMatch.nome}"`);
                        inst.nome = bestMatch.nome;
                        inst.sigla = bestMatch.sigla;
                        correctionsCount++;
                    }
                    inst.id = bestMatch.id;
                    inst.matchedId = bestMatch.id;
                    inst.isNovo = false;
                } else {
                    // Múltiplos matches próximos (ex: "Santa Casa" em cidades diferentes)
                    inst.suggestions = topMatches.map(m => m.data);
                }
            }
        }

        if (correctionsCount > 0) {
            Toast.success(`${correctionsCount} campos foram normalizados automaticamente.`);
        } else {
            Toast.info('Nenhuma inconsistência óbvia encontrada para auto-correção.');
        }

        this.mount(this.container);
    }

    /**
     * Renderiza o overlay de processamento visual com logs em tempo real.
     */
    renderProcessingOverlay() {
        return `
    <div class="processing-overlay" style = "display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 400px; padding: 2rem; background: var(--surface); border-radius: 16px; border: 1px solid var(--border);" >
                <div class="processing-header text-center mb-8">
                    <div class="loader-ripple mb-4"><div></div><div></div></div>
                    <h2 style="font-weight: 800; color: var(--text-main); margin-bottom: 0.5rem;">Processando Edital</h2>
                    <p class="text-muted text-sm">Nossa IA está lendo o documento para extrair cronograma e vagas.</p>
                </div>

                <div class="processing-steps" style="width: 100%; max-width: 400px; display: flex; flex-direction: column; gap: 1rem;">
                    ${(this.processingLogs || []).map(log => `
                        <div class="step-item ${log.status}" style="display: flex; align-items: center; gap: 1rem; padding: 1rem; border-radius: 12px; border: 1px solid var(--border); background: ${log.status === 'active' ? 'var(--primary-light)' : 'transparent'}; transition: all 0.3s ease;">
                            <div class="step-icon" style="width: 32px; height: 32px; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: ${log.status === 'success' ? 'var(--success)' : (log.status === 'active' ? 'var(--primary)' : '#eee')}; color: ${log.status === 'pending' ? '#999' : 'white'};">
                                ${log.status === 'success' ? '<i class="ph ph-check-bold"></i>' : (log.status === 'active' ? '<i class="ph ph-spinner-gap anim-spin"></i>' : '<i class="ph ph-circle"></i>')}
                            </div>
                            <div class="step-content">
                                <p style="font-weight: 600; font-size: 0.9rem; margin: 0; color: ${log.status === 'pending' ? 'var(--text-muted)' : 'var(--text-main)'}">${log.step}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <div class="processing-footer mt-8 text-center">
                    <p class="text-xs text-muted italic">Isso pode levar até 30 segundos dependendo do tamanho do arquivo.</p>
                </div>
            </div >
    `;
    }

    /**
     * Atualiza o status de um passo do processamento.
     * @param {string} id 
     * @param {string} status 
     */
    _updateStep(id, status) {
        if (!this.processingLogs) return;
        const log = this.processingLogs.find(l => l.id === id);
        if (log) {
            log.status = status;
        }
    }

    /**
     * Aplica uma correção específica baseada no código do erro.
     * @param {string} code 
     * @param {Object} context 
     * @returns {boolean} True se a correção foi aplicada.
     */
    applyQuickFix(code, context) {
        console.log(`[QuickFix] Aplicando ${code} `, context);
        let changed = false;

        switch (code) {
            case 'DATE_ORDER_ERROR':
                const item = this.parsedData.cronograma[context.index];
                if (item) {
                    const temp = item.dataInicio;
                    item.dataInicio = item.dataFim;
                    item.dataFim = temp;
                    Toast.success('Datas invertidas corrigidas!');
                    changed = true;
                }
                break;

            case 'VAGA_PROGRAMA_MISMATCH':
                const vaga = this.parsedData.vagas[context.index];
                if (vaga && this.parsedData.programas) {
                    // Busca o programa mais similar
                    let bestMatch = null;
                    let maxSim = 0;
                    this.parsedData.programas.forEach(p => {
                        const sim = similaridade(p.nome, context.programa);
                        if (sim > maxSim) {
                            maxSim = sim;
                            bestMatch = p.nome;
                        }
                    });

                    if (bestMatch && maxSim > 0.6) {
                        vaga.programa = bestMatch;
                        Toast.success(`Vaga vinculada a "${bestMatch}"`);
                        changed = true;
                    }
                }
                break;

            case 'INSTITUTION_NOT_BOUND':
                // Tenta forçar a busca de vínculo
                const btnBind = this.container.querySelector('#btn-bind-inst');
                if (btnBind) {
                    btnBind.click();
                    return false;
                }
                break;
        }

        return changed;
    }
}