"use client";
import { useState } from "react";
import { LogOut, Sparkles } from "lucide-react";
import { useAdmin } from "./AdminGate";
import { AssistantDrawer } from "./AssistantDrawer";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, logout, assistant } = useAdmin();
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="display text-3xl font-bold uppercase">Admin panel</h1>
          <p className="text-sm text-muted">{user.email}</p>
        </div>
        <div className="flex gap-2">
          {assistant && (
            <button className="btn-ghost" onClick={() => setOpen(true)}>
              <Sparkles className="h-4 w-4 text-violet-500" /> AI assistant
            </button>
          )}
          <button className="btn-ghost" onClick={logout} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
      {children}
      {assistant && <AssistantDrawer open={open} onClose={() => setOpen(false)} />}
    </div>
  );
}
