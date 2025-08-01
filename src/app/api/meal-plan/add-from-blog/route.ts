import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  // ✅ FIX: Expect 'date' instead of 'dayIndex'
  const { postId, date, mealType } = await request.json();
  
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const token = authHeader.split(' ')[1];
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: post, error: postError } = await supabase
    .from('blog_posts')
    .select('*')
    .eq('id', postId)
    .single();

  if (postError || !post) {
    return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
  }

  const newMealData = {
    name: post.title,
    image: post.image_url,
    ingredients: post.ingredients || [],
    instructions: post.instructions || "",
    calories: post.calories || 0,
    protein: post.protein || 0,
    carbs: post.carbs || 0,
    fats: post.fats || 0,
    source_url: post.post_url,
  };

  // ✅ FIX: Calculate the start of the week for the 'plan_week' column
  const targetDate = new Date(date);
  const day = targetDate.getDay(); // 0 for Sunday, 1 for Monday, etc.
  const diff = targetDate.getDate() - day + (day === 0 ? -6 : 1); // Adjust when day is Sunday
  const weekStart = new Date(targetDate.setDate(diff));
  const planWeekString = weekStart.toISOString().split('T')[0];

  const { data: newPlanItem, error: insertError } = await supabase
    .from('meal_plan_items')
    .insert({
      user_id: user.id,
      date: date,               // Use the 'date' column
      plan_week: planWeekString,// Add the calculated 'plan_week'
      meal_type: mealType,
      meal_data: newMealData
    })
    .select()
    .single();
  
  if (insertError) {
    console.error("Error inserting meal into plan:", insertError);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, newPlanItem });
}