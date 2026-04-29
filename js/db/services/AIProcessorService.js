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
1. HIERARQUIA: Agrupe eventos (subetapas) em blocos lógicos (Etapas). Ex: Bloco "Inscrições", Bloco "Provas", Bloco "Resultados". Se houver uma data única, preencha dataInicio e dataFim com o mesmo valor.
2. VAGAS E COTAS: Extraia a quantidade de vagas e categorize RIGOROSAMENTE o perfil. Garanta que a soma das vagas por perfil (Ampla Concorrência + Cotas) seja exatamente igual ao total ofertado.
3. PERFIS DE BONIFICAÇÃO: Mapeie rigorosamente PROVAB, PRMGFC ou "Adicional de 10%" como o perfil "Bonificação". Se houver uma etapa exclusiva para isso (ex: envio de documentos), marque o "perfil" da etapa como "Bonificação".
4. NORMALIZAÇÃO: SEMPRE use "Ampla Concorrência" para AC/Universal. Use "PPI" para Pretos, Pardos e Indígenas. Use apenas o nome por extenso das especialidades (ex: use "Clínica Médica" em vez de "CM").
5. VERACIDADE: Se uma data não existir expressamente, deixe como null. NUNCA invente datas.
6. PRÉ-REQUISITOS GENÉRICOS: Se um programa de Área de Atuação exigir "qualquer programa de residência" ou "conclusão de residência prévia" sem especificar qual, use "Qualquer Especialidade Médica" no campo de pré-requisito ou descrição.

REGRAS:
1. Retorne APENAS o JSON válido. Sem blocos markdown, sem introduções.
2. Certifique-se de que a chave "programa" em cada item de "vagas" corresponda EXATAMENTE ao "nome" em "programas".
3. Datas no padrão ISO YYYY-MM-DD.

ESTRUTURA JSON:
{
    "instituicao": { "nome": "Nome Completo", "sigla": "SIGLA" },
    "programas": [ { "nome": "Especialidade", "tipo": "Acesso Direto ou Pré-Requisito", "preRequisito": "Opcional: Nome da especialidade base ou 'Qualquer Especialidade Médica'" } ],
    "vagas": [ { "programa": "Nome Exato", "quantidade": 0, "perfil": "Ampla Concorrência | PPI | PCD | etc" } ],
    "cronograma": [ { "etapa": "Tipo", "perfil": "Comum a todos | Bonificação | PPI | etc", "subetapa": "Descrição", "dataInicio": "YYYY-MM-DD", "dataFim": "YYYY-MM-DD" } ]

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
