# 💾 Backup Fireproof Independente (para um servidor Supabase)

**Labels:** `enhancement`, `fireproof`, `security`

## Qual a motivação desta funcionalidade?
Atualmente o Fireproof depende de sincronização P2P direta. Se todos os peers ficarem offline, os dados residem apenas localmente. Um backup independente do Supabase garante que o usuário tenha soberania sobre seus dados (Exportação CAR) e possa restaurá-los em qualquer dispositivo ou instância sem depender de um provedor de nuvem específico.

## Sugestão Técnica (Exportação Merkle DAG)
1. **Exportação CAR**: Utilizar o método `db.main.export()` do Fireproof para gerar um blob em formato Content Addressable Archive (CAR).
2. **Download Manual**: Implementar na UI um botão de 'Exportar Backup' que permita ao usuário salvar esse arquivo `.car` localmente (via File System Access API ou Download Link).
3. **Importação/Restore**: Criar um handler que aceite o upload de arquivos `.car` e utilize `db.connect(carBlob)` para fundir os dados históricos com o estado atual do banco.
4. **Backup P2P Passivo**: Criar a opção de um peer atuar apenas como 'nó de arquivamento', mantendo uma cópia completa do DAG sem participar ativamente das votações (Read-only Sink).

## Fallback Supabase (Uso Excepcional)
Embora o foco seja independência, projetar um 'REST Sink' opcional para o Supabase Storage. Este deve ser acionado apenas se o usuário configurar explicitamente e como última instância de recuperação (frequência de sync reduzida, ex: uma vez por semana ou manual), evitando a centralização do fluxo de dados cotidiano.
