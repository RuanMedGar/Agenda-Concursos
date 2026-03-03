# 💾 Backup Fireproof Independente (.car)

**Labels:** `enhancement`, `fireproof`, `security`

## Qual a motivação desta funcionalidade?
Atualmente o Fireproof depende de sincronização P2P direta. Se todos os peers ficarem offline, os dados residem apenas localmente. Um backup independente em formato CAR garante que o usuário tenha soberania sobre seus dados e possa restaurá-los em qualquer dispositivo ou instância sem depender de um provedor de nuvem ou servidor.

## Sugestão Técnica (Exportação Merkle DAG)
1. **Exportação CAR**: Utilizar o método `db.main.export()` do Fireproof para gerar um blob em formato Content Addressable Archive (CAR).
2. **Download Manual**: Implementar na UI um botão de 'Exportar Backup' que permita ao usuário salvar esse arquivo `.car` localmente.
3. **Importação/Restore**: Criar um handler que aceite o upload de arquivos `.car` e utilize `db.connect(carBlob)` para fundir os dados históricos com o estado atual do banco.
4. **Backup P2P Passivo**: Criar a opção de um peer atuar apenas como 'nó de arquivamento' (Read-only Sink).

{poderia ser a última fronteira de persistência. guardar o backup na próprio computador. só deveria ser acionado se par sozinho por muito muito tempo}