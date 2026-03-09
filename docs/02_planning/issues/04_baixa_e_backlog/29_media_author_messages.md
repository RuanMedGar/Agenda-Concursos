# 29 - 🎙️ Feature: Mensagens do Autor (Áudio e Vídeo)

**Labels:** `feature`, `multimedia`, `backlog`

## Qual a motivação desta funcionalidade?
Humanizar as propostas e comunicações entre os membros da rede permitindo mensagens multimedia curtas.

## Requisitos
1. **Gravação Nativa**: Usar `MediaRecorder API` para capturar áudio/vídeo no navegador.
2. **Armazenamento P2P**: Fragmentar e distribuir o arquivo via rede P2P (considerar limites de payload da `Issue 06`).
3. **Player**: Adicionar mini-players de áudio/vídeo nos detalhes dos certames ou propostas.

## Desafios
- **Storage**: Arquivos multimedia são grandes para o Fireproof puro; pode ser necessário usar o Supabase Storage como fallback ou fragmentação agressiva.
- **Privacidade**: Opção de expiração automática da mensagem.
