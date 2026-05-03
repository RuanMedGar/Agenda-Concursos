/**
 * @file CertameForm.js
 * @description Componente para gerenciamento de formulários de Certame (Criação/Edição).
 */

import { modal } from '../../ui/Modal.js';
import { Toast } from '../../ui/Toast.js';
import { VotacaoService } from '../../../db/services/VotacaoService.js';

export const CertameForm = {
    /**
     * Abre o modal para criação de um novo certame.
     * @param {Array} instituicoes - Lista de instituições para o autocomplete.
     */
    openCreate(instituicoes) {
        const title = 'Novo Certame';
        const body = `
            <form id="form-certame">
                <div class="form-group mb-4">
                    <label class="form-label font-semibold mb-2 block">Este é um Edital Unificado?</label>
                    <div class="button-group">
                        <label>
                            <input type="radio" name="isUnificadoRadio" value="nao" checked id="radio-unificado-nao"> 
                            <span>Não (Instituição Única)</span>
                        </label>
                        <label>
                            <input type="radio" name="isUnificadoRadio" value="sim" id="radio-unificado-sim"> 
                            <span>Sim (Várias Instituições)</span>
                        </label>
                    </div>
                </div>
                <div class="form-group" id="group-nome-processo" style="display: none;">
                    <label class="form-label">Nome do Processo (Ex: ENAMED, PSU-MG) <span class="text-danger">*</span></label>
                    <input type="text" class="form-input" name="nome" placeholder="Nome identificador do edital">
                </div>
                <div class="form-group relative">
                    <label class="form-label" id="label-instituicao">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search" placeholder="Digite pelo menos 3 letras..." autocomplete="off">
                    <div id="inst-results" class="autocomplete-results"></div>
                </div>
                <div id="selected-instituicoes" class="searchable-select-chips mb-3"></div>
                <input type="hidden" id="instituicoes-ids" name="instituicoesIds">
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label"> Ano do início da residência * </label>
                        <input type="number" class="form-input" name="ano" required min="${new Date().getFullYear() - 5}" max="${new Date().getFullYear() + 5}" value="${new Date().getFullYear() + 1}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Semestre do início da residência *</label>
                        <select class="form-select" name="semestre" required>
                            <option value="1">1º Semestre</option>
                            <option value="2">2º Semestre</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Taxa de Inscrição</label>
                        <input type="number" class="form-input" name="taxaInscricao" step="0.01" min="0">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Link do Edital *</label>
                        <input type="url" class="form-input" name="editalUrl" placeholder="https://..." required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Link do Certame (Banca/Página Oficial)</label>
                    <input type="url" class="form-input" name="certameUrl" placeholder="https://...">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo da criação deste certame..." required maxlength="140"></textarea>
                </div>
            </form>
        `;
        const footer = `
            <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-salvar">Salvar</button>
        `;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => this._handleSave(null, instituicoes)
        });

        this._setupUnifiedLogic();
        this._setupAutocomplete('inst-search', 'inst-results', instituicoes);
    },

    /**
     * Abre o modal para edição de um certame existente.
     * @param {Object} certame - Objeto do certame a editar.
     * @param {Array} instituicoes - Lista de instituições para o autocomplete.
     */
    openEdit(certame, instituicoes) {
        const instAtual = instituicoes.find(i => i.id === certame.instituicaoId);
        const instValor = instAtual ? `${instAtual.nome}${instAtual.sigla ? ` (${instAtual.sigla})` : ''}` : '';

        const title = 'Editar Certame';
        const body = `
                <div class="form-group mb-4">
                    <label class="form-label font-semibold mb-2 block">Este é um Edital Unificado?</label>
                    <div class="button-group">
                        <label>
                            <input type="radio" name="isUnificadoRadio" value="nao" ${!certame.isUnificado ? 'checked' : ''} id="radio-unificado-nao"> 
                            <span>Não (Instituição Única)</span>
                        </label>
                        <label>
                            <input type="radio" name="isUnificadoRadio" value="sim" ${certame.isUnificado ? 'checked' : ''} id="radio-unificado-sim"> 
                            <span>Sim (Várias Instituições)</span>
                        </label>
                    </div>
                </div>
                <div class="form-group" id="group-nome-processo" style="display: ${certame.isUnificado ? 'block' : 'none'};">
                    <label class="form-label">Nome do Processo (Ex: ENAMED, PSU-MG) <span class="text-danger">*</span></label>
                    <input type="text" class="form-input" name="nome" value="${certame.nome || ''}" placeholder="Nome identificador do edital">
                </div>
                <div class="form-group relative">
                    <label class="form-label" id="label-instituicao">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search" placeholder="Digite pelo menos 3 letras..." autocomplete="off">
                    <div id="inst-results" class="autocomplete-results"></div>
                </div>
                <div id="selected-instituicoes" class="flex flex-wrap gap-2 mb-3"></div>
                <input type="hidden" id="instituicoes-ids" name="instituicoesIds">
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Ano *</label>
                        <input type="number" class="form-input" name="ano" required min="${new Date().getFullYear() - 5}" max="${new Date().getFullYear() + 5}" value="${certame.ano}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Semestre *</label>
                        <select class="form-select" name="semestre" required>
                            <option value="1" ${certame.semestre === 1 ? 'selected' : ''}>1º Semestre</option>
                            <option value="2" ${certame.semestre === 2 ? 'selected' : ''}>2º Semestre</option>
                        </select>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Taxa de Inscrição</label>
                        <input type="number" class="form-input" name="taxaInscricao" step="0.01" min="0" value="${certame.taxaInscricao || ''}">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Link do Edital *</label>
                        <input type="url" class="form-input" name="editalUrl" value="${certame.editalUrl || ''}" required>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Link do Certame (Banca/Página Oficial)</label>
                    <input type="url" class="form-input" name="certameUrl" value="${certame.certameUrl || ''}">
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
        `;
        const footer = `
            <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-salvar">Salvar Alterações</button>
        `;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => this._handleSave(certame.id, instituicoes)
        });

        this._setupUnifiedLogic(certame);
        this._setupAutocomplete('inst-search', 'inst-results', instituicoes);

        // Pre-carregar instituições selecionadas
        const ids = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
        ids.forEach(id => {
            const inst = instituicoes.find(i => i.id === id);
            if (inst) this._addInstituicaoTag(inst);
        });
    },

    /**
     * Processa o salvamento (criação ou edição) via VotacaoService.
     * @private
     */
    async _handleSave(certameId, instituicoes) {
        const dados = modal.getFormData('#form-certame');
        if (!dados) return;

        const isUnificado = dados.isUnificadoRadio === 'sim';
        const nome = isUnificado ? (dados.nome?.trim() || null) : null;
        const instIdsStr = document.getElementById('instituicoes-ids')?.value || '';
        const instituicoesIds = instIdsStr ? instIdsStr.split(',') : [];

        if (instituicoesIds.length === 0) {
            Toast.error('Selecione pelo menos uma instituição.');
            return;
        }

        if (isUnificado && (!nome || nome.length < 3)) {
            Toast.error('Editais unificados precisam de um nome descritivo (mín. 3 caracteres).');
            return;
        }

        const anoAtual = new Date().getFullYear();
        if (parseInt(dados.ano) < anoAtual - 1) {
            Toast.error(`Não é possível cadastrar certames muito antigos.`);
            return;
        }

        if (!dados.justificativa || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória (mínimo 5 caracteres).');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            const certameObj = {
                id: certameId,
                nome,
                isUnificado,
                instituicoesIds,
                // Mantemos instituicaoId para compatibilidade com buscas legadas simples
                instituicaoId: instituicoesIds[0],
                ano: parseInt(dados.ano),
                semestre: parseInt(dados.semestre),
                taxaInscricao: dados.taxaInscricao ? parseFloat(dados.taxaInscricao) : null,
                editalUrl: dados.editalUrl.trim() || null,
                certameUrl: dados.certameUrl.trim() || null
            };

            const acao = certameId ? 'editar' : 'criar';
            await VotacaoService.propor('certames', acao, certameObj, certameId, usuarioId, dados.justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    },

    /**
     * Configura a alternância entre modo unificado e individual.
     * @private
     */
    _setupUnifiedLogic(certame = null) {
        const radios = document.getElementsByName('isUnificadoRadio');
        const label = document.getElementById('label-instituicao');
        const searchInput = document.getElementById('inst-search');

        const updateUI = (isUnificado) => {
            label.textContent = isUnificado ? 'Instituições Participantes *' : 'Instituição *';

            const groupNome = document.getElementById('group-nome-processo');
            if (groupNome) groupNome.style.display = isUnificado ? 'block' : 'none';

            const idsStr = document.getElementById('instituicoes-ids').value;
            const ids = idsStr ? idsStr.split(',') : [];
            if (!isUnificado && ids.length > 1) {
                Toast.info('Modo de Instituição Única selecionado. Apenas a primeira será mantida.');
                const primeiroId = ids[0];
                document.getElementById('selected-instituicoes').innerHTML = '';
                document.getElementById('instituicoes-ids').value = primeiroId;
                // Re-adiciona a tag para o primeiro
                const inst = this._allInstituicoes?.find(i => i.id === primeiroId);
                if (inst) this._addInstituicaoTag(inst);
            }
        };

        radios.forEach(r => {
            r.addEventListener('change', (e) => updateUI(e.target.value === 'sim'));
        });

        if (certame) {
            updateUI(certame.isUnificado);
        }
    },

    /**
     * Adiciona uma tag visual de instituição selecionada.
     */
    _addInstituicaoTag(inst) {
        const container = document.getElementById('selected-instituicoes');
        const hiddenInput = document.getElementById('instituicoes-ids');
        const isUnificado = Array.from(document.getElementsByName('isUnificadoRadio')).find(r => r.checked)?.value === 'sim';

        const ids = hiddenInput.value ? hiddenInput.value.split(',') : [];

        if (ids.includes(inst.id)) return;

        if (!isUnificado) {
            // No modo individual, limpa o anterior antes de adicionar
            container.innerHTML = '';
            ids.length = 0;
        }

        ids.push(inst.id);
        hiddenInput.value = ids.join(',');

        const tag = document.createElement('div');
        tag.className = 'ss-chip';
        tag.innerHTML = `
            <span>${inst.sigla || inst.nome}</span>
            <button type="button" data-id="${inst.id}">✖</button>
        `;

        tag.querySelector('button').addEventListener('click', (e) => {
            const idToRemove = e.target.dataset.id;
            const currentIds = hiddenInput.value.split(',').filter(id => id !== idToRemove);
            hiddenInput.value = currentIds.join(',');
            tag.remove();
        });

        container.appendChild(tag);
        document.getElementById('inst-search').value = '';
    },

    /**
     * Helper para configurar o autocomplete de instituições.
     * @private
     */
    _setupAutocomplete(inputId, resultsId, instituicoes) {
        const input = document.getElementById(inputId);
        const results = document.getElementById(resultsId);
        if (!input || !results) return;

        input.addEventListener('input', () => {
            const termo = input.value.trim().toLowerCase();
            if (termo.length < 3) {
                results.innerHTML = '';
                results.style.display = 'none';
                return;
            }

            const filtradas = instituicoes.filter(i =>
                i.nome.toLowerCase().includes(termo) ||
                (i.sigla && i.sigla.toLowerCase().includes(termo))
            );

            if (filtradas.length === 0) {
                results.innerHTML = '<div class="p-3 text-neutral text-sm">Nenhuma instituição encontrada</div>';
                results.style.display = 'block';
                return;
            }

            results.innerHTML = filtradas.map(i => {
                const display = `${i.nome}${i.sigla ? ` (${i.sigla})` : ''}`;
                return `
                    <div class="autocomplete-result" data-valor="${display}">
                        <span class="autocomplete-result-nome">${i.nome}</span>
                        ${i.sigla ? `<span class="autocomplete-result-sigla">${i.sigla}</span>` : ''}
                    </div>
                `;
            }).join('');

            results.style.display = 'block';

            results.querySelectorAll('.autocomplete-result').forEach(res => {
                res.addEventListener('click', () => {
                    const termo = res.dataset.valor;
                    const inst = instituicoes.find(i =>
                        `${i.nome}${i.sigla ? ` (${i.sigla})` : ''}` === termo
                    );
                    if (inst) {
                        this._addInstituicaoTag(inst);
                    }
                    results.style.display = 'none';
                });
            });
        });

        document.addEventListener('click', (e) => {
            if (e.target !== input && !results.contains(e.target)) {
                results.style.display = 'none';
            }
        });
    }
};
