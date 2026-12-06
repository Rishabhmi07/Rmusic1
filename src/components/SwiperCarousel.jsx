"use client";

import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, FreeMode } from "swiper/modules";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/free-mode";

export default function SwiperCarousel({ title, subtitle, children }) {
  const [prevEl, setPrevEl] = useState(null);
  const [nextEl, setNextEl] = useState(null);

  const items = Array.isArray(children) ? children : [children];
  if (!items || items.length === 0) return null;

  return (
    <section className="pt-6 border-t border-zinc-800/80">
      <div className="flex items-end justify-between mb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-zinc-100 tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>
          )}
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          <button
            ref={setPrevEl}
            type="button"
            aria-label="Scroll left"
            className="w-8 h-8 rounded-md bg-[#121214] hover:bg-[#18181b] text-zinc-400 hover:text-zinc-100 border border-zinc-800 flex items-center justify-center transition-colors"
          >
            <FaChevronLeft className="text-[11px]" />
          </button>
          <button
            ref={setNextEl}
            type="button"
            aria-label="Scroll right"
            className="w-8 h-8 rounded-md bg-[#121214] hover:bg-[#18181b] text-zinc-400 hover:text-zinc-100 border border-zinc-800 flex items-center justify-center transition-colors"
          >
            <FaChevronRight className="text-[11px]" />
          </button>
        </div>
      </div>

      <Swiper
        modules={[Navigation, FreeMode]}
        freeMode
        spaceBetween={12}
        slidesPerView={2.2}
        navigation={{
          prevEl,
          nextEl,
        }}
        breakpoints={{
          640: { slidesPerView: 3.3, spaceBetween: 14 },
          768: { slidesPerView: 4.3, spaceBetween: 14 },
          1024: { slidesPerView: 5.2, spaceBetween: 16 },
        }}
      >
        {items.map((child, idx) => (
          <SwiperSlide key={idx}>{child}</SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
