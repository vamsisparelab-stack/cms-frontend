"use client";

import { useLanding, type Landing } from "@/components/landing/LandingProvider";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Eyebrow } from "./Shared";
import { publicAssetPath } from "./publicAssetPath";
import { useViewport } from "./useViewport";


function getProductStep(grid: HTMLDivElement) {
  const firstCard = grid.firstElementChild;
  if (!(firstCard instanceof HTMLElement)) return 0;

  const gap = Number.parseFloat(getComputedStyle(grid).columnGap) || 0;
  return firstCard.offsetWidth + gap;
}

function getScrollBehavior(): ScrollBehavior {
  return matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "instant"
    : "smooth";
}

const carouselArrowClassName =
  "pointer-events-auto absolute top-1/2 grid size-[38px] -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-[#e1d8e7] bg-white text-(--green-dark) shadow-[0_3px_10px_rgb(40_22_48_/_16%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--green)";

type ProductCardProps = {
  product: Landing["products"]["products"][number];
  quantity: number;
  added: boolean;
  onQuantityChange: (change: number) => void;
  onToggleOrder: () => void;
};

function ProductCard({
  product,
  quantity,
  added,
  onQuantityChange,
  onToggleOrder,
}: ProductCardProps) {
  const inventory = useLanding().products;
  return (
    <article className="product-card phone:flex-[0_0_88%] phone:snap-start">
      <div className="product-card__image">
        <span className="stock-tag">
          <span className="stock-dot" /> {inventory.stockLabel}
        </span>
        <picture className="block h-full">
          {!product.image?.startsWith("data:image/webp;base64,") && product.webpImage && (
            <source srcSet={publicAssetPath(product.webpImage)} type="image/webp" />
          )}
          <img
            src={product.image ? publicAssetPath(product.image) : undefined}
            alt={product.title}
            loading="lazy"
            decoding="async"
          />
        </picture>
      </div>
      <div className="flex flex-1 flex-col gap-[13px] px-3.5 pt-4 pb-3.5 phone:gap-[9px] phone:px-3 phone:pt-3 phone:pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="product-card__title-wrap">
            <h3>{product.partName}</h3>
            <div className="mt-[9px] flex flex-wrap gap-[5px] phone:mt-1.5 phone:gap-1">
              <span className="brand-badge">{product.brand}</span>
              <span className="type-badge">{product.type}</span>
              <span className="warranty-badge">{product.warranty}</span>
            </div>
          </div>
          <div className="product-card__price">
            <strong>{product.price}</strong>
            <small>{product.price} {inventory.eachLabel}</small>
          </div>
        </div>

        <div className="product-card__specs">
          <div>
            <small>{inventory.partNumberLabel}</small>
            <strong>{product.part}</strong>
          </div>
          <div>
            <small>{inventory.fitLabel}</small>
            <strong>{product.compatibleVehicles}</strong>
          </div>
          <div>
            <small>{inventory.leadTimeLabel}</small>
            <strong>{inventory.leadTime}</strong>
          </div>
        </div>

        <div className="product-card__quantity flex items-center justify-between">
          <strong>{inventory.quantityLabel}</strong>
          <div className="quantity-control">
            <button
              type="button"
              aria-label={inventory.decreaseQuantity.replace("{part}", () => product.partName)}
              disabled={quantity === 1}
              onClick={() => onQuantityChange(-1)}
            >
              −
            </button>
            <output aria-label={inventory.quantityOutput.replace("{part}", () => product.partName)}>
              {quantity}
            </output>
            <button
              type="button"
              aria-label={inventory.increaseQuantity.replace("{part}", () => product.partName)}
              onClick={() => onQuantityChange(1)}
            >
              +
            </button>
          </div>
        </div>

        <div className="cheaper-option">
          <div>
            <strong>{inventory.savingsLabel} {product.savings}</strong>
            <span>
              {product.cheaperName} · {product.cheaperPrice}
            </span>
          </div>
        </div>

        <button
          type="button"
          className="product-card__action"
          aria-pressed={added}
          onClick={onToggleOrder}
        >
          {added ? (
            <>
              <Check size={17} strokeWidth={3} />
              <strong>{inventory.addedLabel}</strong>
              <span>{inventory.removeLabel}</span>
            </>
          ) : (
            <>
              <strong>{inventory.addLabel}</strong>
              <span>· {product.price}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}

export default function ProductsSection() {
  const { products: inventory, layout } = useLanding();
  const products = inventory.products;
  const productGridRef = useRef<HTMLDivElement>(null);
  const lastInteractionAt = useRef(-Infinity);
  const carouselVisible = useViewport(productGridRef);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [addedProducts, setAddedProducts] = useState<Record<string, boolean>>(
    {},
  );
  const [activeProductIndex, setActiveProductIndex] = useState(0);

  useEffect(() => {
    const grid = productGridRef.current;
    const slider = grid?.parentElement;
    if (!grid || !slider || !carouselVisible) return;

    const autoplay = window.matchMedia(
      "(max-width: 520px) and (prefers-reduced-motion: no-preference)",
    );
    let interval: number | undefined;

    const advanceCarousel = () => {
      if (
        document.hidden ||
        slider.matches(":hover") ||
        slider.contains(document.activeElement) ||
        performance.now() - lastInteractionAt.current < 6000
      ) {
        return;
      }

      const step = getProductStep(grid);
      if (!step) return;
      const maxScroll = grid.scrollWidth - grid.clientWidth;
      const remainingScroll = maxScroll - grid.scrollLeft;
      if (remainingScroll <= 1) {
        grid.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        grid.scrollBy({
          left: Math.min(step, remainingScroll),
          behavior: "smooth",
        });
      }
    };

    function syncAutoplay() {
      const canAutoplay = autoplay.matches && !document.hidden;
      if (canAutoplay && interval === undefined) {
        interval = window.setInterval(advanceCarousel, 4000);
      } else if (!canAutoplay && interval !== undefined) {
        window.clearInterval(interval);
        interval = undefined;
      }
    }

    autoplay.addEventListener("change", syncAutoplay);
    document.addEventListener("visibilitychange", syncAutoplay);
    syncAutoplay();

    return () => {
      autoplay.removeEventListener("change", syncAutoplay);
      document.removeEventListener("visibilitychange", syncAutoplay);
      window.clearInterval(interval);
    };
  }, [carouselVisible]);

  function scrollProducts(direction: -1 | 1) {
    const grid = productGridRef.current;
    if (!grid) return;

    grid.scrollBy({
      left: direction * getProductStep(grid),
      behavior: getScrollBehavior(),
    });
  }

  function updateActiveProduct() {
    const grid = productGridRef.current;
    if (!grid) return;

    const step = getProductStep(grid);
    if (step) {
      const index = Math.round(grid.scrollLeft / step);
      setActiveProductIndex(Math.max(0, Math.min(products.length - 1, index)));
    }
  }

  function goToProduct(index: number) {
    const grid = productGridRef.current;
    if (!grid) return;

    grid.scrollTo({
      left: index * getProductStep(grid),
      behavior: getScrollBehavior(),
    });
  }

  function changeQuantity(part: string, change: number) {
    setQuantities((current) => ({
      ...current,
      [part]: Math.max(1, (current[part] ?? 1) + change),
    }));
  }

  function toggleOrder(part: string) {
    setAddedProducts((current) => ({ ...current, [part]: !current[part] }));
  }

  return (
    <section data-section="products"
      className="products-section page-container relative z-[1]"
      data-cinematic-section
      id="featured"
    >
      <div className="products-heading">
        <div>
          <Eyebrow className="mb-2">{inventory.eyebrow}</Eyebrow>
          <h2><strong className="font-bold">{inventory.title}</strong> {inventory.highlight}</h2>
          <p>{inventory.description}</p>
        </div>
        <a className="text-link" href={layout.catalogHref}>
          {inventory.catalogLabel} <ArrowRight size={15} />
        </a>
      </div>
      <div
        className="relative"
        onPointerDown={() => {
          lastInteractionAt.current = performance.now();
        }}
      >
        <div
          className="grid grid-cols-4 gap-[13px] max-[760px]:grid-cols-2 phone:flex phone:snap-x phone:snap-mandatory phone:scroll-px-0.5 phone:gap-3 phone:overflow-x-auto phone:px-0.5 phone:pt-0.5 phone:pb-3.5 phone:[scrollbar-width:none] phone:[&::-webkit-scrollbar]:hidden"
          ref={productGridRef}
          onScroll={updateActiveProduct}
        >
          {products.map((product, index) => (
            <ProductCard
              key={product.part || `draft-${index}`}
              product={product}
              quantity={quantities[product.part] ?? 1}
              added={Boolean(addedProducts[product.part])}
              onQuantityChange={(change) => changeQuantity(product.part, change)}
              onToggleOrder={() => toggleOrder(product.part)}
            />
          ))}
        </div>
        <div className="pointer-events-none absolute inset-0 hidden phone:block">
          <button
            type="button"
            className={`${carouselArrowClassName} left-2`}
            aria-label={inventory.previousLabel}
            onClick={() => scrollProducts(-1)}
          >
            <ArrowLeft size={18} />
          </button>
          <button
            type="button"
            className={`${carouselArrowClassName} right-2`}
            aria-label={inventory.nextLabel}
            onClick={() => scrollProducts(1)}
          >
            <ArrowRight size={18} />
          </button>
        </div>
        <div
          className="mt-[5px] hidden justify-center gap-[7px] phone:flex"
          role="group"
          aria-label={inventory.slidesLabel}
        >
          {products.map((product, index) => (
            <button
              key={product.part || `draft-${index}`}
              type="button"
              className="h-[7px] w-[7px] cursor-pointer rounded-full bg-[#d8cddd] transition-[width,background-color] duration-200 ease-[ease] aria-[current=true]:w-5 aria-[current=true]:bg-(--green-dark) focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-(--green)"
              aria-label={inventory.slideLabel
                .replace("{number}", String(index + 1))
                .replace("{total}", String(products.length))}
              aria-current={index === activeProductIndex ? "true" : undefined}
              onClick={() => goToProduct(index)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
