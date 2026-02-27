# 34 - 📝 Feature: Substituição de Nomenclatura Epistulae Oedipae para Oedipa

**Labels:** `enhancement`, `ux`, `docs`

## Qual a motivação desta funcionalidade?
O usuário relatou a necessidade de substituir rapidamente todas as referências ao nome "Epistulae Oedipae" por apenas "Oedipa". Isso afeta possivelmente a interface gráfica do sistema, textos e a documentação.

## Requisitos Técnicos
1. **Auditoria de Termos**: Utilizar uma ferramenta de busca global para identificar todas as ocorrências de "Epistulae Oedipae" no projeto.
2. **Substituição de Texto**: Alterar todas essas ocorrências para "Oedipa", preservando casos de uso sensíveis (porventura identificadores de banco ou arquivos, se existirem e necessitarem substituição manual cuidadosa).
3. **Validação**: Garantir que as alterações não introduzam quebras ou dependam de instâncias externas estritamente atreladas ao nome antigo.

## Páginas Afetadas
- Qualquer página, modal, componente ou texto visível/comentário que antes usava o jargão.
