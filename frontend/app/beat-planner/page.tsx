import { PhasePlaceholder } from "@/components/layout/phase-placeholder";

export default function Page() {
  return <PhasePlaceholder title="Beat Planner" description="Daily route and outlet visit status." phase="Phase 2" endpoint="GET /api/v1/reps/:repId/beat-plan" />;
}
