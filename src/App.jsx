import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Placeholder from './pages/Placeholder.jsx';

// Module pages are Phase-1 placeholders; each is filled in during its phase.
const MODULES = [
  { path: 'enquiries', title: 'Unified Enquiry Center', phase: 'Phase 2', description: 'The master inbox for every enquiry from every source.' },
  { path: 'cases', title: 'Cases', phase: 'Phase 3', description: 'Execution unit and user-facing tracker for accepted services.' },
  { path: 'documents', title: 'Documents', phase: 'Phase 4', description: 'Secure vault, verification queue and category manager.' },
  { path: 'field-ops', title: 'Field Operations', phase: 'Phase 4', description: 'Field visits, geotagged media and report approval.' },
  { path: 'projects', title: 'Projects', phase: 'Phase 6', description: 'Our Projects content and project enquiry leads.' },
  { path: 'joint-development', title: 'Joint Development', phase: 'Phase 6', description: 'Landowner partnership pipeline.' },
  { path: 'users', title: 'Users', phase: 'Phase 3', description: 'App users, KYC, linked cases and documents.' },
  { path: 'team', title: 'Team & Roles', phase: 'Phase 3', description: 'Staff accounts, role permissions and workload.' },
  { path: 'messaging', title: 'Messaging', phase: 'Phase 5', description: 'Case chat, support inbox and canned replies.' },
  { path: 'notifications', title: 'Notifications', phase: 'Phase 5', description: 'Templates, history and manual broadcast.' },
  { path: 'payments', title: 'Payments', phase: 'Phase 7', description: 'Payment records, invoices and receipts.' },
  { path: 'settings', title: 'Settings', phase: 'Phase 6', description: 'Services, forms, banners, legal pages, SLA and audit logs.' },
];

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={(
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        )}
      >
        <Route index element={<Dashboard />} />
        {MODULES.map((m) => (
          <Route
            key={m.path}
            path={m.path}
            element={<Placeholder title={m.title} phase={m.phase} description={m.description} />}
          />
        ))}
      </Route>
    </Routes>
  );
}
