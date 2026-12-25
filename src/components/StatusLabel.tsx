import type { TopicStatus } from "../types";

interface StatusLabelProps {
  status: TopicStatus;
}

const STATUS_STYLES: Record<TopicStatus, string> = {
  "Not started": "text-[#57544D]",
  Weak: "text-[#B91C1C]",
  Okay: "text-[#B45309]",
  Strong: "text-[#15803D]",
};

export function StatusLabel({ status }: StatusLabelProps) {
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${STATUS_STYLES[status]}`}>
      {status}
    </span>
  );
}
