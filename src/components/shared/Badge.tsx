import type { ReactNode } from "react";

type BadgeColor = "green" | "blue" | "purple" | "orange" | "gray" | "red" | "amber";

interface BadgeProps {
  children: ReactNode;
  color?: BadgeColor;
}

const colorMap: Record<BadgeColor, string> = {
  green: "bg-green-900/60 text-green-300",
  blue: "bg-blue-900/60 text-blue-300",
  purple: "bg-purple-900/60 text-purple-300",
  orange: "bg-orange-900/60 text-orange-300",
  gray: "bg-gray-700 text-gray-300",
  red: "bg-red-900/60 text-red-300",
  amber: "bg-amber-900/60 text-amber-300",
};

function Badge({ children, color = "gray" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colorMap[color]}`}
    >
      {children}
    </span>
  );
}

export default Badge;
