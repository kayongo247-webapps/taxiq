'use client';
import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

/**
 * Lazily-loaded recharts primitives, in one place.
 *
 * WHY THIS FILE EXISTS
 * recharts 2.x declares `defaultProps` with widened types (`legendType: string`
 * where the prop is `LegendType | undefined`, `layout: string` where it is
 * `'horizontal' | 'vertical'`, and so on). next/dynamic's `Loader<P>` rejects
 * those, producing TS2345 on every `dynamic(() => import('recharts')...)` call.
 * Five components were each repeating the same broken pattern and the errors
 * were only invisible because next.config has `typescript.ignoreBuildErrors`.
 *
 * The incompatibility is in recharts' own type declarations, not in our usage,
 * so the assertion is confined to this module rather than sprinkled across
 * components. Every chart imports from here and stays fully typed at its own
 * call site.
 *
 * ssr:false is retained: recharts measures the DOM to size itself, and server
 * rendering it produces a 0×0 chart that then jumps on hydration.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyProps = any;

const lazy = (pick: (m: typeof import('recharts')) => unknown) =>
  dynamic(() => import('recharts').then((m) => pick(m) as ComponentType<AnyProps>), { ssr: false });

export const ResponsiveContainer = lazy((m) => m.ResponsiveContainer);
export const AreaChart = lazy((m) => m.AreaChart);
export const Area = lazy((m) => m.Area);
export const BarChart = lazy((m) => m.BarChart);
export const Bar = lazy((m) => m.Bar);
export const LineChart = lazy((m) => m.LineChart);
export const Line = lazy((m) => m.Line);
export const RadialBarChart = lazy((m) => m.RadialBarChart);
export const RadialBar = lazy((m) => m.RadialBar);
export const PieChart = lazy((m) => m.PieChart);
export const Pie = lazy((m) => m.Pie);
export const Cell = lazy((m) => m.Cell);
export const XAxis = lazy((m) => m.XAxis);
export const YAxis = lazy((m) => m.YAxis);
export const CartesianGrid = lazy((m) => m.CartesianGrid);
export const RechartsTooltip = lazy((m) => m.Tooltip);
export const Legend = lazy((m) => m.Legend);
export const ReferenceLine = lazy((m) => m.ReferenceLine);
