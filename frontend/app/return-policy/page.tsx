import PolicyPage from "../components/PolicyPage";
import { policyUpdated, returnSections } from "../utils/policy-content";

export default function ReturnPolicyPage() {
  return (
    <PolicyPage
      title="Returns and Exchange Policy"
      intro="Jeevan Wellness products are non-returnable and cannot be exchanged after delivery."
      sections={returnSections}
      updated={policyUpdated}
    />
  );
}
