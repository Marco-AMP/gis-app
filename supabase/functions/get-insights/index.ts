// supabase/functions/get-insights/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

interface InsightRequest {
  // 1. CAMBIO: Ahora esperamos un array de polígonos
  isochrones: any[]; 
}

// Permitimos CORS (sin cambios)
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Manejamos la petición 'OPTIONS' (sin cambios)
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 2. CAMBIO: Extraemos 'isochrones' (plural) del body
    const { isochrones } = (await req.json()) as InsightRequest

    // Creamos el cliente admin (sin cambios)
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 3. CAMBIO: Llamamos a la función SQL 'calculate_insights'
    //    y le pasamos el array de polígonos.
    const { data, error } = await supabaseAdmin.rpc('calculate_insights', {
      isochrone_polygons: isochrones, // Le pasamos el array completo
    })

    if (error) throw error

    // Devolvemos los resultados (sin cambios)
    return new Response(JSON.stringify({ insights: data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err) {
    return new Response(String(err?.message ?? err), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})