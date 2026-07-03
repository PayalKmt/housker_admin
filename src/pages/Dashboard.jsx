import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContext.js';
import { getEnquiryStats } from '../api/enquiries.js';
import { getUserStats } from '../api/users.js';
import { getCaseStats } from '../api/cases.js';
import { getPaymentStats } from '../api/payments.js';
import './Dashboard.css';

const METRICS = [
  { label: 'Total Users', to: '/users', hint: 'NRK / KP / Landowner / Buyer', perm: 'user:view', statKey: 'totalUsers' },
  { label: 'New Enquiries Today', to: '/enquiries?status=new&range=today', hint: 'Lead inbox', accent: true, perm: 'enquiry:view_all', statKey: 'newEnquiriesToday' },
  { label: 'Pending Follow-ups', to: '/enquiries?due=overdue', hint: 'Overdue highlighted', perm: 'enquiry:view_all', statKey: 'pendingFollowUps' },
  { label: 'Active Cases', to: '/cases', hint: 'By service type', perm: 'case:view_all', statKey: 'activeCases' },
  { label: 'Cases Awaiting User Docs', to: '/cases?status=awaiting_user', hint: 'Operations', perm: 'case:view_all' },
  { label: 'Field Visits Today', to: '/field-ops?range=today', hint: 'Agent coordination', perm: 'field:view' },
  { label: 'Reports Pending Review', to: '/field-ops?approvalStatus=under_review', hint: 'Approve before publish', perm: 'field:view' },
  { label: 'Documents Pending Verification', to: '/documents?status=pending_review', hint: 'Document team', perm: 'document:view' },
  { label: 'Project Enquiries', to: '/project-enquiries', hint: 'Business development' },
  { label: 'Joint Development Enquiries', to: '/joint-development', hint: 'Landowner pipeline' },
  { label: 'Payments Pending', to: '/payments?status=unpaid', hint: 'Outstanding invoices', perm: 'payment:view', statKey: 'paymentsPending' },
];

export default function Dashboard() {
  const { member, can } = useAuth();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const [stats, setStats] = useState({});

  useEffect(() => {
    const fetches = [];

    if (can('enquiry:view_all') || can('enquiry:view_assigned')) {
      fetches.push(
        getEnquiryStats()
          .then((d) => setStats((s) => ({ ...s, newEnquiriesToday: d.newEnquiriesToday, pendingFollowUps: d.pendingFollowUps })))
          .catch(() => {}),
      );
    }

    if (can('user:view')) {
      fetches.push(
        getUserStats()
          .then((d) => setStats((s) => ({ ...s, totalUsers: d.total })))
          .catch(() => {}),
      );
    }

    if (can('case:view_all') || can('case:view_assigned')) {
      fetches.push(
        getCaseStats()
          .then((d) => {
            const active = Object.entries(d.byStatus || {})
              .filter(([k]) => !['completed', 'cancelled', 'closed'].includes(k))
              .reduce((acc, [, v]) => acc + v, 0);
            setStats((s) => ({ ...s, activeCases: active }));
          })
          .catch(() => {}),
      );
    }

    if (can('payment:view')) {
      fetches.push(
        getPaymentStats()
          .then((d) => setStats((s) => ({ ...s, paymentsPending: d.byStatus?.unpaid?.count ?? 0 })))
          .catch(() => {}),
      );
    }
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
            <span className="metric-value">{m.statKey && stats[m.statKey] !== undefined ? stats[m.statKey] : '—'}</span>
            <span className="metric-hint">{m.hint}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
