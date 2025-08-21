import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.0.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // This top-level try...catch will capture any and all errors
  try {
    if (req.method === 'OPTIONS') {
      return new Response('ok', { headers: corsHeaders })
    }

    // --- Authentication ---
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('Missing authorization header');
    const token = authHeader.replace('Bearer ', '');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );

    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
    if (userError) throw userError;
    if (!user) throw new Error('Invalid token: No user found');
    
    console.log(`Authenticated user: ${user.id}`);

    // --- Get Data from Request ---
    const { recipeData } = await req.json();
    if (!recipeData) throw new Error("Request body is missing 'recipeData'.");
    console.log("Received recipe data:", recipeData);

    // --- Database Insert ---
    const { data, error: dbError } = await supabaseAdmin
      .from('meals')
      .insert({
        name: recipeData.name,
        ingredients: recipeData.ingredients,
        instructions: recipeData.instructions,
        image: recipeData.imageUrl,
        cookingTime: recipeData.cookingTime,
        servings: recipeData.servings,
        difficulty: recipeData.difficulty,
        author_id: user.id,
        user_id: user.id, // <-- ADD THIS LINE
      })
      .select()
      .single();
    if (dbError) {
      console.error("Database Error:", dbError);
      // Throw the detailed database error so it gets caught below
      throw new Error(`Database error: ${dbError.message} (Hint: ${dbError.hint})`);
    }

    console.log("Successfully inserted meal:", data);
    
    // --- Success Response ---
    return new Response(JSON.stringify({ meal: data }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 201, // 201 Created is more appropriate here
    });

  } catch (error) {
    // --- Enhanced Error Response ---
    // This block now returns a detailed JSON object with the specific error
    console.error("Caught an error in the function:", error);
    return new Response(JSON.stringify({ 
      error: 'The function failed with an error.',
      errorMessage: error.message,
      errorStack: error.stack, // Include the stack trace for more detail
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});