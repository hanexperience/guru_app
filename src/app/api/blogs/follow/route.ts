import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request: Request) {
  const { userId, blogId, isFollowing } = await request.json();

  // Create a service role client to perform the action
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  if (isFollowing) {
    const { error } = await supabase
      .from('user_followed_blogs')
      .delete()
      .match({ user_id: userId, blog_id: blogId });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  } else {
    const { error } = await supabase
      .from('user_followed_blogs')
      .insert({ user_id: userId, blog_id: blogId });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}