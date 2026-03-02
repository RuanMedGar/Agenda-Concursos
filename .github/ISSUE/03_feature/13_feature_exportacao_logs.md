# 13 - 💡 Feature: Exportação de Logs (Copiar/Baixar)

**Labels:** `enhancement`, `ux`, `debug`

## Qual a sua sugestão?
Adicionar funcionalidade para exportar os logs exibidos na aplicação. Isso inclui um botão de 'Copiar para Área de Transferência' e um botão de 'Baixar como .txt'.

## Por que isso seria útil?
Em ambientes de teste e produção, é comum precisar enviar logs para desenvolvedores analisarem problemas. Facilitar essa tarefa evita que o usuário tenha que selecionar manualmente e copiar textos longos, garantindo que não se perca informação no processo.

## Sugestão Técnica
1. **Clipboard API**: Usar `navigator.clipboard.writeText()` para implementar o botão de copiar.
2. **Blob & URL.createObjectURL**: Para o botão de download, gerar um Blob a partir do texto do log e disparar um link temporário para download do arquivo `.txt`.
3. **Formatação**: Garantir que o log exportado inclua timestamps e separadores claros entre as entradas.
