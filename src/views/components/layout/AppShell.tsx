import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  Bot,
  CalendarDays,
  Gavel,
  Gauge,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  X,
  Radio,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Users,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuthActions } from "@/controllers/useAuthActions";
import { profileQuery } from "@/models/data";
import { ROLE_LABELS } from "@/services/cricket";
import { Button } from "@/views/components/ui/button";
import { ScrollArea } from "@/views/components/ui/scroll-area";
import { ThemeToggle } from "@/views/components/layout/ThemeToggle";
import { TimeClock } from "@/views/components/layout/TimeClock";

const GROUPS = [
  {
    name: "My cricket",
    items: [{ to: "/my-game", label: "My game", icon: UserRound }],
  },
  {
    name: "Matches",
    items: [
      { to: "/dashboard", label: "Home", icon: LayoutDashboard },
      { to: "/matches", label: "Match centre", icon: CalendarDays },
      { to: "/live", label: "Live scores", icon: Radio },
      { to: "/tournaments", label: "Tournaments", icon: Trophy },
    ],
  },
  {
    name: "Match planning",
    items: [
      { to: "/selection", label: "Playing XI", icon: Target },
      { to: "/opponent", label: "Opponent analysis", icon: Swords },
      { to: "/pitch", label: "Pitch analysis", icon: Activity },
      { to: "/auction", label: "Practice auction", icon: Gavel },
    ],
  },
  {
    name: "Players",
    items: [
      { to: "/teams", label: "Teams & players", icon: Users },
      { to: "/development", label: "Player development", icon: LineChart },
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    name: "Tools",
    items: [
      { to: "/assistant", label: "AI coach", icon: Bot },
      { to: "/reports", label: "Reports", icon: Gauge },
      { to: "/account", label: "Account", icon: Shield },
    ],
  },
] as const;

/** Everyday players and guests get their own section under the thumb. */
const PLAYER_TABS = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/my-game", label: "My game", icon: UserRound },
  { to: "/matches", label: "Matches", icon: CalendarDays },
  { to: "/teams", label: "Players", icon: Users },
] as const;

/** The four places reached most often, kept under the thumb on phones. */
const TABS = [
  { to: "/dashboard", label: "Home", icon: LayoutDashboard },
  { to: "/matches", label: "Matches", icon: CalendarDays },
  { to: "/selection", label: "Playing XI", icon: Target },
  { to: "/teams", label: "Players", icon: Users },
] as const;

function NavGroups({
  isActive,
  onPick,
  columns,
}: {
  isActive: (to: string) => boolean;
  onPick?: () => void;
  columns?: boolean;
}) {
  return (
    <>
      {GROUPS.map((group) => (
        <div key={group.name} className="mb-4">
          <p className="label-caps px-3 pb-1">{group.name}</p>
          <div className={columns ? "grid grid-cols-2 gap-1" : "space-y-0.5"}>
            {group.items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={onPick}
                aria-current={isActive(item.to) ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive(item.to)
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-secondary"
                }`}
              >
                <item.icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { signOut } = useAuthActions();
  const { data: profile } = useQuery(profileQuery);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [menuOpen, setMenuOpen] = useState(false);
  const isActive = (to: string) => pathname === to || pathname.startsWith(`${to}/`);
  const tabs = profile?.role === "player" || profile?.role === "guest" ? PLAYER_TABS : TABS;
  const inTabs = tabs.some((t) => isActive(t.to));
  // A guest's saved details cannot be reached again after signing out.
  const leave = () => {
    if (
      profile?.isGuest &&
      !window.confirm("Signing out deletes access to your guest data. Continue?")
    )
      return;
    void signOut();
  };

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground transition-transform duration-200 hover:scale-110">
            <Sparkles className="size-4" />
          </span>
          <span className="font-display text-xl font-semibold tracking-wide">CrickIQ</span>
        </div>
        <ScrollArea className="flex-1">
          <nav className="p-3">
            <NavGroups isActive={isActive} />
          </nav>
        </ScrollArea>
        <div className="border-t border-sidebar-border p-4">
          <div className="flex items-center gap-2">
            <Shield className="size-4 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{profile?.full_name ?? "Loading…"}</p>
              <p className="truncate text-xs text-muted-foreground">
                {profile ? ROLE_LABELS[profile.role] : ""}
                {profile?.organization ? ` · ${profile.organization}` : ""}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="mt-3 w-full" onClick={leave}>
            <LogOut className="size-4" /> Sign out
          </Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 border-b border-border bg-card">
          <div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-semibold leading-tight">{title}</h1>
              {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <TimeClock className="hidden xl:flex" />
              {actions}
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 pt-5 pb-28 sm:px-6">
          {profile?.isGuest ? (
            <div className="panel mb-4 flex items-center justify-between gap-3 p-3 text-sm">
              <p>Guest: your My game data stays only on this device until you sign out.</p>
              <Button size="sm" className="shrink-0" onClick={() => signOut("signup")}>
                Sign up
              </Button>
            </div>
          ) : null}
          {children}
        </main>
      </div>

      {menuOpen ? (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 top-0 bottom-16 z-50 overflow-y-auto bg-card p-4 lg:hidden"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="min-w-0">
              <p className="truncate font-semibold">{profile?.full_name ?? "Menu"}</p>
              <p className="truncate text-xs text-muted-foreground">
                {profile ? ROLE_LABELS[profile.role] : ""}
                {profile?.organization ? ` · ${profile.organization}` : ""}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              <X className="size-5" />
            </Button>
          </div>
          <nav aria-label="All pages">
            <NavGroups isActive={isActive} onPick={() => setMenuOpen(false)} columns />
          </nav>
          <Button variant="outline" className="w-full" onClick={leave}>
            <LogOut className="size-4" /> Sign out
          </Button>
        </div>
      ) : null}

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-5 border-t border-border bg-card lg:hidden"
      >
        {tabs.map((tab) => {
          const on = !menuOpen && isActive(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              onClick={() => setMenuOpen(false)}
              aria-current={on ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 border-t-2 text-xs font-medium ${
                on ? "border-seam text-primary" : "border-transparent text-muted-foreground"
              }`}
            >
              <tab.icon className="size-5" />
              {tab.label}
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          className={`flex flex-col items-center justify-center gap-1 border-t-2 text-xs font-medium ${
            menuOpen || !inTabs
              ? "border-seam text-primary"
              : "border-transparent text-muted-foreground"
          }`}
        >
          <Menu className="size-5" />
          More
        </button>
      </nav>
    </div>
  );
}
