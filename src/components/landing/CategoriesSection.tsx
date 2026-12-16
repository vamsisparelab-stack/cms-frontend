"use client";

import { useLanding } from "@/components/landing/LandingProvider";
import {
  Armchair,
  ArrowUpRight,
  BatteryCharging,
  Car,
  CircleDot,
  Cog,
  Disc3,
  Droplets,
  Funnel,
  Lightbulb,
  SlidersHorizontal,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { iconTileClassName, SectionHeading } from "./Shared";

const categoriesIcons: Record<string, LucideIcon> = {
  Armchair,
  BatteryCharging,
  Car,
  CircleDot,
  Cog,
  Disc3,
  Droplets,
  Funnel,
  Lightbulb,
  SlidersHorizontal,
};

export default function CategoriesSection() {
  const catalog = useLanding().categories;
  const categories = catalog.categories.map(({ icon, ...item }) => ({
    ...item,
    icon: categoriesIcons[icon],
  }));
  return (
    <section data-section="categories"
      className="categories-section page-container relative z-[1]"
      data-cinematic-section
    >
      <SectionHeading
        eyebrow={catalog.eyebrow}
        title={catalog.title}
        description={catalog.description}
      />
      <div className="category-grid grid grid-cols-5 gap-[10px] max-[760px]:grid-cols-3 max-[520px]:grid-cols-2 max-[520px]:gap-2">
        {categories.map(({ title, count, href, icon: Icon }) => (
          <a key={title} className="category-card group" href={href ?? "#featured"}>
            <span className={`${iconTileClassName} size-8`}>
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <strong>{title}</strong>
            <small>{count}</small>
            <ArrowUpRight
              className="category-arrow motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
              size={14}
              aria-hidden="true"
            />
          </a>
        ))}
      </div>
    </section>
  );
}
