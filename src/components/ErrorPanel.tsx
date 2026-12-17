"use client";
import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { Button, Card } from "@/components/ui/stitch";

/**
 * Shared route error UI. `autoRetry` quietly re-renders the segment once after a short delay, so a
 * transient glitch never leaves the user on a dead page.
 */
export function ErrorPanel({ error, reset, autoRetry }: { error: Error & { digest?: string }; reset: () => void; autoRetry?: boolean }) {
  useEffect(() => {
    console.error(error);
    if (!autoRetry) return;
    const key = "im-auto-retry";
    if (sessionStorage.getItem(key) === location.pathname) return;
    sessionStorage.setItem(key, location.pathname);
    const t = setTimeout(reset, 1200);
    return () => clearTimeout(t);
  }, [error, reset, autoRetry]);

  return (
    <Card className="mx-auto mt-6 flex w-full max-w-md flex-col items-center gap-3 p-8 text-center">
      <h1 className="font-headline text-headline-lg text-royal-blue">Something slipped</h1>
      <p className="text-body-md text-muted">A temporary problem interrupted this page. Your data is safe.</p>
      <Button icon={<RotateCw className="h-4 w-4" />} onClick={reset}>
        Try again
      </Button>
    </Card>
  );
}
