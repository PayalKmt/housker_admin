import Enquiries from './Enquiries.jsx';

// Project interest is a filtered enquiry view — no new API or model needed.
// The `type` pre-filter is passed as a default searchParam on the URL.
export default function ProjectEnquiries() {
  return <Enquiries forceType="project" />;
}
