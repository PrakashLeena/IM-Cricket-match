import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";

export default function NotFound() {
  return (
    <Card padding={6} className="glass mx-auto mt-10 max-w-md">
      <EmptyState
        icon={<span className="display text-5xl text-accent">0 (0)</span>}
        title="Out for a duck — page not found"
        description="That page isn't on the scorecard."
        actions={<Button label="Back to live scores" variant="primary" href="/" />}
      />
    </Card>
  );
}
