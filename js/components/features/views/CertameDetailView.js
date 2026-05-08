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
            uiDetails,
            etapasConcluidasGlobal,
            etapasFiltradas,
            callbacks
        } = data;

        return `
            <div class="card detail-header-card" style="margin-bottom: 1.5rem;">
                <div class="card-header flex flex-col gap-2" style="border-bottom: none; padding-bottom: 1rem;">
                    <div class="flex justify-between items-start w-full gap-4">
                        <div class="flex items-center gap-3">
                            <a href="#/certames" class="btn-back" title="Voltar para a lista" style="margin-right: -0.5rem;">
                                <i class="ph ph-arrow-left"></i>
                            </a>
                            <div>
                                <h1 class="page-title m-0 text-xl font-bold leading-tight flex items-center gap-2">
                                    ${PageUtils.escapeHtml(certame.nome || `${inst?.sigla || 'CONCURSO'} ${certame.ano}.${certame.semestre}`)}
                                    ${certame.isUnificado ? `<span class="badge" style="background-color: var(--primary-light); color: var(--primary); font-size: 0.6rem; padding: 2px 6px;">UNIFICADO</span>` : ''}
                                </h1>
                                <div class="text-muted text-xs font-medium flex flex-wrap gap-x-2 items-center" style="margin-top: 4px;">
                                    <i class="ph ph-buildings"></i>
                                    ${certame.isUnificado && certame.instituicoesIds ? `
                                        ${certame.instituicoesIds.length} Instituições: 
                                        <span class="font-bold">${certame.instituicoesIds.map(id => data.instituicoesMap.get(id)?.sigla || '???').join(', ')}</span>
                                    ` : (inst ? PageUtils.escapeHtml(inst.nome) : 'Informações do Processo')}
                                </div>
                            </div>
                        </div>
                        <div class="card-actions flex items-center gap-1">
                            <button class="btn-star ${isSeguindo ? 'active' : ''}" data-id="${certame.id}" title="${isSeguindo ? 'Deixar de Seguir' : 'Seguir Certame'}">
                                ${isSeguindo ? '★' : '☆'}
                            </button>
                            <button class="btn-share-certame" title="Copiar link do certame" data-id="${certame.id}">
                                <i class="ph ph-share-network"></i>
                            </button>
                            <div class="kebab-menu">
                                <button class="kebab-trigger text-2xl opacity-100">⋮</button>
                                <div class="kebab-content">
                                    <button class="kebab-item btn-editar-certame-detail" title="Editar Dados Gerais">✏️</button>
                                    <button class="kebab-item text-danger btn-excluir-certame-detail" title="Excluir Processo">🗑️</button>
                                </div>
                            </div>
                            <button class="btn btn-icon btn-sm btn-outline" id="btn-toggle-process-info" style="padding: 0.25rem 0.5rem; display: flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;" title="${uiDetails.processInfoCollapsed ? 'Expandir' : 'Colapsar'}">
                                <i class="ph ph-caret-${uiDetails.processInfoCollapsed ? 'down' : 'up'}"></i>
                            </button>
                        </div>
                    </div>
                </div>

                ${uiDetails.processInfoCollapsed ? '' : `
                    <div class="p-4 pt-2 space-y-3 border-t border-gray-100 bg-gray-50/30">
                        ${certame.editalUrl ? `<p class="text-sm m-0"><strong>Link do Edital:</strong> <a href="${PageUtils.escapeHtml(certame.editalUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar</a></p>` : ''}
                        ${certame.certameUrl ? `<p class="text-sm m-0"><strong>Link do Certame:</strong> <a href="${PageUtils.escapeHtml(certame.certameUrl)}" target="_blank" class="text-primary font-medium hover:underline">Acessar Banca</a></p>` : ''}
                        ${certame.taxaInscricao != null ? `<p class="text-sm m-0"><strong>Taxa de Inscrição:</strong> ${this._formatarMoeda(certame.taxaInscricao)}</p>` : ''}
                    </div>
                `}
            </div>

            <div style="display: flex; flex-direction: column; gap: 1.5rem;">
                ${votacoesHtml || ''}

                <!-- Cronograma de Etapas -->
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
                            <button class="btn btn-icon btn-sm btn-outline ml-1" id="btn-toggle-cronograma" style="padding: 0.25rem 0.5rem; display: flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;" title="${uiDetails.cronogramaCollapsed ? 'Expandir' : 'Colapsar'}">
                                <i class="ph ph-caret-${uiDetails.cronogramaCollapsed ? 'down' : 'up'}"></i>
                            </button>
                        </div>
                    </div>
                    ${uiDetails.cronogramaCollapsed ? '' : `
                        <div class="p-4 space-y-6 etapa-tree-container" data-certame-id="${certame.id}">
                            ${(() => {
                                const treeRenderer = new EtapaTree(
                                    callbacks.onEditEtapa,
                                    callbacks.onDeleteEtapa,
                                    callbacks.onAddSubetapa,
                                    etapasConcluidasGlobal
                                );

                                const etapasGerais = etapasFiltradas.filter(e => !e.instituicoesParticipantes || e.instituicoesParticipantes.length === 0);
                                const htmlGerais = etapasGerais.length > 0 ? `
                                    <div class="cronograma-grupo">
                                        ${certame.isUnificado ? `<div class="text-xs font-bold uppercase text-muted mb-3 flex items-center gap-2"><i class="ph ph-globe"></i> Etapas Comuns a todos os Hospitais</div>` : ''}
                                        ${treeRenderer.render(etapasGerais)}
                                    </div>
                                ` : '';

                                let htmlEspecificas = '';
                                if (certame.isUnificado && certame.instituicoesIds) {
                                    certame.instituicoesIds.forEach(instId => {
                                        const espec = etapasFiltradas.filter(e => e.instituicoesParticipantes?.includes(instId));
                                        if (espec.length > 0) {
                                            const instInfo = data.instituicoesMap.get(instId);
                                            htmlEspecificas += `
                                                <div class="cronograma-grupo mt-6 pt-4 border-t border-dashed border-gray-100">
                                                    <div class="text-xs font-bold uppercase text-primary mb-3 flex items-center gap-2">
                                                        <i class="ph ph-hospital"></i> Etapas Específicas: ${instInfo?.sigla || instInfo?.nome || 'Hospital'}
                                                    </div>
                                                    ${treeRenderer.render(espec)}
                                                </div>
                                            `;
                                        }
                                    });
                                }

                                return (htmlGerais + htmlEspecificas) || '<p class="text-muted text-center py-4">Nenhuma etapa disponível para os filtros selecionados.</p>';
                            })()}
                        </div>
                    `}
                </div>

                <!-- Perfis Públicos do Certame -->
                <div class="card">
                    <div class="card-header flex justify-between items-center flex-wrap gap-4">
                        <h3 class="card-title m-0">👥 Perfis de Candidato</h3>
                        <div class="flex items-center gap-1">
                            <button class="btn btn-sm btn-primary" id="btn-detail-novo-perfil">+ Novo</button>
                            <button class="btn btn-icon btn-sm btn-outline" id="btn-toggle-perfis" style="padding: 0.25rem 0.5rem; display: flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;" title="${uiDetails.perfisCollapsed ? 'Expandir' : 'Colapsar'}">
                                <i class="ph ph-caret-${uiDetails.perfisCollapsed ? 'down' : 'up'}"></i>
                            </button>
                        </div>
                    </div>
                    ${uiDetails.perfisCollapsed ? '' : `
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
                    `}
                </div>

                <!-- Hospitais Participantes (Modelo 1:N) -->
                <div class="card">
                    <div class="card-header flex justify-between items-center flex-wrap gap-4">
                        <h3 class="card-title m-0">🏥 Hospitais Participantes</h3>
                        <div class="flex items-center gap-1 flex-wrap">
                            <span class="badge badge-neutral">${certame.instituicoesIds?.length || 1} vinculados</span>
                            <button class="btn btn-sm btn-primary ml-1" id="btn-vincular-hospital">+ Vincular</button>
                            <button class="btn btn-icon btn-sm btn-outline ml-1" id="btn-toggle-hospitais" style="padding: 0.25rem 0.5rem; display: flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;" title="${uiDetails.hospitaisCollapsed ? 'Expandir' : 'Colapsar'}">
                                <i class="ph ph-caret-${uiDetails.hospitaisCollapsed ? 'down' : 'up'}"></i>
                            </button>
                        </div>
                    </div>
                    ${uiDetails.hospitaisCollapsed ? '' : `
                        <div class="p-0">
                            ${(() => {
                                const ids = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
                                if (ids.length === 0) return '<p class="text-muted text-center py-6 text-xs italic">Nenhuma instituição vinculada.</p>';
                                
                                const vinculadas = ids.map(id => data.instituicoesMap.get(id)).filter(Boolean);

                                return `
                                    <!-- Desktop Table -->
                                    <div class="table-responsive desktop-only">
                                        <table class="table" style="font-size: 0.85rem;">
                                            <thead>
                                                <tr>
                                                    <th>Sigla</th>
                                                    <th>Instituição</th>
                                                    <th>Localização</th>
                                                    <th style="width: 100px; text-align: right;">Ações</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                ${vinculadas.map(inst => `
                                                    <tr>
                                                        <td class="font-bold text-primary">${PageUtils.escapeHtml(inst.sigla || '—')}</td>
                                                        <td class="font-medium">${PageUtils.escapeHtml(inst.nome)}</td>
                                                        <td class="text-xs text-muted">
                                                            ${(inst.cidade || inst.uf) ? `${PageUtils.escapeHtml(inst.cidade || '')}${inst.cidade && inst.uf ? ', ' : ''}${PageUtils.escapeHtml(inst.uf || '')}` : '—'}
                                                        </td>
                                                        <td style="text-align: right;">
                                                            <div class="flex justify-end gap-1">
                                                                <a href="#/instituicoes?id=${inst.id}" class="btn btn-icon btn-sm" title="Ver Detalhes">
                                                                    <i class="ph ph-eye"></i>
                                                                </a>
                                                                <button class="btn btn-icon btn-sm text-danger btn-remover-vinculo-hospital" data-id="${inst.id}" title="Remover Vínculo">
                                                                    <i class="ph ph-trash"></i>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                `).join('')}
                                            </tbody>
                                        </table>
                                    </div>

                                    <!-- Mobile Cards -->
                                    <div class="mobile-cards-container mobile-only px-4 pb-4">
                                        ${vinculadas.map(inst => `
                                            <div class="mobile-card" data-id="${inst.id}">
                                                <div class="flex justify-between items-start mb-2">
                                                    <span class="mobile-card-tag text-primary">${PageUtils.escapeHtml(inst.sigla || 'HOSPITAL')}</span>
                                                    <div class="flex gap-3">
                                                        <a href="#/instituicoes?id=${inst.id}" class="text-primary" title="Ver Detalhes">
                                                            <i class="ph ph-eye text-xl"></i>
                                                        </a>
                                                        <button class="text-danger btn-remover-vinculo-hospital" data-id="${inst.id}" title="Remover Vínculo">
                                                            <i class="ph ph-trash text-xl"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                                <h4 class="mobile-card-title">${PageUtils.escapeHtml(inst.nome)}</h4>
                                                <div class="mobile-card-info">
                                                    <div class="mobile-card-info-item">
                                                        <i class="ph ph-map-pin"></i>
                                                        <span>${(inst.cidade || inst.uf) ? `${PageUtils.escapeHtml(inst.cidade || '')}${inst.cidade && inst.uf ? ', ' : ''}${PageUtils.escapeHtml(inst.uf || '')}` : 'Localização não definida'}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        `).join('')}
                                    </div>
                                `;
                            })()}
                        </div>
                    `}
                </div>

                <!-- Vagas Ofertadas (Breakdown) -->
                <div class="card">
                    <div class="card-header flex justify-between items-center flex-wrap gap-4">
                        <h3 class="card-title m-0">🩺 Vagas Ofertadas</h3>
                        <div class="flex items-center gap-1">
                            <button class="btn btn-sm btn-primary" id="btn-detail-ofertar">+ Ofertar</button>
                            <button class="btn btn-icon btn-sm btn-outline" id="btn-toggle-vagas" style="padding: 0.25rem 0.5rem; display: flex; align-items: center; justify-content: center; min-width: 32px; height: 32px;" title="${uiDetails.vagasCollapsed ? 'Expandir' : 'Colapsar'}">
                                <i class="ph ph-caret-${uiDetails.vagasCollapsed ? 'down' : 'up'}"></i>
                            </button>
                        </div>
                    </div>
                    ${uiDetails.vagasCollapsed ? '' : `
                        <div class="p-4">
                            ${ofertas.length === 0
                                ? '<p class="text-muted text-center py-4">Nenhum programa cadastrado.</p>'
                                : (() => {
                                    const ofertasPorInst = new Map();
                                    ofertas.forEach(o => {
                                        const instId = o.instituicaoId || certame.instituicaoId;
                                        if (!ofertasPorInst.has(instId)) ofertasPorInst.set(instId, []);
                                        ofertasPorInst.get(instId).push(o);
                                    });

                                    let htmlTotal = '';
                                    
                                    // Ordena as instituições: se for unificado, as do array principal primeiro
                                    const instsOrdenadas = Array.from(ofertasPorInst.keys()).sort((a, b) => {
                                        if (certame.instituicoesIds) {
                                            const idxA = certame.instituicoesIds.indexOf(a);
                                            const idxB = certame.instituicoesIds.indexOf(b);
                                            if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                                            if (idxA !== -1) return -1;
                                            if (idxB !== -1) return 1;
                                        }
                                        return 0;
                                    });

                                    instsOrdenadas.forEach(instId => {
                                        const instInfo = data.instituicoesMap.get(instId);
                                        const instOfertas = ofertasPorInst.get(instId);
                                        
                                        const enriched = instOfertas.map(o => ({ o, p: programas.find(prog => prog.id === o.programaId) }))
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

                                        htmlTotal += `
                                            <div class="inst-vagas-block mb-6 last:mb-0">
                                                ${certame.isUnificado ? `
                                                    <div class="text-xs font-black uppercase text-muted mb-2 pb-1 border-b border-gray-100 flex items-center justify-between">
                                                        <span><i class="ph ph-hospital"></i> ${instInfo?.sigla || instInfo?.nome || 'Hospital'}</span>
                                                        <span class="text-[10px] opacity-60">${instOfertas.length} programas</span>
                                                    </div>
                                                ` : ''}
                                                <ul class="program-list m-0 p-0 list-none">
                                                    ${tiposCount <= 1 
                                                        ? enriched.map(renderItem).join('')
                                                        : (hasAcesso ? '<div class="mb-2 mt-2 text-[10px] font-bold uppercase text-success opacity-70">🟢 Acesso Direto</div>' + enriched.filter(x => x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao').map(renderItem).join('') : '') +
                                                          (hasPreReq ? '<div class="mb-2 mt-4 text-[10px] font-bold uppercase text-primary opacity-70">🔵 Pré-requisito</div>' + enriched.filter(x => !x.p?.acessoDireto && x.p?.tipo !== 'area-atuacao').map(renderItem).join('') : '') +
                                                          (hasArea ? '<div class="mb-2 mt-4 text-[10px] font-bold uppercase text-warning opacity-70">🟣 Área de Atuação</div>' + enriched.filter(x => x.p?.tipo === 'area-atuacao').map(renderItem).join('') : '')
                                                    }
                                                </ul>
                                            </div>
                                        `;
                                    });

                                    return htmlTotal;
                                })()
                            }
                            <div class="mt-4 pt-4 border-t border-dashed border-gray-200 text-right">
                                <span class="text-muted text-sm">Total Geral:</span>
                                <span class="bg-primary text-white px-2 py-1 rounded-full text-xs font-bold ml-2">${totalVagas}</span>
                            </div>
                        </div>
                        ${this._renderConfiguracaoVagaLocal(ofertas, vagaAtiva, perfis, programas)}
                    `}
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
