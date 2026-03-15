/**
 * @file CertameDetailView.js
 * @description Componente para renderização da página de detalhes de um certame.
 */

import { formatarSemestre, formatarData } from '../../../utils/formatters.js';
import { EtapaTree } from '../EtapaTree.js';
import { PageUtils } from '../../../utils/pageUtils.js';

export const CertameDetailView = {
    /**
     * Renderiza o HTML completo dos detalhes do certame.
     * @param {Object} data - Dados necessários para a renderização.
     */
    render(data) {
        const {
            certame,
            inst,
            etapas,
            ofertas,
            perfis,
            totalVagas,
            isSeguindo,
            perfisUsuario,
            vagaAtiva,
            programas,
            votacoesHtml,
            filtrosCronograma,
            etapasConcluidasGlobal,
            etapasFiltradas,
            callbacks
        } = data;

        return `
            <div class="detail-header">
                <div class="flex items-center gap-4">
                    <a href="#/certames" class="btn-back" title="Voltar para a lista">
                        <i class="ph ph-arrow-left"></i>
                    </a>
                    <h1 class="page-title m-0">
                        ${PageUtils.escapeHtml(inst?.sigla || 'CONCURSO')} ${certame.ano}.${certame.semestre}
                    </h1>
                </div>
                <div class="card-actions">
                    <div class="kebab-menu">
                        <button class="kebab-trigger text-2xl opacity-100">⋮</button>
                        <div class="kebab-content">
                            <button class="kebab-item btn-editar-certame-detail" title="Editar Dados Gerais">✏️</button>
                            <button class="kebab-item text-danger btn-excluir-certame-detail" title="Excluir Processo">🗑️</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="certame-detail-grid">
                <!-- Coluna de Informações e Cronograma -->
                <div class="space-y-6">
                    ${votacoesHtml || ''}

                    <div class="card">
                        <div class="card-header flex justify-between items-center flex-wrap gap-2">
                            <h3 class="card-title m-0 flex items-center flex-wrap gap-2">
                                📌 ${inst ? PageUtils.escapeHtml(inst.nome) : 'Informações do Processo'}
                                <span class="text-muted text-sm font-normal">${formatarSemestre(certame.ano, certame.semestre)}</span>
                            </h3>
                            <div class="card-actions">
                                <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${certame.id}" title="${isSeguindo ? 'Deixar de Seguir' : 'Seguir Certame'}">
                                    ${isSeguindo ? '★' : '☆'}
                                </button>
                                <button class="btn-share-certame" title="Copiar link do certame" data-id="${certame.id}">
                                    <i class="ph ph-share-network"></i>
                                </button>
                            </div>
                        </div>
                        <div class="p-4 space-y-3">
                            ${certame.editalUrl ? `<p><strong>Link do Edital:</strong> <a href="${PageUtils.escapeHtml(certame.editalUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar</a></p>` : ''}
                            ${certame.certameUrl ? `<p><strong>Link do Certame:</strong> <a href="${PageUtils.escapeHtml(certame.certameUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar Banca</a></p>` : ''}
                            ${certame.taxaInscricao != null ? `<p><strong>Taxa de Inscrição:</strong> ${this._formatarMoeda(certame.taxaInscricao)}</p>` : ''}
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header flex justify-between items-center flex-wrap gap-4">
                            <h3 class="card-title m-0">📅 Cronograma de Etapas</h3>
                            <div class="flex gap-1 flex-wrap items-center">
                                <button class="btn btn-sm ${filtrosCronograma.ocultarExpiradas ? 'btn-active' : 'btn-outline'}" id="btn-filter-expiradas" title="Alternar entre ver tudo ou apenas futuras">
                                    ${filtrosCronograma.ocultarExpiradas ? '🚀 Atuais' : '⌛ Histórico'}
                                </button>
                                <button class="btn btn-sm ${filtrosCronograma.ocultarConcluidas ? 'btn-active' : 'btn-outline'}" id="btn-filter-concluidas" title="Alternar entre ver tudo ou apenas pendentes">
                                    ${filtrosCronograma.ocultarConcluidas ? '📝 Pendentes' : '✅ Concluídas'}
                                </button>
                                <button class="btn btn-sm ${filtrosCronograma.ocultarNaoUteis ? 'btn-active' : 'btn-outline'}" id="btn-filter-perfil" title="Alternar entre ver tudo ou apenas seu perfil">
                                    ${filtrosCronograma.ocultarNaoUteis ? '🎯 Perfil' : '🌍 Tudo'}
                                </button>
                                <button class="btn btn-sm btn-primary ml-2" id="btn-detail-nova-etapa">+ Nova</button>
                            </div>
                        </div>
                        <div class="p-4 etapa-tree-container" data-certame-id="${certame.id}">
                            ${new EtapaTree(
            callbacks.onEditEtapa,
            callbacks.onDeleteEtapa,
            callbacks.onAddSubetapa,
            etapasConcluidasGlobal
        ).render(etapasFiltradas)}
                        </div>
                    </div>
                </div>

                <!-- Coluna Lateral de Perfil e Vagas -->
                <div class="space-y-6">
                    <!-- Perfis Públicos do Certame -->
                    <div class="card">
                        <div class="card-header flex justify-between items-center">
                            <h3 class="card-title m-0">👥 Perfis de Candidato</h3>
                            <button class="btn btn-sm btn-primary" id="btn-detail-novo-perfil">+ Novo</button>
                        </div>
                        <div class="p-4">
                            ${perfis.length === 0
                ? '<p class="text-muted text-center py-2 text-xs">Nenhum perfil específico.</p>'
                : `
                                <ul class="simple-list m-0 p-0 list-none">
                                    ${perfis.map(p => `
                                        <li class="flex items-center justify-between py-1 border-b border-gray-100 last:border-0">
                                            <span class="text-sm font-medium" title="${p.descricao || ''}">${PageUtils.escapeHtml(p.nome)}</span>
                                            <div class="kebab-menu">
                                                <button class="kebab-trigger">⋮</button>
                                                <div class="kebab-content">
                                                    ${p.id === 'ampla' ? `
                                                        <div class="p-2 text-xs text-muted italic">Perfil padrão (insuficiente para exclusão)</div>
                                                    ` : `
                                                        <button class="kebab-item btn-editar-perfil" data-id="${p.id}" title="Editar">✏️</button>
                                                        <button class="kebab-item text-danger btn-remover-perfil" data-id="${p.id}" title="Excluir">🗑️</button>
                                                    `}
                                                </div>
                                            </div>
                                        </li>
                                    `).join('')}
                                </ul>
                                `
            }
                        </div>
                        ${this._renderConfiguracaoPerfilLocal(perfis, perfisUsuario)}
                    </div>

                    <!-- Vagas Ofertadas (Breakdown) -->
                    <div class="card">
                        <div class="card-header flex justify-between items-center">
                            <h3 class="card-title m-0">🩺 Vagas Ofertadas</h3>
                            <button class="btn btn-sm btn-primary" id="btn-detail-ofertar">+ Ofertar</button>
                        </div>
                        <div class="p-4">
                            ${ofertas.length === 0
                ? '<p class="text-muted text-center py-4">Nenhum programa cadastrado.</p>'
                : (() => {
                    const enriched = ofertas.map(o => ({ o, p: programas.find(prog => prog.id === o.programaId) }))
                        .sort((a, b) => (a.p?.especialidade || '').localeCompare(b.p?.especialidade || '', 'pt-BR'));
                    const hasAcesso = enriched.some(x => x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao');
                    const hasPreReq = enriched.some(x => !x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao');
                    const hasArea = enriched.some(x => x.p?.tipo === 'area-atuacao');
                    const tiposCount = [hasAcesso, hasPreReq, hasArea].filter(Boolean).length;

                    const renderItem = (item) => `
                                        <li class="program-list-item flex flex-col items-stretch gap-2 mb-2">
                                            <div class="flex justify-between items-center">
                                                <div class="program-name font-bold">${item.p ? PageUtils.escapeHtml(item.p.especialidade) : 'Removido'}</div>
                                                <div class="kebab-menu">
                                                    <button class="kebab-trigger">⋮</button>
                                                    <div class="kebab-content">
                                                        <button class="kebab-item btn-editar-oferta" data-oferta-id="${item.o.id}" title="Editar">✏️</button>
                                                        <button class="kebab-item text-danger btn-remover-oferta" data-oferta-id="${item.o.id}" title="Remover">🗑️</button>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="vagas-breakdown">
                                                ${this._renderVagasBreakdown(item.o, perfis)}
                                            </div>
                                        </li>
                                    `;

                    if (tiposCount <= 1) {
                        return '<ul class="program-list m-0 p-0 list-none">' + enriched.map(renderItem).join('') + '</ul>';
                    }

                    return (hasAcesso ? '<div class="mb-2 mt-2 text-xs font-bold uppercase text-success">🟢 Acesso Direto</div><ul class="program-list m-0 p-0 list-none">' + enriched.filter(x => x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao').map(renderItem).join('') + '</ul>' : '') +
                        (hasPreReq ? '<div class="mb-2 mt-4 text-xs font-bold uppercase text-primary">🔵 Pré-requisito</div><ul class="program-list m-0 p-0 list-none">' + enriched.filter(x => !x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao').map(renderItem).join('') + '</ul>' : '') +
                        (hasArea ? '<div class="mb-2 mt-4 text-xs font-bold uppercase text-warning">🟣 Área de Atuação</div><ul class="program-list m-0 p-0 list-none">' + enriched.filter(x => x.p?.tipo === 'area-atuacao').map(renderItem).join('') + '</ul>' : '');
                })()
            }
                            <div class="mt-4 pt-4 border-t border-dashed border-gray-200 text-right">
                                <span class="text-muted text-sm">Total Geral:</span>
                                <span class="bg-primary text-white px-2 py-1 rounded-full text-xs font-bold ml-2">${totalVagas}</span>
                            </div>
                        </div>
                        ${this._renderConfiguracaoVagaLocal(ofertas, vagaAtiva, perfis, programas)}
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Renderiza a configuração de perfil local.
     * @private
     */
    _renderConfiguracaoPerfilLocal(perfis, perfisUsuario) {
        if (!perfis || perfis.length === 0) return '';
        const selected = perfisUsuario || [];

        return `
            <div class="p-4 bg-gray-50 border-t border-gray-100 mt-2" style="border-bottom-left-radius: 0.5rem; border-bottom-right-radius: 0.5rem;">
                <h3 class="text-sm font-bold uppercase tracking-wider text-muted mb-3">🎯 Seu Perfil neste Certame</h3>
                <p class="text-xs text-muted mb-4">Selecione quais grupos se aplicam a você para filtrar o cronograma (privado):</p>
                <div class="profile-checkbox-group">
                    ${perfis.map(p => `
                        <label class="profile-label">
                            <input type="checkbox" class="profile-checkbox" value="${PageUtils.escapeHtml(p.nome)}" ${selected.includes(p.nome) ? 'checked' : ''}>
                            <span>${PageUtils.escapeHtml(p.nome)}</span>
                        </label>
                    `).join('')}
                </div>
            </div>
        `;
    },

    /**
     * Renderiza a configuração de vaga local.
     * @private
     */
    _renderConfiguracaoVagaLocal(ofertas, vagaAtiva, perfis, programas) {
        if (!ofertas || ofertas.length === 0) return '';
        const ativa = vagaAtiva || {};

        return `
            <div class="p-4 bg-gray-50 border-t border-gray-100 mt-2" style="border-bottom-left-radius: 0.5rem; border-bottom-right-radius: 0.5rem;">
                <h3 class="text-sm font-bold uppercase tracking-wider text-muted mb-3">🎓 Vaga que me candidatei</h3>
                <p class="text-xs text-muted mb-3">Sinalize a vaga que você irá concorrer para acompanhamento futuro (privado):</p>
                <div class="space-y-2">
                    <select id="select-vaga-usuario" class="form-select text-sm w-full">
                        <option value="">Ainda não me candidatei...</option>
                        ${ofertas.map(o => {
            const p = programas.find(prog => prog.id === o.programaId);
            const isSelected = ativa.programaId == String(o.programaId) || ativa.programaId == String(o.id);
            return `<option value="${o.programaId || o.id}" ${isSelected ? 'selected' : ''}>${p ? PageUtils.escapeHtml(p.especialidade) : 'Programa Desconhecido'}</option>`;
        }).join('')}
                    </select>
                    
                    <select id="select-vaga-usuario-perfil" class="form-select text-sm w-full mt-2">
                        <option value="ampla" ${!ativa.perfilId || ativa.perfilId === 'ampla' ? 'selected' : ''}>Ampla Concorrência</option>
                        ${perfis.map(p => {
            const isSelected = ativa.perfilId == p.id;
            return `<option value="${p.id}" ${isSelected ? 'selected' : ''}>${PageUtils.escapeHtml(p.nome)}</option>`;
        }).join('')}
                    </select>
                </div>
            </div>
        `;
    },

    /**
     * Renderiza a tabela de distribuição de vagas.
     * @private
     */
    _renderVagasBreakdown(oferta, perfis) {
        const dist = oferta.distribuicaoVagas || {};

        return `
            <table style="width: 100%; font-size: 0.75rem; border-collapse: collapse;">
                <tbody>
                    ${perfis.map(p => `
                        <tr>
                            <td style="color: #64748b; padding: 2px 0;">${PageUtils.escapeHtml(p.nome)}:</td>
                            <td style="text-align: right; font-weight: 600; padding: 2px 0;">${dist[p.id] || 0}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
    },

    _formatarMoeda(valor) {
        if (valor === null || valor === undefined || isNaN(valor)) return '—';
        return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    },


};
