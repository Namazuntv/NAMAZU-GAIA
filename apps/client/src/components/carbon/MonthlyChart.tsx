import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Locale } from "@namazu/shared";
import { CHART_INK, type ChartMode } from "../../features/carbon/palette";
import { formatAxisTick, formatKg, type MonthlyTotal } from "../../features/carbon/model";

interface MonthlyChartProps {
  data: MonthlyTotal[];
  mode: ChartMode;
  locale: Locale;
  label: string;
  unit: string;
}

/**
 * Serie única: una línea con punto por mes. Sin leyenda (la descripción y la tabla dicen qué se
 * grafica). El tooltip enriquece; la tabla de totales por mes contiene los mismos valores.
 */
export function MonthlyChart({ data, mode, locale, label, unit }: MonthlyChartProps) {
  const ink = CHART_INK[mode];
  return (
    <div role="img" aria-label={label} className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 16, right: 24, bottom: 8, left: 8 }}>
          <CartesianGrid stroke={ink.grid} vertical={false} />
          <XAxis
            dataKey="period"
            stroke={ink.axis}
            tick={{ fill: ink.text, fontSize: 12 }}
            tickLine={false}
          />
          <YAxis
            stroke={ink.axis}
            tick={{ fill: ink.text, fontSize: 12 }}
            tickLine={false}
            width={64}
            tickFormatter={(value: number) => formatAxisTick(value, locale)}
          />
          <Tooltip
            formatter={(value) => [`${formatKg(Number(value), locale)} ${unit}`, label]}
            contentStyle={{ backgroundColor: ink.surface, borderColor: ink.grid }}
          />
          <Line
            type="linear"
            dataKey="totalKgCo2e"
            stroke={ink.line}
            strokeWidth={2}
            dot={{ r: 4, fill: ink.line, stroke: ink.surface, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: ink.line, stroke: ink.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
