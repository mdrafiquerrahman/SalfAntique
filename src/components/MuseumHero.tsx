"use client";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { products } from "../data/products";
import type { BannerRecord } from "@/lib/types";

interface SlideItem {
  title: string;
  subtitle: string;
  image: string;
  ctaText: string;
  ctaHref: string;
}

export default function MuseumHero({ banners }: { banners?: BannerRecord[] }) {
  const [page, setPage] = useState([0, 0]);
  const [currentIndex, direction] = page;

  const slides: SlideItem[] =
    banners && banners.length > 0
      ? banners.map((b) => ({
          title: b.title,
          subtitle: b.subtitle,
          image: b.image,
          ctaText: b.ctaText || "SHOP OUR COLLECTIONS",
          ctaHref: b.ctaHref || "/collections",
        }))
      : products.slice(0, 5).map((p) => ({
          title: "Our Signature Collections",
          subtitle: "The beauty of nature meets the brilliance of design.",
          image:
            p.image ||
            "https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=2000&auto=format&fit=crop",
          ctaText: "SHOP OUR COLLECTIONS",
          ctaHref: "/collections",
        }));

  const paginate = (newDirection: number) => {
    setPage((prev) => [prev[0] + newDirection, newDirection]);
  };

  const imageIndex = ((currentIndex % slides.length) + slides.length) % slides.length;
  const activeSlide = slides[imageIndex];

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      paginate(1);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const variants = {
    enter: (direction: number) => {
      return {
        x: direction > 0 ? 1000 : -1000,
        opacity: 0
      };
    },
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1
    },
    exit: (direction: number) => {
      return {
        zIndex: 0,
        x: direction < 0 ? 1000 : -1000,
        opacity: 0
      };
    }
  };

  const swipeConfidenceThreshold = 10000;
  const swipePower = (offset: number, velocity: number) => {
    return Math.abs(offset) * velocity;
  };

  return (
    <section className="relative h-[450px] lg:h-[550px] w-full overflow-hidden bg-offblack">
      <AnimatePresence initial={false} custom={direction} mode="popLayout">
        <motion.div
          key={page[0]}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            x: { type: "spring", stiffness: 300, damping: 30 },
            opacity: { duration: 0.2 }
          }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={1}
          onDragEnd={(e, { offset, velocity }) => {
            const swipe = swipePower(offset.x, velocity.x);

            if (swipe < -swipeConfidenceThreshold) {
              paginate(1);
            } else if (swipe > swipeConfidenceThreshold) {
              paginate(-1);
            }
          }}
          className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
        >
          <Image
            src={activeSlide.image}
            alt={activeSlide.title}
            fill
            sizes="100vw"
            className="object-cover opacity-60 pointer-events-none"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-offblack via-transparent to-black/40 pointer-events-none" />
        </motion.div>
      </AnimatePresence>

      <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center justify-center lg:justify-end px-4 lg:px-8 pointer-events-none">
        <div className="max-w-md text-center lg:text-left lg:ml-auto pointer-events-auto">
          <motion.div
            key={activeSlide.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <h2 className="font-serif text-3xl lg:text-5xl text-parchment leading-tight">
              {activeSlide.title}
            </h2>
            <p className="mt-4 text-xs lg:text-base text-parchment/90 tracking-wide">
              {activeSlide.subtitle}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link
                href={activeSlide.ctaHref}
                prefetch={false}
                className="group relative overflow-hidden bg-white/10 backdrop-blur-md border border-white/20 px-8 py-4 rounded-xl transition-all duration-500 hover:bg-white hover:border-white"
              >
                <span className="relative z-10 text-[11px] lg:text-[13px] font-bold tracking-[0.2em] text-white uppercase group-hover:text-[#5d735d] transition-colors duration-500">
                  {activeSlide.ctaText}
                </span>
                <div className="absolute inset-0 bg-white translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
