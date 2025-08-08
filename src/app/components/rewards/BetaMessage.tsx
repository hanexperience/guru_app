import { MapPin } from 'lucide-react';

export default function BetaMessage() {
  return (
    <div className="text-center p-8 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
      <div className="flex justify-center mb-4">
        <div className="p-3 bg-emerald-100 dark:bg-emerald-900 rounded-full">
          <MapPin className="w-8 h-8 text-emerald-500" />
        </div>
      </div>
      <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
        We're Not in Your Area... Yet!
      </h3>
      <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto">
        Our rewards program is currently in beta and available in the **Carrum, Aspendale, Bonbeach, and Edithvale** areas. Your points will count for when we expand to your area!
      </p>
    </div>
  );
}