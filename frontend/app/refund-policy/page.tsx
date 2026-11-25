import PolicyPage from "../components/PolicyPage";
import { policyUpdated, refundSections } from "../utils/policy-content";

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      title="Refund Policy"
      intro="Jeevan Wellness products are non-refundable once an order is placed and processed."
      sections={refundSections}
      updated={policyUpdated}
    />
  );
}
