"use client";
import { useState } from "react";
import { LogOut, Sparkles } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Avatar } from "@astryxdesign/core/Avatar";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAdmin } from "./AdminGate";
import { AssistantDrawer } from "./AssistantDrawer";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, logout, assistant } = useAdmin();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Organiser console"
        title="Admin panel"
        description={
          <span className="inline-flex items-center gap-2">
            <Avatar name={user.displayName || user.email || "Admin"} src={user.photoURL ?? undefined} size="xsm" tooltip={false} />
            {user.email}
          </span>
        }
        actions={
          <>
            {assistant && <Button label="AI assistant" variant="secondary" icon={<Icon icon={Sparkles} color="purple" />} onClick={() => setOpen(true)} />}
            <IconButton label="Sign out" tooltip="Sign out" variant="secondary" icon={<Icon icon={LogOut} />} onClick={logout} />
          </>
        }
      />
      {children}
      {assistant && <AssistantDrawer open={open} onClose={() => setOpen(false)} />}
    </div>
  );
}
