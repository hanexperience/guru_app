import {
  Purchases,
  LOG_LEVEL,
  PurchasesOfferings,
} from '@revenuecat/purchases-capacitor';
import { toast } from 'react-hot-toast';

// Read the key from the environment variable.
const REVENUECAT_API_KEY = process.env.NEXT_PUBLIC_REVENUECAT_APPLE_API_KEY;

// Safety check to ensure the key was found.
if (!REVENUECAT_API_KEY) {
  throw new Error("RevenueCat API key is not set in environment variables.");
}

// This function initializes the real RevenueCat SDK.
export const initializeIAP = async (appUserID: string | null): Promise<void> => {
  await Purchases.setLogLevel({ level: LOG_LEVEL.DEBUG });
  await Purchases.configure({ apiKey: REVENUECAT_API_KEY, appUserID: appUserID });
};

// This function handles a real purchase.
export const purchasePremium = async (): Promise<boolean> => {
  try {
    const offerings: PurchasesOfferings = await Purchases.getOfferings();
    
    if (offerings.current && offerings.current.availablePackages.length > 0) {
      const packageToPurchase = offerings.current.availablePackages[0];
      
      const { customerInfo } = await Purchases.purchasePackage({
        aPackage: packageToPurchase,
      });
      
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

export const restorePurchases = async (): Promise<boolean> => {
  try {
    const { customerInfo } = await Purchases.restorePurchases();
    
    // Check if the user has the 'premium' entitlement
    if (typeof customerInfo.entitlements.active['premium'] !== 'undefined') {
      toast.success('Your purchase has been restored!');
      return true;
    } else {
      toast.error('No previous purchases found.');
      return false;
    }
  } catch (error: any) {
    if (!error.userCancelled) {
      toast.error(error.message || 'An unknown error occurred.');
    }
    return false;
  }
};