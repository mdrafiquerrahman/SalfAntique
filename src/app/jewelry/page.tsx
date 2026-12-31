import JewelryCatalog from "@/components/JewelryCatalog";
import { getActiveProducts } from "@/lib/supabase/data";

export const dynamic = "force-dynamic";

export default async function JewelryPage() {
  const products = await getActiveProducts();
  return <JewelryCatalog products={products} />;
}
