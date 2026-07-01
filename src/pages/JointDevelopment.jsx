import Enquiries from './Enquiries.jsx';

// JD is a filtered enquiry view — no new API or model needed.
// The `type` pre-filter is passed as a default searchParam on the URL.
export default function JointDevelopment() {
  return <Enquiries forceType="joint_development" />;
}
