import React, { Children, useEffect, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y } from "swiper/modules";
import "swiper/css";

const sizes = { 681: { slidesPerView: 2 }, 901: { slidesPerView: 3 } };
const modules = [A11y];

export function Carousel({
  children,
  label,
  multiple = false,
  interval = 5000,
}) {
  const slides = Children.toArray(children);
  const root = useRef(null);
  const [swiper, bind] = useState(null);
  const [visible, setVisible] = useState(false);
  const [reduce, setReduce] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [current, select] = useState(0);
  const [count, setCount] = useState(1);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(mq.matches);
    const view = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    view.observe(root.current);
    mq.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      view.disconnect();
    };
  }, []);
  const enabled = slides.length > count;
  useEffect(() => {
    if (!swiper || !visible || !enabled || reduce) return;
    const timer = setInterval(() => {
      const region = root.current;
      if (!region || document.hidden || swiper.destroyed || swiper.animating)
        return;
      if (
        region.matches(":active, :focus-visible") ||
        region.querySelector(":focus-visible") ||
        (matchMedia("(hover: hover)").matches && region.matches(":hover"))
      )
        return;
      swiper.slideNext();
    }, interval);
    return () => clearInterval(timer);
  }, [swiper, visible, enabled, reduce, interval, current]);
  function update(s) {
    setCount(Number(s.params.slidesPerView));
    select(s.realIndex);
  }
  return (
    <div
      className={"slider slider-" + label}
      ref={root}
      role="region"
      aria-label={label + " carousel"}
      tabIndex={enabled ? 0 : undefined}
      aria-keyshortcuts={enabled ? "ArrowLeft ArrowRight" : undefined}
      onKeyDown={(e) => {
        if (!enabled || e.altKey || e.ctrlKey || e.metaKey) return;
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        root.current.focus({ preventScroll: true });
        if (e.key === "ArrowLeft") swiper?.slidePrev();
        else swiper?.slideNext();
      }}
    >
      <Swiper
        modules={modules}
        onSwiper={(s) => {
          bind(s);
          update(s);
        }}
        onBreakpoint={update}
        grabCursor={enabled}
        onSlideChange={update}
        speed={reduce ? 0 : 500}
        spaceBetween={multiple ? 30 : 0}
        slidesPerView={1}
        breakpoints={multiple ? sizes : undefined}
        loop={slides.length > (multiple ? 3 : 1)}
        rewind={slides.length < 4}
        watchSlidesProgress
      >
        {slides.map((child, i) => (
          <SwiperSlide key={child.key ?? i}>
            {({ isVisible }) => (
              <div className="slideBody" inert={!isVisible}>
                {child}
              </div>
            )}
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  );
}
