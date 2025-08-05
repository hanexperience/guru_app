import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.43.0';

export async function getProductPrices(productIds: string[]) {
    if (!productIds || productIds.length === 0) {
        return {};
    }

    try {
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_ANON_KEY') ?? ''
        );

        const { data: priceData, error } = await supabase
            .from("grocery_products")
            .select("product_id, price, store")
            .in("product_id", productIds);

        if (error) {
            console.error("Error fetching product prices:", error);
            return {};
        }

        const prices = {};
        for (const row of priceData) {
            const pid = row["product_id"];
            if (!prices[pid]) {
                prices[pid] = [];
            }
            prices[pid].push({ "price": row["price"], "store": row["store"] });
        }
        return prices;
    } catch (e: any) {
        console.error("Error fetching product prices:", e.message);
        return {};
    }
}