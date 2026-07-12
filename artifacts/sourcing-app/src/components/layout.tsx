import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { 
  PackageSearch, LayoutDashboard, ListOrdered, 
  LogOut, Menu, User, Ship, ChevronDown, Users, Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  const [location] = useLocation();

  const isAdmin = user?.role === "admin";

  const customerNav = [
    { label: "My Orders", href: "/orders", icon: PackageSearch },
    { label: "New Order", href: "/orders/new", icon: ListOrdered },
  ];

  const adminNav = [
    { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { label: "All Orders", href: "/admin/orders", icon: PackageSearch },
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Settings", href: "/admin/settings/payment", icon: Settings },
  ];

  const navItems = isAdmin ? adminNav : customerNav;

  if (isLoading) {
    return <div className="min-h-screen bg-background" />;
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
              <SheetContent side="left" className="w-64 border-r-0 pt-10">
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                <Link href={isAuthenticated ? "/orders" : "/"} className="flex items-center gap-2 mb-8 px-2">
                  <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
                    <Ship className="h-5 w-5" />
                  </div>
                  <span className="font-bold text-lg tracking-tight">Sourcing Pro</span>
                </Link>
                <nav className="flex flex-col gap-2">
                  {isAuthenticated && navItems.map((item) => {
                    const active = location === item.href || (location.startsWith(item.href) && item.href !== "/admin");
                    return (
                      <Link 
                        key={item.href} 
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                          active 
                            ? "bg-primary/10 text-primary" 
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        )}
                      >
                        <item.icon className="h-4 w-4" />
                        {item.label}
                      </Link>
                    )
                  })}
                </nav>
              </SheetContent>
            </Sheet>

            {/* Desktop Brand */}
            <Link href={isAuthenticated ? "/orders" : "/"} className="hidden md:flex items-center gap-2 mr-6">
              <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
                <Ship className="h-5 w-5" />
              </div>
              <span className="font-bold text-lg tracking-tight">Sourcing Pro</span>
            </Link>

            {/* Desktop Nav */}
            {isAuthenticated && (
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const active = location === item.href || (location.startsWith(item.href) && item.href !== "/admin");
                  return (
                    <Link 
                      key={item.href} 
                      href={item.href}
                      className={cn(
                        "px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-2",
                        active 
                          ? "bg-primary/10 text-primary" 
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
            )}
          </div>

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
                    <div className="px-2 py-1.5 text-xs font-semibold text-primary uppercase tracking-wider">
                      Admin Account
                    </div>
                  )}
                  <DropdownMenuItem onClick={() => logout()} className="text-destructive focus:bg-destructive/10 cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild>
                <Link href="/login">Log in</Link>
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
