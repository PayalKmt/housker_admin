// Mirrors House-keeper-b/src/constants/statuses.js (enquiry slice). UI-only —
// the backend re-validates every transition, this just drives form/filter options.

export const ENQUIRY_TYPES = [
  'service', 'project', 'joint_development', 'support', 'callback', 'referral', 'document_review',
];

export const ENQUIRY_SOURCES = [
  'user_service_request', 'project_interest', 'joint_development',
  'support', 'callback', 'referral', 'document_review', 'admin_manual',
];

export const ENQUIRY_STATUSES = [
  'new', 'assigned', 'contacted', 'awaiting_details', 'qualified',
  'converted', 'closed_not_interested', 'closed_duplicate', 'spam_invalid',
];

export const ENQUIRY_STATUS_LABELS = {
  new: 'New',
  assigned: 'Assigned',
  contacted: 'Contacted',
  awaiting_details: 'Awaiting Details',
  qualified: 'Qualified',
  converted: 'Converted',
  closed_not_interested: 'Closed — Not Interested',
  closed_duplicate: 'Closed — Duplicate',
  spam_invalid: 'Spam / Invalid',
};

export const ENQUIRY_STATUS_BADGE = {
  new: 'badge-blue',
  assigned: 'badge-blue',
  contacted: 'badge-amber',
  awaiting_details: 'badge-amber',
  qualified: 'badge-green',
  converted: 'badge-green',
  closed_not_interested: 'badge-grey',
  closed_duplicate: 'badge-grey',
  spam_invalid: 'badge-red',
};

// Allowed next statuses per current status. "converted" is intentionally
// excluded here — that transition only happens via the dedicated convert
// action, never the generic status PATCH.
export const ENQUIRY_STATUS_TRANSITIONS = {
  new: ['assigned', 'contacted', 'spam_invalid', 'closed_not_interested'],
  assigned: ['contacted', 'awaiting_details', 'qualified', 'closed_not_interested', 'spam_invalid'],
  contacted: ['awaiting_details', 'qualified', 'closed_not_interested'],
  awaiting_details: ['contacted', 'qualified', 'closed_not_interested'],
  qualified: ['closed_not_interested'],
  converted: [],
  closed_not_interested: ['new', 'assigned'],
  closed_duplicate: [],
  spam_invalid: [],
};

export const CONVERTIBLE_STATUSES = ['contacted', 'qualified'];

export const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

export const PRIORITY_BADGE = {
  low: 'badge-grey',
  normal: 'badge-blue',
  high: 'badge-amber',
  urgent: 'badge-red',
};
