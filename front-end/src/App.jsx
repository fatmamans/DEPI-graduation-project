import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { I18nProvider } from './context/I18nContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import ProtectedRoute from './components/layout/ProtectedRoute.jsx';
import LandingPage from './pages/LandingPage.jsx';
import NotFoundPage, { RouteError } from './pages/NotFoundPage.jsx';

// Everything except the landing page is code-split so first load stays small.
const page = (loader, exportName = 'default') => ({
  lazy: async () => ({ Component: (await loader())[exportName] }),
});
const withProps = (loader, props) => ({
  lazy: async () => { const C = (await loader()).default; return { Component: () => <C {...props} /> }; },
});

const router = createBrowserRouter([
  {
    element: <><Outlet /><ScrollRestoration /></>,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <LandingPage /> },
      { path: '/templates', ...withProps(() => import('./pages/create/TemplatePickerPage.jsx'), { mode: 'public' }) },
      { path: '/templates/:slug', ...withProps(() => import('./pages/create/TemplatePreviewPage.jsx'), { mode: 'public' }) },
      { path: '/login', ...withProps(() => import('./pages/auth/AuthPage.jsx'), { mode: 'login' }) },
      { path: '/signup', ...withProps(() => import('./pages/auth/AuthPage.jsx'), { mode: 'signup' }) },
      { path: '/forgot-password', ...withProps(() => import('./pages/auth/AuthPage.jsx'), { mode: 'forgot' }) },
      { path: '/reset-password', ...withProps(() => import('./pages/auth/AuthPage.jsx'), { mode: 'reset' }) },
      { path: '/p/:slug', ...page(() => import('./pages/public/PublicPortfolioPage.jsx')) },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: '/app',
            ...page(() => import('./components/layout/DashboardLayout.jsx')),
            children: [
              { index: true, ...page(() => import('./pages/dashboard/DashboardHome.jsx')) },
              { path: 'profile', ...page(() => import('./pages/dashboard/ProfilePage.jsx')) },
              { path: 'drafts', ...withProps(() => import('./pages/dashboard/PortfolioListPage.jsx'), { kind: 'drafts' }) },
              { path: 'portfolios', ...withProps(() => import('./pages/dashboard/PortfolioListPage.jsx'), { kind: 'published' }) },
              { path: 'plan', ...page(() => import('./pages/dashboard/PlanPage.jsx')) },
              { path: 'settings', ...page(() => import('./pages/dashboard/SettingsPage.jsx')) },
            ],
          },
          {
            path: '/app/create',
            ...page(() => import('./components/layout/CreateLayout.jsx')),
            children: [
              { index: true, ...page(() => import('./pages/create/CreateHub.jsx')) },
              { path: 'templates', ...withProps(() => import('./pages/create/TemplatePickerPage.jsx'), { mode: 'app' }) },
              { path: 'templates/:slug', ...withProps(() => import('./pages/create/TemplatePreviewPage.jsx'), { mode: 'app' }) },
              { path: 'info', ...page(() => import('./pages/create/CreateInfoPage.jsx')) },
              { path: 'ai', ...page(() => import('./pages/create/AiGeneratorPage.jsx')) },
            ],
          },
          {
            path: '/app/portfolios/:id',
            ...page(() => import('./components/layout/CreateLayout.jsx')),
            children: [
              { path: 'edit', ...page(() => import('./pages/dashboard/EditorPage.jsx')) },
              { path: 'preview', ...page(() => import('./pages/dashboard/PreviewPage.jsx')) },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={router} />
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
