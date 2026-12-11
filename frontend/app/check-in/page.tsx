import { PhasePlaceholder } from "@/components/layout/phase-placeholder";

export default function Page() {
  return <PhasePlaceholder title="Store Check-in" description="GPS-verified store visits." phase="Phase 3" endpoint="POST /api/v1/visits/check-in" />;
}
