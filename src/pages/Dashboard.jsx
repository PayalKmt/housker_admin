import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContext.js';
import { getEnquiryStats } from '../api/enquiries.js';
import './Dashboard.css';

// Dashboard metric tiles from spec 7.2. Each tile is clickable and deep-links to a
// filtered list. Tiles with a valueKey are wired to live data (see useEffect
// below); the rest remain placeholders until their APIs land in later phases.
const METRICS = [
  { label: 'Total Users', to: '/users', hint: 'NRK / KP / Landowner / Buyer' },
  { label: 'New Enquiries Today', to: '/enquiries?status=new&range=today', hint: 'Lead inbox', accent: true, valueKey: 'newEnquiriesToday' },
  { label: 'Pending Follow-ups', to: '/enquiries?due=overdue', hint: 'Overdue highlighted', valueKey: 'pendingFollowUps' },
  { label: 'Active Cases', to: '/cases?status=active', hint: 'By service type' },
  { label: 'Cases Awaiting User Docs', to: '/cases?blocker=docs', hint: 'Operations' },
  { label: 'Field Visits Today', to: '/field-ops?range=today', hint: 'Agent coordination' },
  { label: 'Reports Pending Review', to: '/field-ops?status=under_review', hint: 'Approve before publish' },
  { label: 'Documents Pending Verification', to: '/documents?status=pending_review', hint: 'Document team' },
  { label: 'Project Enquiries', to: '/projects?tab=leads', hint: 'Business development' },
  { label: 'Joint Development Enquiries', to: '/joint-development', hint: 'Landowner pipeline' },
  { label: 'Payments Pending', to: '/payments?status=unpaid', hint: 'Outstanding invoices' },
];

export default function Dashboard() {
  const { member, can } = useAuth();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (!can('enquiry:view_all') && !can('enquiry:view_assigned')) return;
    getEnquiryStats().then(setStats).catch(() => setStats(null));
  }, [can]);

  return (
    <div className="dashboard">
      <div className="page-head">
        <div>
          <h1>{greeting}, {member?.name?.split(' ')[0]}</h1>
          <p className="page-sub">Operational snapshot — every tile links to its filtered list.</p>
        </div>
      </div>

      <div className="metric-grid">
        {METRICS.map((m) => (
          <Link key={m.label} to={m.to} className={`metric-tile card${m.accent ? ' accent' : ''}`}>
            <span className="metric-label">{m.label}</span>
            <span className="metric-value">{m.valueKey && stats ? stats[m.valueKey] : '—'}</span>
            <span className="metric-hint">{m.hint}</span>
          </Link>
        ))}
      </div>

      <div className="phase-note card">
        <strong>Phase 1 foundation is live.</strong>
        <span>
          Auth, role-based access, secure file storage and the full data model are in place.
          Metric counts populate as the Enquiry, Case and Document APIs are built in Phases 2–4.
        </span>
      </div>
    </div>
  );
}
