'use client';

import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  ReferenceLine,
} from 'recharts';
import { BarChart3, PieChart as PieChartIcon, Gauge } from 'lucide-react';
import type { BusinessSnapshot } from '@/lib/types';
import { useDashboard } from '@/lib/dashboard-context';
import { formatCurrency, formatCurrencyFull } from '@/lib/currency';

interface ChartsProps {
  snapshot: BusinessSnapshot;
  salesChannels: string[];
}

const COLORS = {
  primary: '#5B5DF0',
  emerald: '#10B981',
  amber: '#F59E0B',
  rose: '#F43F5E',
  purple: '#8B5CF6',
  cyan: '#06B6D4',
  text: 'var(--foreground)',
  muted: 'var(--muted-foreground)',
  border: 'var(--border)',
  grid: 'rgba(148, 163, 184, 0.18)',
  track: 'rgba(148, 163, 184, 0.12)',
};

const CHANNEL_COLORS = [
  COLORS.primary,
  COLORS.emerald,
  COLORS.amber,
  COLORS.rose,
  COLORS.purple,
  COLORS.cyan,
];

const chartTickStyle = { fill: COLORS.muted, fontSize: 11 };

export function Charts({ snapshot, salesChannels }: ChartsProps) {
  const { currency } = useDashboard();
  const { revenue = 0, expenses = 0, profit = revenue - expenses, profitMargin = 0 } = snapshot || {};

  const safeSalesChannels = Array.isArray(salesChannels) ? salesChannels : [];
  const revenueExpenseData = [
    {
      name: 'Monthly',
      Revenue: revenue,
      Expenses: expenses,
      Profit: profit,
    },
  ];

  const channelData =
    safeSalesChannels.length > 0
      ? safeSalesChannels.map((channel, index) => ({
          name: channel,
          shortName: channel.length > 15 ? `${channel.substring(0, 12)}...` : channel,
          value: Math.max(10, Math.round(100 / safeSalesChannels.length)),
          fill: CHANNEL_COLORS[index % CHANNEL_COLORS.length],
        }))
      : [{ name: 'Primary Channel', shortName: 'Primary Channel', value: 100, fill: COLORS.primary }];

  const normalizedGaugeValue = Math.min(Math.abs(profitMargin), 100);
  const gaugeData = [
    {
      name: 'Margin',
      value: normalizedGaugeValue,
      fill:
        profitMargin >= 20
          ? COLORS.emerald
          : profitMargin >= 10
            ? COLORS.amber
            : COLORS.rose,
    },
  ];

  const marginTone =
    profitMargin >= 20 ? 'text-emerald' : profitMargin >= 10 ? 'text-amber' : 'text-rose';
  const marginLabel =
    profitMargin >= 20 ? 'Healthy margin' : profitMargin >= 0 ? 'Tight margin' : 'Loss-making';

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-card p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={`tooltip-${entry.name}-${index}`} className="text-xs" style={{ color: entry.color }}>
              {entry.name}: {formatCurrencyFull(Number(entry.value ?? 0), currency.symbol)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const PieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-border bg-card p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground">{payload[0].payload.name}</p>
          <p className="text-xs text-muted-foreground">{payload[0].value}% estimated share</p>
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="grid grid-cols-1 lg:grid-cols-3 gap-4"
    >
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Gauge className="h-4 w-4 text-primary" />
          <h4 className="font-semibold text-foreground text-sm">Profit Margin</h4>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              data={gaugeData}
              startAngle={210}
              endAngle={-30}
              innerRadius="65%"
              outerRadius="100%"
              barSize={18}
            >
              <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
              <RadialBar dataKey="value" background={{ fill: COLORS.track }} cornerRadius={999} />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>
        <div className="text-center -mt-14">
          <p className={`text-3xl font-bold ${marginTone}`}>{profitMargin.toFixed(1)}%</p>
          <p className="text-xs text-muted-foreground mt-2">{marginLabel}</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-4 w-4 text-primary" />
          <h4 className="font-semibold text-foreground text-sm">Revenue vs Expenses</h4>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueExpenseData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={chartTickStyle} axisLine={false} tickLine={false} />
              <YAxis
                tick={chartTickStyle}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => formatCurrency(Number(value), currency.symbol)}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(91, 93, 240, 0.08)' }} />
              <ReferenceLine y={0} stroke={COLORS.border} />
              <Bar dataKey="Revenue" fill={COLORS.emerald} radius={[8, 8, 0, 0]} />
              <Bar dataKey="Expenses" fill={COLORS.rose} radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-secondary/40 px-3 py-2">
            <span className="text-muted-foreground">Revenue</span>
            <p className="mt-1 font-semibold text-emerald">
              {formatCurrencyFull(revenue, currency.symbol)}
            </p>
          </div>
          <div className="rounded-lg bg-secondary/40 px-3 py-2">
            <span className="text-muted-foreground">Expenses</span>
            <p className="mt-1 font-semibold text-rose">
              {formatCurrencyFull(expenses, currency.symbol)}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <PieChartIcon className="h-4 w-4 text-primary" />
          <h4 className="font-semibold text-foreground text-sm">Sales Channel Mix</h4>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={channelData}
                dataKey="value"
                nameKey="shortName"
                innerRadius={42}
                outerRadius={72}
                paddingAngle={2}
              >
                {channelData.map((entry, index) => (
                  <Cell key={`cell-${entry.name}-${index}`} fill={entry.fill} stroke="rgba(15, 23, 42, 0.7)" />
                ))}
              </Pie>
              <Tooltip content={<PieTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 space-y-2">
          {channelData.slice(0, 4).map((entry, index) => (
            <div key={`legend-${entry.name}-${index}`} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.fill }} />
                <span className="truncate text-muted-foreground">{entry.name}</span>
              </div>
              <span className="font-medium text-foreground">{entry.value}%</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
