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
                <div class="form-group relative">
                    <label class="form-label">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search" placeholder="Digite pelo menos 3 letras..." required autocomplete="off">
                    <div id="inst-results" class="autocomplete-results"></div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Ano <br/> (considere o início das aulas de residência) * </label>
                        <input type="number" class="form-input" name="ano" required min="${new Date().getFullYear() - 5}" max="${new Date().getFullYear() + 5}" value="${new Date().getFullYear()}">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Semestre (considere o início das aulas de residência) *</label>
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
            <form id="form-certame">
                <div class="form-group relative">
                    <label class="form-label">Instituição *</label>
                    <input type="text" class="form-input" id="inst-search" value="${instValor}" placeholder="Digite pelo menos 3 letras..." required autocomplete="off">
                    <div id="inst-results" class="autocomplete-results"></div>
                </div>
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

        this._setupAutocomplete('inst-search', 'inst-results', instituicoes);
    },

    /**
     * Processa o salvamento (criação ou edição) via VotacaoService.
     * @private
     */
    async _handleSave(certameId, instituicoes) {
        const dados = modal.getFormData('#form-certame');
        if (!dados) return;

        const nomeBusca = document.getElementById('inst-search')?.value?.trim().toLowerCase() || '';
        const instituicao = instituicoes.find(i => {
            const nome = (i.nome || '').toLowerCase();
            const sigla = (i.sigla || '').toLowerCase();
            const completo = `${nome}${i.sigla ? ` (${sigla})` : ''}`;
            return nome === nomeBusca || sigla === nomeBusca || completo === nomeBusca;
        });

        if (!instituicao) {
            Toast.error('Selecione uma instituição válida da lista.');
            return;
        }

        const anoAtual = new Date().getFullYear();
        if (parseInt(dados.ano) < anoAtual) {
            Toast.error(`Não é possível cadastrar certames de anos anteriores a ${anoAtual}.`);
            return;
        }

        if (!dados.justificativa || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória (mínimo 5 caracteres).');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            const payload = {
                instituicaoId: instituicao.id,
                ano: parseInt(dados.ano),
                semestre: parseInt(dados.semestre),
                taxaInscricao: dados.taxaInscricao ? parseFloat(dados.taxaInscricao) : null,
                editalUrl: dados.editalUrl.trim() || null,
                certameUrl: dados.certameUrl.trim() || null
            };

            const acao = certameId ? 'editar' : 'criar';
            await VotacaoService.propor('certames', acao, payload, certameId, usuarioId, dados.justificativa.trim());

            Toast.success('Ação registrada! Aguardando votação.');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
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
                    input.value = res.dataset.valor;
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
