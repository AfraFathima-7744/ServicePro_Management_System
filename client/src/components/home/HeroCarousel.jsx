import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import slideMasterInspection from "../../assets/images/hero/hero-01-master-inspection.webp";
import slideAirConditioning from "../../assets/images/hero/hero-02-ac-service.webp";
import slidePlumbing from "../../assets/images/hero/hero-03-plumbing.webp";
import slideElectrical from "../../assets/images/hero/hero-04-electrical.webp";
import slideCleaning from "../../assets/images/hero/hero-05-cleaning.webp";
import slideAppliances from "../../assets/images/hero/hero-06-appliances.webp";
import slideAutomotive from "../../assets/images/hero/hero-07-automotive.webp";
import slideHandyman from "../../assets/images/hero/hero-08-handyman.webp";
import slideGardenPest from "../../assets/images/hero/hero-09-garden-pest.webp";
import slideSmartSecurity from "../../assets/images/hero/hero-10-smart-security.webp";

const HERO_SLIDES = [
  {
    id: "master-inspection",
    src: slideMasterInspection,
    category: "Home Inspection",
    position: "55% 20%",
    alt: "ServicePro verified master technician with inspection tablet in a modern home",
  },
  {
    id: "air-conditioning",
    src: slideAirConditioning,
    category: "Air Conditioning",
    position: "55% 20%",
    alt: "ServicePro HVAC specialist servicing a wall-mounted inverter air conditioner",
  },
  {
    id: "plumbing",
    src: slidePlumbing,
    category: "Plumbing",
    position: "56% 24%",
    alt: "ServicePro certified plumber tightening kitchen sink supply fittings",
  },
  {
    id: "electrical",
    src: slideElectrical,
    category: "Electrical & Security",
    position: "58% 22%",
    alt: "ServicePro electrical engineer inspecting a residential circuit breaker panel",
  },
  {
    id: "cleaning",
    src: slideCleaning,
    category: "Deep Cleaning",
    position: "56% 22%",
    alt: "ServicePro specialist steam-sanitizing a contemporary living room sofa",
  },
  {
    id: "appliances",
    src: slideAppliances,
    category: "Appliance Repair",
    position: "56% 24%",
    alt: "ServicePro technician servicing a stainless-steel front-load washing machine",
  },
  {
    id: "automotive",
    src: slideAutomotive,
    category: "Automotive Care",
    position: "58% 24%",
    alt: "ServicePro mobile auto technician performing tablet diagnostics on a hybrid SUV",
  },
  {
    id: "handyman",
    src: slideHandyman,
    category: "Handyman & Carpentry",
    position: "60% 22%",
    alt: "ServicePro craftsman mounting oak wall shelves with a precision laser level",
  },
  {
    id: "garden-pest",
    src: slideGardenPest,
    category: "Gardening & Pest Control",
    position: "50% 20%",
    alt: "ServicePro garden and pest care specialist maintaining lush courtyard plants",
  },
  {
    id: "smart-security",
    src: slideSmartSecurity,
    category: "Smart Security",
    position: "58% 20%",
    alt: "ServicePro technician installing a wireless smart security camera and keypad",
  },
];

const AUTOPLAY_INTERVAL_MS = 10000;
const WIPE_DURATION_MS = 850;
const SWIPE_THRESHOLD_PX = 40;

const HeroCarousel = () => {
  const totalSlides = HERO_SLIDES.length;
  const [slideState, setSlideState] = useState({
    current: 0,
    previous: null,
    direction: "next",
    transitionId: 0,
  });
  const [isHovered, setIsHovered] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const touchStartXRef = useRef(null);
  const slideRefs = useRef([]);

  const activeIndex = slideState.current;
  const previousIndex = slideState.previous;

  const goToSlide = useCallback(
    (index) => {
      const normalized = ((index % totalSlides) + totalSlides) % totalSlides;
      setSlideState((prev) => {
        if (normalized === prev.current) return prev;
        return {
          current: normalized,
          previous: prev.current,
          direction: normalized > prev.current ? "next" : "prev",
          transitionId: prev.transitionId + 1,
        };
      });
      setResetTick((tick) => tick + 1);
    },
    [totalSlides]
  );

  const goNext = useCallback(() => {
    setSlideState((prev) => ({
      current: (prev.current + 1) % totalSlides,
      previous: prev.current,
      direction: "next",
      transitionId: prev.transitionId + 1,
    }));
    setResetTick((tick) => tick + 1);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    setSlideState((prev) => ({
      current: (prev.current - 1 + totalSlides) % totalSlides,
      previous: prev.current,
      direction: "prev",
      transitionId: prev.transitionId + 1,
    }));
    setResetTick((tick) => tick + 1);
  }, [totalSlides]);

  useEffect(() => {
    if (totalSlides <= 1) return undefined;
    const timer = window.setInterval(() => {
      setSlideState((prev) => ({
        current: (prev.current + 1) % totalSlides,
        previous: prev.current,
        direction: "next",
        transitionId: prev.transitionId + 1,
      }));
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [resetTick, totalSlides]);

  useEffect(() => {
    const preloadTimer = window.setTimeout(() => {
      HERO_SLIDES.forEach((slide, index) => {
        if (index === 0) return;
        const img = new window.Image();
        img.src = slide.src;
      });
    }, 600);
    return () => window.clearTimeout(preloadTimer);
  }, []);

  useLayoutEffect(() => {
    if (slideState.transitionId === 0) return;

    const prevEl =
      slideState.previous !== null ? slideRefs.current[slideState.previous] : null;
    const activeEl = slideRefs.current[slideState.current];

    if (prevEl && typeof prevEl.getAnimations === "function") {
      prevEl.getAnimations().forEach((anim) => anim.cancel());
    }

    if (!activeEl || typeof activeEl.animate !== "function") return;

    activeEl.getAnimations?.().forEach((anim) => anim.cancel());

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (prefersReducedMotion) {
      activeEl.animate([{ opacity: 0.7 }, { opacity: 1 }], {
        duration: 300,
        easing: "ease-out",
      });
      return;
    }

    const startClip =
      slideState.direction === "prev"
        ? "inset(0 100% 0 0)"
        : "inset(0 0 0 100%)";

    activeEl.animate(
      [
        { clipPath: startClip },
        { clipPath: "inset(0 0 0 0)" },
      ],
      {
        duration: WIPE_DURATION_MS,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "none",
      }
    );
  }, [slideState]);

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || !e.changedTouches?.length) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
    if (deltaX < 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    }
  };

  const prevIndex = (activeIndex - 1 + totalSlides) % totalSlides;
  const nextIndex = (activeIndex + 1) % totalSlides;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="ServicePro featured home services"
      tabIndex={0}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      className="group relative h-full w-full overflow-hidden select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      {/* Fade-masked image layer blending seamlessly into hero background */}
      <div className="hero-carousel-mask absolute inset-0 overflow-hidden">
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === activeIndex;
          const isOutgoing = index === previousIndex && index !== activeIndex;
          const shouldEagerLoad =
            index === 0 ||
            index === activeIndex ||
            index === nextIndex ||
            index === prevIndex;

          return (
            <img
              key={slide.id}
              ref={(el) => {
                slideRefs.current[index] = el;
              }}
              src={slide.src}
              alt={slide.alt}
              aria-hidden={!isActive}
              loading={shouldEagerLoad ? "eager" : "lazy"}
              decoding="async"
              fetchPriority={index === 0 ? "high" : "auto"}
              draggable={false}
              style={{ objectPosition: slide.position || "50% 22%" }}
              className={`absolute inset-0 h-full w-full object-cover will-change-[clip-path] ${
                isActive
                  ? "z-20 opacity-100"
                  : isOutgoing
                  ? "z-10 opacity-100 pointer-events-none"
                  : "z-0 opacity-0 pointer-events-none"
              }`}
            />
          );
        })}

        {/* Subtle Bottom Scrim Overlay for dot readability */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-32 bg-gradient-to-t from-slate-950/65 via-slate-950/20 to-transparent" />
      </div>

      {/* Prev / Next Controls */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Previous service image"
        className={`absolute left-3 sm:left-5 lg:left-[24%] top-1/2 lg:top-[56%] -translate-y-1/2 z-30 hidden md:flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/30 bg-slate-950/55 text-white backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-slate-950/85 hover:scale-105 opacity-90 lg:group-hover:opacity-100 focus-visible:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
          isHovered ? "lg:opacity-100" : "lg:opacity-0"
        }`}
      >
        <ChevronLeft size={18} />
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Next service image"
        className={`absolute right-3 sm:right-5 lg:right-6 top-1/2 lg:top-[56%] -translate-y-1/2 z-30 hidden md:flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/30 bg-slate-950/55 text-white backdrop-blur-md shadow-lg transition-all duration-300 hover:bg-slate-950/85 hover:scale-105 opacity-90 lg:group-hover:opacity-100 focus-visible:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer ${
          isHovered ? "lg:opacity-100" : "lg:opacity-0"
        }`}
      >
        <ChevronRight size={18} />
      </button>

      {/* Navigation Dot Indicators */}
      <div
        role="tablist"
        aria-label="Choose featured service slide"
        className="absolute bottom-6 md:bottom-7 lg:bottom-8 xl:bottom-10 left-1/2 lg:left-[58%] -translate-x-1/2 z-30 hidden md:flex items-center gap-1 sm:gap-1.5 rounded-full border border-white/20 bg-slate-950/55 px-3 py-1.5 backdrop-blur-md shadow-lg"
      >
        {HERO_SLIDES.map((slide, index) => {
          const isCurrent = index === activeIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              aria-label={`Slide ${index + 1}: ${slide.category}`}
              onClick={() => goToSlide(index)}
              className="group/dot flex items-center justify-center p-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-full cursor-pointer"
            >
              <span
                className={`block h-1.5 sm:h-2 rounded-full transition-all duration-300 ${
                  isCurrent
                    ? "w-5 sm:w-6 bg-white shadow-[0_0_8px_rgba(255,255,255,0.65)]"
                    : "w-1.5 sm:w-2 bg-white/45 group-hover/dot:bg-white/80"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default HeroCarousel;
