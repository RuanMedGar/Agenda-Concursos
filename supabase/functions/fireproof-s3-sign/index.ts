// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, DELETE',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        const { path, method, cid } = await req.json()

        if (!path) {
            throw new Error('Path is required')
        }

        console.log(`[Fireproof Sign] Method: ${method}, Path: ${path}, CID: ${cid}`)

        // Trava de segurança: Somente quem tem a Service Role Key pode deletar do bucket
        const authHeader = req.headers.get('Authorization')
        const isServiceRole = authHeader === `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`

        let result;

        // 1. Lógica para evitar duplicidade (INSERT/PUT)
        if (method === 'PUT' || method === 'POST') {
            // Se o CID for fornecido, verifica se já existe na tabela de snapshots
            if (cid) {
                const { data: existing } = await supabaseClient
                    .from('snapshots')
                    .select('cid')
                    .eq('cid', cid)
                    .single()

                if (existing) {
                    return new Response(
                        JSON.stringify({ error: 'Conflict', message: 'Snapshot já existe no sistema.', alreadyExists: true }),
                        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
                    )
                }
            }

            const { data, error } = await supabaseClient
                .storage
                .from('snapshots')
                .createSignedUploadUrl(path)

            if (error) throw error
            result = data

        } else if (method === 'DELETE') {
            if (!isServiceRole) {
                return new Response(
                    JSON.stringify({ error: 'Unauthorized', message: 'Apenas o sistema via Trigger pode deletar snapshots.' }),
                    { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
                )
            }
            // 2. Lógica para exclusão (Chamada pela Trigger do Banco)
            const { data, error } = await supabaseClient
                .storage
                .from('snapshots')
                .remove([path])

            if (error) throw error
            result = { success: true, deleted: path }

        } else {
            // 3. Lógica para download (GET)
            const { data, error } = await supabaseClient
                .storage
                .from('snapshots')
                .createSignedUrl(path, 60)

            if (error) throw error
            result = data
        }

        return new Response(
            JSON.stringify(result),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200
            }
        )

    } catch (error: any) {
        console.error(`[Error] ${error.message}`)
        return new Response(
            JSON.stringify({ error: error.message }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 400
            }
        )
    }
})
