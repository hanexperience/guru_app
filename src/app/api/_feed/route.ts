import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader) {
    return NextResponse.json({ error: 'No authorization header' }, { status: 401 });
  }

  const token = authHeader.split(' ')[1];
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: followedBlogs, error: followError } = await supabase
    .from('user_followed_blogs')
    .select('blog_id')
    .eq('user_id', user.id);

  if (followError) {
    return NextResponse.json({ error: followError.message }, { status: 500 });
  }
  if (!followedBlogs || followedBlogs.length === 0) {
    return NextResponse.json([]);
  }

  const followedBlogIds = followedBlogs.map(item => item.blog_id);

  const { data: posts, error: postsError } = await supabase
    .from('blog_posts')
    .select('*, blogs (name, logo_url)')
    .in('blog_id', followedBlogIds)
    .order('created_at', { ascending: false });

  if (postsError) {
    return NextResponse.json({ error: postsError.message }, { status: 500 });
  }

  return NextResponse.json(posts);
}