import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

export function PageHeader({ title, description, actions, eyebrow }: { title: string; description?: React.ReactNode; actions?: React.ReactNode; eyebrow?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 animate-fade-up">
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow && <Text type="label" color="accent">{eyebrow}</Text>}
        <Heading level={1} type="display-3" textWrap="balance">{title}</Heading>
        {description && <Text color="secondary">{description}</Text>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function SectionTitle({ icon: Icon, title, action }: { icon: React.ComponentType<{ className?: string }>; title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-accent-muted text-accent">
          <Icon className="h-4 w-4" />
        </span>
        <Heading level={2}>{title}</Heading>
      </span>
      {action}
    </div>
  );
}
