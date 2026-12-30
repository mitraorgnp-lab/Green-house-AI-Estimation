import type { LucideIcon } from "lucide-react";

export function SectionHeading({
  icon: Icon, eyebrow, children, action,
}: {
  icon: LucideIcon;
  eyebrow?: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="ae-heading">
      <span className="ae-heading-icon"><Icon size={20} aria-hidden /></span>
      <div>
        {eyebrow && <p>{eyebrow}</p>}
        <h2>{children}</h2>
      </div>
      {action && <div className="ae-heading-action">{action}</div>}
    </div>
  );
}
