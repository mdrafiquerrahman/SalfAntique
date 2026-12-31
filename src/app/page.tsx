import MuseumHero from "../components/MuseumHero";
import QuickCategories from "../components/QuickCategories";
import NewArrivals from "../components/NewArrivals";
import Assurance from "../components/Assurance";
import ShopByCategory from "../components/ShopByCategory";
import FAQ from "../components/FAQ";
import {
  getActiveBanners,
  getActiveCategories,
  getActiveProducts,
} from "@/lib/supabase/data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [products, categories, heroBanners] = await Promise.all([
    getActiveProducts(),
    getActiveCategories(),
    getActiveBanners("hero"),
  ]);

  const quickBarCategories = categories.filter((c) => c.showInQuickBar);
  const shopByCategories = categories.filter((c) => c.showInShopBy);

  return (
    <div className="min-h-screen bg-neutral-bg">
      <QuickCategories categories={quickBarCategories} />
      <MuseumHero banners={heroBanners} />
      <ShopByCategory categories={shopByCategories} />
      <NewArrivals products={products} />
      <FAQ />
      <Assurance />
    </div>
  );
}
