import { clamp } from "../../engine/formulas";

type ProgressBarProps = {
  value: number;
  max: number;
  variant?: "xp" | "activity" | "subtle" | "gold";
  label?: string;
  className?: string;
};

export function ProgressBar({
  value,
  max,
  variant = "xp",
  label,
  className = "",
}: ProgressBarProps) {
  const percent = max <= 0 ? 100 : clamp((value / max) * 100, 0, 100);
  return (
    <div
      className={`progress progress--${variant} ${className}`.trim()}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-label={label}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}
