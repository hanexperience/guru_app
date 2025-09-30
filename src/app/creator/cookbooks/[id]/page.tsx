// /app/creator/cookbooks/[id]/page.tsx

import EditPageClient from "./EditPageClient";

// This function satisfies the static export requirement.
// It runs on the server and does NOT have "use client".
export async function generateStaticParams() {
  return [];
}

// This is now a Server Component. Its only job is to get the params
// and pass them to the Client Component that will do the real work.
export default function EditCookbookPage({ params }: { params: { id: string } }) {
  return <EditPageClient cookbookId={params.id} />;
}