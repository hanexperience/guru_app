// You can create this as a new file, e.g., components/LoginButton.tsx
'use client';

import { Browser } from '@capacitor/browser';
import { toast } from 'react-hot-toast';

interface LoginButtonProps {
  store: 'woolworths' | 'coles';
}

const LoginButton = ({ store }: LoginButtonProps) => {
  const loginUrls = {
    woolworths: "https://www.woolworths.com.au/shop/secure/login",
    coles: "https://www.coles.com.au/account" // Or their specific login page
  };

  const handleLogin = async () => {
    toast('Opening login page...');
    await Browser.open({ url: loginUrls[store] });
  };

  return (
    <button
      onClick={handleLogin}
      className="text-sm text-blue-500 underline" // Example styling
    >
    </button>
  );
};

export default LoginButton;