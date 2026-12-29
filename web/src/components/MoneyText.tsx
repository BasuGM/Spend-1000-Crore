import { money } from "../helpers/report.ts";

interface MoneyTextProps {
  amount: number;
  short?: boolean;
  className?: string;
}

export function MoneyText({ amount, short = false, className }: MoneyTextProps) {
  const formatted = money(amount, short);
  const exact = short ? money(amount, false) : undefined;
  return (
    <span
      className={className ? `money nowrap ${className}` : "money nowrap"}
      title={exact}
      aria-label={exact}
    >
      {formatted}
    </span>
  );
}
