"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

export function useCarousel(count: number, initialIndex: number) {
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const pointerStartX = useRef<number | null>(null);

  useEffect(() => {
    setActiveIndex((current) => (count === 0 ? 0 : ((current % count) + count) % count));
  }, [count]);

  const move = (direction: -1 | 1) => {
    setActiveIndex((current) => (current + direction + count) % count);
  };

  const goTo = (index: number) => {
    setActiveIndex((index + count) % count);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    } else if (event.key === "Home") {
      event.preventDefault();
      goTo(0);
    } else if (event.key === "End") {
      event.preventDefault();
      goTo(count - 1);
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("button, a")) {
      pointerStartX.current = null;
      return;
    }
    pointerStartX.current = event.clientX;
  };

  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    if (pointerStartX.current === null) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, a")) {
      pointerStartX.current = null;
      return;
    }
    const distance = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(distance) >= 45) move(distance > 0 ? -1 : 1);
  };

  const onPointerCancel = () => {
    pointerStartX.current = null;
  };

  return {
    activeIndex,
    move,
    goTo,
    handlers: { onKeyDown, onPointerDown, onPointerUp, onPointerCancel },
  };
}
