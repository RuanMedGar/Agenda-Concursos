/**
 * @file VagasForm.js
 * @description Componente para gerenciamento de vagas de programas em um certame.
 */

import { modal } from '../../ui/Modal.js';
import { Toast } from '../../ui/Toast.js';
import { SearchableSelect } from '../../ui/SearchableSelect.js';
import { VotacaoService } from '../../../db/services/VotacaoService.js';
import { CertameProgramasDAO } from '../../../db/daos/CertameProgramasDAO.js';
import { PageUtils } from '../../../utils/pageUtils.js';

export const VagasForm = {
    /**
     * Abre o modal para ofertar um novo programa (vagas).
     * @param {Object} certame - Objeto do certame completo.
     * @param {Array} perfis - Perfis do certame.
     * @param {Array} programas - Lista total de programas para busca.
     * @param {Array} instituicoes - Lista total de instituições.
     */
    openCreate(certame, perfis, programas, instituicoes) {
        const certameId = certame.id;
        // Filtra apenas as instituições que participam deste certame
        const idsParticipantes = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
        const instParticipantes = instituicoes.filter(i => idsParticipantes.includes(i.id));

        const title = 'Ofertar Programa (Vagas)';
        const htmlPerfis = perfis.map(p => `
            <div class="form-group" >
                <label class="form-label">${PageUtils.escapeHtml(p.nome)}</label>
                <input type="number" class="form-input vacancy-input" name="perfil_${p.id}" min="0" value="0">
            </div>
        `).join('');

        const body = `
            <form id="form-vagas" >
                <div class="form-group">
                    <label class="form-label">Instituição Responsável *</label>
                    <select class="form-select" name="instituicaoId" required>
                        ${instParticipantes.length > 1 ? '<option value="">Selecione o Hospital...</option>' : ''}
                        ${instParticipantes.map(i => `
                            <option value="${i.id}">${i.sigla || i.nome}</option>
                        `).join('')}
                    </select>
                </div>

                <div class="form-group">
                    <label class="form-label">Especialidade / Programa *</label>
                    <div id="vagas-searchable-container"></div>
                </div>
                
                <div class="space-y-4 mt-6 p-4 bg-white/5 border border-white/10 rounded-xl">
                    <p class="text-sm font-bold text-muted uppercase tracking-wider">Distribuição por Perfil</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        ${htmlPerfis}
                    </div>
                </div>

                <div class="form-group border-t border-white/5 pt-4 mt-4">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Ex: De acordo com o edital retificado..." required maxlength="140"></textarea>
                </div>
            </form>
        `;

        const footer = `
            <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-salvar">Propor Vagas</button>
        `;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => this._handleSave(null, certameId)
        });

        const searchableContainer = document.getElementById('vagas-searchable-container');
        if (searchableContainer) {
            new SearchableSelect(searchableContainer, {
                options: programas.map(p => ({ id: p.id, label: p.especialidade })),
                name: 'programaId',
                multiple: false,
                placeholder: 'Buscar especialidade...'
            });
        }
    },

    /**
     * Abre o modal para edição de vagas.
     * @param {string} ofertaId 
     * @param {Array} perfis - Perfis do certame.
     */
    async openEdit(ofertaId, perfis) {
        try {
            const oferta = await CertameProgramasDAO.buscarPorId(ofertaId);
            if (!oferta) {
                Toast.error('Registro de vagas não encontrado.');
                return;
            }

            const dist = oferta.distribuicaoVagas || {};
            const htmlPerfis = perfis.map(p => `
                <div class="form-group">
                    <label class="form-label">${PageUtils.escapeHtml(p.nome)}</label>
                    <input type="number" class="form-input vacancy-input" name="perfil_${p.id}" min="0" value="${dist[p.id] || 0}">
                </div>
            `).join('');

            const title = 'Editar Vagas';
            const body = `
                <form id="form-vagas-edit" class="space-y-4">
                    <div class="p-4 bg-white/5 border border-white/10 rounded-xl">
                        <p class="text-sm font-bold text-muted uppercase tracking-wider mb-4">Atualizar Vagas</p>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            ${htmlPerfis}
                        </div>
                    </div>
                    <div class="form-group border-t border-white/5 pt-4 mt-4">
                        <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                        <textarea class="form-textarea" name="justificativa" placeholder="Motivo da alteração..." required maxlength="140"></textarea>
                    </div>
                </form>
            `;

            const footer = `
                <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
                <button class="btn btn-primary" id="modal-salvar">Salvar Alterações</button>
            `;

            modal.open(title, body, footer, {
                '#modal-cancelar': () => modal.close(),
                '#modal-salvar': () => this._handleSave(ofertaId, oferta.certameId)
            });
        } catch (error) {
            Toast.error('Erro ao carregar dados: ' + error.message);
        }
    },

    /**
     * Propõe a remoção de vagas de um programa.
     * @param {string} ofertaId 
     */
    async proposeDelete(ofertaId) {
        const justificativa = await modal.confirmJustification(
            'Remover Vagas do Programa',
            'Você está propondo a remoção deste programa e suas vagas deste certame. Esta ação requer aprovação da rede.'
        );

        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('certame_programas', 'deletar', null, ofertaId, usuarioId, justificativa.trim());
            Toast.success('Proposta de remoção enviada! Aguardando votação.');
        } catch (error) {
            Toast.error(error.message);
        }
    },

    /**
     * Processa o salvamento (criação ou edição).
     * @private
     */
    async _handleSave(ofertaId, certameId) {
        const formId = ofertaId ? '#form-vagas-edit' : '#form-vagas';
        const dados = modal.getFormData(formId);
        if (!dados) return;

        const justificativa = dados.justificativa;
        const programaId = dados.programaId;
        const instituicaoId = dados.instituicaoId;

        const distribuicaoVagas = {};
        let totalVagas = 0;

        Object.keys(dados).forEach(key => {
            if (key.startsWith('perfil_')) {
                const id = key.replace('perfil_', '');
                const val = parseInt(dados[key]) || 0;
                distribuicaoVagas[id] = val;
                totalVagas += val;
            }
        });

        if (!ofertaId && !programaId) {
            Toast.error('Selecione uma especialidade.');
            return;
        }

        if (totalVagas <= 0) {
            Toast.error('Informe pelo menos uma vaga.');
            return;
        }

        if (!justificativa || justificativa.trim().length < 5) {
            Toast.error('A justificativa deve ter pelo menos 5 caracteres.');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            const payload = {
                vagas: totalVagas,
                distribuicaoVagas
            };

            if (!ofertaId) {
                payload.certameId = certameId;
                payload.programaId = programaId;
                payload.instituicaoId = instituicaoId;
            }

            const acao = ofertaId ? 'editar' : 'criar';
            await VotacaoService.propor('certame_programas', acao, payload, ofertaId, usuarioId, justificativa.trim());

            Toast.success(ofertaId ? 'Alteração registrada!' : 'Proposta de vagas registrada!');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    },


};
