import { Card, Button } from "@/components/ui/stitch";

export default function NotFound() {
  return (
    <Card className="mx-auto mt-6 flex max-w-md flex-col items-center gap-2 p-8 text-center">
      <p className="font-headline text-display-lg text-royal-blue nums">0 (0)</p>
      <h1 className="text-title-lg font-semibold">Out for a duck — page not found</h1>
      <p className="text-body-md text-muted">That page isn&apos;t on the scorecard.</p>
      <Button href="/" className="mt-3">
        Back to Live Score
      </Button>
    </Card>
  );
}
