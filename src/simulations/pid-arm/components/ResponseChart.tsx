"use client";

import { memo } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { SimulationSample } from "@/simulations/pid-arm/types";
import { COLORS } from "./colors";

interface Props {
  data: SimulationSample[];
  maxTorque: number;
}

const fmtT = (t: number) => `${t.toFixed(1)}s`;

/** Angle vs target on top, motor torque below. Memoised so it only redraws when new samples arrive. */
function ResponseChart({ data, maxTorque }: Props) {
  return (
    <div className="space-y-2">
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} syncId="pid" margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
            <CartesianGrid stroke="#f1f5f9" />
            <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={fmtT} hide />
            <YAxis domain={[-90, 90]} ticks={[-90, -45, 0, 45, 90]} tickFormatter={(v) => `${v}°`} fontSize={11} />
            <Tooltip
              labelFormatter={(t) => fmtT(Number(t))}
              formatter={(v) => `${Number(v).toFixed(1)}°`}
              contentStyle={{ fontSize: 12 }}
            />
            <Legend verticalAlign="top" height={24} iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
            <Line
              name="Target"
              dataKey="setpoint"
              stroke={COLORS.target}
              strokeDasharray="6 4"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
              type="stepAfter"
            />
            <Line
              name="Arm angle"
              dataKey="angle"
              stroke={COLORS.arm}
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="h-28">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} syncId="pid" margin={{ top: 5, right: 10, bottom: 0, left: -10 }}>
            <CartesianGrid stroke="#f1f5f9" />
            <XAxis dataKey="t" type="number" domain={["dataMin", "dataMax"]} tickFormatter={fmtT} fontSize={11} />
            <YAxis domain={[-maxTorque, maxTorque]} ticks={[-maxTorque, 0, maxTorque]} fontSize={11} />
            <Tooltip
              labelFormatter={(t) => fmtT(Number(t))}
              formatter={(v) => `${Number(v).toFixed(2)} N·m`}
              contentStyle={{ fontSize: 12 }}
            />
            <Line
              name="Motor torque"
              dataKey="output"
              stroke={COLORS.p}
              strokeWidth={1.5}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default memo(ResponseChart);
