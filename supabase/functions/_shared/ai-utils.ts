// /supabase/functions/_shared/ai-utils.ts

/**
 * A centralized and robust function for calling the Mistral AI API,
 * compatible with the Deno runtime for Supabase Edge Functions.
 */
export async function callMistralAI(prompt: string, expectJson: boolean = true): Promise<string> {
  console.log("--- Executing shared callMistralAI ---");
  try {
    const MISTRAL_API_KEY = Deno.env.get('MISTRAL_API_KEY');
    if (!MISTRAL_API_KEY) {
      throw new Error("MISTRAL_API_KEY is not set in environment variables.");
    }
    console.log("Step A: MISTRAL_API_KEY is present.");

    const requestBody = {
      model: 'mistral-large-latest',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4096,
      ...(expectJson && { response_format: { type: "json_object" } })
    };
    
    console.log("Step B: Sending request to Mistral API...");
    const response = await fetch(`https://api.mistral.ai/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MISTRAL_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });
    console.log(`Step C: Received response with status: ${response.status}`);

    if (!response.ok) {
      const errorBody = await response.text();
      console.error("Mistral API Error Response:", errorBody);
      throw new Error(`Mistral API request failed with status ${response.status}: ${errorBody}`);
    }

    console.log("Step D: Parsing JSON response from Mistral...");
    const result = await response.json();
    console.log("Step E: JSON response parsed successfully.");

    if (result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content) {
      console.log("--- callMistralAI finished successfully ---");
      return result.choices[0].message.content;
    } else {
      throw new Error("Mistral API response did not contain the expected content.");
    }
  } catch (err) {
    console.error("--- CRITICAL ERROR in shared callMistralAI ---");
    console.error("Full error object:", err);
    throw err; // Re-throw the error to be caught by the calling function
  }
}

