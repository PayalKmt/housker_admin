import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Team from './pages/Team.jsx';
import AuditLog from './pages/AuditLog.jsx';
import Enquiries from './pages/Enquiries.jsx';
import Users from './pages/Users.jsx';
import Cases from './pages/Cases.jsx';
import Documents from './pages/Documents.jsx';
import FieldOps from './pages/FieldOps.jsx';
import Messaging from './pages/Messaging.jsx';
import Notifications from './pages/Notifications.jsx';
import Payments from './pages/Payments.jsx';
import Projects from './pages/Projects.jsx';
import ProjectEnquiries from './pages/ProjectEnquiries.jsx';
import Settings from './pages/Settings.jsx';
import JointDevelopment from './pages/JointDevelopment.jsx';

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
        <Route path="enquiries" element={<Enquiries />} />
        <Route path="team" element={<Team />} />
        <Route path="audit-logs" element={<AuditLog />} />
        <Route path="users" element={<Users />} />
        <Route path="cases" element={<Cases />} />
        <Route path="documents" element={<Documents />} />
        <Route path="field-ops" element={<FieldOps />} />
        <Route path="messaging" element={<Messaging />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="payments" element={<Payments />} />
        <Route path="projects" element={<Projects />} />
        <Route path="project-enquiries" element={<ProjectEnquiries />} />
        <Route path="settings" element={<Settings />} />
        <Route path="joint-development" element={<JointDevelopment />} />
      </Route>
    </Routes>
  );
}
