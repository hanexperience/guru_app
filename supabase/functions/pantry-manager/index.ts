import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.42.0";
import { corsHeaders } from "../_shared/cors.ts";
import { Database, PredictedGrocery } from "./types.ts";

console.log("🚀 Pantry Manager Function Initialized");

// ===================================================================
// 1. AI-Powered Shelf Life Estimation
// ===================================================================

async function getAiEstimate(itemName: string): Promise<number | null> {
  const MISTRAL_API_KEY = Deno.env.get('MISTRAL_API_KEY');
  if (!MISTRAL_API_KEY) {
    console.warn("MISTRAL_API_KEY not set. Cannot get AI estimate.");
    return null;
  }

  const prompt = `You are a grocery expert. Based on the item name "${itemName}", estimate its typical shelf life in days after purchase, assuming it is stored correctly in a home pantry. 
- For fresh items (produce, meat, dairy), be conservative.
- For shelf-stable items (canned goods, dry pasta, spices), use a longer estimate.
- If it's a non-food item, return 0.
Respond with ONLY a single integer representing the number of days.`;

  try {
    const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${MISTRAL_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'mistral-tiny', // Using a small, fast model for this simple task
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Mistral API error: ${response.status} ${errorText}`);
    }

    const result = await response.json();
    const content = result.choices[0].message.content.trim();
    const days = parseInt(content, 10);

    return isNaN(days) ? null : days;
  } catch (error) {
    console.error(`Error fetching AI estimate for "${itemName}":`, error);
    return null;
  }
}

// ===================================================================
// 2. Rule-Based Shelf Life Estimation (Fast Lane)
// ===================================================================

function estimateShelfLife(category: string | null, itemName: string): number | null {
  const cat = category ? category.toLowerCase() : "";
  const item = itemName.toLowerCase();

  if (item.includes('milk')) return 7;
  if (item.includes('yoghurt') || item.includes('yogurt')) return 10;
  if (item.includes('bread')) return 5;
  if (item.includes('mince') || item.includes('chicken breast') || item.includes('sausages')) return 2;
  if (item.includes('salad') && (item.includes('bag') || item.includes('mix'))) return 4;
  if (cat.includes('fruit') || cat.includes('vegetables')) return 7;
  if (cat.includes('meat') || cat.includes('seafood')) return 3;
  if (cat.includes('dairy') || cat.includes('eggs')) return 14;
  if (cat.includes('bakery')) return 4;
  if (cat.includes('deli')) return 5;
  
  // A more nuanced pantry check
  if (cat.includes('pantry') || item.includes('canned') || item.includes('jar') || item.includes('dry pasta') || item.includes('rice')) return 365;

  return null; // Return null if no rule matches, to trigger AI fallback
}


// ===================================================================
// 3. Main Server Logic
// ===================================================================

serve(async (req) => {
  console.log(`[${new Date().toISOString()}] Received request: ${req.method} ${req.url}`);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Create a new Supabase client for each request to ensure row-level security
    const supabaseClient = createClient<Database>(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) throw new Error("User not found.");

    // Handle GET requests to fetch pantry items
    if (req.method === 'GET') {
      // Fetch all items and the entire shelf life cache in parallel
      const [itemsResponse, cacheResponse] = await Promise.all([
        supabaseClient.from('predicted_groceries').select('item_name, category, last_purchased, user_set_expiration_date, image_url').eq('user_id', user.id),
        supabaseClient.from('shelf_life_cache').select('item_name, shelf_life_days')
      ]);

      if (itemsResponse.error) throw itemsResponse.error;
      if (cacheResponse.error) throw cacheResponse.error;
      
      const items = itemsResponse.data || [];
      const cache = new Map((cacheResponse.data || []).map(entry => [entry.item_name, entry.shelf_life_days]));
      const itemsToCache: { item_name: string; shelf_life_days: number }[] = [];
      
      const pantryListPromises = items.map(async (item) => {
        if (!item.last_purchased) return null;

        const lastPurchasedDate = new Date(item.last_purchased);
        let expirationDateString: string;

        if (item.user_set_expiration_date) {
            expirationDateString = item.user_set_expiration_date;
        } else {
            let shelfLifeDays: number | null = null;

            // 1. Check cache
            if (cache.has(item.item_name)) {
                shelfLifeDays = cache.get(item.item_name)!;
            }
            // 2. Check rules
            else {
                shelfLifeDays = estimateShelfLife(item.category, item.item_name);
                if (shelfLifeDays !== null) {
                   itemsToCache.push({ item_name: item.item_name, shelf_life_days: shelfLifeDays });
                }
                // 3. AI Fallback
                else {
                    shelfLifeDays = await getAiEstimate(item.item_name);
                    if (shelfLifeDays !== null) {
                        itemsToCache.push({ item_name: item.item_name, shelf_life_days: shelfLifeDays });
                    } else {
                        shelfLifeDays = 30; // Final fallback
                    }
                }
            }

            const estimatedDate = new Date(lastPurchasedDate);
            estimatedDate.setDate(estimatedDate.getDate() + shelfLifeDays);
            expirationDateString = estimatedDate.toISOString().split('T')[0];
        }
        
        // Filter out items that expired more than 30 days ago
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - 30);
        if (new Date(expirationDateString) < cutoffDate) return null;

        return {
          name: item.item_name,
          expiration_date: expirationDateString,
          is_estimate: !item.user_set_expiration_date,
          last_purchased: lastPurchasedDate.toISOString().split('T')[0],
          image_url: item.image_url,
        };
      });

      const resolvedPantryList = (await Promise.all(pantryListPromises)).filter(Boolean);

      // Asynchronously update the cache with any new items found
      if (itemsToCache.length > 0) {
        supabaseClient.from('shelf_life_cache').insert(itemsToCache).then(({ error }) => {
          if (error) console.error("Error updating shelf life cache:", error.message);
          else console.log(`Successfully cached ${itemsToCache.length} new items.`);
        });
      }
      
      return new Response(JSON.stringify(resolvedPantryList), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    // Handle POST requests for updates
    if (req.method === 'POST') {
      const body = await req.json();
      const { item_name, expiration_date, remove } = body;
      if (!item_name) throw new Error("item_name is required");

      let responseMessage: string;

      if (remove) {
        const { error } = await supabaseClient.from('predicted_groceries').delete().match({ user_id: user.id, item_name });
        if (error) throw error;
        responseMessage = `Item ${item_name} removed.`;
      } else {
        const { data: existing } = await supabaseClient.from('predicted_groceries').select('item_name').match({ user_id: user.id, item_name }).limit(1);

        if (existing && existing.length > 0) {
          const { error } = await supabaseClient.from('predicted_groceries').update({ user_set_expiration_date: expiration_date || null }).match({ user_id: user.id, item_name });
          if (error) throw error;
          responseMessage = `Updated ${item_name}.`;
        } else {
          const newItem: Omit<PredictedGrocery, 'id'> = {
            user_id: user.id, item_name, category: "Miscellaneous", last_purchased: new Date().toISOString(),
            user_set_expiration_date: expiration_date || null, source: "manual", estimated_next_purchase: null,
            frequency: null, confirmed: false, woolworths_product_id: null, coles_product_id: null,
            price: null, predicted_quantity: 1, confidence: null, image_url: null, canonical_category_id: null,
          };
          const { error } = await supabaseClient.from('predicted_groceries').insert(newItem);
          if (error) throw error;
          responseMessage = `Added ${item_name}.`;
        }
      }
       return new Response(JSON.stringify({ message: responseMessage }), { 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200 
        });
    }

    return new Response(JSON.stringify({ error: 'Method not allowed' }), { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 405 
    });

  } catch (e) {
    console.error("Unhandled error:", e);
    return new Response(JSON.stringify({ error: e.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});

