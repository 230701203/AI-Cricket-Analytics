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
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuthActions } from "@/controllers/useAuthActions";
import { profileQuery } from "@/models/data";
import { ROLE_LABELS } from "@/services/cricket";
import { Button } from "@/views/components/ui/button";
import { Badge } from "@/views/components/ui/badge";
import { ScrollArea } from "@/views/components/ui/scroll-area";
import { TimeClock } from "@/views/components/layout/TimeClock";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/matches", label: "Match centre", icon: CalendarDays },
  { to: "/live", label: "Live scores", icon: Radio },
  { to: "/tournaments", label: "Tournaments", icon: Trophy },
  { to: "/selection", label: "Playing XI", icon: Target },
  { to: "/auction", label: "Practice auction", icon: Gavel },
  { to: "/pitch", label: "Pitch analysis", icon: Activity },
  { to: "/opponent", label: "Opponent analysis", icon: Swords },
  { to: "/assistant", label: "AI Assistant", icon: Bot },
  { to: "/teams", label: "Teams & players", icon: Users },
  { to: "/development", label: "Player development", icon: LineChart },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/reports", label: "Reports", icon: Gauge },
  { to: "/account", label: "Account", icon: Shield },
] as const;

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
          <nav className="space-y-1.5 p-3">
            {NAV.map((item) => {
              const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 hover:scale-[1.03] active:scale-[0.98] ${
                    active
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                  }`}
                >
                  <item.icon
                    className={`size-4 transition-transform duration-200 ${active ? "text-primary scale-110" : ""}`}
                  />
                  {item.label}
                </Link>
              );
            })}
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
          <Button variant="outline" size="sm" className="mt-3 w-full" onClick={signOut}>
            <LogOut className="size-4" /> Sign out
          </Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div>
              <h1 className="font-display text-2xl font-semibold leading-tight">{title}</h1>
              {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
            <div className="flex items-center gap-2">
              <TimeClock className="hidden sm:flex" />
              {profile ? <Badge variant="secondary">{ROLE_LABELS[profile.role]}</Badge> : null}
              {actions}
              <Button
                variant="outline"
                size="sm"
                className="lg:hidden"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />} Menu
              </Button>
            </div>
          </div>
          {menuOpen ? (
            <nav
              id="mobile-menu"
              className="max-h-[70vh] overflow-y-auto border-t border-border/60 p-3 lg:hidden"
            >
              <div className="grid grid-cols-2 gap-1.5">
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${
                      pathname === item.to || pathname.startsWith(`${item.to}/`)
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-muted-foreground"
                    }`}
                  >
                    <item.icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                ))}
              </div>
              <Button variant="outline" size="sm" className="mt-3 w-full" onClick={signOut}>
                <LogOut className="size-4" /> Sign out
              </Button>
            </nav>
          ) : null}
        </header>
        <main className="px-5 pt-6 pb-28">{children}</main>
      </div>
    </div>
  );
}
