// Left-sidebar module list (spec 13.1). Each item declares the permission that
// gates it; null means visible to any authenticated team member. Routes for most
// modules are Phase-1 placeholders and get fleshed out in later phases.

export const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [
      { to: '/', label: 'Dashboard', icon: 'grid', perm: null, end: true },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/enquiries', label: 'Unified Enquiry Center', icon: 'inbox', perm: 'enquiry:view_all', altPerm: 'enquiry:view_assigned' },
      { to: '/cases', label: 'Cases', icon: 'folder', perm: 'case:view_all', altPerm: 'case:view_assigned' },
      { to: '/documents', label: 'Documents', icon: 'file', perm: 'document:view' },
      { to: '/field-ops', label: 'Field Operations', icon: 'map', perm: 'field:view' },
    ],
  },
  {
    title: 'Growth',
    items: [
      { to: '/projects', label: 'Projects', icon: 'building', perm: 'project:view' },
      { to: '/project-enquiries', label: 'Project Enquiries', icon: 'inbox', perm: 'enquiry:view_all', altPerm: 'enquiry:view_assigned' },
    ],
  },
  {
    title: 'Content',
    items: [
      { to: '/home-content', label: 'Home Content', icon: 'video', perm: 'settings:manage' },
      { to: '/services', label: 'Services', icon: 'cog', perm: 'settings:manage' },
    ],
  },
  {
    title: 'People',
    items: [
      { to: '/users', label: 'Users', icon: 'users', perm: 'user:view' },
      { to: '/team', label: 'Team', icon: 'shield', perm: 'team:view' },
    ],
  },
  {
    title: 'Communication',
    items: [
      { to: '/messaging', label: 'Messaging', icon: 'chat', perm: 'message:view' },
      { to: '/notifications', label: 'Notifications', icon: 'bell', perm: 'notification:view' },
    ],
  },
  {
    title: 'Finance & Admin',
    items: [
      { to: '/payments', label: 'Payments', icon: 'card', perm: 'payment:view' },
      { to: '/audit-logs', label: 'Audit Log', icon: 'clock', perm: 'audit:view' },
    ],
  },
];
