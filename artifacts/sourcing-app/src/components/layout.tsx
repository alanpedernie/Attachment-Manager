import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/contexts/cart-context";
import {
  PackageSearch, LayoutDashboard, ListOrdered,
  LogOut, Menu, User, ChevronDown, Users, Settings, DollarSign,
  Briefcase, UserCheck, TrendingUp, Link2, FileText, CreditCard, Share2, Star,
  ShoppingBag, Tag, Gift, Image, Globe, Plus, Home, Store, ShieldAlert, Bookmark, ShoppingCart,
  Handshake,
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

// ── Cart icon ──────────────────────────────────────────────────────────────────
function CartIcon() {
  const { count } = useCart();
  return (
    <Link href="/cart">
      <button className="relative p-2 rounded-full hover:bg-muted transition-colors">
        <ShoppingCart className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>
    </Link>
  );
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
  const [location, navigate] = useLocation();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  const isAdmin = user?.role === "admin";
  const isAgent = ["agent", "senior_agent", "staff"].includes(user?.role ?? "");
  const isIsp = user?.role === "international_sourcing_partner";
  const isCustomer = isAuthenticated && !isAdmin && !isAgent && !isIsp;

  const customerNav: NavItem[] = [
    { labelKey: "nav.home",       href: "/",           icon: Home,          exactMatch: true },
    { labelKey: "nav.dashboard",  href: "/dashboard",  icon: LayoutDashboard, exactMatch: true },
    { labelKey: "nav.myOrders",   href: "/orders",     icon: PackageSearch  },
    { labelKey: "nav.newOrder",   href: "/orders/new", icon: Plus           },
    { labelKey: "nav.gallery",    href: "/gallery",    icon: ShoppingBag    },
    { labelKey: "nav.saved",      href: "/saved",      icon: Bookmark,      exactMatch: true },
    { labelKey: "nav.agents",     href: "/agents",     icon: Star           },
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
    { labelKey: "admin.banners",       href: "/admin/banners",              icon: Image          },
    { labelKey: "nav.settings",        href: "/admin/settings/payment",    icon: Settings       },
  ];

  const ispNav: NavItem[] = [
    { labelKey: "isp.dashboard",      href: "/isp",                  icon: Globe,         exactMatch: true },
    { labelKey: "isp.orders",         href: "/isp/orders",           icon: PackageSearch  },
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
          isAdmin
            ? active
              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              : "text-muted-foreground hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/20"
            : active
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-secondary hover:text-foreground",
        )}
      >
        <item.icon className="h-4 w-4 shrink-0" />
        <Bil k={item.labelKey} size={mobile ? "sm" : "sm"} />
      </Link>
    );
  }

  // Customer mobile bottom nav tabs (5 key actions)
  const customerBottomNav = [
    { icon: Home,         labelSo: "Hoyga",    labelEn: "Home",      href: "/",           exact: true  },
    { icon: PackageSearch,labelSo: "Dalabaad", labelEn: "Orders",    href: "/orders",     exact: false },
    { icon: Plus,         labelSo: "Cusub",    labelEn: "New",       href: "/orders/new", exact: true  },
    { icon: Store,        labelSo: "Ganacsi",  labelEn: "Gallery",   href: "/gallery",    exact: false },
    { icon: LayoutDashboard, labelSo: "Guddi", labelEn: "Dashboard", href: "/dashboard",  exact: true  },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Admin Banner — shown in header for admin users, persistent on all admin pages */}
      {isAdmin && (
        <div className="bg-red-700 text-white px-4 py-1.5 flex items-center justify-center gap-2 text-xs font-bold sticky top-0 z-50">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          ADMIN VIEW — MAAMULKA KALIYA — Not visible to customers or agents
        </div>
      )}

      {/* Top Navbar */}
      <header className={cn(
        "sticky z-40 w-full border-b shadow-sm",
        isAdmin ? "top-[30px] bg-red-950/5 dark:bg-red-950/20 border-red-200 dark:border-red-900" : "top-0 bg-card",
      )}>
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className={cn("md:hidden", isAdmin ? "text-red-700 hover:bg-red-100 dark:hover:bg-red-950/30" : "text-foreground")}>
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className={cn("w-72 border-r-0 pt-8 flex flex-col", isAdmin && "border-r-2 border-red-200 dark:border-red-800")}>
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>

                {/* Admin indicator inside mobile sheet */}
                {isAdmin && (
                  <div className="bg-red-700 text-white text-xs font-bold px-3 py-2 rounded-lg mx-2 mb-4 flex items-center gap-2">
                    <ShieldAlert className="h-3.5 w-3.5" /> ADMIN PANEL — MAAMULKA
                  </div>
                )}

                {/* Mobile brand header */}
                <Link href={isAuthenticated ? (isAdmin ? "/admin" : isAgent ? "/agent" : "/dashboard") : "/"} className="flex items-center gap-3 mb-6 px-2">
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
                      onClick={() => handleLogout()}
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
            <Link href={isAuthenticated ? (isAdmin ? "/admin" : isAgent ? "/agent" : "/dashboard") : "/"} className="hidden md:flex items-center gap-2.5 mr-6">
              <DalboBrand />
              {isAdmin && (
                <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-700 text-white text-[10px] font-bold ml-1">
                  <ShieldAlert className="h-3 w-3" /> ADMIN
                </span>
              )}
              {isAgent && (
                <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-bold ml-1">
                  WAKIIL
                </span>
              )}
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

          {/* Public links — visible to everyone on desktop */}
          {!isAuthenticated && (
            <nav className="hidden md:flex items-center gap-1 mr-2">
              <Link href="/gallery" className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md hover:bg-secondary transition-colors">
                Gallery
              </Link>
              <Link href="/partners" className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md hover:bg-secondary transition-colors">
                <Handshake className="h-3.5 w-3.5" />
                Our Partners
              </Link>
              <Link href="/agents" className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-md hover:bg-secondary transition-colors">
                Agents
              </Link>
            </nav>
          )}

          {/* Account menu */}
          <div className="flex items-center gap-2">
            {/* Cart icon — visible to everyone */}
            <CartIcon />
            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className={cn(
                    "gap-2 px-2",
                    isAdmin ? "hover:bg-red-100 dark:hover:bg-red-950/30" : "hover:bg-secondary",
                  )}>
                    <div className={cn(
                      "h-8 w-8 rounded-full flex items-center justify-center",
                      isAdmin ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-primary/10 text-primary",
                    )}>
                      {isAdmin ? <ShieldAlert className="h-4 w-4" /> : <User className="h-4 w-4" />}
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
                      {isAdmin && (
                        <p className="text-[10px] font-bold text-red-600 uppercase tracking-wide mt-0.5">Admin Account</p>
                      )}
                      {isAgent && (
                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wide mt-0.5">Agent Account</p>
                      )}
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleLogout()} className="text-destructive focus:bg-destructive/10 cursor-pointer">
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
      <main className={cn(
        "flex-1 container mx-auto px-4 py-8",
        isCustomer && "pb-24 md:pb-8", // extra bottom padding for mobile bottom nav
      )}>
        {children}
      </main>

      {/* Customer Mobile Bottom Navigation */}
      {isCustomer && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border shadow-lg safe-area-bottom">
          <div className="flex items-stretch h-16">
            {customerBottomNav.map(({ icon: Icon, labelSo, labelEn, href, exact }) => {
              const active = exact ? location === href : location.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex-1 flex flex-col items-center justify-center gap-0.5 text-center transition-colors min-w-0",
                    href === "/orders/new"
                      ? active
                        ? "text-primary"
                        : "text-muted-foreground"
                      : active
                      ? "text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {href === "/orders/new" ? (
                    <div className={cn(
                      "h-10 w-10 rounded-full flex items-center justify-center transition-colors",
                      active ? "bg-primary" : "bg-primary",
                    )}>
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                  ) : (
                    <>
                      <Icon className={cn(
                        "h-5 w-5 transition-colors",
                        active ? "text-primary" : "text-muted-foreground",
                      )} />
                      <span className="text-[10px] font-medium leading-none">{labelSo}</span>
                      <span className="text-[8px] text-muted-foreground/70 leading-none">{labelEn}</span>
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

// Export logo component for use on auth pages
export { DalboLogoFull };
