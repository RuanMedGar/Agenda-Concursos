/**
 * @file PerfilForm.js
 * @description Componente para gerenciamento de perfis de candidatos em um certame.
 */

import { modal } from '../../ui/Modal.js';
import { Toast } from '../../ui/Toast.js';
import { VotacaoService } from '../../../db/services/VotacaoService.js';
import { PageUtils } from '../../../utils/pageUtils.js';

export const PerfilForm = {
    /**
     * Abre o modal para propor um novo perfil.
     * @param {string} certameId 
     */
    openCreate(certameId) {
        const title = 'Propor Novo Perfil';
        const body = `
            <form id="form-perfil-create" class="space-y-4">
                <div class="form-group">
                    <label class="form-label">Nome do Perfil <span class="text-danger">*</span></label>
                    <input type="text" class="form-input" name="nome" placeholder="Ex: Cotas Indígenas, Bônus PROV..." required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao" placeholder="Breve explicação sobre quem se enquadra..."></textarea>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Referência no edital..." required maxlength="140"></textarea>
                </div>
            </form>
        `;

        const footer = `
            <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-salvar">Propor Perfil</button>
        `;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => this._handleSave(null, certameId)
        });
    },

    /**
     * Abre o modal para editar um perfil existente.
     * @param {string} certameId 
     * @param {Object} perfil 
     */
    openEdit(certameId, perfil) {
        const title = 'Editar Perfil';
        const body = `
            <form id="form-perfil-edit" class="space-y-4">
                <div class="form-group">
                    <label class="form-label">Nome do Perfil <span class="text-danger">*</span></label>
                    <input type="text" class="form-input" name="nome" value="${PageUtils.escapeHtml(perfil.nome)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao" placeholder="Breve explicação...">${PageUtils.escapeHtml(perfil.descricao || '')}</textarea>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Por que alterar?" required maxlength="140"></textarea>
                </div>
            </form>
        `;

        const footer = `
            <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-salvar">Propor Mudança</button>
        `;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => this._handleSave(perfil.id, certameId)
        });
    },

    /**
     * Propõe a exclusão de um perfil.
     * @param {string} perfilId 
     */
    async proposeDelete(perfilId) {
        const justificativa = await modal.confirmJustification(
            'Excluir Perfil',
            'Você está propondo a exclusão deste perfil. Isso pode afetar etapas e vagas vinculadas a ele. Esta ação requer aprovação da rede.'
        );

        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('perfis', 'deletar', {}, perfilId, usuarioId, justificativa.trim());
            Toast.success('Proposta de exclusão registrada! Aguardando votação.');
        } catch (error) {
            Toast.error(error.message);
        }
    },

    /**
     * Processa o salvamento (criação ou edição).
     * @private
     */
    async _handleSave(perfilId, certameId) {
        const formId = perfilId ? '#form-perfil-edit' : '#form-perfil-create';
        const dados = modal.getFormData(formId);
        if (!dados) return;

        if (!dados.nome?.trim() || !dados.justificativa?.trim()) {
            Toast.error('Nome e justificativa são obrigatórios.');
            return;
        }

        if (dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa deve ter pelo menos 5 caracteres.');
            return;
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            const payload = {
                certameId,
                nome: dados.nome.trim(),
                descricao: dados.descricao || null
            };

            const acao = perfilId ? 'editar' : 'criar';
            await VotacaoService.propor('perfis', acao, payload, perfilId, usuarioId, dados.justificativa.trim());

            Toast.success(perfilId ? 'Proposta de alteração registrada!' : 'Proposta de perfil registrada!');
            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    },


};
