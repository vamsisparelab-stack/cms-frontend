"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { VehicleLoading } from "@/components/landing/LoadingIndicator";
import { iconTileClassName } from "@/components/landing/Shared";
import { Bubbles, CarFront, CircleDot, ShieldCheck, Truck, Warehouse, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useViewport } from "@/components/landing/useViewport";

const CarScene = dynamic(() => import("@/components/landing/home/CarScene"), {
  ssr: false,
  loading: () => <VehicleLoading />,
});

const categoryIcons: Record<string, LucideIcon> = {
  Bubbles,
  CarFront,
  CircleDot,
  ShieldCheck,
  Truck,
  Warehouse,
  Wrench,
};

const CAR_ROTATION = -Math.PI / 2;

const CATEGORY_ARC_RADIUS_X = 40;
const CATEGORY_ARC_RADIUS_Y = 30;

export default function HoldingVehicleStage() {
  const vehicle = useLanding()["vehicle-categories"];
  const categories = vehicle.categories.map((category, index) => {
    const intervals = Math.max(vehicle.categories.length - 1, 1);
    const angle = Math.PI * (1 - index / intervals);
    const leftPercent = 50 + CATEGORY_ARC_RADIUS_X * Math.cos(angle);
    const topPercent = 55 - CATEGORY_ARC_RADIUS_Y * Math.sin(angle);

    return {
      ...category,
      Icon: categoryIcons[category.icon],
      position: {
        left: leftPercent.toFixed(2) + "%",
        top: topPercent.toFixed(2) + "%",
      },
    };
  });
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id);
  const sceneRef = useRef<HTMLDivElement>(null);
  const shouldLoad = useViewport(sceneRef, { rootMargin: "160px 0px", once: true });
  const visible = useViewport(sceneRef);

  return (
    <div>
      <div className="relative h-70 w-full sm:h-90 lg:h-105 xl:h-120">
        {/* decorative arcs */}
        <div className="vehicle-stage__arc vehicle-stage__arc--outer pointer-events-none absolute left-1/2 top-[8%] h-[84%] w-[84%] -translate-x-1/2 rounded-t-[50%] border-t border-[#dfcce9]" />
        <div className="vehicle-stage__arc vehicle-stage__arc--inner pointer-events-none absolute left-1/2 top-[22%] h-[66%] w-[62%] -translate-x-1/2 rounded-t-[50%] border-t border-[#eadcf1]" />

        {/* soft glow behind the car */}
        <div className="vehicle-stage__glow pointer-events-none absolute left-1/2 top-1/2 h-[60%] w-[90%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(177,126,200,0.28),rgba(251,250,255,0)_70%)]" />

        {/* platform the car sits on */}
        <div className="vehicle-stage__platform pointer-events-none absolute bottom-[8%] left-1/2 z-1 h-[18%] w-[76%] -translate-x-1/2 rounded-[50%] border border-white/90 bg-[#fbf8ff]/75 shadow-[0_24px_50px_rgba(74,38,91,0.14)]" />

        <div ref={sceneRef} className="absolute inset-x-0 bottom-[6%] z-10 h-[78%]">
          {shouldLoad ? (
            <CarScene targetRotation={CAR_ROTATION} visible={visible} />
          ) : (
            <VehicleLoading pending={false} />
          )}
        </div>

        {/* floating cards: tablet and desktop only */}
        <div className="pointer-events-none absolute inset-0 z-30 hidden md:block">
          {categories.map(({ id, label, Icon, position }) => {
            const isActive = id === activeCategory;

            return (
              <button
                key={id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveCategory(id)}
                style={position}
                className={`
                  vehicle-stage__category pointer-events-auto absolute flex
                  h-16 w-19.5
                  -translate-x-1/2 -translate-y-1/2
                  flex-col items-center justify-center gap-1.5
                  rounded-[18px] border transition-all duration-300
                  xl:h-19 xl:w-23 xl:gap-2 xl:rounded-[22px]
                  ${
                    isActive
                      ? "scale-105 border-[#d4b8e3] bg-[#f0e4f7] text-brand-800 shadow-[0_14px_35px_rgba(74,38,91,0.13)]"
                      : "border-white/90 bg-white/90 text-[#62576b] shadow-[0_12px_30px_rgba(74,38,91,0.08)] hover:translate-y-[-55%] hover:bg-white"
                  }
                `}
              >
                <span className={`${iconTileClassName} size-8`}>
                  <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="text-center text-[9px] font-medium leading-[1.15] xl:text-[10px]">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
