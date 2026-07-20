import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { useEffect } from 'react';
import { Layout } from '@/components/layout';
import { RequireAuth } from '@/components/require-auth';
import { AuthProvider } from '@/contexts/auth-context';

// Pages
import Home from '@/pages/home';
import Login from '@/pages/login';
import Register from '@/pages/register';
import ForgotPassword from '@/pages/forgot-password';
import ResetPassword from '@/pages/reset-password';
import MyOrders from '@/pages/orders/index';
import NewOrder from '@/pages/orders/new';
import OrderDetail from '@/pages/orders/detail';
import AdminDashboard from '@/pages/admin/dashboard';
import AdminOrders from '@/pages/admin/orders/index';
import AdminOrderDetail from '@/pages/admin/orders/detail';
import AdminUsers from '@/pages/admin/users';
import AdminPaymentSettings from '@/pages/admin/settings/payment';
import AdminBrandingSettings from '@/pages/admin/settings/branding';
import AdminAgents from '@/pages/admin/agents/index';
import AdminAgentDetail from '@/pages/admin/agents/detail';
import AdminMoneyCenter from '@/pages/admin/money-center';
import AdminSupplierSettlements from '@/pages/admin/supplier-settlements';
import AdminShippingSettlements from '@/pages/admin/shipping-settlements';
import AdminProducts from '@/pages/admin/products';
import AdminDiscounts from '@/pages/admin/discounts';
import AdminRewards from '@/pages/admin/rewards';
import AdminBanners from '@/pages/admin/banners';
import AdminEmailFailures from '@/pages/admin/email-failures';
import GalleryPage from '@/pages/gallery/index';
import GalleryProductPage from '@/pages/gallery/product';
// Public content pages
import About from '@/pages/about';
import Customers from '@/pages/customers';
import AgentsProgramme from '@/pages/agents-programme';
import FAQ from '@/pages/faq';
import Contact from '@/pages/contact';
import Privacy from '@/pages/legal/privacy';
import Terms from '@/pages/legal/terms';
import CustomerTerms from '@/pages/legal/customer-terms';
import AgentTerms from '@/pages/legal/agent-terms';
import RefundPolicy from '@/pages/legal/refund-policy';
// Customer dashboard
import CustomerDashboard from '@/pages/customer/dashboard';
import SavedProducts from '@/pages/saved';
// Agent pages
import BecomeAgent from '@/pages/become-agent';
import StartYourBusiness from '@/pages/start-your-business';
import AdminBusinessRequests from '@/pages/admin/business-requests';
import AgentsPage from '@/pages/agents';
import AgentLeaderboard from '@/pages/agents/leaderboard';
import AgentPublicProfile from '@/pages/agents/profile';
import TrustSafety from '@/pages/trust-safety';
import IspDashboard from '@/pages/isp/dashboard';
import IspOrderDetail from '@/pages/isp/orders/detail';
import TrackRequest from '@/pages/track';
import AgentDashboard from '@/pages/agent/dashboard';
import AgentCustomers from '@/pages/agent/customers';
import AgentOrders from '@/pages/agent/orders/index';
import AgentNewOrder from '@/pages/agent/orders/new';
import AgentEarnings from '@/pages/agent/earnings';
import AgentPayouts from '@/pages/agent/payouts';
import AgentAgreement from '@/pages/agent/agreement';
import AgentReferral from '@/pages/agent/referral';
import RewardsPage from '@/pages/rewards';
import CartPage from '@/pages/cart';
import CheckoutPage from '@/pages/checkout';
import Partners from '@/pages/partners';
import PartnerDetail from '@/pages/partner-detail';
import AdminPartners from '@/pages/admin/partners';
import { CartProvider } from '@/contexts/cart-context';

/** Immediate client-side redirect — renders nothing */
function RedirectTo({ href }: { href: string }) {
  const [, navigate] = useLocation();
  useEffect(() => { navigate(href, { replace: true }); }, []);
  return null;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/forgot-password" component={ForgotPassword} />
      <Route path="/reset-password" component={ResetPassword} />
      <Route path="/become-agent" component={BecomeAgent} />
      <Route path="/trust-safety" component={TrustSafety} />
      <Route path="/agents/leaderboard" component={AgentLeaderboard} />
      <Route path="/agents/:agentId" component={AgentPublicProfile} />
      <Route path="/agents" component={AgentsPage} />
      <Route path="/about" component={About} />
      <Route path="/customers" component={Customers} />
      <Route path="/agents-programme" component={AgentsProgramme} />
      <Route path="/faq" component={FAQ} />
      <Route path="/contact" component={Contact} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/terms" component={Terms} />
      <Route path="/customer-terms" component={CustomerTerms} />
      <Route path="/agent-terms" component={AgentTerms} />
      <Route path="/refund-policy" component={RefundPolicy} />
      <Route path="/start-your-business" component={StartYourBusiness} />

      {/* Customer dashboard */}
      <Route path="/dashboard">
        <Layout>
          <RequireAuth><CustomerDashboard /></RequireAuth>
        </Layout>
      </Route>

      {/* Saved / favorited products */}
      <Route path="/saved">
        <Layout>
          <RequireAuth><SavedProducts /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/rewards">
        <Layout>
          <RewardsPage />
        </Layout>
      </Route>
      <Route path="/cart">
        <Layout>
          <CartPage />
        </Layout>
      </Route>
      <Route path="/checkout">
        <Layout>
          <CheckoutPage />
        </Layout>
      </Route>

      {/* /orders redirects to /dashboard — kept for legacy bookmarks */}
      <Route path="/orders">
        <RedirectTo href="/dashboard" />
      </Route>
      {/* Full order list — linked from dashboard */}
      <Route path="/my-orders">
        <Layout>
          <RequireAuth><MyOrders /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/orders/new">
        <Layout>
          <RequireAuth><NewOrder /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/orders/:id">
        <Layout>
          <RequireAuth><OrderDetail /></RequireAuth>
        </Layout>
      </Route>

      {/* ISP routes */}
      <Route path="/isp/orders/:id">
        <Layout>
          <RequireAuth isp><IspOrderDetail /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/isp/orders">
        <Layout>
          <RequireAuth isp><IspDashboard /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/isp">
        <Layout>
          <RequireAuth isp><IspDashboard /></RequireAuth>
        </Layout>
      </Route>

      {/* Agent routes */}
      <Route path="/agent">
        <Layout>
          <RequireAuth agent><AgentDashboard /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/agent/customers">
        <Layout>
          <RequireAuth agent><AgentCustomers /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/agent/orders/new">
        <Layout>
          <RequireAuth agent><AgentNewOrder /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/agent/orders">
        <Layout>
          <RequireAuth agent><AgentOrders /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/agent/earnings">
        <Layout>
          <RequireAuth agent><AgentEarnings /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/agent/payouts">
        <Layout>
          <RequireAuth agent><AgentPayouts /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/agent/agreement">
        <Layout>
          <RequireAuth agent><AgentAgreement /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/agent/referral">
        <Layout>
          <RequireAuth agent><AgentReferral /></RequireAuth>
        </Layout>
      </Route>

      {/* Admin-only routes */}
      <Route path="/admin">
        <Layout>
          <RequireAuth admin><AdminDashboard /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/orders">
        <Layout>
          <RequireAuth admin><AdminOrders /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/orders/:id">
        <Layout>
          <RequireAuth admin><AdminOrderDetail /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/users">
        <Layout>
          <RequireAuth admin><AdminUsers /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/agents/:id">
        <Layout>
          <RequireAuth admin><AdminAgentDetail /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/agents">
        <Layout>
          <RequireAuth admin><AdminAgents /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/money-center">
        <Layout>
          <RequireAuth admin><AdminMoneyCenter /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/supplier-settlements">
        <Layout>
          <RequireAuth admin><AdminSupplierSettlements /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/shipping-settlements">
        <Layout>
          <RequireAuth admin><AdminShippingSettlements /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/products">
        <Layout>
          <RequireAuth admin><AdminProducts /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/discounts">
        <Layout>
          <RequireAuth admin><AdminDiscounts /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/rewards">
        <Layout>
          <RequireAuth admin><AdminRewards /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/banners">
        <Layout>
          <RequireAuth admin><AdminBanners /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/business-requests">
        <Layout>
          <RequireAuth admin><AdminBusinessRequests /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/partners">
        <Layout>
          <RequireAuth admin><AdminPartners /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/email-failures">
        <Layout>
          <RequireAuth admin><AdminEmailFailures /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/settings/payment">
        <Layout>
          <RequireAuth admin><AdminPaymentSettings /></RequireAuth>
        </Layout>
      </Route>
      <Route path="/admin/settings/branding">
        <Layout>
          <RequireAuth admin><AdminBrandingSettings /></RequireAuth>
        </Layout>
      </Route>

      {/* Public image request tracking — no auth required */}
      <Route path="/track/:ref">
        <Layout><TrackRequest /></Layout>
      </Route>

      {/* Partners pages */}
      <Route path="/partners/:slug">
        <Layout><PartnerDetail /></Layout>
      </Route>
      <Route path="/partners">
        <Layout><Partners /></Layout>
      </Route>

      {/* Public gallery — no auth required */}
      <Route path="/gallery/:slug">
        <Layout><GalleryProductPage /></Layout>
      </Route>
      <Route path="/gallery">
        <Layout><GalleryPage /></Layout>
      </Route>

      <Route><Layout><NotFound /></Layout></Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
