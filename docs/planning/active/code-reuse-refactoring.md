# Refatoração para Reuso de Código

**Data**: 2026-05-05  
**Status**: Planejamento  
**Prioridade**: Alta

## Contexto

Após investigação do código base da Agenda Residência, identificou-se significativa duplicação de código em DAOs, Page Controllers e utilitários. Esta refatoração visa estabelecer padrões base reutilizáveis, reduzindo a base de código em ~500-800 linhas e melhorando a manutenibilidade.

## Oportunidades Identificadas

### 1. Padrão Sync Spinner (Alta Prioridade)

**Problema**: Código idêntico (~20 linhas) duplicado em 4 páginas:
- `js/pages/CertamesPage.js`
- `js/pages/InstituicoesPage.js`
- `js/pages/ProgramasPage.js`
- `js/pages/VotacoesPage.js`

**Solução**: Criar `js/utils/syncUIHelper.js`

```javascript
export const SyncUIHelper = {
    setupSyncListeners(container, callbacks = {}) {
        const _onSyncStart = () => {
            callbacks.onStart?.();
            const title = container?.querySelector('.page-title');
            if (title && !title.querySelector('.sync-spinner')) {
                title.insertAdjacentHTML('beforeend',
                    ' <i class="ph ph-circle-notch animate-spin sync-spinner" style="font-size: 0.8em; opacity: 0.5; margin-left: 8px;"></i>');
            }
        };
        const _onSyncEnd = () => {
            callbacks.onEnd?.();
            container?.querySelector('.sync-spinner')?.remove();
        };
        window.addEventListener('sync-started', _onSyncStart);
        window.addEventListener('sync-finished', _onSyncEnd);
        return () => {
            window.removeEventListener('sync-started', _onSyncStart);
            window.removeEventListener('sync-finished', _onSyncEnd);
        };
    }
};
```

**Impacto**: Elimina ~80 linhas duplicadas.

---

### 2. BaseDAO - Padronização de Acesso a Dados (Alta Prioridade)

**Problema**: 6 DAOs com métodos idênticos:
- `CertamesDAO.js` (124 linhas)
- `InstituicoesDAO.js` (135 linhas)
- `ProgramasDAO.js` (138 linhas)
- `EtapasDAO.js` (177 linhas)
- `PerfisDAO.js` (77 linhas)
- `VotacoesDAO.js` (146 linhas)

**Solução**: Criar `js/db/daos/BaseDAO.js`

```javascript
export const BaseDAO = {
    _type: null,
    _daoName: null,

    async criar(dados) {
        const doc = {
            ...dados,
            type: this._type,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(doc);
        return res.id;
    },

    async buscarPorId(id) {
        try {
            return await FireproofService.get(id);
        } catch (e) {
            return undefined;
        }
    },

    async listarTodos() {
        const result = await FireproofService.query('type', { key: this._type });
        if (result.rows.length === 0) {
            const all = await FireproofService.query('_id');
            return all.rows.map(r => r.doc).filter(d => d.type === this._type);
        }
        return result.rows.map(r => r.doc);
    },

    async atualizar(id, dados) {
        const atual = await FireproofService.get(id);
        if (!atual) throw new Error(`${this._daoName} não encontrado`);
        const atualizado = {
            ...atual,
            ...dados,
            id,
            updatedAt: new Date().toISOString()
        };
        const res = await FireproofService.put(atualizado);
        return res.id;
    },

    async deletar(id) {
        const check = await IntegridadeService.checarIntegridadeDelecao(this._type, id);
        if (!check.pode) throw new Error(check.motivo);
        await FireproofService.del(id);
    }
};
```

**Uso em DAO específico**:
```javascript
export const CertamesDAO = {
    ...BaseDAO,
    _type: 'certames',
    _daoName: 'Certame',

    async listarPorInstituicao(instituicaoId) {
        // lógica específica
    }
};
```

**Impacto**: Elimina ~300 linhas duplicadas.

---

### 3. BasePage - Padronização de Controllers (Alta Prioridade)

**Problema**: 8 Page Controllers com padrão repetitivo:
- `CertamesPage.js` (888 linhas)
- `InstituicoesPage.js` (510 linhas)
- `ProgramasPage.js` (579 linhas)
- `VotacoesPage.js` (821 linhas)
- `AgendaPage.js` (503 linhas)
- `PerfilPage.js` (415 linhas)
- `BatchImportPage.js` (953 linhas)
- `AboutPage.js` (216 linhas)

**Solução**: Criar `js/utils/basePage.js`

```javascript
export class BasePage {
    constructor(pageName) {
        this.pageName = pageName;
        this._isSyncing = false;
        this.unsubscribe = null;
        this._cleanupFns = [];
    }

    async mount(container, params = {}) {
        this.container = container;
        this.render(container);
        await this.loadData();
        this.renderList();
        this.bindEvents();
        this.setupSubscriptions();
        this.setupSyncListeners();
    }

    unmount() {
        if (this.unsubscribe) this.unsubscribe();
        this._cleanupFns.forEach(fn => fn());
    }

    setupSyncListeners() {
        const cleanup = SyncUIHelper.setupSyncListeners(this.container, {
            onStart: () => { this._isSyncing = true; },
            onEnd: () => { this._isSyncing = false; }
        });
        this._cleanupFns.push(cleanup);
    }

    // Métodos a serem implementados pelas subclasses
    async loadData() { throw new Error('Must implement loadData'); }
    render() { throw new Error('Must implement render'); }
    renderList() { throw new Error('Must implement renderList'); }
    bindEvents() { throw new Error('Must implement bindEvents'); }

    setupSubscriptions() {
        if (FireproofService.subscribe) {
            this.unsubscribe = FireproofService.subscribe(() => {
                this.loadData().then(() => this.renderList());
            });
        }
    }
}
```

**Impacto**: Elimina ~400 linhas duplicadas.

---

### 4. BaseForm - Consolidação de Formulários (Média Prioridade)

**Problema**: Formulários compartilham lógica de validação e submissão:
- `CertameForm.js`
- `EtapaForm.js`
- `VagasForm.js`
- `PerfilForm.js`

**Solução**: Criar `js/components/features/forms/BaseForm.js`

```javascript
export const BaseForm = {
    validateJustificativa(justificativa) {
        if (!justificativa || justificativa.trim().length < 5) {
            throw new Error('Justificativa obrigatória (mínimo 5 caracteres)');
        }
        if (justificativa.trim().length > 140) {
            throw new Error('Máximo 140 caracteres');
        }
    },

    async submitProposal(entidade, operacao, dadosNovos, entidadeId, justificativa) {
        this.validateJustificativa(justificativa);
        const usuarioId = localStorage.getItem('usuarioId');
        return await VotacaoService.propor(
            entidade, operacao, dadosNovos, entidadeId, usuarioId, justificativa
        );
    }
};
```

---

### 5. Utilitários de Data (Média Prioridade)

**Ação**: Garantir uso consistente de funções já existentes em `js/utils/pageUtils.js`:
- `calcularDatasCronograma()`
- `montarArvoreEtapas()`

Revisar páginas que possam ter reimplementado essas funções.

---

### 6. Componentes UI Reutilizáveis (Baixa Prioridade)

Expandir `js/components/ui/` com:
- `BaseCard.js` - Classe base para cards
- `ConfirmDialog.js` - Diálogos de confirmação comuns
- `FormHelpers.js` - Helpers para formulários

---

## Plano de Implementação

### Fase 1: Fundação (Semana 1)
1. Criar `js/utils/syncUIHelper.js`
2. Criar `js/db/daos/BaseDAO.js`
3. Criar `js/utils/basePage.js`
4. Atualizar DAOs existentes para usar BaseDAO

### Fase 2: Migração de Páginas (Semana 2)
1. Migrar 2 páginas simples primeiro (AboutPage, PerfilPage)
2. Migrar páginas complexas (CertamesPage, VotacoesPage)
3. Atualizar testes conforme necessário

### Fase 3: Refinamento (Semana 3)
1. Criar BaseForm
2. Consolidar utilitários de data
3. Expandir componentes UI
4. Revisar CSS para possíveis redundâncias

---

## Benefícios Esperados

| Benefício | Impacto |
|-----------|---------|
| Redução de código | ~500-800 linhas eliminadas |
| Manutenibilidade | Correções em um único lugar |
| Consistência | Comportamento uniforme na app |
| Testabilidade | Base classes facilitam mocks |
| Onboarding | Padrões claros para novos devs |

---

## Riscos e Mitigação

**Risco**: Quebra de funcionalidades existentes durante refatoração  
**Mitigação**: Refatoração incremental, uma classe por vez, com testes manuais após cada mudança

**Risco**: Regressão em páginas complexas (CertamesPage, VotacoesPage)  
**Mitigação**: Testes manuais completos antes de fazer merge

---

## Critérios de Aceitação

- [ ] BaseDAO implementado e 6 DAOs migrados
- [ ] SyncUIHelper implementado e 4 páginas migradas
- [ ] BasePage implementado e pelo menos 4 páginas migradas
- [ ] BaseForm implementado
- [ ] Documentação atualizada (js/deps.js, README se necessário)
- [ ] Changelog atualizado em `changelog.md`
- [ ] Testes manuais passando em todas as funcionalidades principais

---

## Referências

- Investigação detalhada: Task `ses_2055a04e0ffegEQ2532CMxlG6q`
- Padrão SSOT: `docs/README.md`
- Estrutura atual de DAOs: `js/db/daos/`
- Estrutura atual de Pages: `js/pages/`
