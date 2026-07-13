import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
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

      {/* Customer-authenticated routes */}
      <Route path="/orders">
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

      <Route><Layout><NotFound /></Layout></Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
