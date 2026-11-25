"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa6";
import {
  buildWhatsAppUrl,
  defaultPublicSettings,
  fetchPublicSettings,
} from "../utils/public-settings";

const BUTTON_SIZE = 58;
const EDGE_GAP = 16;

type Position = {
  x: number;
  y: number;
};

type DraggableButtonStyle = CSSProperties & {
  WebkitUserDrag?: "none";
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getInitialPosition(productPage: boolean): Position {
  if (typeof window === "undefined") return { x: 0, y: 0 };

  return {
    x: window.innerWidth - BUTTON_SIZE - EDGE_GAP,
    y:
      window.innerHeight -
      BUTTON_SIZE -
      (productPage ? 104 : EDGE_GAP + 8),
  };
}

function snapToNearestCorner(pos: Position, productPage: boolean): Position {
  if (typeof window === "undefined") return pos;

  const minX = EDGE_GAP;
  const maxX = Math.max(minX, window.innerWidth - BUTTON_SIZE - EDGE_GAP);
  const minY = EDGE_GAP;
  const maxY = Math.max(minY, window.innerHeight - BUTTON_SIZE - (productPage ? 104 : EDGE_GAP + 8));

  const corners: Position[] = [
    { x: minX, y: minY }, // Top-Left
    { x: maxX, y: minY }, // Top-Right
    { x: minX, y: maxY }, // Bottom-Left
    { x: maxX, y: maxY }, // Bottom-Right
  ];

  let nearest = corners[0];
  let minDistanceSq = Infinity;

  for (const c of corners) {
    const dx = pos.x - c.x;
    const dy = pos.y - c.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDistanceSq) {
      minDistanceSq = distSq;
      nearest = c;
    }
  }

  return nearest;
}

export default function FloatingWhatsAppButton() {
  const pathname = usePathname() || "/";
  const productPage = pathname.startsWith("/product");
  const [href, setHref] = useState(
    buildWhatsAppUrl(defaultPublicSettings.supportPhone),
  );
  
  const buttonRef = useRef<HTMLAnchorElement | null>(null);
  const posRef = useRef<Position>({ x: 0, y: 0 });
  const [mounted, setMounted] = useState(false);

  const dragRef = useRef({
    active: false,
    pointerId: 0,
    startX: 0,
    startY: 0,
    initialPosX: 0,
    initialPosY: 0,
    moved: false,
    rafId: 0,
  });

  const updateElementStyle = (pos: Position, animate = false) => {
    if (!buttonRef.current) return;
    const el = buttonRef.current;
    if (animate) {
      el.style.transition = "left 0.4s cubic-bezier(0.16, 1, 0.3, 1), top 0.4s cubic-bezier(0.16, 1, 0.3, 1)";
    } else {
      el.style.transition = "none";
    }
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
  };

  useEffect(() => {
    const init = getInitialPosition(productPage);
    posRef.current = init;
    setMounted(true);
  }, [productPage]);

  useEffect(() => {
    if (!mounted) return;
    updateElementStyle(posRef.current, false);

    const onResize = () => {
      const snapped = snapToNearestCorner(posRef.current, productPage);
      posRef.current = snapped;
      updateElementStyle(snapped, true);
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mounted, productPage]);

  useEffect(() => {
    fetchPublicSettings()
      .then((settings) => setHref(buildWhatsAppUrl(settings.supportPhone)))
      .catch(() => undefined);
  }, []);

  const onPointerDown = (event: React.PointerEvent<HTMLAnchorElement>) => {
    dragRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      initialPosX: posRef.current.x,
      initialPosY: posRef.current.y,
      moved: false,
      rafId: 0,
    };

    if (buttonRef.current) {
      buttonRef.current.style.transition = "none";
      buttonRef.current.setPointerCapture(event.pointerId);
    }
  };

  const onPointerMove = (event: React.PointerEvent<HTMLAnchorElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;

    if (!drag.moved && (Math.abs(deltaX) > 4 || Math.abs(deltaY) > 4)) {
      drag.moved = true;
    }

    const nextX = clamp(
      drag.initialPosX + deltaX,
      EDGE_GAP,
      window.innerWidth - BUTTON_SIZE - EDGE_GAP,
    );
    const nextY = clamp(
      drag.initialPosY + deltaY,
      EDGE_GAP,
      window.innerHeight - BUTTON_SIZE - EDGE_GAP,
    );

    posRef.current = { x: nextX, y: nextY };

    if (drag.rafId) cancelAnimationFrame(drag.rafId);
    drag.rafId = requestAnimationFrame(() => {
      if (buttonRef.current && drag.active) {
        buttonRef.current.style.left = `${nextX}px`;
        buttonRef.current.style.top = `${nextY}px`;
      }
    });
  };

  const stopDrag = (event: React.PointerEvent<HTMLAnchorElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== event.pointerId) return;

    if (drag.rafId) cancelAnimationFrame(drag.rafId);
    if (buttonRef.current && buttonRef.current.hasPointerCapture(event.pointerId)) {
      buttonRef.current.releasePointerCapture(event.pointerId);
    }
    drag.active = false;

    if (drag.moved) {
      const snapped = snapToNearestCorner(posRef.current, productPage);
      posRef.current = snapped;
      updateElementStyle(snapped, true);
    }
  };

  const onClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (dragRef.current.moved) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  if (!mounted) return null;

  const buttonStyle: DraggableButtonStyle = {
    left: posRef.current.x,
    top: posRef.current.y,
    WebkitUserDrag: "none",
    userSelect: "none",
  };

  return (
    <a
      ref={buttonRef}
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Bulk buy enquiry on WhatsApp"
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      className="fixed z-[44] grid h-[58px] w-[58px] touch-none select-none place-items-center rounded-full bg-[#25D366] text-white shadow-[0_18px_45px_rgba(15,23,42,0.26)] ring-1 ring-white/70 hover:bg-[#128C7E] active:scale-95"
      style={buttonStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onClick={onClick}
    >
      <FaWhatsapp size={30} color="#ffffff" aria-hidden="true" />
    </a>
  );
}
