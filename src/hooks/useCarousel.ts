"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const DRAG_DISTANCE_PX = 190;
const DRAG_THRESHOLD_PX = 8;
const SWIPE_COMMIT_PX = 40;

export function mod(value: number, count: number): number {
  if (count <= 0) return 0;
  return ((value % count) + count) % count;
}

export function useCarousel(count: number, initialIndex: number) {
  const [trackIndex, setTrackIndex] = useState(initialIndex);
  const [dragCards, setDragCards] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const pointerStartX = useRef<number | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lastDeltaXRef = useRef(0);
  const dragCardsRef = useRef(0);
  const isDraggingRef = useRef(false);
  const wasDraggedRef = useRef(false);

  const activeIndex = mod(trackIndex, count);

  const move = (direction: -1 | 1) => {
    setTrackIndex((current) => current + direction);
  };

  const goTo = (targetIndex: number) => {
    setTrackIndex((current) => {
      if (count <= 0) return current;
      const currentMod = mod(current, count);
      const targetMod = mod(targetIndex, count);
      let delta = targetMod - currentMod;
      if (delta > count / 2) delta -= count;
      if (delta < -count / 2) delta += count;
      return current + delta;
    });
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
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("[data-carousel-arrow], [data-carousel-controls], a")) {
      return;
    }
    pointerStartX.current = event.clientX;
    activePointerId.current = event.pointerId;
    lastDeltaXRef.current = 0;
    dragCardsRef.current = 0;
    isDraggingRef.current = false;
    wasDraggedRef.current = false;
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (pointerStartX.current === null || activePointerId.current !== event.pointerId) return;
    const deltaX = event.clientX - pointerStartX.current;
    lastDeltaXRef.current = deltaX;

    if (!isDraggingRef.current) {
      if (Math.abs(deltaX) < DRAG_THRESHOLD_PX) return;
      isDraggingRef.current = true;
      wasDraggedRef.current = true;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Abaikan jika pointer capture tidak tersedia
      }
    }

    const nextDrag = Math.max(-2.2, Math.min(2.2, deltaX / DRAG_DISTANCE_PX));
    dragCardsRef.current = nextDrag;
    setDragCards(nextDrag);
  };

  const finishPointer = (event: PointerEvent<HTMLElement>) => {
    if (pointerStartX.current === null || activePointerId.current !== event.pointerId) return;

    const deltaX = lastDeltaXRef.current;
    const snappedSteps =
      isDraggingRef.current && Math.abs(deltaX) >= SWIPE_COMMIT_PX
        ? Math.sign(-deltaX) * Math.max(1, Math.round(Math.abs(dragCardsRef.current)))
        : 0;

    pointerStartX.current = null;
    activePointerId.current = null;
    lastDeltaXRef.current = 0;
    dragCardsRef.current = 0;

    if (isDraggingRef.current) {
      isDraggingRef.current = false;
      setDragCards(0);
      setIsDragging(false);
      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Abaikan jika sudah terlepas
      }
      if (snappedSteps !== 0) {
        setTrackIndex((current) => current + snappedSteps);
      }
      window.setTimeout(() => {
        wasDraggedRef.current = false;
      }, 0);
    }
  };

  return {
    activeIndex,
    trackIndex,
    dragCards,
    isDragging,
    wasDraggedRef,
    move,
    goTo,
    handlers: {
      onKeyDown,
      onPointerDown,
      onPointerMove,
      onPointerUp: finishPointer,
      onPointerCancel: finishPointer,
    },
  };
}
