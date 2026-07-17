import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import {
  PackageSearch, LayoutDashboard, ListOrdered,
  LogOut, Menu, User, ChevronDown, Users, Settings, DollarSign,
  Briefcase, UserCheck, TrendingUp, Link2, FileText, CreditCard, Share2, Star,
  ShoppingBag, Tag, Gift, Image, Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Bil } from "@/components/bil";

interface LayoutProps {
  children: React.ReactNode;
}

// ── Logo components ──────────────────────────────────────────────────────────

function DalboLogo({ className }: { className?: string }) {
  return (
    <img
      src="/dalbo-logo.png"
      alt="Dalbo iyo Faa'iido"
      className={cn("object-contain", className)}
      style={{ background: "transparent" }}
    />
  );
}

/** Full logo inside a black rounded container — for white/light areas */
function DalboLogoFull({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center justify-center bg-black rounded-xl p-1.5", className)}>
      <DalboLogo className="h-8 w-auto max-w-[140px]" />
    </span>
  );
}

/** Compact brand treatment — logo icon + text — for side menu */
function DalboBrand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 min-w-0">
      <span className="flex-shrink-0 flex items-center justify-center bg-black rounded-lg p-1" style={{ minWidth: 36, minHeight: 36 }}>
        <DalboLogo className="h-6 w-6" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span className="font-bold text-sm tracking-tight text-foreground">Dalbo iyo Faa&apos;iido</span>
          <span className="text-[10px] text-muted-foreground">Gaarsiin Bilaash Ah</span>
        </span>
      )}
    </span>
  );
}

// ── Navigation items ─────────────────────────────────────────────────────────

interface NavItem {
  labelKey: string;
  href: string;
  icon: React.ElementType;
  exactMatch?: boolean;
}

// ── Layout ───────────────────────────────────────────────────────────────────

export function Layout({ children }: LayoutProps) {
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  const isAdmin = user?.role === "admin";
  const isAgent = ["agent", "senior_agent", "staff"].includes(user?.role ?? "");
  const isIsp = user?.role === "international_sourcing_partner";

  const customerNav: NavItem[] = [
    { labelKey: "nav.myOrders", href: "/orders",     icon: PackageSearch },
    { labelKey: "nav.newOrder", href: "/orders/new", icon: ListOrdered   },
    { labelKey: "nav.gallery",  href: "/gallery",    icon: ShoppingBag   },
    { labelKey: "nav.agents",   href: "/agents",     icon: Star          },
  ];

  const agentNav: NavItem[] = [
    { labelKey: "agent.dashboard",  href: "/agent",             icon: LayoutDashboard, exactMatch: true },
    { labelKey: "agent.myCustomers",href: "/agent/customers",   icon: UserCheck       },
    { labelKey: "agent.myOrders",   href: "/agent/orders",      icon: PackageSearch   },
    { labelKey: "agent.earnings",   href: "/agent/earnings",    icon: TrendingUp      },
    { labelKey: "agent.payouts",    href: "/agent/payouts",     icon: CreditCard      },
    { labelKey: "agent.agreement",  href: "/agent/agreement",   icon: FileText        },
    { labelKey: "agent.referral",   href: "/agent/referral",    icon: Share2          },
  ];

  const adminNav: NavItem[] = [
    { labelKey: "nav.dashboard",    href: "/admin",                    icon: LayoutDashboard, exactMatch: true },
    { labelKey: "nav.allOrders",    href: "/admin/orders",             icon: PackageSearch  },
    { labelKey: "nav.users",        href: "/admin/users",              icon: Users          },
    { labelKey: "admin.agents",     href: "/admin/agents",             icon: Briefcase      },
    { labelKey: "admin.moneyCenter",href: "/admin/money-center",       icon: DollarSign     },
    { labelKey: "admin.products",   href: "/admin/products",           icon: ShoppingBag    },
    { labelKey: "admin.discounts",  href: "/admin/discounts",          icon: Tag            },
    { labelKey: "admin.rewards",    href: "/admin/rewards",            icon: Gift           },
    { labelKey: "admin.banners",    href: "/admin/banners",            icon: Image          },
    { labelKey: "nav.settings",     href: "/admin/settings/payment",   icon: Settings       },
  ];

  const ispNav: NavItem[] = [
    { labelKey: "isp.dashboard", href: "/isp", icon: Globe, exactMatch: true },
    { labelKey: "isp.orders",    href: "/isp/orders", icon: PackageSearch },
  ];

  const navItems = isAdmin ? adminNav : isAgent ? agentNav : isIsp ? ispNav : customerNav;

  if (isLoading) {
    return <div className="min-h-screen bg-background" />;
  }

  function isActive(item: NavItem) {
    if (item.exactMatch) return location === item.href;
    return location === item.href || location.startsWith(item.href + "/");
  }

  function NavLink({ item, mobile = false }: { item: NavItem; mobile?: boolean }) {
    const active = isActive(item);
    return (
      <Link
        href={item.href}
        className={cn(
          "flex items-center gap-3 rounded-md font-medium transition-colors",
          mobile
            ? "px-3 py-2.5 text-sm"
            : "px-3 py-2 text-sm",
          active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-secondary hover:text-foreground",
        )}
      >
        <item.icon className="h-4 w-4 shrink-0" />
        <Bil k={item.labelKey} size={mobile ? "sm" : "sm"} />
      </Link>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 w-full border-b bg-card shadow-sm">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden text-foreground">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 border-r-0 pt-8 flex flex-col">
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>

                {/* Mobile brand header */}
                <Link href={isAuthenticated ? "/orders" : "/"} className="flex items-center gap-3 mb-6 px-2">
                  <span className="flex items-center justify-center bg-black rounded-xl p-2">
                    <DalboLogo className="h-10 w-10" />
                  </span>
                  <span className="flex flex-col">
                    <span className="font-bold text-base leading-tight">Dalbo iyo Faa&apos;iido</span>
                    <span className="text-xs text-muted-foreground">Gaarsiin Bilaash Ah</span>
                  </span>
                </Link>

                <nav className="flex flex-col gap-1 flex-1">
                  {isAuthenticated && navItems.map((item) => (
                    <NavLink key={item.href} item={item} mobile />
                  ))}
                </nav>

                {/* Mobile logout */}
                {isAuthenticated && (
                  <div className="border-t pt-4 mt-auto">
                    <button
                      onClick={() => logout()}
                      className="flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-sm text-destructive hover:bg-destructive/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      <Bil k="nav.logout" size="sm" />
                    </button>
                  </div>
                )}
              </SheetContent>
            </Sheet>

            {/* Desktop Brand */}
            <Link href={isAuthenticated ? "/orders" : "/"} className="hidden md:flex items-center gap-2.5 mr-6">
              <DalboBrand />
            </Link>

            {/* Desktop Nav */}
            {isAuthenticated && (
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => (
                  <NavLink key={item.href} item={item} />
                ))}
              </nav>
            )}
          </div>

          {/* Account menu */}
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="gap-2 px-2 hover:bg-secondary">
                    <div className="h-8 w-8 bg-primary/10 text-primary rounded-full flex items-center justify-center">
                      <User className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-medium hidden sm:inline-block">
                      {user?.firstName || user?.email || "Account"}
                    </span>
                    <ChevronDown className="h-4 w-4 text-muted-foreground hidden sm:inline-block" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {isAdmin && (
                    <div className="px-2 py-1.5">
                      <Bil k="nav.adminAccount" size="xs" />
                    </div>
                  )}
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:bg-destructive/10 cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    <Bil k="nav.logout" size="xs" />
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild>
                <Link href="/login">
                  <Bil k="nav.login" size="sm" />
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}

// Export logo component for use on auth pages
export { DalboLogoFull };
