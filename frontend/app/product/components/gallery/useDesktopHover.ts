"use client";

import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

function getPointerPosition(event: MouseEvent<HTMLDivElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)),
    y: Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100)),
  };
}

export function useDesktopHover() {
  const [isDesktopHovered, setIsDesktopHovered] = useState(false);
  const [desktopHoverPos, setDesktopHoverPos] = useState({ x: 50, y: 50 });
  const desktopTargetPosRef = useRef({ x: 50, y: 50 });
  const desktopAnimFrameRef = useRef<number | null>(null);

  const handleDesktopMouseEnter = (event: MouseEvent<HTMLDivElement>) => {
    const position = getPointerPosition(event);
    desktopTargetPosRef.current = position;
    setDesktopHoverPos(position);
    setIsDesktopHovered(true);
  };

  const handleDesktopMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    desktopTargetPosRef.current = getPointerPosition(event);
  };

  const handleDesktopMouseLeave = () => {
    setIsDesktopHovered(false);
  };

  useEffect(() => {
    if (!isDesktopHovered) {
      if (desktopAnimFrameRef.current) cancelAnimationFrame(desktopAnimFrameRef.current);
      return undefined;
    }

    let current = desktopHoverPos;
    const animate = () => {
      const target = desktopTargetPosRef.current;
      const dx = target.x - current.x;
      const dy = target.y - current.y;

      if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
        current = {
          x: current.x + dx * 0.14,
          y: current.y + dy * 0.14,
        };
        setDesktopHoverPos(current);
      }
      desktopAnimFrameRef.current = requestAnimationFrame(animate);
    };

    desktopAnimFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (desktopAnimFrameRef.current) cancelAnimationFrame(desktopAnimFrameRef.current);
    };
  }, [desktopHoverPos, isDesktopHovered]);

  return {
    desktopHoverPos,
    handleDesktopMouseEnter,
    handleDesktopMouseLeave,
    handleDesktopMouseMove,
    isDesktopHovered,
  };
}
