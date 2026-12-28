import { cn } from "@/lib/utils";
import Bee from "./Bee";

interface NoticeProps {
  title: string;
  /** use h1 when this is the whole page */
  as?: "h1" | "h2" | "p";
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

/** Empty, missing and failed states. */
const Notice = ({ title, as: Title = "h2", children, action, className }: NoticeProps) => (
  <div className={cn("flex flex-col items-start gap-5 rounded-lg bg-white p-6 sm:flex-row sm:p-8", className)}>
    <Bee name={title} edge className="w-24 shrink-0" />
    <div className="min-w-0">
      <Title className="font-pixel text-[28px] leading-tight">{title}</Title>
      {children && <div className="mt-2 max-w-prose text-soft">{children}</div>}
      {action && <div className="mt-5 flex flex-wrap gap-2">{action}</div>}
    </div>
  </div>
);

export default Notice;
