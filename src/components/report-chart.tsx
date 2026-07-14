"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export interface ChartPoint {
  label: string; // "01/2026"
  thu: number; // doanh thu ghi nhận
  chi: number; // chi lương GV
  loiNhuan: number;
}

// Màu đã kiểm chứng theo dataviz skill (categorical slots), 1 trục (đều VND).
const COLORS = {
  thu: "#2a78d6", // blue — doanh thu ghi nhận
  chi: "#e34948", // red — chi lương
  loiNhuan: "#1baf7a", // aqua — lợi nhuận
};

function fmtShort(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1_000_000_000) return (v / 1_000_000_000).toFixed(1) + " tỷ";
  if (abs >= 1_000_000) return (v / 1_000_000).toFixed(0) + " tr";
  if (abs >= 1_000) return (v / 1_000).toFixed(0) + "k";
  return String(v);
}

function fmtFull(v: number): string {
  return new Intl.NumberFormat("vi-VN").format(v) + "đ";
}

export function ReportChart({ data }: { data: ChartPoint[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
          barGap={2}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e1e0d9" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: "#898781", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#c3c2b7" }}
          />
          <YAxis
            tickFormatter={fmtShort}
            tick={{ fill: "#898781", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={48}
          />
          <Tooltip
            formatter={(value) => fmtFull(Number(value))}
            contentStyle={{
              borderRadius: 8,
              border: "1px solid rgba(11,11,11,0.10)",
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar
            dataKey="thu"
            name="Doanh thu ghi nhận"
            fill={COLORS.thu}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="chi"
            name="Chi lương GV"
            fill={COLORS.chi}
            radius={[4, 4, 0, 0]}
          />
          <Bar
            dataKey="loiNhuan"
            name="Lợi nhuận"
            fill={COLORS.loiNhuan}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
