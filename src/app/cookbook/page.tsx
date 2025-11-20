// app/cookbook/page.tsx
import { redirect } from 'next/navigation';

export default function CookbookRootPage() {
  // Automatically redirect anyone visiting /cookbook to /cookbook/personal
  redirect('/cookbook/personal');
}