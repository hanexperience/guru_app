import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';
import { extname } from "https://deno.land/std@0.177.0/path/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// --- HELPER FUNCTION FOR RETRIES WITH TIMEOUT ---
async function fetchWithRetry(url: string, retries = 3, delay = 500, timeout = 5000) {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36',
    'Referer': 'https://www.woolworths.com.au/',
  };
  
  // Log the headers being used
  console.log(`DEBUG: Attempting to fetch with headers: ${JSON.stringify(headers)}`);

  for (let i = 0; i < retries; i++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      console.log(`DEBUG: Attempt ${i + 1}/${retries} to fetch URL: ${url}`);
      const response = await fetch(url, { headers: headers, signal: controller.signal });
      clearTimeout(timeoutId);
      
      // Log the response status and headers
      console.log(`DEBUG: Response Status: ${response.status}`);
      console.log(`DEBUG: Response Headers: ${JSON.stringify(Object.fromEntries(response.headers.entries()))}`);

      if (response.ok) {
        return response;
      }
      console.warn(`Attempt ${i + 1}/${retries}: Fetch failed with status ${response.status}`);
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof DOMException && error.name === 'AbortError') {
        console.warn(`Attempt ${i + 1}/${retries}: Fetch timed out after ${timeout}ms.`);
      } else {
        console.warn(`DEBUG: Detailed Error: ${error.stack}`);
        console.warn(`Attempt ${i + 1}/${retries}: Fetch failed with error: ${error.message}`);
      }
    }

    if (i < retries - 1) {
      await new Promise(res => setTimeout(res, delay * (i + 1)));
    }
  }
  throw new Error(`Failed to fetch image from ${url} after ${retries} attempts.`);
}

// Main function to handle requests
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log('Function invoked...');

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SERVICE_ROLE_KEY') ?? ''
    );
    console.log('Supabase admin client initialized.');

    const { imageUrl, productId } = await req.json();
    if (!imageUrl || !productId) {
      throw new Error("Request body must contain 'imageUrl' and 'productId'.");
    }
    
    // --- URL Validation ---
    try {
      new URL(imageUrl);
    } catch (e) {
      throw new Error("Invalid 'imageUrl' format.");
    }
    
    console.log(`Processing product ID: ${productId}`);
    console.log(`DEBUG: Received imageUrl: ${imageUrl}`);

    const baseProductId = productId.split('_')[0];
    console.log(`Using base product ID for storage: ${baseProductId}`);

    console.log('Fetching original image with retry logic...');
    const response = await fetchWithRetry(imageUrl);
    
    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const fileExtension = contentType.split('/')[1] || 'jpg';
    
    console.log(`Image fetched. Content-Type: ${contentType}`);

    const filePath = `public/product-images/${baseProductId}.${fileExtension}`;
    
    const { error: uploadError } = await supabaseAdmin.storage
      .from('groceries')
      .upload(filePath, imageBuffer, {
        contentType: contentType,
        upsert: true,
      });

    if (uploadError) {
      console.error(`DEBUG: Upload Error: ${uploadError.message}`);
      throw uploadError;
    }
    console.log(`Upload successful to path: ${filePath}`);

    const { data: urlData } = supabaseAdmin.storage
      .from('groceries')
      .getPublicUrl(filePath);

    if (!urlData || !urlData.publicUrl) {
      throw new Error("Failed to get public URL for the uploaded image.");
    }

    console.log(`Public URL: ${urlData.publicUrl}`);

    return new Response(JSON.stringify({ optimizedUrl: urlData.publicUrl }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('!!! Function failed:', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});