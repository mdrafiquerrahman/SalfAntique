import GalleryGrid from "@/components/GalleryGrid";
import Link from "next/link";
import Image from "next/image";
import { getActiveCategories, getActiveProducts } from "@/lib/supabase/data";

export const dynamic = "force-dynamic";

const defaultCollectionTypes = [
  { key: "antique", label: "Antique", image: "/necklace-amber-disc.jpg" },
  { key: "pendant", label: "Pendants", image: "/necklace-mandala.jpg" },
  { key: "choker", label: "Chokers", image: "/necklace-stippled.jpg" },
  { key: "long-necklace", label: "Long Necklaces", image: "/necklace-coral.jpg" },
  { key: "short-necklace", label: "Short Necklaces", image: "/necklace-coral-turquoise.jpg" },
];

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [resolvedParams, products, dbCategories] = await Promise.all([
    searchParams,
    getActiveProducts(),
    getActiveCategories(),
  ]);
  const category = resolvedParams.category;

  const collectionTypes =
    dbCategories.length > 0
      ? dbCategories.map((c) => ({
          key: c.slug,
          label: c.name,
          image: c.image || "/necklace-coral.jpg",
        }))
      : defaultCollectionTypes;

  const activeCategoryLabel =
    collectionTypes.find((c) => c.key === category)?.label ||
    (category ? category.charAt(0).toUpperCase() + category.slice(1) : null);

  return (
    <main className="min-h-screen bg-[#fdfdfc] py-20">
      <div className="mx-auto max-w-7xl px-4 lg:px-8">
        <div className="mb-12">
          <h1 className="font-serif text-3xl lg:text-4xl text-gray-900 tracking-wide uppercase italic">
            {activeCategoryLabel ? `${activeCategoryLabel} Collection` : "Our Collections"}
          </h1>
          <div className="mt-4 h-px w-20 bg-brilliant-green opacity-30"></div>
          <p className="mt-6 text-gray-600 font-serif italic max-w-2xl">
            {activeCategoryLabel
              ? `Exploring our curated selection of rare ${activeCategoryLabel} treasures, each with its own story and timeless elegance.`
              : "Explore our curated selection of rare antique treasures, each with its own story and timeless elegance."}
          </p>
        </div>

        {/* Collection Types Navigation (horizontal scroll on long lists) */}
        <div className="flex gap-4 overflow-x-auto pb-4 mb-12 custom-scrollbar">
          <Link
            href="/collections"
            className={`relative shrink-0 w-44 md:w-52 overflow-hidden rounded-xl aspect-[3/2] shadow-sm hover:shadow-md transition-all bg-[#0f2d1f] flex items-center justify-center ${
              !category ? "ring-2 ring-offset-2 ring-[#5d735d]" : ""
            }`}
          >
            <span className="font-serif text-white text-lg tracking-widest uppercase drop-shadow-md">
              All
            </span>
          </Link>
          {collectionTypes.map((item) => (
            <Link
              key={item.key}
              href={`/collections?category=${encodeURIComponent(item.key)}`}
              className={`relative group shrink-0 w-44 md:w-52 overflow-hidden rounded-xl aspect-[3/2] shadow-sm hover:shadow-md transition-all ${
                category === item.key ? "ring-2 ring-offset-2 ring-[#5d735d]" : ""
              }`}
            >
              <Image
                src={item.image}
                alt={item.label}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
                sizes="(max-width: 768px) 176px, 208px"
              />
              <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors" />
              <div className="absolute inset-0 flex items-center justify-center px-3 text-center">
                <span className="font-serif text-white text-base md:text-lg tracking-widest uppercase drop-shadow-md z-10 line-clamp-2">
                  {item.label}
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8">
          <GalleryGrid category={category} products={products} key={category || "all"} />
        </div>
      </div>
    </main>
  );
}
