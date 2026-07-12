import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { Layout } from '@/components/layout';

// Pages
import Home from '@/pages/home';
import MyOrders from '@/pages/orders/index';
import NewOrder from '@/pages/orders/new';
import OrderDetail from '@/pages/orders/detail';
import AdminDashboard from '@/pages/admin/dashboard';
import AdminOrders from '@/pages/admin/orders/index';
import AdminOrderDetail from '@/pages/admin/orders/detail';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      
      <Route path="/orders">
        <Layout><MyOrders /></Layout>
      </Route>
      <Route path="/orders/new">
        <Layout><NewOrder /></Layout>
      </Route>
      <Route path="/orders/:id">
        <Layout><OrderDetail /></Layout>
      </Route>

      <Route path="/admin">
        <Layout><AdminDashboard /></Layout>
      </Route>
      <Route path="/admin/orders">
        <Layout><AdminOrders /></Layout>
      </Route>
      <Route path="/admin/orders/:id">
        <Layout><AdminOrderDetail /></Layout>
      </Route>

      <Route><Layout><NotFound /></Layout></Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
