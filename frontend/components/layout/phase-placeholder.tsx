import { Hammer } from "lucide-react";
import { Card, EmptyState } from "@/components/ui/primitives";
import { PageHeader } from "./page-header";

export function PhasePlaceholder({ title, description, phase, endpoint }: { title: string; description: string; phase: string; endpoint: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card>
        <EmptyState icon={<Hammer className="h-5 w-5" />} title={`Planned for ${phase}`}
          description={`This page is not built yet. It will use ${endpoint}.`} />
      </Card>
    </>
  );
}
