"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import Motif, { type MotifName } from "@/components/Motif";

type AppShellProps = {
  user: {
    display_name: string;
    email: string;
    role_name: string;
  };
  children: ReactNode;
};

export default function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isDashboard = pathname === "/dashboard";
  const isDrinks = pathname === "/drinks";
  const isWallet = pathname === "/wallet";
  const isJobs = pathname === "/jobs" || pathname.startsWith("/jobs/");

  // ปิดเมนูมือถือเมื่อเปลี่ยนหน้า
  const [previousPathname, setPreviousPathname] = useState(pathname);
  if (previousPathname !== pathname) {
    setPreviousPathname(pathname);
    setIsMobileMenuOpen(false);
  }

  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 1024px)");

    function handleResize(event: MediaQueryListEvent) {
      if (event.matches) {
        setIsMobileMenuOpen(false);
      }
    }

    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  async function handleLogout() {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
      });

      if (!response.ok) {
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch {
      return;
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink antialiased">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 z-50 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-20 items-center border-b border-line px-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 font-display text-2xl text-ink"
          >
            <Motif name="hub" className="h-9 w-9" />
            <span>Life Hub</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-8">
          <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-faint">
            Hub
          </p>

          <SidebarLink
            href="/dashboard"
            active={isDashboard}
            icon="hub"
            label="Overview"
          />

          <p className="mb-2 mt-8 px-4 text-xs font-semibold uppercase tracking-wider text-faint">
            Modules
          </p>

          <SidebarLink
            href="/jobs"
            active={isJobs}
            icon="tasks"
            label="To-Do List"
            badge="App"
          />

          <SidebarLink
            href="/drinks"
            active={isDrinks}
            icon="drink"
            label="Drink Log"
            badge="App"
          />

          <SidebarLink
            href="/wallet"
            active={isWallet}
            icon="wallet"
            label="Wallet"
            badge="App"
          />

          <SoonLink icon="habits" label="Habits" />
        </nav>
      </aside>

      {/* Mobile Drawer */}
      {isMobileMenuOpen ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close menu overlay"
            onClick={() => setIsMobileMenuOpen(false)}
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
          />

          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-surface shadow-2xl">
            <div className="flex h-20 items-center justify-between border-b border-line px-6">
              <Link
                href="/dashboard"
                className="flex items-center gap-2 font-display text-2xl text-ink"
              >
                <Motif name="hub" className="h-9 w-9" />
                <span>Life Hub</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 text-xl text-muted hover:bg-canvas"
                aria-label="Close menu"
              >
                ✕
              </button>
            </div>

            <nav className="flex-1 space-y-2 overflow-y-auto px-4 py-8">
              <p className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-faint">
                Hub
              </p>

              <SidebarLink
                href="/dashboard"
                active={isDashboard}
                icon="hub"
                label="Overview"
                onClick={() => setIsMobileMenuOpen(false)}
              />

              <p className="mb-2 mt-8 px-4 text-xs font-semibold uppercase tracking-wider text-faint">
                Modules
              </p>

              <SidebarLink
                href="/jobs"
                active={isJobs}
                icon="tasks"
                label="To-Do List"
                badge="App"
                onClick={() => setIsMobileMenuOpen(false)}
              />

              <SidebarLink
                href="/drinks"
                active={isDrinks}
                icon="drink"
                label="Drink Log"
                badge="App"
                onClick={() => setIsMobileMenuOpen(false)}
              />

              <SidebarLink
                href="/wallet"
                active={isWallet}
                icon="wallet"
                label="Wallet"
                badge="App"
                onClick={() => setIsMobileMenuOpen(false)}
              />

              <SoonLink icon="habits" label="Habits" />
            </nav>

            <div className="border-t border-line p-4">
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-muted hover:bg-canvas disabled:opacity-50"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-line text-sm font-bold text-ink">
                  {getInitial(user.display_name)}
                </div>

                <div>
                  <p className="text-sm font-semibold text-ink">
                    {user.display_name}
                  </p>
                  <p className="text-xs text-faint">
                    {isLoggingOut ? "Logging out..." : "Tap to logout"}
                  </p>
                </div>
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col pb-24 lg:pl-64 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line bg-white/80 px-4 backdrop-blur-md lg:h-20 lg:px-10">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className="-ml-2 p-2 text-2xl text-muted hover:bg-canvas lg:hidden"
            aria-label="Open menu"
          >
            ☰
          </button>

          <div className="relative hidden max-w-md flex-1 lg:block">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint">
              <Motif name="search" className="h-4 w-4" />
            </span>
            <input
              type="text"
              placeholder="Search anything in your Hub..."
              className="w-full rounded-full border border-transparent bg-canvas py-2.5 pl-11 pr-4 text-sm outline-none transition-all focus:border-forest focus:bg-surface focus:ring-2 focus:ring-forest/30"
            />
          </div>

          <div className="ml-auto flex items-center gap-3 lg:gap-5">
            <button
              type="button"
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-canvas"
              aria-label="Notifications"
            >
              <Motif name="bell" />
              <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full border border-white bg-danger" />
            </button>

            <div className="hidden h-8 w-px bg-line lg:block" />

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center gap-3 transition-opacity hover:opacity-80 disabled:opacity-50"
              title="Logout"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-line text-sm font-bold text-ink">
                {getInitial(user.display_name)}
              </div>

              <div className="hidden text-left lg:block">
                <p className="text-sm font-semibold leading-tight text-ink">
                  {user.display_name}
                </p>
                <p className="text-[11px] leading-tight text-faint">
                  {isLoggingOut ? "Logging out..." : user.role_name}
                </p>
              </div>
            </button>
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-around border-t border-line bg-white/90 px-2 py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] backdrop-blur-md lg:hidden">
        <BottomLink
          href="/dashboard"
          active={isDashboard}
          icon="hub"
          label="Hub"
        />

        <BottomLink href="/jobs" active={isJobs} icon="tasks" label="To-Do" />

        <div className="relative -top-6">
          <Link
        href="/jobs/new"
            prefetch={false}
            className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-canvas bg-forest text-2xl font-bold text-white shadow-lg transition-transform active:scale-95"
            >
            +
        </Link>
        </div>

        <BottomLink
          href="/drinks"
          active={isDrinks}
          icon="drink"
          label="Drinks"
        />

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex h-12 w-16 flex-col items-center justify-center text-faint hover:text-ink disabled:opacity-50"
        >
          <Motif name="user" className="mb-1 h-6 w-6" />
          <span className="text-[10px] font-medium">
            {isLoggingOut ? "Logout..." : "Profile"}
          </span>
        </button>
      </nav>
    </div>
  );
}

// สีของเมนูที่กำลังเปิดอยู่ แยกตามโมดูล
const ACTIVE_COLOR: Partial<Record<MotifName, string>> = {
  hub: "bg-forest text-white",
  tasks: "bg-indigo text-white",
  drink: "bg-sand text-ink",
};

function SidebarLink({
  href,
  active,
  icon,
  label,
  badge,
  onClick,
}: {
  href: string;
  active: boolean;
  icon: MotifName;
  label: string;
  badge?: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      onClick={onClick}
      className={[
        "flex items-center px-4 py-3 font-medium transition-colors",
        active
          ? ACTIVE_COLOR[icon] ?? "bg-forest text-white"
          : "text-muted hover:bg-canvas hover:text-ink",
      ].join(" ")}
    >
      <Motif name={icon} className="mr-3 h-5 w-5" />
      <span>{label}</span>

      {badge ? (
        <span className="ml-auto rounded-full bg-canvas px-2 py-0.5 text-xs font-bold text-muted">
          {badge}
        </span>
      ) : null}
    </Link>
  );
}

function SoonLink({ icon, label }: { icon: MotifName; label: string }) {
  return (
    <div className="flex cursor-not-allowed items-center px-4 py-3 font-medium text-faint">
      <Motif name={icon} className="mr-3 h-5 w-5" />
      <span>{label}</span>
      <span className="ml-auto rounded-full bg-canvas px-2 py-0.5 text-[10px] font-bold text-faint">
        Soon
      </span>
    </div>
  );
}

function BottomLink({
  href,
  active,
  icon,
  label,
}: {
  href: string;
  active: boolean;
  icon: MotifName;
  label: string;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={[
        "flex h-12 w-16 flex-col items-center justify-center",
        active ? "text-forest" : "text-faint hover:text-ink",
      ].join(" ")}
    >
      <Motif name={icon} className="mb-1 h-6 w-6" />
      <span className="text-[10px] font-semibold">{label}</span>
    </Link>
  );
}

function getInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || "U";
}
