# 29 - 🚨 Bug: Verificar Sincronização e Resgate via Supabase (Local/Offline)

**Labels:** `bug`, `p2p`, `supabase`, `sync`, `high-priority`

## 🎯 Qual a motivação desta funcionalidade/correção?
Foi relatado que a sincronização emergencial com o **Supabase** aparentemente não está guardando os dados de fato. Atualmente, o sistema só consegue encontrar a carga de teste inicial. Além disso, após um dia inteiro operando em uma rede privada (offline/isolada do resto dos peers externos), nada foi sincronizado para a nuvem quando a conexão foi restabelecida.

Se o Supabase não estiver recebendo os snapshots de emergência ou não conseguir propagar o estado do `Fireproof`, o pilar de "Resgate" (Fase 4 da resiliência de rede) está quebrado, deixando o usuário vulnerável à perda de dados em redes corporativas com proxy rígido ou longos períodos offline se o IndexedDB for limpo.

## 🏗️ Sintomas e Comportamentos Relatados
1. Apenas os dados de "testes iniciais" aparecem no Supabase.
2. O uso intensivo em uma rede privada ao longo do dia não gerou gatilhos bem-sucedidos de sync com a nuvem.
3. Ausência de sincronia retroativa: Quando o app sai do cenário isolado (rede privada) para reconectar na internet global, ele não está efetuando o repasse pendente para o Supabase ou os pares.

## 🛠️ Plano de Ação e Investigação

### 1. Investigação do `FireproofService` e Supabase Connector
- [ ] Verificar a lógica de inicialização do Supabase no `FireproofService.js`.
- [ ] Certificar que a função de `recoverFromCloud` e o upload (Push) do Fireproof via conectores do Supabase estão configurados com as credenciais (anon key e url) corretas e que não há erros silenciosos (CORS, RLS de banco).
- [ ] Verificar as permissões RLS (Row Level Security) no dashboard do Supabase. Pode ser que o app consiga ler, mas não tenha permissão de gravar (`INSERT`/`UPDATE`).

### 2. Gatilhos de Sincronia Pós-Isolamento
- [ ] O `NetworkService` precisa despachar um evento forte de "Reconexão Global" assim que voltar a ter sinal.
- [ ] O `FireproofService` deve escutar esse evento e forçar um `push` completo das transações que ficaram apenas no LocalStorage durante a fase hermética da rede.

### 3. Log e Visibilidade
- [ ] Adicionar logs específicos (com marcação `[SUPABASE SYNC]`) na aba de Logs do sistema para rastrear requests e respostas do `connect.supabase`.
- [ ] Mostrar um indicativo ou "Toast" de sucesso real quando o upload do Supabase for comitado.
