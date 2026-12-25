"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useToast } from "@/components/ui/Toaster";

interface AppShellProps {
  userName: string;
  restaurantName?: string;
  logoUrl?: string | null;
  children: ReactNode;
}

function formatShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  return `${parts[0]} ${parts[1][0]}.`;
}

export function AppShell({
  userName,
  restaurantName = "Haven Restaurant",
  logoUrl = null,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [loggingOut, setLoggingOut] = useState(false);
  const [overrideProfile, setOverrideProfile] = useState<{
    restaurantName: string;
    logoUrl: string | null;
  } | null>(null);

  useEffect(() => {
    function handleSettingsUpdated(e: Event) {
      const detail = (
        e as CustomEvent<{ restaurantName?: string; logoUrl?: string | null }>
      ).detail;
      if (!detail) return;
      setOverrideProfile({
        restaurantName: detail.restaurantName || restaurantName,
        logoUrl: detail.logoUrl !== undefined ? detail.logoUrl : logoUrl,
      });
    }
    window.addEventListener(
      "restaurant-settings-updated",
      handleSettingsUpdated
    );
    return () => {
      window.removeEventListener(
        "restaurant-settings-updated",
        handleSettingsUpdated
      );
    };
  }, [restaurantName, logoUrl]);

  const activeRestaurantName = overrideProfile?.restaurantName ?? restaurantName;
  const activeLogoUrl =
    overrideProfile !== null ? overrideProfile.logoUrl : logoUrl;

  useEffect(() => {
    document.title = `${activeRestaurantName}`;
  }, [activeRestaurantName]);

  useEffect(() => {
    if (!activeLogoUrl) return;
    document
      .querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]')
      .forEach((link) => {
        link.href = activeLogoUrl;
      });
  }, [activeLogoUrl]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast({
        variant: "success",
        title: "Signed Out",
        description: "Your session has been closed.",
      });
      router.push("/login");
      router.refresh();
    } catch {
      showToast({
        variant: "error",
        title: "Logout Failed",
        description: "Unable to sign out right now.",
      });
    } finally {
      setLoggingOut(false);
    }
  }

  const isDashboard = pathname === "/";
  const isMenu = pathname.startsWith("/menu");
  const isExpense = pathname.startsWith("/expense");
  const isBilling = pathname.startsWith("/billing");
  const isTableAttender = pathname.startsWith("/table-attender");
  const isSettings = pathname.startsWith("/settings");

  const navRef = useRef<HTMLElement | null>(null);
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
    const navEl = navRef.current;
    if (!navEl) return;
    const activeEl = navEl.querySelector<HTMLElement>('[data-active="true"]');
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
  }, [pathname, updateIndicator]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      updateIndicator();
    });
    observer.observe(navEl);
    return () => observer.disconnect();
  }, [updateIndicator]);

  function navLinkClass(active: boolean) {
    return `relative z-10 flex-1 sm:flex-initial rounded-full px-1.5 sm:px-4 py-1.5 sm:py-0 sm:h-10 flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 text-[10px] sm:text-[13px] font-semibold transition-colors duration-200 ease-out active:scale-[0.97] ${active
        ? `${!indicator.ready ? "soft-recessed " : ""}text-primary`
        : "text-on-surface-variant hover:text-on-surface"
      }`;
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-surface">
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none select-none print:hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/login-bg.png')" }}
        />
        <div className="absolute inset-0 bg-[#E7EEFC]/40" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1200px] px-4 sm:px-7 pt-5 pb-28 print:max-w-none print:p-0">
        <header className="soft-extruded rounded-[28px] sm:rounded-full px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4 mb-8 print:hidden">
          <Link href="/" className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-full soft-extruded flex items-center justify-center shrink-0 overflow-hidden">
              {activeLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeLogoUrl}
                  alt={activeRestaurantName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 32 32"
                  fill="none"
                  className="w-6 h-6 text-primary"
                >
                  <path
                    d="M16 26C16 18.5 11.5 12.5 6.5 9.5M16 26C16 18.5 20.5 12.5 25.5 9.5M16 26V7"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M16 7C14.3 7 13 8.3 13 10C13 11.7 14.3 13 16 13C17.7 13 19 11.7 19 10C19 8.3 17.7 7 16 7Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
              )}
            </div>
            <div>
              <span className="block font-serif text-[24px] leading-[28px] text-on-surface">
                {activeRestaurantName}
              </span>
              <span className="block text-[12px] font-medium leading-[16px] text-on-surface-variant">
                Dine-In Floor &amp; Kitchen
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <div className="soft-extruded rounded-full px-4 h-10 flex items-center gap-2 text-[13px] font-semibold text-on-surface">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 text-on-surface-variant"
              >
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>{formatShortName(userName)}</span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="soft-extruded rounded-full px-4 h-10 flex items-center gap-2 text-[13px] font-semibold text-primary hover:bg-[var(--surface-container-low)] active:shadow-[var(--soft-shadow-recessed)] transition-all duration-150 cursor-pointer disabled:opacity-60"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
              <span>{loggingOut ? "Signing Out..." : "Logout"}</span>
            </button>
          </div>
        </header>

        {children}
      </div>

      <nav
        ref={navRef}
        aria-label="Primary navigation"
        className="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] sm:w-auto max-w-[560px] sm:max-w-none soft-extruded rounded-full p-1.5 flex items-center justify-between sm:justify-center gap-1 print:hidden"
      >
        {indicator.ready ? (
          <span
            aria-hidden="true"
            className={`absolute rounded-full soft-recessed pointer-events-none ${indicator.animated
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

        <Link
          href="/"
          data-active={isDashboard ? "true" : "false"}
          className={navLinkClass(isDashboard)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <rect width="7" height="9" x="3" y="3" rx="1" />
            <rect width="7" height="5" x="14" y="3" rx="1" />
            <rect width="7" height="9" x="14" y="12" rx="1" />
            <rect width="7" height="5" x="3" y="16" rx="1" />
          </svg>
          <span>Dashboard</span>
        </Link>

        <Link
          href="/menu"
          data-active={isMenu ? "true" : "false"}
          className={navLinkClass(isMenu)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
            <path d="M7 2v20" />
            <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
          </svg>
          <span>Menu</span>
        </Link>

        <Link
          href="/expense"
          data-active={isExpense ? "true" : "false"}
          className={navLinkClass(isExpense)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
            <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
          </svg>
          <span>Expense</span>
        </Link>

        <Link
          href="/billing"
          data-active={isBilling ? "true" : "false"}
          className={navLinkClass(isBilling)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
            <path d="M8 7h8" />
            <path d="M8 11h8" />
            <path d="M8 15h5" />
          </svg>
          <span>Billing</span>
        </Link>

        <Link
          href="/table-attender"
          data-active={isTableAttender ? "true" : "false"}
          className={navLinkClass(isTableAttender)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4 shrink-0"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          <span className="hidden md:inline whitespace-nowrap">
            Table &amp; Attender
          </span>
          <span className="md:hidden whitespace-nowrap">Tables</span>
        </Link>

        <Link
          href="/settings"
          data-active={isSettings ? "true" : "false"}
          className={navLinkClass(isSettings)}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>Settings</span>
        </Link>
      </nav>
    </div>
  );
}
