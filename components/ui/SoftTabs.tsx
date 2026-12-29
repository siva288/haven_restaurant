"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface SoftTabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

interface SoftTabsProps<T extends string> {
  tabs: SoftTabItem<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  ariaLabel: string;
}

/**
 * Tactile BistroSoft segmented tab bar with a smoothly gliding extruded pill.
 */
export function SoftTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel,
}: SoftTabsProps<T>) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
    animated: boolean;
  }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
    animated: false,
  });

  const updateIndicator = useCallback(() => {
    const listEl = listRef.current;
    if (!listEl) return;
    const activeEl = listEl.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!activeEl) {
      setIndicator((prev) => ({ ...prev, ready: false }));
      return;
    }

    const nextLeft = activeEl.offsetLeft;
    const nextTop = activeEl.offsetTop;
    const nextWidth = activeEl.offsetWidth;
    const nextHeight = activeEl.offsetHeight;

    setIndicator((prev) => {
      if (
        prev.ready &&
        prev.left === nextLeft &&
        prev.top === nextTop &&
        prev.width === nextWidth &&
        prev.height === nextHeight
      ) {
        return prev;
      }
      return {
        left: nextLeft,
        top: nextTop,
        width: nextWidth,
        height: nextHeight,
        ready: true,
        animated: prev.ready,
      };
    });
  }, []);

  useLayoutEffect(() => {
    updateIndicator();
    const raf = requestAnimationFrame(() => {
      setIndicator((prev) =>
        prev.ready && !prev.animated ? { ...prev, animated: true } : prev
      );
    });
    return () => cancelAnimationFrame(raf);
  }, [activeTab, updateIndicator]);

  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      updateIndicator();
    });
    observer.observe(listEl);
    return () => observer.disconnect();
  }, [updateIndicator]);

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      className="relative soft-recessed rounded-full p-1 flex items-center gap-1"
    >
      {indicator.ready ? (
        <span
          aria-hidden="true"
          className={`absolute rounded-full soft-extruded pointer-events-none ${
            indicator.animated
              ? "transition-[left,top,width,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              : ""
          }`}
          style={{
            left: indicator.left,
            top: indicator.top,
            width: indicator.width,
            height: indicator.height,
          }}
        />
      ) : null}

      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`relative z-10 rounded-full px-5 h-9 flex items-center gap-2 text-[13px] font-semibold transition-colors duration-200 ease-out active:scale-[0.97] cursor-pointer ${
              isActive
                ? `${!indicator.ready ? "soft-extruded " : ""}text-primary`
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
