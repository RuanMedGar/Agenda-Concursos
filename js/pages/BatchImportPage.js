import { FileService } from '../db/services/FileService.js';
import { AIProcessorService } from '../db/services/AIProcessorService.js';
import { VotacaoService } from '../db/services/VotacaoService.js';
import { SchemaValidatorService } from '../db/services/SchemaValidatorService.js';
import { BatchNormalizationService } from '../db/services/BatchNormalizationService.js';
import { Toast } from '../components/ui/Toast.js';
import { SearchableSelect } from '../components/ui/SearchableSelect.js';
import { similaridade } from '../utils/stringUtils.js';
import { modal } from '../components/ui/Modal.js';
import { ImportInputTab } from '../components/features/import/ImportInputTab.js';
import { ImportDraftTab } from '../components/features/import/ImportDraftTab.js';
import { ImportValidationTab } from '../components/features/import/ImportValidationTab.js';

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
            contentHTML = ImportInputTab.render({
                inputMethod: this.inputMethod,
                uploadedFiles: this.uploadedFiles,
                rawInput: this.rawInput
            });
        } else if (this.activeTab === 'draft') {
            contentHTML = ImportDraftTab.render({
                parsedData: this.parsedData,
                allInstituicoes: this.allInstituicoes,
                allProgramas: this.allProgramas
            });
        } else if (this.activeTab === 'validation') {
            contentHTML = ImportValidationTab.render({
                parsedData: this.parsedData,
                issues: SchemaValidatorService.validateBatch(this.parsedData)
            });
        }

        container.innerHTML = `
            <div class="batch-import-container" style="max-width: 1200px; margin: 0 auto; padding: 2rem; overflow-x: hidden;">
            <div class="page-header" style="display: flex; justify-content: space-between; align-items: center; gap: 1rem; flex-wrap: wrap;">
                <h1 class="page-title"><i class="ph ${this.icon}"></i> ${this.title}</h1>
            </div>

            <div class="tabs" style="margin-bottom: 1.5rem; display: flex; gap: 0.5rem; flex-wrap: wrap;">
                <button class="tab ${this.activeTab === 'input' ? 'active' : ''}" data-tab="input" style="flex: 1; min-width: 100px;">1. Entrada</button>
                <button class="tab ${this.activeTab === 'draft' ? 'active' : ''}" data-tab="draft" ${!this.parsedData ? 'disabled' : ''} style="flex: 1; min-width: 100px;">2. Rascunho</button>
                <button class="tab ${this.activeTab === 'validation' ? 'active' : ''}" data-tab="validation" ${!this.parsedData ? 'disabled' : ''} style="flex: 1; min-width: 100px;">3. Validação</button>
            </div>

            <div class="batch-content">
                ${contentHTML}
            </div>
        `;

        this.bindEvents(container);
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

                            // Normalização básica do JSON para o padrão interno (Suporte a Unificados 1:N)
                            this.parsedData = {
                                isUnificado: raw.isUnificado || false,
                                nome: raw.nome || null,
                                instituicoes: (raw.instituicoes || (raw.instituicao ? [raw.instituicao] : [])).map(inst => ({
                                    nome: typeof inst === 'string' ? inst : (inst.nome || ''),
                                    sigla: inst.sigla || '',
                                    id: inst.id || null,
                                    isNovo: false
                                })),
                                programas: (raw.programas || raw.especialidades || []).map(p => ({
                                    nome: p.nome || p.especialidade || p,
                                    tipo: p.tipo || 'Acesso Direto',
                                    preRequisito: p.preRequisito || null
                                })),
                                vagas: (raw.vagas || raw.quadro_vagas || []).map(v => ({
                                    instituicao: v.instituicao || '', // Sigla vinda da IA
                                    programa: v.programa || v.especialidade || '',
                                    quantidade: parseInt(v.quantidade || v.vagas || 0),
                                    perfil: v.perfil || v.cota || 'Ampla Concorrência'
                                })),
                                cronograma: (raw.cronograma || raw.agenda || []).map(c => ({
                                    etapa: c.etapa || c.evento || '',
                                    instituicoes: c.instituicoes || [], // Array de siglas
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
                const insts = this.parsedData.instituicoes || [];
                const instsOk = insts.length > 0 && insts.every(inst => inst.id || inst.matchedId || inst.isNovo);
                
                if (!instsOk) {
                    Toast.error('Vínculo Obrigatório: Todas as instituições devem ser vinculadas ou marcadas como novas antes de prosseguir.');
                    return;
                }

                // Check programs too
                const progsOk = (!this.parsedData.programas || this.parsedData.programas.length === 0) || 
                                 this.parsedData.programas.every(p => p.matchedId || p.id);
                
                if (!progsOk) {
                    Toast.error('Vínculo de Programas: Todos os programas devem ser vinculados ao catálogo oficial.');
                    return;
                }

                this.activeTab = 'validation';
                this.mount(this.container);
            });

            container.querySelectorAll('.btn-rebind-inst').forEach(btn => {
                btn.addEventListener('click', () => {
                    const idx = parseInt(btn.dataset.idx);
                    const inst = this.parsedData.instituicoes[idx];
                    if (inst) {
                        inst.id = null;
                        inst.matchedId = null;
                        inst.isNovo = false;
                        this.mount(this.container);
                    }
                });
            });

            container.querySelectorAll('.searchable-inst-container').forEach(searchInstContainer => {
                const idx = parseInt(searchInstContainer.dataset.idx);
                const inst = this.parsedData.instituicoes[idx];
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
                    name: `inst_select_${idx}`,
                    placeholder: 'Buscar instituição no catálogo...',
                    onChange: (selectedIds) => {
                        if (selectedIds && selectedIds.length > 0) {
                            const selectedId = selectedIds[0];
                            const selectedOption = this.allInstituicoes.find(i => i.id == selectedId);
                            if (selectedOption) {
                                inst.id = selectedId;
                                inst.matchedId = selectedId;
                                inst.nome = selectedOption.nome;
                                inst.sigla = selectedOption.sigla;
                                inst.isNovo = false;
                                inst.suggestions = null;
                                Toast.success(`Vínculo definido para: ${selectedOption.sigla}`);
                                this.mount(this.container);
                            }
                        }
                    }
                });
            });

            container.querySelectorAll('.btn-create-inst').forEach(btn => {
                btn.addEventListener('click', () => {
                    const idx = parseInt(btn.dataset.idx);
                    const inst = this.parsedData.instituicoes[idx];
                    if (inst) {
                        inst.isNovo = true;
                        inst.id = null;
                        inst.matchedId = null;
                        Toast.success('Esta instituição será criada como um novo registro.');
                        this.mount(this.container);
                    }
                });
            });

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
                                const oldName = this.parsedData.programas[idx].nome;
                                
                                this.parsedData.programas[idx].matchedId = selectedId;
                                this.parsedData.programas[idx].nome = selectedOption.especialidade;
                                this.parsedData.programas[idx].tipo = selectedOption.tipo || (selectedOption.acessoDireto ? 'acesso-direto' : 'pre-requisito');
                                this.parsedData.programas[idx].suggestions = null;
                                
                                // Cascata do nome do programa nas vagas vinculadas
                                if (oldName && this.parsedData.vagas) {
                                    this.parsedData.vagas.forEach(v => {
                                        if (v.programa === oldName) v.programa = selectedOption.especialidade;
                                    });
                                }
                                
                                Toast.success(`Programa vinculado a: ${selectedOption.especialidade}`);
                                this.mount(this.container);
                            }
                        }

                    }
                });
            });

            // Adicionar Programa via Modal
            const btnAddProg = container.querySelector('#btn-add-prog');
            if (btnAddProg) {
                btnAddProg.addEventListener('click', () => {
                    this.abrirModalAdicionarPrograma();
                });
            }


            container.querySelectorAll('.btn-remove-prog').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(btn.dataset.idx);
                    const prog = this.parsedData.programas[idx];
                    
                    if (prog && prog.nome && this.parsedData.vagas) {
                        this.parsedData.vagas = this.parsedData.vagas.filter(v => v.programa !== prog.nome);
                    }
                    
                    this.parsedData.programas.splice(idx, 1);
                    this.mount(this.container);
                });
            });


            // Adicionar Vaga por Programa
            container.querySelectorAll('.btn-quick-add-prog').forEach(btn => {
                btn.addEventListener('click', () => {
                    const nome = btn.dataset.nome;
                    if (!this.parsedData.programas.find(p => p.nome === nome)) {
                        this.parsedData.programas.push({
                            id: crypto.randomUUID?.() || Math.random().toString(36).substr(2),
                            nome: nome,
                            tipo: 'Acesso Direto'
                        });
                        Toast.success(`Programa "${nome}" adicionado com sucesso.`);
                        this.mount(this.container);
                    }
                });
            });

            container.querySelectorAll('.btn-add-vaga-prog').forEach(btn => {
                btn.addEventListener('click', () => {
                    const progNome = btn.dataset.progNome;
                    if (!this.parsedData.vagas) this.parsedData.vagas = [];
                    this.parsedData.vagas.push({
                        id: crypto.randomUUID?.() || Math.random().toString(36).substr(2),
                        programa: progNome,
                        perfil: 'Ampla Concorrência',
                        quantidade: 0
                    });
                    this.mount(this.container);
                });
            });


            container.querySelectorAll('.btn-remove-vaga').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(btn.dataset.idx);
                    this.parsedData.vagas.splice(idx, 1);
                    this.mount(this.container);
                });
            });

            // Adicionar Etapa
            const btnAddEtapa = container.querySelector('#btn-add-etapa');
            if (btnAddEtapa) {
                btnAddEtapa.addEventListener('click', () => {
                    if (!this.parsedData.cronograma) this.parsedData.cronograma = [];
                    this.parsedData.cronograma.push({
                        id: crypto.randomUUID?.() || Math.random().toString(36).substr(2),
                        etapa: '',
                        subetapa: '',
                        perfil: 'Comum a todos',
                        dataInicio: '',
                        dataFim: ''
                    });
                    this.mount(this.container);
                });
            }

            container.querySelectorAll('.btn-remove-etapa').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const idx = parseInt(btn.dataset.idx);
                    this.parsedData.cronograma.splice(idx, 1);
                    this.mount(this.container);
                });
            });

            // Sincronizar dados do rascunho com o estado parsedData
            container.querySelectorAll('.draft-container input, .draft-container select').forEach(el => {
                el.addEventListener('input', (e) => {
                    const idx = parseInt(e.target.dataset.idx);
                    const card = e.target.closest('.card');

                    if (!isNaN(idx)) {
                        if (e.target.classList.contains('edit-vaga-programa')) {
                            this.parsedData.vagas[idx].programa = e.target.value;
                        } else if (e.target.classList.contains('edit-vaga-perfil')) {
                            this.parsedData.vagas[idx].perfil = e.target.value;
                        } else if (e.target.classList.contains('edit-vaga-qtd')) {
                            this.parsedData.vagas[idx].quantidade = parseInt(e.target.value) || 0;
                        } else if (e.target.classList.contains('edit-etapa')) {
                            this.parsedData.cronograma[idx].etapa = e.target.value;
                        } else if (e.target.classList.contains('edit-subetapa')) {
                            this.parsedData.cronograma[idx].subetapa = e.target.value;
                        } else if (e.target.classList.contains('edit-perfil')) {
                            this.parsedData.cronograma[idx].perfil = e.target.value;
                        } else if (e.target.classList.contains('edit-inicio')) {
                            this.parsedData.cronograma[idx].dataInicio = e.target.value;
                        } else if (e.target.classList.contains('edit-fim')) {
                            this.parsedData.cronograma[idx].dataFim = e.target.value;
                        }
                    } else if (card && card.querySelector('h3').textContent.includes('Instituição')) {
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

    abrirModalAdicionarPrograma() {
        const title = 'Ofertar Programa (Vagas)';
        
        // Coleta perfis únicos do rascunho
        const uniquePerfis = [...new Set([
            ...(this.parsedData.vagas || []).map(v => v.perfil),
            ...(this.parsedData.cronograma || []).map(c => c.perfil)
        ].filter(Boolean))];
        
        if (uniquePerfis.length === 0) uniquePerfis.push('Ampla Concorrência');

        const htmlPerfis = uniquePerfis.map(p => `
            <div class="form-group" style="margin-bottom: 1rem;">
                <label class="form-label" style="font-weight: 600; font-size: 0.85rem; color: var(--text-main); margin-bottom: 0.25rem; display: block;">${p}</label>
                <input type="number" class="form-control form-control-sm vacancy-input" name="perfil_${p}" min="0" value="0" style="width: 100%;">
            </div>
        `).join('');

        const body = `
            <form id="form-vagas" class="space-y-4" style="padding: 0.5rem;">
                <div class="form-group" style="margin-bottom: 1.5rem;">
                    <label class="form-label" style="font-weight: 700; color: var(--text-main); margin-bottom: 0.5rem; display: block;">Especialidade / Programa <span class="text-danger">*</span></label>
                    <div id="vagas-searchable-container" style="color: var(--text-main);"></div>
                </div>
                
                <div class="space-y-4 mt-6 p-4 bg-slate-50 border border-border-color rounded-xl" style="background: var(--slate-50); padding: 1rem; border: 1px solid var(--border-color); border-radius: 12px;">
                    <p class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3" style="font-size: 0.75rem; color: var(--slate-500); font-weight: bold; text-transform: uppercase; margin-bottom: 0.75rem;">Distribuição por Perfil</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 1rem;">
                        ${htmlPerfis}
                    </div>
                </div>
            </form>
        `;

        const footer = `
            <div style="display: flex; gap: 1rem; width: 100%; justify-content: flex-end;">
                <button class="btn btn-secondary" id="modal-cancelar" style="padding: 0.5rem 1.5rem;">Cancelar</button>
                <button class="btn btn-primary" id="modal-salvar" style="padding: 0.5rem 2rem;">Adicionar</button>
            </div>
        `;

        let selectedProgId = null;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => {
                const dados = modal.getFormData('#form-vagas');
                if (!selectedProgId) {
                    Toast.error('Selecione uma especialidade.');
                    return;
                }

                const progOficial = this.allProgramas.find(pr => pr.id == selectedProgId);
                if (!progOficial) {
                    Toast.error('Programa inválido.');
                    return;
                }

                if (!this.parsedData.programas) this.parsedData.programas = [];
                if (!this.parsedData.vagas) this.parsedData.vagas = [];

                // Verifica se o programa já existe no rascunho
                const jaExiste = this.parsedData.programas.some(p => p.nome === progOficial.especialidade);
                if (jaExiste) {
                    Toast.error('Este programa já foi adicionado ao rascunho.');
                    return;
                }

                // Adiciona o programa
                this.parsedData.programas.push({
                    id: crypto.randomUUID?.() || Math.random().toString(36).substr(2),
                    nome: progOficial.especialidade,
                    tipo: progOficial.tipo || (progOficial.acessoDireto ? 'acesso-direto' : 'pre-requisito'),
                    matchedId: progOficial.id
                });

                // Adiciona as vagas
                let totalVagasAdicionadas = 0;
                uniquePerfis.forEach(p => {
                    const qty = parseInt(dados[`perfil_${p}`]) || 0;
                    if (qty > 0) {
                        this.parsedData.vagas.push({
                            id: crypto.randomUUID?.() || Math.random().toString(36).substr(2),
                            programa: progOficial.especialidade,
                            perfil: p,
                            quantidade: qty
                        });
                        totalVagasAdicionadas++;
                    }
                });

                Toast.success(`Programa ${progOficial.especialidade} adicionado com ${totalVagasAdicionadas} vaga(s).`);
                modal.close();
                this.mount(this.container);
            }
        });

        // Inicializa o SearchableSelect dentro do modal
        const searchableContainer = document.getElementById('vagas-searchable-container');
        if (searchableContainer) {
            new SearchableSelect(searchableContainer, {
                options: this.allProgramas.map(p => ({ id: p.id, label: p.especialidade })),
                name: 'programaId',
                multiple: false,
                placeholder: 'Buscar especialidade...',
                onChange: (ids) => {
                    if (ids && ids.length > 0) {
                        selectedProgId = ids[0];
                    }
                }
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
                    <input type="password" id="current-api-key" class="form-input" placeholder="Chave de acesso..." value="${tempKeys[p.id] || ''}">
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
        const result = await BatchNormalizationService.autoCorrectData(this.parsedData);
        this.parsedData = result.parsedData;
        this.allProgramas = result.allProgramas;
        this.allInstituicoes = result.allInstituicoes;

        if (result.correctionsCount > 0) {
            Toast.success(`${result.correctionsCount} campos foram normalizados automaticamente.`);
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
        if (code === 'VAGA_PROGRAMA_MISMATCH') {
            this._handleVagaProgramaMismatch(context);
            return false; // Não renderiza ainda, o modal cuidará disso
        }
        return BatchNormalizationService.applyQuickFix(code, context, this.parsedData);
    }

    /**
     * Abre modal para o usuário decidir como resolver a falta de um programa.
     * @param {Object} context 
     */
    _handleVagaProgramaMismatch(context) {
        const vaga = this.parsedData.vagas[context.index];
        const nomeVaga = context.programa;
        
        // Encontra similaridades no rascunho atual
        const similarities = this.parsedData.programas.map(p => ({
            nome: p.nome,
            sim: similaridade(p.nome, nomeVaga)
        })).filter(s => s.sim > 0.4).sort((a,b) => b.sim - a.sim);

        const content = `
            <div style="padding: 1rem;">
                <p class="mb-4">A vaga refere-se a <strong>"${nomeVaga}"</strong>, mas este programa não está listado no rascunho do edital.</p>
                
                <div style="display: flex; flex-direction: column; gap: 0.75rem;">
                    <p class="text-xs font-bold uppercase text-muted mb-1">Opções Disponíveis:</p>
                    
                    ${similarities.map(s => `
                        <button class="btn btn-outline btn-select-prog" data-nome="${s.nome}" style="justify-content: flex-start; text-align: left; padding: 1rem; height: auto; width: 100%;">
                            <div>
                                <div style="font-weight: 700;"><i class="ph ph-link"></i> Vincular a: "${s.nome}"</div>
                                <div class="text-xs text-muted">Corrigir o nome na vaga para coincidir com o programa existente.</div>
                            </div>
                        </button>
                    `).join('')}

                    <button class="btn btn-primary btn-add-new-prog" style="justify-content: flex-start; text-align: left; padding: 1rem; height: auto; width: 100%; background: var(--success); border-color: var(--success);">
                        <div>
                            <div style="font-weight: 700;"><i class="ph ph-plus-circle"></i> Criar Novo Programa: "${nomeVaga}"</div>
                            <div class="text-xs" style="opacity: 0.9;">Adicionar esta especialidade à lista de programas do edital.</div>
                        </div>
                    </button>
                </div>
            </div>
        `;

        modal.open('Resolver Pendência de Programa', content, `
            <button class="btn btn-ghost" id="modal-cancel-btn">Cancelar</button>
        `, {
            '.btn-select-prog': (e) => {
                const targetNome = e.target.closest('.btn-select-prog').dataset.nome;
                vaga.programa = targetNome;
                modal.close();
                this.mount(this.container);
                Toast.success(`Vaga vinculada a "${targetNome}"`);
            },
            '.btn-add-new-prog': () => {
                if (!this.parsedData.programas.find(p => p.nome === nomeVaga)) {
                    this.parsedData.programas.push({
                        id: crypto.randomUUID?.() || Math.random().toString(36).substr(2),
                        nome: nomeVaga,
                        tipo: 'Acesso Direto'
                    });
                }
                modal.close();
                this.mount(this.container);
                Toast.success(`Programa "${nomeVaga}" adicionado ao rascunho.`);
            },
            '#modal-cancel-btn': () => modal.close()
        });
    }
}