import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

interface UserDataForPrompt {
  user_prefs_string: string;
  pantry_list: { name: string }[];
}

export async function getUserDataForPrompt(userId: string): Promise<UserDataForPrompt> {
  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SERVICE_ROLE_KEY') ?? ''
  );

  let userPrefsString = "User has not set preferences.";
  let pantryList = [];

  try {
    // Fetch user preferences
    const { data: userPrefs, error: prefsError } = await supabaseAdmin
      .from('user_profiles') // Assuming a user_profiles table
      .select('dietary_prefs, allergies, goals')
      .eq('user_id', userId)
      .single();

    if (userPrefs) {
      userPrefsString = `Dietary Preferences: ${userPrefs.dietary_prefs || 'None'}. Allergies: ${userPrefs.allergies || 'None'}. Goals: ${JSON.stringify(userPrefs.goals || {})}`;
    }

    // Fetch pantry items
    const { data: pantryItems, error: pantryError } = await supabaseAdmin
      .from('predicted_groceries') // Or wherever you store pantry items
      .select('item_name')
      .eq('user_id', userId);

    if (pantryItems) {
      pantryList = pantryItems.map(item => ({ name: item.item_name }));
    }

  } catch (e: any) {
    console.error(`[ERROR] getUserDataForPrompt failed: ${e.message}`);
  }

  return { user_prefs_string: userPrefsString, pantry_list: pantryList };
}