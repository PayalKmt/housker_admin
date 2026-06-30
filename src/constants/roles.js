// Mirrors House-keeper-b/src/constants/roles.js. UI-only — the backend is the
// real enforcement point, this just drives the Team page's form/filter options.

export const ROLES = [
  'super_admin', 'operations_manager', 'case_manager', 'sales_executive',
  'legal_executive', 'field_agent', 'document_executive', 'support_executive',
  'finance_executive',
];

export const ROLE_LABELS = {
  super_admin: 'Super Admin',
  operations_manager: 'Operations Manager',
  case_manager: 'Case Manager',
  sales_executive: 'Sales Executive',
  legal_executive: 'Legal Executive',
  field_agent: 'Field Agent',
  document_executive: 'Document Executive',
  support_executive: 'Support Executive',
  finance_executive: 'Finance Executive',
};

export const PERMISSIONS = [
  'enquiry:view_all', 'enquiry:view_assigned', 'enquiry:create', 'enquiry:update', 'enquiry:assign', 'enquiry:convert',
  'case:view_all', 'case:view_assigned', 'case:update', 'case:assign',
  'document:view', 'document:upload', 'document:verify',
  'field:view', 'field:upload_report', 'field:publish_report',
  'project:view', 'project:manage', 'jd:view', 'jd:manage',
  'user:view', 'user:manage', 'team:view', 'team:manage',
  'message:view', 'message:send',
  'notification:view', 'notification:send',
  'payment:view', 'payment:change_status',
  'settings:manage', 'service:manage', 'audit:view',
  'record:delete',
];

export const PERMISSION_LABELS = {
  'enquiry:view_all': 'Enquiries — view all',
  'enquiry:view_assigned': 'Enquiries — view assigned',
  'enquiry:create': 'Enquiries — create',
  'enquiry:update': 'Enquiries — update',
  'enquiry:assign': 'Enquiries — assign',
  'enquiry:convert': 'Enquiries — convert to case',
  'case:view_all': 'Cases — view all',
  'case:view_assigned': 'Cases — view assigned',
  'case:update': 'Cases — update',
  'case:assign': 'Cases — assign',
  'document:view': 'Documents — view',
  'document:upload': 'Documents — upload',
  'document:verify': 'Documents — verify',
  'field:view': 'Field ops — view',
  'field:upload_report': 'Field ops — upload report',
  'field:publish_report': 'Field ops — publish report',
  'project:view': 'Projects — view',
  'project:manage': 'Projects — manage',
  'jd:view': 'Joint development — view',
  'jd:manage': 'Joint development — manage',
  'user:view': 'Users — view',
  'user:manage': 'Users — manage',
  'team:view': 'Team — view',
  'team:manage': 'Team — manage',
  'message:view': 'Messaging — view',
  'message:send': 'Messaging — send',
  'notification:view': 'Notifications — view',
  'notification:send': 'Notifications — send',
  'payment:view': 'Payments — view',
  'payment:change_status': 'Payments — change status',
  'settings:manage': 'Settings — manage',
  'service:manage': 'Services — manage',
  'audit:view': 'Audit log — view',
  'record:delete': 'Hard delete records',
};

export const TEAM_STATUSES = ['active', 'blocked'];
