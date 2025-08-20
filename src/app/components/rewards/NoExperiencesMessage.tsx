import { Gift } from 'lucide-react';

export default function NoExperiencesMessage() {
  return (
    <div className="text-center p-8 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      <div className="flex justify-center mb-4">
        <div className="p-3 bg-emerald-100 dark:bg-emerald-900 rounded-full">
          <Gift className="w-8 h-8 text-emerald-500" />
        </div>
      </div>
      <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
        Watch This Space! ✨
      </h3>
      <p className="text-gray-600 dark:text-gray-300 max-w-lg mx-auto">
        We've just launched and are actively adding new rewards. Check out our 'Local Businesses' tab to see who's in our network.
      </p>
      <p className="text-gray-500 dark:text-gray-400 max-w-lg mx-auto mt-4 text-sm">
        Have a business you'd love to see here? Feel free to{' '}
        <a href="mailto:support@yourcompany.com" className="text-emerald-500 hover:underline">
          get in touch
        </a>!
      </p>
    </div>
  );
}