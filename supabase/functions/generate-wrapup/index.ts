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
    // 1. Authenticate the user
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    )
    const authHeader = req.headers.get('Authorization')!
    const { data: { user } } = await supabaseAdmin.auth.getUser(authHeader.replace('Bearer ', ''))
    if (!user) throw new Error("User not found")

    // 2. Idempotency Check: See if a wrap-up for this month already exists
    const now = new Date()
    const month = now.toLocaleString('default', { month: 'long' })
    const year = now.getFullYear()
    const title_for_month = `Grocery Wrap-Up for ${month} ${year}`

    const { data: existing, error: checkError } = await supabaseAdmin
      .from('grocery_wrapups')
      .select('*')
      .eq('user_id', user.id)
      .eq('title', title_for_month)
      .maybeSingle()
      
    if (checkError) throw checkError
      
    if (existing) {
      console.log(`Wrap-up for ${title_for_month} already exists. Returning cached data.`)
      const responsePayload = { ...existing.wrapup_data, summary: existing.summary, diet_alignment: existing.diet_alignment }
      return new Response(JSON.stringify(responsePayload), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      })
    }

    // 3. Compute wrap-up data by calling the SQL function
    const { data: wrap_data, error: rpcError } = await supabaseAdmin.rpc('compute_wrapup_data', {
      p_user_id: user.id
    })
    if (rpcError) throw rpcError

    // 4. Fetch user preferences for the AI prompt
    const { data: userPrefs } = await supabaseAdmin
      .from('users')
      .select('diet_type, goals, medical_conditions, grocery_budget, meal_preferences')
      .eq('user_id', user.id)
      .single()

    // 5. Call Mistral AI to get the summary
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
    // FIX: Use the correct Mistral API endpoint for chat completions
    const mistralResponse = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${MISTRAL_API_KEY}`,
            'Content-Type': 'application/json'
        },
        // FIX: Use the standard payload with a model name and request JSON output
        body: JSON.stringify({
            model: 'mistral-large-latest', 
            messages: [{ role: 'user', content: prompt }],
            response_format: { type: "json_object" } 
        })
    });

    if (!mistralResponse.ok) {
        const errorBody = await mistralResponse.text();
        throw new Error(`Mistral API failed with status: ${mistralResponse.status} - ${errorBody}`)
    }
    
    const mistralResult = await mistralResponse.json()
    const rawContent = mistralResult.choices[0].message.content
    
    // Since we requested JSON directly, we can parse the content without needing a regex
    const { summary, diet_alignment } = JSON.parse(rawContent)

    // 6. Save the new wrap-up to the database
    const { data: newRecord, error: insertError } = await supabaseAdmin
      .from('grocery_wrapups')
      .insert({
        user_id: user.id,
        title: title_for_month,
        summary: summary,
        diet_alignment: diet_alignment,
        wrapup_data: wrap_data
      })
      .select()
      .single()

    if (insertError) throw insertError

    // 7. Return the final data to the frontend
    const responsePayload = { ...newRecord.wrapup_data, summary: newRecord.summary, diet_alignment: newRecord.diet_alignment }
    return new Response(JSON.stringify(responsePayload), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 201, // 201 Created
    })

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
