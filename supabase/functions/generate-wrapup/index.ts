// /supabase/functions/generate-wrapup/index.ts

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0'
import { serve } from 'https://deno.land/std@0.178.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Note: Ensure MISTRAL_API_KEY is set in your Supabase project's secrets
const MISTRAL_API_KEY = Deno.env.get('MISTRAL_API_KEY')

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('[Function Start] generate-wrapup initiated.')
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    )
    const authHeader = req.headers.get('Authorization')!
    
    console.log('[Auth] Attempting to get user from auth header.')
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''))
    if (userError) {
      console.error('[Auth Error]', userError)
      throw new Error("Failed to get user from session.")
    }
    if (!user) throw new Error("User not found")
    console.log('[Auth Success] User found:', user.id)

    // FIX: Changed title to be specific to the current week
    const now = new Date();
    const dateString = now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    const title_for_week = `Grocery Wrap-Up for ${dateString}`;

    console.log('[Database] Checking for existing wrap-up with title:', title_for_week)
    const { data: existing, error: checkError } = await supabaseAdmin
      .from('grocery_wrapups')
      .select('wrapup_data, summary, diet_alignment')
      .eq('user_id', user.id)
      .eq('title', title_for_week) // This is the updated line
      .maybeSingle()
      
    if (checkError) throw checkError
      
    if (existing) {
      console.log(`[Database Success] Wrap-up for ${title_for_week} already exists. Returning cached data.`)
      const responsePayload = { ...existing.wrapup_data, summary: existing.summary, diet_alignment: existing.diet_alignment }
      return new Response(JSON.stringify(responsePayload), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }
    
    console.log('[Database] No existing wrap-up found. Computing new data.')
    const { data: wrap_data, error: rpcError } = await supabaseAdmin.rpc('compute_wrapup_data', {
      p_user_id: user.id
    })
    if (rpcError) throw rpcError
    console.log('[RPC Success] Computed wrap-up data successfully.')
    
    console.log('[Database] Fetching user preferences.')
    const { data: userPrefsArr, error: userPrefsError } = await supabaseAdmin
      .from('users')
      .select('dietary_needs, goals, medical_conditions, grocery_budget, meal_preferences')
      .eq('user_id', user.id)

    if (userPrefsError) throw userPrefsError
    if (!userPrefsArr || userPrefsArr.length === 0) {
      console.warn('[Database Warning] No user preferences found for user:', user.id)
    }

    const userPrefs = userPrefsArr && userPrefsArr.length > 0 ? userPrefsArr[0] : {};

    console.log('[AI] Preparing prompt for Mistral AI.')
    const prompt = `
      Generate a warm, engaging “Grocery Wrap-Up” narrative for this user, 
      highlighting their top items, spending habits, and points earned.
      Also give me a short “diet_alignment” summary based on their preferences.

      WrapUpData: ${JSON.stringify(wrap_data)}
      UserPrefs: ${JSON.stringify(userPrefs)}

      Return *only* valid JSON in this format:
      \`\`\`json
      {
        "summary": "…",
        "diet_alignment": "…"
      }
      \`\`\`
    `
    
    console.log('[AI] Calling Mistral API.')
    const mistralResponse = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${MISTRAL_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'mistral-large-latest', 
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: "json_object" } 
        })
    });
    
    console.log('[AI Response] Mistral API responded with status:', mistralResponse.status)
    if (!mistralResponse.ok) {
        const errorBody = await mistralResponse.text();
        console.error('[AI Error]', errorBody)
        throw new Error(`Mistral API failed with status: ${mistralResponse.status} - ${errorBody}`)
    }
    
    const mistralResult = await mistralResponse.json()
    const rawContent = mistralResult.choices[0].message.content
    console.log('[AI Response Body] Raw content from Mistral:', rawContent)
    
    const { summary, diet_alignment } = JSON.parse(rawContent)
    console.log('[AI Success] Parsed AI response. Summary:', summary)

    console.log('[Database] Inserting new wrap-up record.')
    const { data: newRecords, error: insertError } = await supabaseAdmin
      .from('grocery_wrapups')
      .insert({
        user_id: user.id,
        title: title_for_week, // This is the updated line
        summary: summary,
        diet_alignment: diet_alignment,
        wrapup_data: wrap_data
      })
      .select()

    if (insertError) throw insertError
    const newRecord = newRecords[0];
    console.log('[Database Success] New wrap-up record created with ID:', newRecord.id)

    const responsePayload = { ...newRecord.wrapup_data, summary: newRecord.summary, diet_alignment: newRecord.diet_alignment }
    return new Response(JSON.stringify(responsePayload), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 201,
    })

  } catch (err: any) {
    console.error('[Function Error]', err.message)
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})