import type { ReactNode } from "react";
import { BookOpen, HelpCircle, Lightbulb, AlertTriangle } from "lucide-react";

type CalloutType = "concept" | "why" | "insight" | "warning";

interface CalloutBoxProps {
  type: CalloutType;
  title: string;
  children: ReactNode;
}

const calloutConfig: Record<
  CalloutType,
  {
    icon: typeof BookOpen;
    borderColor: string;
    iconColor: string;
    bgColor: string;
  }
> = {
  concept: {
    icon: BookOpen,
    borderColor: "border-l-blue-500",
    iconColor: "text-blue-400",
    bgColor: "bg-gray-800/80",
  },
  why: {
    icon: HelpCircle,
    borderColor: "border-l-purple-500",
    iconColor: "text-purple-400",
    bgColor: "bg-gray-800/80",
  },
  insight: {
    icon: Lightbulb,
    borderColor: "border-l-amber-500",
    iconColor: "text-amber-400",
    bgColor: "bg-gray-800/80",
  },
  warning: {
    icon: AlertTriangle,
    borderColor: "border-l-red-500",
    iconColor: "text-red-400",
    bgColor: "bg-gray-900/80",
  },
};

function CalloutBox({ type, title, children }: CalloutBoxProps) {
  const config = calloutConfig[type];
  const Icon = config.icon;

  return (
    <div
      className={`${config.bgColor} ${config.borderColor} border-l-4 rounded-r-lg p-4 my-4`}
    >
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-5 h-5 ${config.iconColor}`} />
        <h4 className="text-sm font-semibold text-gray-100">{title}</h4>
      </div>
      <div className="text-sm text-gray-300 leading-relaxed">{children}</div>
    </div>
  );
}

export default CalloutBox;
