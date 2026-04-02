'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  ReferenceLine,
} from 'recharts';
import { Sliders, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import type { BusinessSnapshot } from '@/lib/types';
import { useDashboard } from '@/lib/dashboard-context';
import { formatCurrency, formatCurrencyFull } from '@/lib/currency';

interface ScenarioSimulatorProps {
  snapshot: BusinessSnapshot;
}

const chartTickStyle = { fill: 'var(--muted-foreground)', fontSize: 11 };

function getMarginTone(value: number) {
  if (value >= 20) return 'text-emerald';
  if (value >= 0) return 'text-amber';
  return 'text-rose';
}

export function ScenarioSimulator({ snapshot }: ScenarioSimulatorProps) {
  const { revenue = 0, expenses = 0 } = snapshot || {};

  const { currency } = useDashboard();
  const [revenueAdjustment, setRevenueAdjustment] = useState(0);
  const [expenseReduction, setExpenseReduction] = useState(0);

  const projectedData = useMemo(() => {
    const months = ['Current', 'Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6'];

    return months.map((month, index) => {
      const progressFactor = index / (months.length - 1);
      const projectedRevenue = revenue * (1 + (revenueAdjustment / 100) * progressFactor);
      const projectedExpenses = expenses * (1 - (expenseReduction / 100) * progressFactor);
      const projectedProfit = projectedRevenue - projectedExpenses;
      const projectedMargin = projectedRevenue > 0 ? (projectedProfit / projectedRevenue) * 100 : 0;

      return {
        month,
        revenue: Math.round(projectedRevenue),
        expenses: Math.round(projectedExpenses),
        profit: Math.round(projectedProfit),
        margin: Math.round(projectedMargin * 10) / 10,
      };
    });
  }, [revenue, expenses, revenueAdjustment, expenseReduction]);

  const finalData = projectedData[projectedData.length - 1];
  const currentData = projectedData[0];

  const marginChange = finalData.margin - currentData.margin;
  const profitChange = finalData.profit - currentData.profit;
  const minMargin = Math.min(...projectedData.map((item) => item.margin));
  const maxMargin = Math.max(...projectedData.map((item) => item.margin));
  const padding = Math.max(8, Math.ceil((maxMargin - minMargin) * 0.15));
  const yDomain: [number, number] = [Math.floor(minMargin - padding), Math.ceil(maxMargin + padding)];

  const CustomTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: Array<{ name: string; value: number; color: string; dataKey?: string }>;
    label?: string;
  }) => {
    if (active && payload && payload.length) {
      const point = projectedData.find((item) => item.month === label);

      return (
        <div className="rounded-lg border border-border bg-card p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground mb-2">{label}</p>
          {point && (
            <>
              <p className="text-xs text-muted-foreground">
                Revenue: {formatCurrencyFull(point.revenue, currency.symbol)}
              </p>
              <p className="text-xs text-muted-foreground">
                Expenses: {formatCurrencyFull(point.expenses, currency.symbol)}
              </p>
              <p className="text-xs text-muted-foreground">
                Profit: {formatCurrencyFull(point.profit, currency.symbol)}
              </p>
            </>
          )}
          {payload.map((entry, index) => (
            <p key={`sim-tooltip-${entry.name}-${index}`} className="text-xs mt-1" style={{ color: entry.color }}>
              {entry.name}: {entry.dataKey === 'margin' ? `${entry.value}%` : formatCurrencyFull(entry.value, currency.symbol)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6 }}
      className="rounded-xl border border-border bg-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-primary/10">
          <Sliders className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Scenario Simulator</h3>
          <p className="text-sm text-muted-foreground">Project your margin with adjustments</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald" />
                Revenue Increase
              </label>
              <span className="text-sm font-bold text-emerald">+{revenueAdjustment}%</span>
            </div>
            <Slider
              value={[revenueAdjustment]}
              onValueChange={([value]) => setRevenueAdjustment(value)}
              max={50}
              step={1}
              className="py-2"
            />
            <p className="text-xs text-muted-foreground">
              Projected: {formatCurrencyFull(revenue * (1 + revenueAdjustment / 100), currency.symbol)}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-rose" />
                Expense Reduction
              </label>
              <span className="text-sm font-bold text-rose">-{expenseReduction}%</span>
            </div>
            <Slider
              value={[expenseReduction]}
              onValueChange={([value]) => setExpenseReduction(value)}
              max={30}
              step={1}
              className="py-2"
            />
            <p className="text-xs text-muted-foreground">
              Projected: {formatCurrencyFull(expenses * (1 - expenseReduction / 100), currency.symbol)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border bg-secondary/40 p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Current Profit</p>
              <p className={`mt-2 text-lg font-semibold ${currentData.profit >= 0 ? 'text-emerald' : 'text-rose'}`}>
                {formatCurrency(currentData.profit, currency.symbol)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-secondary/40 p-3">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Projected Profit</p>
              <p className={`mt-2 text-lg font-semibold ${finalData.profit >= 0 ? 'text-emerald' : 'text-rose'}`}>
                {formatCurrency(finalData.profit, currency.symbol)}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-secondary/50 border border-border">
            <h4 className="text-sm font-semibold text-foreground mb-3">6-Month Impact</h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Margin Change</span>
                <span className={`text-sm font-bold ${marginChange >= 0 ? 'text-emerald' : 'text-rose'}`}>
                  {marginChange >= 0 ? '+' : ''}
                  {marginChange.toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Profit Change</span>
                <span className={`text-sm font-bold ${profitChange >= 0 ? 'text-emerald' : 'text-rose'}`}>
                  {profitChange >= 0 ? '+' : ''}
                  {formatCurrencyFull(profitChange, currency.symbol)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border mt-2">
                <span className="text-xs text-muted-foreground">Final Margin</span>
                <span className={`text-sm font-bold ${getMarginTone(finalData.margin)}`}>
                  {finalData.margin.toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="mb-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border border-border bg-secondary/30 p-3">
              <p className="text-xs text-muted-foreground">Current Margin</p>
              <p className={`mt-1 text-xl font-semibold ${getMarginTone(currentData.margin)}`}>
                {currentData.margin.toFixed(1)}%
              </p>
            </div>
            <div className="rounded-lg border border-border bg-secondary/30 p-3">
              <p className="text-xs text-muted-foreground">Projected Revenue</p>
              <p className="mt-1 text-xl font-semibold text-foreground">
                {formatCurrency(finalData.revenue, currency.symbol)}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-secondary/30 p-3">
              <p className="text-xs text-muted-foreground">Projected Expenses</p>
              <p className="mt-1 text-xl font-semibold text-foreground">
                {formatCurrency(finalData.expenses, currency.symbol)}
              </p>
            </div>
          </div>

          <div className="h-72 rounded-xl border border-border/60 bg-gradient-to-b from-primary/8 to-transparent p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={projectedData} margin={{ top: 12, right: 16, left: 8, bottom: 4 }}>
                <defs>
                  <linearGradient id="marginFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5B5DF0" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#5B5DF0" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(148, 163, 184, 0.18)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={chartTickStyle}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={chartTickStyle}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `${value}%`}
                  domain={yDomain}
                />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={0} stroke="rgba(148, 163, 184, 0.3)" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="margin"
                  name="Margin"
                  stroke="#5B5DF0"
                  strokeWidth={3}
                  fill="url(#marginFill)"
                  dot={{ r: 3, fill: '#5B5DF0', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#5B5DF0' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap gap-3 mt-4 justify-center">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-xs">
              <div className="w-2 h-2 rounded-full bg-emerald" />
              <span className="text-muted-foreground">Current Margin:</span>
              <span className="font-medium text-foreground">{currentData.margin.toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-xs">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-muted-foreground">Projected Margin:</span>
              <span className="font-medium text-foreground">{finalData.margin.toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary text-xs">
              <Wallet className="h-3 w-3 text-primary" />
              <span className="text-muted-foreground">Projected Profit:</span>
              <span className="font-medium text-foreground">
                {formatCurrency(finalData.profit, currency.symbol)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
