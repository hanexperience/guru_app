import { toast } from 'react-hot-toast';

// This is a fake initialization function for desktop.
export const initializeIAP = async (appUserID: string | null): Promise<void> => {
  console.log(`%c[MOCK IAP] Initialized for user: ${appUserID || 'anonymous'}`, 'color: orange');
  // In a mock, we just resolve immediately.
  return Promise.resolve();
};

// This is a fake purchase function for desktop.
export const purchasePremium = async (): Promise<boolean> => {
  console.log('%c[MOCK IAP] purchasePremium called.', 'color: orange');
  
  // Use a simple browser confirm dialog to simulate the purchase.
  const didConfirm = window.confirm(
    "--- MOCK PURCHASE ---\n\n" +
    "You are in desktop development mode.\n\n" +
    "Click 'OK' to simulate a successful purchase.\n" +
    "Click 'Cancel' to simulate a failed/cancelled purchase."
  );

  if (didConfirm) {
    console.log('%c[MOCK IAP] Simulating SUCCESSFUL purchase.', 'color: green');
    toast.success('Upgrade successful! (Mock)');
    return true; // Simulate success
  } else {
    console.log('%c[MOCK IAP] Simulating CANCELLED purchase.', 'color: red');
    // The toast is handled by the calling function's catch block.
    return false; // Simulate failure/cancellation
  }
};