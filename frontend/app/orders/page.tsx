import { PhasePlaceholder } from "@/components/layout/phase-placeholder";

export default function Page() {
  return <PhasePlaceholder title="Orders" description="Place and review retailer orders." phase="Phase 4" endpoint="POST /api/v1/orders (no order-history endpoint exists yet)" />;
}
