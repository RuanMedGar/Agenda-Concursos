export class AIProcessorService {
    /**
     * Processa o texto ou arquivos usando o provedor de IA configurado.
     * @param {string} text - O conteúdo textual extraído do edital.
     * @param {string} providerId - O ID do provedor (openai, anthropic, gemini, etc).
     * @param {string} apiKey - A chave de API do usuário.
     * @returns {Promise<Object>} - O JSON extraído pela IA.
     */
    static async process(text, providerId, apiKey) {
        if (!apiKey) throw new Error('API Key não configurada para ' + providerId);

        const prompt = this.getMasterPrompt(text);

        switch (providerId) {
            case 'gemini':
                return await this.callGemini(prompt, apiKey);
            case 'openai':
                return await this.callOpenAI(prompt, apiKey);
            case 'anthropic':
                return await this.callAnthropic(prompt, apiKey);
            case 'groq':
                return await this.callGroq(prompt, apiKey);
            case 'openrouter':
                return await this.callOpenRouter(prompt, apiKey);
            default:
                throw new Error('Provedor ainda não implementado: ' + providerId);
        }
    }

    /**
     * Retorna o prompt mestre ultra-preciso adaptado para chamadas via API.
     */
    static getMasterPrompt(text = '[COLE O TEXTO DO EDITAL AQUI]') {
        return `Atue como um extrator de dados estrito e ultra-preciso para editais de Residência Médica e Concursos Públicos.
Sua tarefa é ler o texto do edital e extrair as informações solicitadas no formato JSON abaixo.

🎯 DIRETRIZES DE EXTRAÇÃO:
1. UNIFICADO VS INDIVIDUAL: Identifique se o edital é para uma única instituição ou se é um processo unificado (ex: ENARE, PSU-MG, SURCE). Se for unificado, defina "isUnificado": true e extraia o nome do processo (ex: "ENARE 2026").
2. INSTITUIÇÕES: Extraia a lista de TODAS as instituições (hospitais) participantes. Se for individual, a lista terá apenas um item.
3. HIERARQUIA DO CRONOGRAMA: Agrupe eventos em blocos lógicos. Se uma etapa for específica de um hospital, liste as siglas dos hospitais em "instituicoes". Se for comum a todos, deixe "instituicoes": [].
4. VAGAS E COTAS: Para cada oferta de vaga, identifique obrigatoriamente a qual instituição (sigla) ela pertence.
5. PERFIS: Mapeie "Bonificação" para PROVAB/PRMGFC. Use "Ampla Concorrência" e "PPI" (Cotas) conforme o padrão.
6. NORMALIZAÇÃO: Use nomes por extenso para especialidades. Datas no padrão ISO YYYY-MM-DD.

REGRAS:
1. Retorne APENAS o JSON válido.
2. Certifique-se de que a chave "instituicao" nas "vagas" corresponda a uma das siglas em "instituicoes".
3. Se "isUnificado" for false, o campo "nome" pode ser null.
4. Datas no padrão ISO YYYY-MM-DD.

ESTRUTURA JSON:
{
    "isUnificado": true/false,
    "nome": "Nome do Processo (Opcional se individual)",
    "instituicoes": [ { "nome": "Nome Completo", "sigla": "SIGLA" } ],
    "programas": [ { "nome": "Especialidade", "tipo": "Acesso Direto ou Pré-Requisito", "preRequisito": "Nome da especialidade base" } ],
    "vagas": [ { "instituicao": "SIGLA", "programa": "Nome Exato", "quantidade": 0, "perfil": "Ampla Concorrência | PPI | etc" } ],
    "cronograma": [ { "etapa": "Tipo", "instituicoes": ["SIGLA1", "SIGLA2"], "perfil": "Comum a todos", "subetapa": "Descrição", "dataInicio": "YYYY-MM-DD", "dataFim": "YYYY-MM-DD" } ]
}

TEXTO PARA EXTRAÇÃO:
---
${text}
---`;
    }

    static async callGemini(prompt, apiKey) {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        const body = {
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.1,
                topP: 0.95,
                topK: 64,
                maxOutputTokens: 8192,
                responseMimeType: "application/json"
            }
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || 'Erro na API do Gemini');
        }

        const data = await response.json();
        const content = data.candidates[0].content.parts[0].text;
        return this.parseCleaningJson(content);
    }

    static async callOpenAI(prompt, apiKey) {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-4o',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                response_format: { type: "json_object" }
            })
        });

        if (!response.ok) throw new Error('Erro na API da OpenAI');
        const data = await response.json();
        return JSON.parse(data.choices[0].message.content);
    }

    static async callOpenRouter(prompt, apiKey) {
        // OpenRouter é ótimo porque serve como proxy e aceita CORS
        const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                'HTTP-Referer': window.location.origin,
                'X-Title': 'Agenda Residência'
            },
            body: JSON.stringify({
                model: 'google/gemini-flash-1.5-exp', // Modelo padrão sugerido ou rotacionável
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1
            })
        });

        if (!response.ok) throw new Error('Erro na API do OpenRouter');
        const data = await response.json();
        return this.parseCleaningJson(data.choices[0].message.content);
    }

    // Métodos placeholder para Groq, Anthropic, Mistral e DeepSeek (seguem padrões similares)
    static async callGroq(prompt, apiKey) {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'llama-3.1-70b-versatile',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                response_format: { type: "json_object" }
            })
        });
        if (!response.ok) throw new Error('Erro na API do Groq');
        const data = await response.json();
        return JSON.parse(data.choices[0].message.content);
    }

    static async callAnthropic(p, k) { throw new Error('Anthropic via browser requer proxy CORS. Use Gemini ou OpenRouter.'); }

    /**
     * Limpa e valida o JSON retornado (remove marcadores de markdown se existirem)
     */
    static parseCleaningJson(content) {
        try {
            // Remove possíveis blocos de código markdown que a IA possa ter colocado
            const clean = content.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(clean);
        } catch (e) {
            console.error('Falha ao limpar JSON:', content);
            throw new Error('O retorno da IA não é um JSON válido.');
        }
    }
}
