import { toast } from 'react-hot-toast';

// This MUST match the Product ID you created in App Store Connect
const PRODUCT_ID = 'com.covered.app.premium.monthly';

export const initializeIAP = () => {
  // ✅ FIX: Check if the plugin exists before trying to use it.
  if (!window.CdvPurchase?.store) {
    console.log("IAP plugin not available. Skipping initialization (likely in a browser).");
    return;
  }
  
  // ✅ FIX: Access the store object only after confirming it exists.
  const store = window.CdvPurchase.store;

  store.verbosity = store.DEBUG;
  store.register({
    type: store.APPLICATION,
    id: PRODUCT_ID,
  });

  store.when()
    .product(PRODUCT_ID)
    .approved((product) => {
      console.log('Product approved:', product);
    });
  
  store.error((error) => {
    console.error('IAP Store Error:', error);
    toast.error(error.message || 'An in-app purchase error occurred.');
  });

  store.refresh();
};

export const purchasePremium = async (): Promise<string | null> => {
  // ✅ FIX: Add the same check here.
  if (!window.CdvPurchase?.store) {
    toast.error("In-app purchases are only available on the mobile app.");
    return null;
  }

  // ✅ FIX: Access the store object safely.
  const store = window.CdvPurchase.store;
  
  try {
    const approvalPromise = new Promise<string | null>((resolve, reject) => {
      store.when()
        .product(PRODUCT_ID)
        .approved((product) => {
          const transaction = product.transaction;
          if (transaction && transaction.appStoreReceipt) {
            resolve(transaction.appStoreReceipt);
          } else {
            reject(new Error("Purchase approved but no receipt found."));
          }
          product.finish();
        })
        .cancelled(() => {
          reject(new Error("Purchase was cancelled by the user."));
        });
    });

    store.order(PRODUCT_ID);
    return await approvalPromise;

  } catch (error: any) {
    console.error("IAP Purchase Error:", error.message);
    // Don't show a toast here, as the error listener in initializeIAP will handle it.
    return null;
  }
};