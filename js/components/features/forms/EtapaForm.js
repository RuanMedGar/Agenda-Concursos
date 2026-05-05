/**
 * @file EtapaForm.js
 * @description Componente para gerenciamento de formulários de Etapa (Criação/Edição/Exclusão).
 */

import { modal } from '../../ui/Modal.js';
import { Toast } from '../../ui/Toast.js';
import { VotacaoService } from '../../../db/services/VotacaoService.js';
import { EtapasDAO } from '../../../db/daos/EtapasDAO.js';
import { StorageService } from '../../../db/services/StorageService.js';

export const EtapaForm = {
    /**
     * Abre o modal para criação de uma nova etapa.
     * @param {Object} certame - Objeto do certame pai.
     * @param {string} etapaPaiId - ID da etapa pai (opcional).
     * @param {Array} perfis - Lista de perfis do certame.
     * @param {Array} etapasExistentes - Lista de etapas já cadastradas para o certame.
     * @param {Array} instituicoes - Lista total de instituições.
     */
    async openCreate(certame, etapaPaiId = null, perfis = [], etapasExistentes = [], instituicoes = []) {
        const certameId = certame.id;
        const idsParticipantes = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
        const instParticipantes = instituicoes.filter(i => idsParticipantes.includes(i.id));

        const title = 'Nova Etapa';
        const body = `
            <form id="form-etapa">
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao"></textarea>
                </div>
                <div class="form-row">
                    <div class="form-group" style="flex: 2;">
                        <label class="form-label">Agrupar sob (Etapa Pai)?</label>
                        <select class="form-select" name="etapaPaiId">
                            <option value="">Nenhuma (etapa raiz)</option>
                            ${etapasExistentes.map(e => `<option value="${e.id}" ${e.id === etapaPaiId ? 'selected' : ''}>${this._escapeHtml(e.nome)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group" style="flex: 1;">
                        <label class="form-label text-nowrap">Ordem cronológica</label>
                        <input type="number" class="form-input" name="ordem" value="0" min="0">
                    </div>
                </div>
                <hr class="my-4">
                <div class="form-group">
                    <label class="form-label font-semibold mb-2 block">Tipo de Data</label>
                    <div class="button-group">
                        <label>
                            <input type="radio" name="tipoData" value="periodo" checked onchange="document.getElementById('container-datas-periodo').style.display='block'; document.getElementById('container-data-unica').style.display='none';"> 
                            <span>Período</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoData" value="unica" onchange="document.getElementById('container-datas-periodo').style.display='none'; document.getElementById('container-data-unica').style.display='block';"> 
                            <span>Evento Pontual</span>
                        </label>
                    </div>
                </div>

                <div id="container-datas-periodo">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Data de Início</label>
                            <input type="date" class="form-input" id="etapa-data-inicio" name="dataInicio" value="${new Date().toISOString().slice(0, 10)}">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Data de Fim</label>
                            <input type="date" class="form-input" id="etapa-data-fim" name="dataFim">
                        </div>
                    </div>
                </div>

                <div id="container-data-unica" style="display: none;">
                    <div class="form-row">
                        <div class="form-group" style="flex: 2;">
                            <label class="form-label">Data (evento pontual)</label>
                            <input type="date" class="form-input" name="dataUnica" value="${new Date().toISOString().slice(0, 10)}">
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label class="form-label">Hora</label>
                            <input type="time" class="form-input" name="horaUnica" value="08:00">
                        </div>
                    </div>
                </div>
                <div class="form-group p-3 bg-white/5 border border-white/10 rounded mb-3">
                    <label class="form-label mb-2">Perfis Aplicáveis <span class="text-danger">*</span></label>
                    <div class="space-y-1 mt-2">
                        <label class="flex items-center gap-2 mb-2 pb-2 border-b border-white/10 p-1 hover:bg-white/5 rounded cursor-pointer">
                            <input type="checkbox" name="perfil" value="GERAL" id="cb-perfil-geral" checked>
                            <span class="text-sm font-bold">Comum a todos (Ampla Concorrência)</span>
                        </label>
                        <div id="grupo-perfis-especificos" class="space-y-1">
                            ${this._renderPerfisCheckboxes(perfis, [])}
                        </div>
                    </div>
                </div>
                <div class="form-group p-3 bg-white/5 border border-white/10 rounded">
                    <label class="form-label mb-2">Hospitais Participantes <span class="text-danger">*</span></label>
                    <div class="space-y-1 mt-2">
                        <label class="flex items-center gap-2 mb-2 pb-2 border-b border-white/10 p-1 hover:bg-white/5 rounded cursor-pointer">
                            <input type="checkbox" name="instituicaoParticipante" value="TODOS" id="cb-inst-todos" checked>
                            <span class="text-sm font-bold">Comum a todos</span>
                        </label>
                        <div id="grupo-inst-especificas" class="space-y-1">
                            ${instParticipantes.map(i => `
                                <label class="flex items-center gap-2 p-1 hover:bg-white/5 rounded cursor-pointer">
                                    <input type="checkbox" name="instituicaoParticipante" value="${i.id}" class="cb-inst-especifica">
                                    <span class="text-sm">${i.sigla || i.nome}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Descreva o motivo deste marco..." required maxlength="140"></textarea>
                </div>
            </form>
        `;
        const footer = `
            <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-salvar">Salvar</button>
        `;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => this._handleSave(null, certameId)
        });

        this._bindPerfilCheckboxes();
        this._bindInstituicaoCheckboxes();
    },

    /**
     * Abre o modal para edição de uma etapa existente.
     * @param {Object} certame - Objeto do certame pai.
     * @param {Object} etapa - Objeto da etapa a editar.
     * @param {Array} perfis - Lista de perfis do certame.
     * @param {Array} etapasExistentes - Lista de etapas cadastradas.
     * @param {Array} instituicoes - Lista total de instituições.
     */
    openEdit(certame, etapa, perfis = [], etapasExistentes = [], instituicoes = []) {
        if (!etapa) {
            Toast.error('Erro: Dados da etapa não encontrados para edição.');
            return;
        }

        const certameId = certame.id;
        const idsParticipantes = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
        const instParticipantes = instituicoes.filter(i => idsParticipantes.includes(i.id));

        const splitDateTime = (isoString) => {
            if (!isoString) return { date: '', time: '' };
            const d = new Date(isoString);
            if (isNaN(d.getTime())) return { date: '', time: '' };
            const date = d.toISOString().slice(0, 10);
            const time = d.toTimeString().slice(0, 5);
            return { date, time };
        };

        const { date: valDataUnica, time: valHoraUnica } = splitDateTime(etapa.dataHoraUnica);
        const tipoData = etapa.dataHoraUnica ? 'unica' : 'periodo';

        const title = 'Editar Etapa';
        const body = `
            <form id="form-etapa">
                <div class="form-group">
                    <label class="form-label">Nome *</label>
                    <input type="text" class="form-input" name="nome" value="${this._escapeHtml(etapa.nome)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-textarea" name="descricao">${this._escapeHtml(etapa.descricao || '')}</textarea>
                </div>
                <div class="form-row">
                    <div class="form-group" style="flex: 2;">
                        <label class="form-label">Agrupar sob (Etapa Pai)?</label>
                        <select class="form-select" name="etapaPaiId">
                            <option value="">Nenhuma (etapa raiz)</option>
                            ${etapasExistentes
                                .filter(e => e.id !== etapa.id && e.etapaPaiId !== etapa.id) // Evita ciclos imediatos
                                .map(e => `<option value="${e.id}" ${e.id === etapa.etapaPaiId ? 'selected' : ''}>${this._escapeHtml(e.nome)}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group" style="flex: 1;">
                        <label class="form-label">Ordem</label>
                        <input type="number" class="form-input" name="ordem" value="${etapa.ordem || 0}" min="0">
                    </div>
                </div>
                <hr class="my-4">
                <div class="form-group">
                    <label class="form-label font-semibold mb-2 block">Tipo de Data</label>
                    <div class="button-group">
                        <label>
                            <input type="radio" name="tipoData" value="periodo" ${tipoData === 'periodo' ? 'checked' : ''} onchange="document.getElementById('container-datas-periodo-edit').style.display='block'; document.getElementById('container-data-unica-edit').style.display='none';"> 
                            <span>Período</span>
                        </label>
                        <label>
                            <input type="radio" name="tipoData" value="unica" ${tipoData === 'unica' ? 'checked' : ''} onchange="document.getElementById('container-datas-periodo-edit').style.display='none'; document.getElementById('container-data-unica-edit').style.display='block';"> 
                            <span>Evento Pontual</span>
                        </label>
                    </div>
                </div>

                <div id="container-datas-periodo-edit" style="display: ${tipoData === 'periodo' ? 'block' : 'none'};">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Data de Início</label>
                            <input type="date" class="form-input" name="dataInicio" value="${etapa.dataInicio ? new Date(etapa.dataInicio).toISOString().slice(0, 10) : ''}">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Data de Fim</label>
                            <input type="date" class="form-input" name="dataFim" value="${etapa.dataFim ? new Date(etapa.dataFim).toISOString().slice(0, 10) : ''}">
                        </div>
                    </div>
                </div>

                <div id="container-data-unica-edit" style="display: ${tipoData === 'unica' ? 'block' : 'none'};">
                    <div class="form-row">
                        <div class="form-group" style="flex: 2;">
                            <label class="form-label">Data (evento pontual)</label>
                            <input type="date" class="form-input" name="dataUnica" value="${valDataUnica}">
                        </div>
                        <div class="form-group" style="flex: 1;">
                            <label class="form-label">Hora</label>
                            <input type="time" class="form-input" name="horaUnica" value="${valHoraUnica || '08:00'}">
                        </div>
                    </div>
                </div>
                <div class="form-group p-3 bg-white/5 border border-white/10 rounded mb-3">
                    <label class="form-label mb-2">Perfis Aplicáveis <span class="text-danger">*</span></label>
                    <div class="space-y-1 mt-2">
                        <label class="flex items-center gap-2 mb-2 pb-2 border-b border-white/10 p-1 hover:bg-white/5 rounded cursor-pointer">
                            <input type="checkbox" name="perfil" value="GERAL" id="cb-perfil-geral" ${!etapa.perfil || etapa.perfil.length === 0 ? 'checked' : ''}>
                            <span class="text-sm font-bold">Comum a todos (Ampla Concorrência)</span>
                        </label>
                        <div id="grupo-perfis-especificos" class="space-y-1">
                            ${this._renderPerfisCheckboxes(perfis, etapa.perfil)}
                        </div>
                    </div>
                </div>
                <div class="form-group p-3 bg-white/5 border border-white/10 rounded">
                    <label class="form-label mb-2">Hospitais Participantes <span class="text-danger">*</span></label>
                    <div class="space-y-1 mt-2">
                        <label class="flex items-center gap-2 mb-2 pb-2 border-b border-white/10 p-1 hover:bg-white/5 rounded cursor-pointer">
                            <input type="checkbox" name="instituicaoParticipante" value="TODOS" id="cb-inst-todos" ${!etapa.instituicoesParticipantes || etapa.instituicoesParticipantes.length === 0 ? 'checked' : ''}>
                            <span class="text-sm font-bold">Comum a todos</span>
                        </label>
                        <div id="grupo-inst-especificas" class="space-y-1">
                            ${instParticipantes.map(i => `
                                <label class="flex items-center gap-2 p-1 hover:bg-white/5 rounded cursor-pointer">
                                    <input type="checkbox" name="instituicaoParticipante" value="${i.id}" class="cb-inst-especifica" ${etapa.instituicoesParticipantes && etapa.instituicoesParticipantes.includes(i.id) ? 'checked' : ''}>
                                    <span class="text-sm">${i.sigla || i.nome}</span>
                                </label>
                            `).join('')}
                        </div>
                    </div>
                </div>
                <div class="form-group border-t border-white/5 pt-3 mt-3">
                    <label class="form-label">Justificativa <span class="text-danger">*</span></label>
                    <textarea class="form-textarea" name="justificativa" placeholder="Motivo da alteração..." required maxlength="140"></textarea>
                </div>
            </form>
        `;
        const footer = `
            <button class="btn btn-secondary" id="modal-cancelar">Cancelar</button>
            <button class="btn btn-primary" id="modal-salvar">Salvar Alt.</button>
        `;

        modal.open(title, body, footer, {
            '#modal-cancelar': () => modal.close(),
            '#modal-salvar': () => this._handleSave(etapa.id, certameId)
        });

        this._bindPerfilCheckboxes();
        this._bindInstituicaoCheckboxes();
    },

    /**
     * Propõe a exclusão de uma etapa.
     */
    async proposeDelete(certameId, etapaId) {
        const etapa = await EtapasDAO.buscarPorId(etapaId);
        if (!etapa) return;

        const descendentes = await EtapasDAO.buscarDescendentes(etapaId, certameId);
        const aviso = descendentes.length > 0
            ? `<div class="alert alert-warning mb-4"><i class="ph ph-warning mr-2"></i> Esta ação deletará também <strong>${descendentes.length} subetapa(s)</strong> vinculada(s).</div>`
            : '';

        const justificativa = await modal.confirmJustification(
            'Excluir Etapa',
            `${aviso}Você está propondo a exclusão definitiva desta etapa. Esta ação requer aprovação da rede.`
        );

        if (!justificativa) return;

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            await VotacaoService.propor('etapas', 'deletar', null, etapaId, usuarioId, justificativa.trim());
            Toast.success('Proposta de exclusão enviada! Aguardando votação.');
        } catch (error) {
            Toast.error(error.message);
        }
    },

    /**
     * Processa o salvamento (criação ou edição).
     * @private
     */
    async _handleSave(etapaId, certameId) {
        const form = document.getElementById('form-etapa');
        const formData = new FormData(form);
        const dados = Object.fromEntries(formData.entries());

        if (!dados.nome?.trim()) {
            Toast.error('Nome é obrigatório');
            return;
        }

        const perfisSelecionados = formData.getAll('perfil');
        if (perfisSelecionados.length === 0) {
            Toast.error('Selecione pelo menos um Perfil Aplicável (Comum a todos ou específicos).');

            return;
        }

        const perfilParaSalvar = perfisSelecionados.some(p => p.toUpperCase() === 'GERAL') ? null : perfisSelecionados;

        const instSelecionadas = formData.getAll('instituicaoParticipante');
        if (instSelecionadas.length === 0) {
            Toast.error('Selecione pelo menos um Hospital Participante (Comum ou específicos).');
            return;
        }
        const instituicoesParticipantes = instSelecionadas.includes('TODOS') ? [] : instSelecionadas;

        let dataInicio = null, dataFim = null, dataHoraUnica = null;
        if (dados.tipoData === 'periodo') {
            dataInicio = dados.dataInicio || null;
            dataFim = dados.dataFim || null;
            if (dataInicio && dataFim && new Date(dataFim) < new Date(dataInicio)) {
                Toast.error('A data de fim não pode ser anterior à data de início.');
                return;
            }
        } else if (dados.tipoData === 'unica') {
            const dataUnica = dados.dataUnica;
            const horaUnica = dados.horaUnica || '00:00';
            if (dataUnica) {
                dataHoraUnica = `${dataUnica}T${horaUnica}:00`;
            }
        }

        if (!dados.justificativa?.trim() || dados.justificativa.trim().length < 5) {
            Toast.error('A justificativa é obrigatória e deve ter pelo menos 5 caracteres.');
            return;
        }

        const msgErroPai = await this._verificarDatasSubetapa(dados.etapaPaiId, dataInicio, dataFim, dataHoraUnica);
        if (msgErroPai) {
            Toast.error(msgErroPai);
            return;
        }

        // Validação de Filhos: Se estou editando uma etapa que tem filhos, as novas datas devem contê-los
        if (etapaId) {
            const msgErroFilhos = await this._verificarDatasFilhos(etapaId, dataInicio, dataFim, dataHoraUnica);
            if (msgErroFilhos) {
                Toast.error(msgErroFilhos);
                return;
            }
        }

        try {
            const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
            const payload = {
                certameId,
                nome: dados.nome.trim(),
                descricao: dados.descricao || null,
                etapaPaiId: dados.etapaPaiId || null,
                ordem: dados.ordem ? parseInt(dados.ordem) : 0,
                dataInicio,
                dataFim,
                dataHoraUnica,
                perfil: perfilParaSalvar,
                instituicoesParticipantes
            };

            const acao = etapaId ? 'editar' : 'criar';
            await VotacaoService.propor('etapas', acao, payload, etapaId, usuarioId, dados.justificativa.trim());

            if (etapaId) {
                const perfisUsuario = await StorageService.listarPerfisUsuario(certameId);
                const setPerfis = new Set(perfisUsuario);
                let ficaraVisivel = !perfilParaSalvar || (Array.isArray(perfilParaSalvar) && (perfilParaSalvar.length === 0 || perfilParaSalvar.some(p => setPerfis.has(p))));
                if (!ficaraVisivel) {
                    Toast.warning('Etapa atualizada! Obs: Ela poderá ficar oculta se você não seguir o perfil selecionado.');
                } else {
                    Toast.success('Ação registrada! Aguardando votação.');
                }
            } else {
                Toast.success('Ação registrada! Aguardando votação.');
            }

            modal.close();
        } catch (error) {
            Toast.error(error.message);
        }
    },

    /**
     * Valida se as datas da etapa estão dentro do intervalo da etapa pai.
     * @private
     */
    async _verificarDatasSubetapa(etapaPaiId, dataInicio, dataFim, dataHoraUnica) {
        if (!etapaPaiId) return null;
        const pai = await EtapasDAO.buscarPorId(etapaPaiId);
        if (!pai) return null;

        const paiHoraUnica = pai.dataHoraUnica || pai.data_hora_unica || pai.datahoraunica || pai.hora_unica;
        const paiInicio = (pai.dataInicio || pai.data_inicio) || paiHoraUnica;
        const paiFim = (pai.dataFim || pai.data_fim) || paiHoraUnica;
        if (!paiInicio && !paiFim) return null;

        const dPaiInicio = paiInicio ? new Date(paiInicio) : new Date(-8640000000000000);
        const dPaiFim = paiFim ? new Date(paiFim) : new Date(8640000000000000);

        dPaiInicio.setHours(0, 0, 0, 0);
        dPaiFim.setHours(23, 59, 59, 999);

        const dtFilhos = [dataInicio, dataFim, dataHoraUnica]
            .filter(d => Boolean(d))
            .map(d => new Date(d).getTime());

        for (const t of dtFilhos) {
            if (t < dPaiInicio.getTime() || t > dPaiFim.getTime()) {
                return 'As datas de uma subetapa devem obrigatoriamente estar compreendidas no período da etapa-pai.';
            }
        }
        return null;
    },

    /**
     * Valida se as novas datas de uma etapa pai englobam todas as suas subetapas.
     * @private
     */
    async _verificarDatasFilhos(etapaId, novoInicio, novoFim, novaUnica) {
        const filhos = await EtapasDAO.buscarPorPai(etapaId);
        if (filhos.length === 0) return null;

        const dNovoInicio = novoInicio ? new Date(novoInicio) : (novaUnica ? new Date(novaUnica) : null);
        const dNovoFim = novoFim ? new Date(novoFim) : (novaUnica ? new Date(novaUnica) : null);

        if (!dNovoInicio || !dNovoFim) return null;
        
        dNovoInicio.setHours(0, 0, 0, 0);
        dNovoFim.setHours(23, 59, 59, 999);

        for (const filho of filhos) {
            const fHoraUnica = filho.dataHoraUnica || filho.data_hora_unica;
            const fInicio = (filho.dataInicio || filho.data_inicio) || fHoraUnica;
            const fFim = (filho.dataFim || filho.data_fim) || fHoraUnica;

            if (fInicio && new Date(fInicio) < dNovoInicio) {
                return `Esta etapa possui subetapas que começam em ${new Date(fInicio).toLocaleDateString()}. O período do pai deve cobrir o início dos filhos.`;
            }
            if (fFim && new Date(fFim) > dNovoFim) {
                return `Esta etapa possui subetapas que terminam em ${new Date(fFim).toLocaleDateString()}. O período do pai deve cobrir o fim dos filhos.`;
            }
        }
        return null;
    },

    /**
     * Renderiza checkboxes de perfis.
     * @private
     */
    _renderPerfisCheckboxes(perfis, selectedPerfis) {
        let selected = [];
        if (selectedPerfis) {
            selected = Array.isArray(selectedPerfis) ? selectedPerfis : [selectedPerfis];
        }

        return perfis.filter(p => !p.virtual).map(p => `
            <label class="flex items-center gap-2 p-1 hover:bg-white/5 rounded cursor-pointer">
                <input type="checkbox" name="perfil" value="${this._escapeHtml(p.nome)}" class="cb-perfil-especifico" ${selected.includes(p.nome) ? 'checked' : ''}>
                <span class="text-sm">${this._escapeHtml(p.nome)}</span>
            </label>
        `).join('');
    },

    /**
     * Vincula eventos de troca entre checkbox Geral e Específicos.
     * @private
     */
    _bindPerfilCheckboxes() {
        const cbGeral = document.getElementById('cb-perfil-geral');
        const cbsEspecificos = document.querySelectorAll('.cb-perfil-especifico');

        cbGeral?.addEventListener('change', () => {
            if (cbGeral.checked) cbsEspecificos.forEach(cb => cb.checked = false);
        });

        cbsEspecificos.forEach(cb => {
            cb.addEventListener('change', () => {
                if (cb.checked && cbGeral) cbGeral.checked = false;
            });
        });
    },

    /**
     * Vincula eventos de troca entre checkbox de Instituições.
     * @private
     */
    _bindInstituicaoCheckboxes() {
        const cbTodos = document.getElementById('cb-inst-todos');
        const cbsEspecificos = document.querySelectorAll('.cb-inst-especifica');

        cbTodos?.addEventListener('change', () => {
            if (cbTodos.checked) cbsEspecificos.forEach(cb => cb.checked = false);
        });

        cbsEspecificos.forEach(cb => {
            cb.addEventListener('change', () => {
                if (cb.checked && cbTodos) cbTodos.checked = false;
            });
        });
    },

    _escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
};
