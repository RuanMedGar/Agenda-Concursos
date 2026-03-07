// @ts-nocheck
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    // 1. Lidar com requisições OPTIONS (CORS Preflight)
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const supabaseClient = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        // 2. Extrair dados da requisição do conector Fireproof
        const { path, method } = await req.json()

        if (!path) {
            throw new Error('Path is required')
        }

        console.log(`[Fireproof Sign] Method: ${method}, Path: ${path}`)

        // 3. Gerar URL assinada (Upload ou Download)
        // Fireproof v0.24 S3 connector usa URLs assinadas para persistência e resgate.

        let result;
        if (method === 'PUT' || method === 'POST') {
            // Para uploads de blocos .car
            const { data, error } = await supabaseClient
                .storage
                .from('snapshots')
                .createSignedUploadUrl(path)

            if (error) throw error
            result = data
        } else {
            // Para downloads (GET)
            const { data, error } = await supabaseClient
                .storage
                .from('snapshots')
                .createSignedUrl(path, 60) // Expira em 60 segundos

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
