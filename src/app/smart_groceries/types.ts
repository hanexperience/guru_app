
import type { GroceryItem, SelectedItem } from './page'; // Ensure paths are correct
import type { Vendor as ShopVendorType } from './ShopProductsSection'; // Or a shared Vendor type definition

export type Vendor = ShopVendorType | 'all'; // Example: 'woolworths' | 'coles' | 'all'

export interface SideCartProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItems: Record<number, SelectedItem>;
  groceryItems: GroceryItem[];
  onQuantityChange: (id: number, delta: number, price: number) => void;
  onClearAll: () => void;
  vendorFilter: Vendor;
  setVendorFilter: (v: Vendor) => void;
  sendToStore: ( // <<<< THIS MUST BE CORRECTLY TYPED AS A FUNCTION
    store: Exclude<Vendor, "all">, // e.g., 'woolworths' | 'coles'
    items: { vendor_product_code: string; quantity: number }[]
  ) => void;
  sendToBoth?: (items: { vendor_product_code: string; quantity: number }[]) => void;
}