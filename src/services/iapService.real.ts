import {
  Purchases,
  LOG_LEVEL,
  PurchasesOfferings,
} from '@revenuecat/purchases-capacitor';
import { toast } from 'react-hot-toast';

// 1. Read the key from the environment variable (period removed)
const REVENUECAT_API_KEY = process.env.NEXT_PUBLIC_REVENUECAT_APPLE_API_KEY;

if (!REVENUECAT_API_KEY) {
  throw new Error("RevenueCat API key is not set in environment variables.");
}

// ✅ UPDATE THIS FUNCTION to accept an optional appUserID
export const initializeIAP = async (appUserID: string | null): Promise<void> => {
  await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG });
  // ✅ PASS THE USER ID DIRECTLY INTO THE CONFIGURE METHOD
  await Purchases.configure({ apiKey: REVENUECAT_API_KEY, appUserID: appUserID });
};

export const purchasePremium = async (): Promise<boolean> => {
  try {
    const offerings: PurchasesOfferings = await Purchases.getOfferings();
    
    // RevenueCat groups products into "offerings". 'current' is the one you've set live.
    if (offerings.current && offerings.current.availablePackages.length > 0) {
      const packageToPurchase = offerings.current.availablePackages[0];
      
      const { customerInfo } = await Purchases.purchasePackage({
        aPackage: packageToPurchase,
      });
      
      // We check if the user is now entitled to "premium" access.
      // You must define an Entitlement named "premium" in your RevenueCat dashboard.
      if (typeof customerInfo.entitlements.active['premium'] !== 'undefined') {
        toast.success('Upgrade successful!');
        return true;
      }
    }
    throw new Error('No products available for purchase.');
  } catch (error: any) {
    if (!error.userCancelled) {
      toast.error(error.message || 'An unknown error occurred.');
    }
    return false;
  }
};