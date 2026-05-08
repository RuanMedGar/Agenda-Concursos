/**
 * @file VotacaoCard.js
 * @description Componente reutilizável para renderização de cards de votação/propostas.
 */

import { PageUtils } from '../../utils/pageUtils.js';
import { formatarData, formatarDataHora, formatarCadeiaPreRequisito, formatarSemestre } from '../../utils/formatters.js';
import { QUALQUER_ESPECIALIDADE_ID, QUALQUER_ESPECIALIDADE_LABEL, VOTACAO_MINIMO_VOTOS } from '../../utils/constants.js';

export class VotacaoCard {
    /**
     * @param {Object} context - Caches de dados necessários para resolver nomes nos diffs.
     */
    constructor(context = {}) {
        this.instituicoes = context.instituicoes || [];
        this.certames = context.certames || [];
        this.programas = context.programas || [];
        this.perfis = context.perfis || [];
        this._votosGranularesLocais = context._votosGranularesLocais || {};
    }

    /**
     * Renderiza o HTML de um card de votação.
     * @param {Object} votacao 
     * @returns {string} HTML
     */
    render(votacao) {
        const usuarioId = localStorage.getItem('usuarioId') || 'Visitante';
        const isOwner = votacao.criadoPor === usuarioId;
        const votoUsuario = (votacao.votos || []).find(v => v.usuarioId === usuarioId);
        const podeVotar = votacao.status === 'pendente' && !votoUsuario;

        const diffHTML = this.renderDiff(votacao);

        let badgeClass = '';
        let badgeText = '';
        if (votacao.operacao === 'criar') { badgeClass = 'criar'; badgeText = 'Novo Registro'; }
        else if (votacao.operacao === 'editar') { badgeClass = 'editar'; badgeText = 'Alteração'; }
        else if (votacao.operacao === 'deletar') { badgeClass = 'deletar'; badgeText = 'Exclusão'; }
        else if (votacao.operacao === 'batch_criar') { badgeClass = 'criar'; badgeText = 'Importação Lote'; }
        else { badgeClass = 'criar'; badgeText = 'Votação'; }

        // Metas exatas baseadas na operacao
        let meta = 0.5;
        if (votacao.operacao === 'editar') meta = 0.3333; // 1/3
        if (votacao.operacao === 'deletar') meta = 0.6666; // 2/3

        const totalVotos = (votacao.votos || []).length;
        const totalSim = (votacao.votos || []).filter(v => v.voto === 'sim').length;
        const totalNao = (votacao.votos || []).filter(v => v.voto === 'nao').length;
        
        const quorumMinimo = VOTACAO_MINIMO_VOTOS;
        const escalaBarra = Math.max(quorumMinimo, totalVotos);
        
        const percentSim = escalaBarra > 0 ? (totalSim / escalaBarra) * 100 : 0;
        const percentNao = escalaBarra > 0 ? (totalNao / escalaBarra) * 100 : 0;

        const shareBtn = `<button class="btn-share-votation" style="background:transparent; border:none; cursor:pointer; color:var(--text-muted); padding:0 0 0 8px;" title="Copiar link da votação" data-id="${votacao.id || votacao._id}"><i class="ph ph-share-network" style="font-size: 1.25rem;"></i></button>`;
        const cancelBtn = (isOwner && votacao.status === 'pendente' && totalVotos === 0) ? `
            <button class="btn-cancel-votation" style="background:transparent; border:none; cursor:pointer; color:var(--danger, #ef4444); padding:0 0 0 8px;" title="Cancelar minha proposta (mover para o Tombstone)" data-id="${votacao.id || votacao._id}">
                <i class="ph ph-x" style="font-size: 1.25rem;"></i>
            </button>` : '';

        const timerHtml = votacao.status === 'pendente' ? `
            <div style="display: flex; align-items: center;">
                <div class="timer-info countdown-timer-wrap" data-expires="${votacao.expiresAt}" data-created="${votacao.createdAt}">
                    <span class="timer-text">${this.formatarTempoRestante(votacao.expiresAt)}</span>
                    <div class="timer-bar-wrap"><div class="timer-bar-fill"></div></div>
                </div>
                ${shareBtn}
                ${cancelBtn}
            </div>
        ` : `
            <div style="display: flex; align-items: center;">
                <div class="timer-info">
                    <span class="timer-text" style="color:var(--text-muted)">Encerrada</span>
                </div>
                ${shareBtn}
            </div>
        `;

        // Narrativa de votos
        const calcularFaltantes = (total, alvo) => {
            const necessario = Math.floor(total * alvo) + 1;
            return necessario;
        };

        const quorumParaVencerSim = calcularFaltantes(Math.max(quorumMinimo, totalVotos), meta);
        const quorumParaVencerNao = calcularFaltantes(Math.max(quorumMinimo, totalVotos), 1 - meta);
        
        const faltamSim = Math.max(0, quorumParaVencerSim - totalSim);
        const faltamNao = Math.max(0, quorumParaVencerNao - totalNao);

        let narrative = `Aguardando votos... (Mínimo de ${quorumMinimo} na rede)`;
        
        if (totalVotos < quorumMinimo) {
            const f = quorumMinimo - totalVotos;
            narrative = `Aguardando quórum mínimo. Faltam <strong>${f} voto${f > 1 ? 's' : ''}</strong> para a rede processar esta proposta.`;
        } else if (faltamSim < faltamNao) {
            narrative = `Vencendo para APROVAR! Falta${faltamSim > 1 ? 'm' : ''} <strong>${faltamSim} voto${faltamSim > 1 ? 's' : ''}</strong> de "Sim" para consolidar.`;
        } else if (faltamNao < faltamSim) {
            narrative = `Rejeição liderando! Falta${faltamNao > 1 ? 'm' : ''} <strong>${faltamNao} voto${faltamNao > 1 ? 's' : ''}</strong> de "Não" para bloquear.`;
        } else {
            narrative = `Equilibrado. Faltam <strong>${faltamSim} voto${faltamSim > 1 ? 's' : ''}</strong> para desempatar rumo ao alvo de ${Math.round(meta * 100)}%.`;
        }

        if (votacao.status === 'cancelada') narrative = `Esta proposta foi ⛔ <strong>CANCELADA</strong> pelo autor.`;
        else if (votacao.status !== 'pendente') narrative = `Votação concluída com sucesso! Status final: ${votacao.status.toUpperCase()}`;

        let motivoAguardando = '';
        if (totalVotos < quorumMinimo) {
            motivoAguardando = `Faltam ${quorumMinimo - totalVotos} votos para o quórum mínimo.`;
        } else {
            motivoAguardando = `Aguardando consolidação da maioria (alvo ${Math.round(meta * 100)}%).`;
        }

        const proposerInfo = `${votacao.autorEmoji ? votacao.autorEmoji + ' ' : ''}${PageUtils.escapeHtml(votacao.autorNome || this.getNickname(votacao.criadoPor))}`;

        const certameContext = this.renderContextoRegistro(votacao);

        return `
            <div class="votacao-card ${votacao.status}" data-id="${votacao.id || votacao._id}">
                <div class="votacao-header">
                    <div style="display: flex; gap: 0.5rem; align-items: center;">
                        <span class="badge ${badgeClass}">${badgeText}</span>
                        ${votacao.status !== 'pendente' ? `<span class="badge ${votacao.status === 'aprovada' ? 'criar' : (votacao.status === 'cancelada' ? 'cancelada' : 'deletar')}" style="margin-left:5px;">${votacao.status.toUpperCase()}</span>` : ''}
                    </div>
                    ${timerHtml}
                </div>
                
                <div class="votacao-body">
                    ${certameContext}
                    <h3>${this.getTituloOperacao(votacao)}</h3>
                    <p class="proposer-info">Proposto por <strong>${proposerInfo}</strong> em ${formatarData(votacao.createdAt)}</p>
                    
                    ${votacao.justificativa ? `
                    <div class="justificativa-box">
                        <strong>Motivo: </strong>"${PageUtils.escapeHtml(votacao.justificativa)}"
                    </div>
                    ` : ''}
                    
                    ${this.renderDiff(votacao)}
                    ${votacao.operacao === 'deletar' && votacao.entidade === 'etapas'
                ? '<p class="text-warning text-xs mt-2" style="color:#b91c1c;">⚠️ Atenção: Esta exclusão é em cascata e afetará subetapas.</p>'
                : ''}
                </div>

                <div class="voting-console mt-4">
                    ${votacao.status === 'pendente' ? `
                    <div class="voting-stats">
                        <span>Quórum Atual: ${totalVotos} voto${totalVotos === 1 ? '' : 's'}</span>
                        <span>Meta p/ Aprovar: ${votacao.operacao === 'criar' ? '> 50%' : votacao.operacao === 'editar' ? '> 33% (1/3)' : '> 66% (2/3)'}</span>
                    </div>

                    <div class="voting-narrative">
                        ${narrative}
                    </div>

                    <div class="voting-bar-container mt-2">
                        ${votacao.operacao === 'criar' ? `
                            <div class="voting-bar-target ${meta === 0.5 ? 'unico' : 'sim-target'}" style="left: ${meta * 100}%;"></div>
                            ${meta !== 0.5 ? `<div class="voting-bar-target nao-target" style="right: ${meta * 100}%;"></div>` : ''}
                        ` : `
                            <div class="voting-bar-target sim-target" style="left: ${meta * 100}%;"></div>
                            <div class="voting-bar-target nao-target" style="right: ${meta * 100}%;"></div>
                        `}
                        
                        <div class="voting-bar-fill sim" style="width: ${percentSim}%;"></div>
                        <div class="voting-bar-fill nao" style="width: ${percentNao}%;"></div>
                    </div>
                    ` : ''}

                    ${votacao.status !== 'pendente' ? `
                    <div class="voting-feedback ${votacao.status === 'aprovada' ? 'sim' : (votacao.status === 'cancelada' ? 'nao' : 'nao')} mt-3" style="background:#f1f5f9; color:#475569; flex-direction: column; gap: 0.25rem;">
                        <div>🔒 Votação encerrada com ${totalVotos} voto${totalVotos === 1 ? '' : 's'}. ${percentSim.toFixed(0)}% de aprovação.</div>
                    </div>
                    ` : podeVotar ? `
                    <div class="voting-actions mt-3">
                        <button class="btn btn-sim btn-votar-sim" data-voto="sim">👍 ${votacao.operacao === 'deletar' ? 'Votar para excluir' : 'Aprovar (Sim)'}</button>
                        <button class="btn btn-nao btn-votar-nao" data-voto="nao">👎 ${votacao.operacao === 'deletar' ? 'Bloquear Exclusão' : 'Rejeitar (Não)'}</button>
                    </div>
                    ` : votoUsuario ? `
                    <div class="voting-feedback ${votoUsuario.voto === 'sim' ? 'sim' : 'nao'} mt-3 btn-desfazer-voto" data-voto="${votoUsuario.voto}">
                        <div class="feedback-content">
                           <span>${votoUsuario.voto === 'sim' ? '✅ Você votou "Aprovar"' : '❌ Você votou "Rejeitar"'} nesta proposta.</span>
                           <div class="feedback-reason">⏳ ${motivoAguardando}</div>
                        </div>
                        <div class="undo-text">🔙 Retirar Voto (Desfazer)</div>
                    </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    getNickname(id) {
        if (!id) return 'Visitante';
        const perfil = this.perfis.find(p => p.id === id || p._id === id);
        if (perfil?.nickname) return perfil.nickname;
        if (id.length > 20) return `${id.substring(0, 8)}...${id.substring(id.length - 8)}`;
        return id;
    }

    renderDiff(votacao) {
        if (votacao.operacao === 'criar') return this.renderCampos(votacao.dadosNovos, 'Propriedades do novo registro', 'criar');
        if (votacao.operacao === 'deletar') return this.renderCampos(votacao.dadosAntigos, 'Dados que serão removidos do sistema', 'deletar');
        if (votacao.operacao === 'editar') return this.renderDiffEdit(votacao.dadosAntigos, votacao.dadosNovos);
        if (votacao.operacao === 'batch_criar') return this.renderDiffBatch(votacao, votacao.status === 'pendente' && !(votacao.votos || []).some(v => v.usuarioId === (localStorage.getItem('usuarioId') || 'Visitante')));
        return '';
    }

    renderDiffBatch(votacao, podeVotar = false) {
        const batch = votacao.dadosNovos;
        if (!batch) return '<p class="text-muted">Lote sem dados estruturados.</p>';

        const votacaoId = votacao.id || votacao.uid;
        const totalVagas = (batch.vagas || []).reduce((acc, v) => acc + (parseInt(v.quantidade) || 0), 0);

        let html = `<div class="batch-super-card">
            ${podeVotar ? `<div class="granular-help"><i class="ph ph-info"></i> <strong>Poder de Veto Individual:</strong> Você pode desmarcar itens específicos que considerar incorretos. A rede decidirá o consenso para cada item individualmente.</div>` : ''}
            <div class="batch-summary-header">
                <div class="batch-summary-item"><div class="batch-summary-label">Especialidades</div><div class="batch-summary-value primary">${batch.programas?.length || 0}</div></div>
                <div class="batch-summary-item"><div class="batch-summary-label">Vagas Totais</div><div class="batch-summary-value success">${totalVagas}</div></div>
                <div class="batch-summary-item"><div class="batch-summary-label">Etapas</div><div class="batch-summary-value warning">${batch.cronograma?.length || 0}</div></div>
            </div>
            <div class="batch-diff-container">`;

        if (batch.instituicoes && batch.instituicoes.length > 0) {
            html += `<div class="batch-section-card">
                <h4 class="batch-section-title"><i class="ph-bold ph-buildings" style="color: var(--primary);"></i> Instituições Promotoras</h4>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    ${batch.instituicoes.map(inst => `
                        <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 4px; border-bottom: 1px solid var(--border-light, #f1f5f9);">
                            <div class="batch-inst-name">${PageUtils.escapeHtml(inst.nome)}</div>
                            <div class="batch-inst-sigla">${PageUtils.escapeHtml(inst.sigla || '-')}</div>
                        </div>
                    `).join('')}
                </div>
            </div>`;
        } else if (batch.instituicao) {
            html += `<div class="batch-section-card">
                <h4 class="batch-section-title"><i class="ph-bold ph-buildings" style="color: var(--primary);"></i> Instituição Promotora</h4>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div class="batch-inst-name">${PageUtils.escapeHtml(batch.instituicao.nome)}</div>
                    <div class="batch-inst-sigla">${PageUtils.escapeHtml(batch.instituicao.sigla || '-')}</div>
                </div>
            </div>`;
        }

        if (batch.programas && batch.programas.length > 0) {
            html += `<div class="batch-section">
                <h4 class="batch-section-title"><i class="ph-bold ph-stethoscope" style="color: var(--primary);"></i> Especialidades e Vagas</h4>
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    ${batch.programas.map(p => {
                const isSelected = this._votosGranularesLocais[votacaoId]?.[p.id] !== false;
                const vagas = (batch.vagas || []).filter(v => v.programa === p.nome);
                const vagasHtml = vagas.length > 0 ? vagas.map(v => {
                    const isVagaSelected = this._votosGranularesLocais[votacaoId]?.[v.id] !== false;
                    const cbVaga = podeVotar ? `<label class="batch-switch xs mr-1"><input type="checkbox" class="cb-subvoto" data-id="${v.id}" ${isVagaSelected ? 'checked' : ''}><span class="batch-switch-slider"></span></label>` : '';
                    return `<span class="batch-vaga-badge ${!isVagaSelected ? 'is-unchecked' : ''}">${cbVaga} ${v.quantidade}v - ${v.perfil || 'AC'}</span>`;
                }).join('') : '<span class="text-xs text-muted">Sem vagas</span>';

                const toggle = podeVotar ? `<label class="batch-switch"><input type="checkbox" class="cb-subvoto" data-id="${p.id}" ${isSelected ? 'checked' : ''}><span class="batch-switch-slider"></span></label>` : '<i class="ph ph-check-circle text-success" style="font-size: 1.2rem;"></i>';

                return `<div class="batch-item-row ${!isSelected ? 'is-unchecked' : ''}">
                    <div style="display: flex; align-items: center; gap: 10px;">${toggle}<span style="font-weight: 600; color: var(--text-color);">${PageUtils.escapeHtml(p.nome)}</span></div>
                    <div style="display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end;">${vagasHtml}</div>
                </div>`;
            }).join('')}</div></div>`;
        }

        const cronoAgrupado = {};
        (batch.cronograma || []).forEach(c => {
            if (!cronoAgrupado[c.etapa]) cronoAgrupado[c.etapa] = [];
            cronoAgrupado[c.etapa].push(c);
        });

        if (Object.keys(cronoAgrupado).length > 0) {
            html += `<div class="batch-section">
                <h4 class="batch-section-title"><i class="ph-bold ph-calendar" style="color: var(--warning);"></i> Cronograma e Etapas</h4>
                <div style="display: flex; flex-direction: column; gap: 10px;">
                    ${Object.entries(cronoAgrupado).map(([etapa, subetapas]) => {
                const todosSubIds = subetapas.map(s => s.id);
                const algumaDesmarcada = todosSubIds.some(id => this._votosGranularesLocais[votacaoId]?.[id] === false);

                return `<div class="batch-etapa-group ${algumaDesmarcada ? 'is-partial' : ''}">
                    <div class="batch-etapa-header">
                        ${podeVotar ? `<label class="batch-switch xs"><input type="checkbox" class="cb-subvoto-group" ${!algumaDesmarcada ? 'checked' : ''}><span class="batch-switch-slider"></span></label>` : ''}
                        <i class="ph ph-calendar-blank"></i> ${PageUtils.escapeHtml(etapa)}
                    </div>
                    <div class="batch-etapa-children">
                        ${subetapas.map(c => {
                    const isSelected = this._votosGranularesLocais[votacaoId]?.[c.id] !== false;
                    const toggle = podeVotar ? `<label class="batch-switch"><input type="checkbox" class="cb-subvoto" data-id="${c.id}" ${isSelected ? 'checked' : ''}><span class="batch-switch-slider"></span></label>` : '<i class="ph ph-check-circle" style="color: var(--warning); font-size: 1.2rem;"></i>';
                    return `<div class="batch-cron-row ${!isSelected ? 'is-unchecked' : ''}">
                        ${toggle}
                        <div><div class="batch-cron-name">${PageUtils.escapeHtml(c.subetapa)}</div><div class="batch-cron-meta">${c.perfil && c.perfil !== 'Geral' && c.perfil !== 'Comum a todos' ? `<span class="batch-cron-perfil">${PageUtils.escapeHtml(c.perfil)}</span>` : ''}</div></div>
                        <div class="batch-cron-dates">
                            <div style="display: flex; align-items: center; gap: 6px;"><i class="ph ph-calendar-check" style="color: var(--success);"></i> ${formatarData(c.dataInicio)}</div>
                            <div style="display: flex; align-items: center; gap: 6px;"><i class="ph ph-calendar-x" style="color: var(--danger);"></i> ${formatarData(c.dataFim)}</div>
                        </div>
                    </div>`;
                }).join('')}</div></div>`;
            }).join('')}</div></div>`;
        }

        html += '</div></div>';
        if (podeVotar) html += `<div class="batch-p2p-alert"><i class="ph-fill ph-warning-circle" style="font-size: 1.5rem;"></i><p style="margin: 0; line-height: 1.5;"><strong>Votação Granular Ativa:</strong> O status final de cada item dependerá dos votos individuais. Edite acima o que você deseja que entre ou não no sistema.</p></div>`;
        return html;
    }

    renderCampos(dados, titulo, operacao = 'criar') {
        if (!dados) return '';
        const ignore = ['id', '_id', 'type', 'createdAt', 'updatedAt'];
        const isDeletar = operacao === 'deletar';

        const campos = Object.entries(dados).filter(([key, v]) => {
            if (ignore.includes(key)) return false;
            // Se for criação, não mostramos campos vazios/nulos
            if (!isDeletar && (v === null || v === undefined || v === '')) return false;
            return v !== null && v !== undefined;
        });

        if (campos.length === 0) return '';

        return `<div class="diff-container ${!isDeletar ? 'diff-added' : 'diff-deleted-wrap'}">
            ${campos.map(([campo, valor]) => {
            let val = this.formatarValor(campo, valor);
            if (!isDeletar && typeof val === 'string' && !val.includes('<span') && !val.includes('<div') && val.trim() !== '') val = '+ ' + val;
            return `<div class="diff-row"><div class="diff-label">${this.getLabel(campo)}</div><div class="diff-value ${isDeletar ? 'diff-old' : 'diff-new'}">${val}</div></div>`;
        }).join('')}</div>`;
    }

    renderDiffEdit(antigos, novos) {
        if (!antigos || !novos) return '';
        const todasChaves = new Set([...Object.keys(antigos), ...Object.keys(novos)]);
        const diffs = [];
        const ignore = ['id', '_id', 'type', 'createdAt', 'updatedAt', 'votos', 'totalSim', 'totalNao', 'status'];

        todasChaves.forEach(campo => {
            if (ignore.includes(campo)) return;

            const antigoRaw = antigos[campo];
            const novoRaw = novos[campo];

            // Se o campo não existe nos novos dados (edição parcial), ignoramos
            if (novoRaw === undefined) return;

            const antigoFormatado = this.formatarValor(campo, antigoRaw);
            const novoFormatado = this.formatarValor(campo, novoRaw);

            // Só adicionamos ao diff se os valores formatados forem diferentes
            // Isso evita mostrar mudanças de null para "" ou outras variações irrelevantes
            if (antigoFormatado !== novoFormatado) {
                diffs.push({
                    campo,
                    antigo: antigoFormatado,
                    novo: novoFormatado
                });
            }
        });

        if (diffs.length === 0) return '<p class="text-muted text-xs italic">Sem alterações detectadas nos dados principais.</p>';
        return `<div class="diff-container">${diffs.map(d => `<div class="diff-row"><div class="diff-label">${this.getLabel(d.campo)}</div><div class="diff-value"><span class="diff-old">${d.antigo}</span><span class="diff-new">${d.novo}</span></div></div>`).join('')}</div>`;
    }

    getLabel(campo) {
        const labels = {
            'nome': 'Nome', 'sigla': 'Sigla', 'instituicaoId': 'Instituição', 'dataInicio': 'Início da Etapa', 'dataFim': 'Término da Etapa',
            'dataHoraUnica': 'Etapa marcada para:', 'acessoDireto': 'Acesso Direto', 'vagas': 'Vagas Ofertadas', 'distribuicaoVagas': 'Divisão de Cotas/Perfis',
            'programaId': 'Especialidade / Programa', 'certameId': 'Processo Seletivo Relacionado', 'etapaPaiId': 'Sub-etapa de:', 'preRequisitoId': 'Pré-requisito',
            'preRequisitosIds': 'Pré-requisitos', 'perfil': 'Perfil', 'ano': 'Ano Letivo', 'semestre': 'Semestre', 'especialidade': 'Especialidade',
            'areaAtuacao': 'Área de Atuação', 'tipo': 'Categoria do Programa', 'cor': 'Cor', 'descricao': 'Descrição', 'observacoes': 'Observações',
            'site': 'Site Oficial', 'ativo': 'Status de Ativação'
        };
        return labels[campo] || campo;
    }

    formatarValor(campo, valor) {
        if (valor === null || valor === undefined || valor === '') return '<span class="text-xs italic text-gray-500">(vazio)</span>';
        switch (campo) {
            case 'dataInicio': case 'dataFim': return formatarData(valor);
            case 'dataHoraUnica': return formatarDataHora(valor);
            case 'preRequisitoId':
                if (valor === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;
                const prog = this.programas.find(p => p.id === valor || p.id == valor);
                return prog ? formatarCadeiaPreRequisito(prog.id, this.programas) : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'preRequisitosIds':
                if (!Array.isArray(valor)) return (valor === QUALQUER_ESPECIALIDADE_ID) ? QUALQUER_ESPECIALIDADE_LABEL : String(valor);
                return valor.map(id => {
                    if (id === QUALQUER_ESPECIALIDADE_ID) return QUALQUER_ESPECIALIDADE_LABEL;
                    const p = this.programas.find(pr => pr.id === id || pr.id == id);
                    return p ? p.especialidade : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(id)}</span>`;
                }).join(' ou ');
            case 'programaId':
                const programa = this.programas.find(p => p.id === valor || p.id == valor);
                return programa ? programa.especialidade : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'certameId':
                const certame = this.certames.find(c => c.id === valor || c.id == valor);
                if (certame) {
                    const instIds = certame.instituicoesIds || (certame.instituicaoId ? [certame.instituicaoId] : []);
                    const insts = instIds.map(id => this.instituicoes.find(i => i.id === id)).filter(Boolean);
                    const instLabel = insts.length > 0 ? insts.map(i => i.sigla || i.nome).join(' / ') : '???';
                    return `${instLabel} - ${formatarSemestre(certame.ano, certame.semestre)}`;
                }
                return `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'instituicoesIds':
                if (!Array.isArray(valor)) return String(valor);
                return valor.map(id => {
                    const i = this.instituicoes.find(inst => inst.id === id || inst.id == id);
                    return i ? i.nome : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(id)}</span>`;
                }).join(', ');
            case 'instituicaoId':
                const inst = this.instituicoes.find(i => i.id === valor || i.id == valor);
                return inst ? inst.nome : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(valor)}</span>`;
            case 'acessoDireto': return valor ? 'Habilitado' : 'Não Habilitado';
            case 'vagas': return `${valor} vaga(s)`;
            case 'distribuicaoVagas':
                if (typeof valor !== 'object') return String(valor);
                return `<div class="text-xs space-y-1 bg-black/20 p-2 rounded mt-1">
                    ${Object.entries(valor).map(([id, qtd]) => {
                    if (id === 'ampla') return `<div><strong>Ampla Concorrência:</strong> ${qtd}</div>`;
                    const perf = this.perfis.find(p => p.id === id);
                    return `<div><strong>${perf ? perf.nome : `<span class="text-xs italic text-gray-500">ID ${this._truncateId(id)}</span>`}:</strong> ${qtd}</div>`;
                }).join('')}</div>`;
            case 'perfil': return Array.isArray(valor) ? valor.join(', ') : String(valor);
            default: return String(valor);
        }
    }

    getTituloOperacao(votacao) {
        const acoes = { 'criar': 'Nova Inclusão de', 'editar': 'Solicitação de Ajuste em', 'deletar': 'Remoção de', 'batch_criar': 'Importação em Lote de' };
        const entidades = { 'instituicoes': 'Instituição', 'certames': 'Certame', 'etapas': 'Marco do Cronograma', 'programas': 'Programa de Residência', 'certame_programas': 'Oferta de Vagas', 'perfis': 'Perfil', 'lote': 'Dados Estruturados' };
        return `${acoes[votacao.operacao] || 'Operação em'} ${entidades[votacao.entidade] || votacao.entidade} `;
    }

    _getCertameIdRelacionado(votacao) {
        if (votacao.entidade === 'certames') return votacao.entidadeId;
        const dados = votacao.dadosAntigos || votacao.dadosNovos;
        return dados?.certameId || null;
    }

    renderContextoRegistro(votacao) {
        const certameId = this._getCertameIdRelacionado(votacao);
        const certame = this.certames.find(c => c.id === certameId);

        if (certame) {
            // Exibir instituição apenas se a votação for sobre a Instituição ou o próprio Certame
            const exibirInstituicao = ['instituicoes', 'certames'].includes(votacao.entidade);
            
            let contextLabel = 'Certame';
            if (exibirInstituicao) {
                const instId = (certame.instituicoesIds && certame.instituicoesIds.length > 0) 
                    ? certame.instituicoesIds[0] 
                    : certame.instituicaoId;
                const inst = this.instituicoes.find(i => i.id === instId);
                if (inst) contextLabel = inst.sigla || inst.nome;
            }

            return `<div class="votacao-context-tag"><i class="ph ph-map-pin"></i> ${contextLabel} (${certame.ano}/${certame.semestre})</div>`;
        } else if (votacao.entidade === 'instituicoes') {
            return `<div class="votacao-context-tag"><i class="ph ph-buildings"></i> Base de Instituições</div>`;
        } else if (votacao.entidade === 'programas') {
            return `<div class="votacao-context-tag"><i class="ph ph-stethoscope"></i> Base de Especialidades</div>`;
        }

        // Fallback para outros tipos de contexto (ex: metadados específicos)
        const dados = votacao.dadosAntigos || votacao.dadosNovos;
        if (!dados) return '';

        let detailHtml = '';
        if (dados.programaId) {
            const prog = this.programas.find(p => p.id === dados.programaId);
            if (prog) detailHtml += `<div class="mt-0.5 text-[10px] text-muted"><strong>🩺 Especialidade:</strong> ${prog.especialidade}</div>`;
        }
        if (votacao.operacao === 'editar' && (votacao.entidade === 'etapas' || votacao.entidade === 'perfis')) {
            detailHtml += `<div class="mt-0.5 text-[10px] text-muted"><strong>🏷️ Registro:</strong> ${PageUtils.escapeHtml(dados.nome || 'Sem nome')}</div>`;
        }

        return detailHtml ? `<div class="context-box border-l-2 border-primary/30 pl-2 bg-white/5 rounded-r mt-2">${detailHtml}</div>` : '';
    }

    _truncateId(id) {
        const s = String(id);
        if (s.length <= 12) return s;
        return `${s.substring(0, 5)}...${s.substring(s.length - 5)} `;
    }

    formatarTempoRestante(expiresAt) {
        const now = new Date();
        const end = new Date(expiresAt);
        const diff = end - now;
        if (diff <= 0) return 'Expirado';
        const seconds = Math.floor((diff / 1000) % 60);
        const minutes = Math.floor((diff / 1000 / 60) % 60);
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        if (days > 0) return `${days}d ${this._formatarUnidade(hours)}h ${this._formatarUnidade(minutes)}m`;
        if (hours > 0) return `${this._formatarUnidade(hours)}h ${this._formatarUnidade(minutes)}m ${this._formatarUnidade(seconds)}s`;
        if (minutes > 0) return `${this._formatarUnidade(minutes)}m ${this._formatarUnidade(seconds)}s`;
        return `${seconds}s`;
    }

    _formatarUnidade(n) {
        return n.toString().padStart(2, '0');
    }
}
