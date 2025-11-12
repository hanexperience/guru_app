// /app/user/page.tsx

import { Suspense } from 'react';
import UserProfileClientPage from './UserProfileClientPage'; 
import CustomLoader from '@/app/components/CustomLoader';

export default function UserPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-20"><CustomLoader size={48} speed="fast" /></div>}>
      <UserProfileClientPage /> 
    </Suspense>
  );
}