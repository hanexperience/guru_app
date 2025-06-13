import os
from flask import Flask, jsonify, request
from flask_cors import CORS # Import CORS to handle cross-origin requests from your Next.js frontend
from supabase import create_client, Client
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = Flask(__name__)
CORS(app) # Enable CORS for all routes, or configure it more specifically

# --- Supabase Initialization ---
# Ensure these environment variables are set in your .env file
# SUPABASE_URL="YOUR_SUPABASE_URL"
# SUPABASE_KEY="YOUR_SUPABASE_ANON_KEY"
supabase_url: str = os.environ.get("SUPABASE_URL")
supabase_key: str = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(supabase_url, supabase_key)

# --- Type Definitions (matching TypeScript CatalogEntry) ---
# These are for clarity within Python, not for strict type enforcement like TypeScript
class CatalogEntry:
    def __init__(self, fuse_id: str, store: str, id: int, name: str, unit_size: float, price: float, brand: str = None):
        self.fuse_id = fuse_id
        self.store = store
        self.id = id
        self.name = name
        self.unit_size = unit_size
        self.price = price
        self.brand = brand

    def to_dict(self):
        # Convert to dictionary for JSON serialization
        return {
            "fuseId": self.fuse_id,
            "store": self.store,
            "id": self.id,
            "name": self.name,
            "unitSize": self.unit_size,
            "price": self.price,
            "brand": self.brand
        }

# Helper function to extract unit size from item name (Python version)
def parse_unit_size(item_name: str) -> float:
    if not item_name:
        return 1.0

    # Match for liters (e.g., "2L", "1.5 l")
    liter_match = re.search(r'(\d+(\.\d+)?)\s*[l]', item_name, re.IGNORECASE)
    if liter_match:
        return float(liter_match.group(1))

    # Match for kilograms (e.g., "1kg", "0.5 kg")
    kg_match = re.search(r'(\d+(\.\d+)?)\s*kg', item_name, re.IGNORECASE)
    if kg_match:
        return float(kg_match.group(1)) * 1000  # Convert kg to grams

    # Match for grams (e.g., "500g", "100 g")
    gram_match = re.search(r'(\d+(\.\d+)?)\s*g', item_name, re.IGNORECASE)
    if gram_match:
        return float(gram_match.group(1))

    # Match for packs/units (e.g., "6 pack", "2 ea")
    unit_match = re.search(r'(\d+)\s*(pack|ea)', item_name, re.IGNORECASE)
    if unit_match:
        return float(unit_match.group(1))

    return 1.0 # Default to 1 unit if no specific size is found


# --- NEW API ENDPOINT ---
@app.route('/api/product_catalog', methods=['GET'])
def get_product_catalog():
    try:
        # Fetch all relevant grocery products from your Supabase table
        # Ensure 'prices' column is JSONB and contains 'woolworths' and 'coles' arrays
        response = supabase.table('grocery_products').select('id, item_name, prices, woolworths_product_id, coles_product_id, category, image_url').execute()
        grocery_products = response.data

        if not grocery_products:
            print("No grocery products found in Supabase.")
            return jsonify([]) # Return empty array if no data
        
        catalog_entries = []

        for product in grocery_products:
            item_name = product.get('item_name', '')
            unit_size = parse_unit_size(item_name)

            # Create Woolworths entry
            if product.get('woolworths_product_id'):
                woolworths_prices = product.get('prices', {}).get('woolworths', [])
                # Use the first price from woolworths_prices if available, otherwise fallback to general 'price'
                woolworths_price = woolworths_prices[0]['price'] if woolworths_prices else product.get('price', 0.0)
                
                catalog_entries.append(CatalogEntry(
                    fuse_id=f"woolworths_{product['woolworths_product_id']}",
                    store="woolworths",
                    id=product['id'],
                    name=item_name,
                    unit_size=unit_size,
                    price=woolworths_price,
                    brand=product.get('brand', '') # Assuming 'brand' column exists
                ).to_dict())

            # Create Coles entry
            if product.get('coles_product_id'):
                coles_prices = product.get('prices', {}).get('coles', [])
                # Use the first price from coles_prices if available, otherwise fallback to general 'price'
                coles_price = coles_prices[0]['price'] if coles_prices else product.get('price', 0.0)

                catalog_entries.append(CatalogEntry(
                    fuse_id=f"coles_{product['coles_product_id']}",
                    store="coles",
                    id=product['id'],
                    name=item_name,
                    unit_size=unit_size,
                    price=coles_price,
                    brand=product.get('brand', '') # Assuming 'brand' column exists
                ).to_dict())
        
        return jsonify(catalog_entries), 200

    except Exception as e:
        print(f"Error in get_product_catalog: {e}")
        return jsonify({"error": "Internal server error"}), 500

# Make sure your app runs if this is the main file
if __name__ == '__main__':
    # You might already have a run command, ensure it includes debug=True for development
    app.run(debug=True, host='127.0.0.1', port=5000)
