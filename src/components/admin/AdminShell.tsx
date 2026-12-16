"use client";
import { useState } from "react";
import { LogOut, Sparkles } from "lucide-react";
import { Button, PageTitle, Pill } from "@/components/ui/stitch";
import { useAdmin } from "./AdminGate";
import { AssistantDrawer } from "./AssistantDrawer";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, logout, assistant } = useAdmin();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <PageTitle
        eyebrow={
          <>
            <Pill tone="blue">Organiser console</Pill>
            <span className="text-body-sm text-muted">{user.email}</span>
          </>
        }
        title="Admin Panel"
        subtitle="Schedule clashes, approve teams and score matches ball by ball."
        actions={
          <>
            {assistant && (
              <Button variant="secondary" icon={<Sparkles className="h-4 w-4 text-tournament-gold" />} onClick={() => setOpen(true)}>
                AI assistant
              </Button>
            )}
            <Button variant="ghost" icon={<LogOut className="h-4 w-4" />} onClick={logout}>
              Sign out
            </Button>
          </>
        }
      />
      {children}
      {assistant && <AssistantDrawer open={open} onClose={() => setOpen(false)} />}
    </div>
  );
}
