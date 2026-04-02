'use client';

import { motion } from 'framer-motion';
import { ShieldAlert } from 'lucide-react';
import type { RiskItem } from '@/lib/types';

interface RiskWatchlistProps {
  risks: RiskItem[];
}

function levelStyle(level: RiskItem['level']) {
  switch (level) {
    case 'High':
      return 'border-rose/30 bg-rose/5 text-rose';
    case 'Medium':
      return 'border-amber/30 bg-amber/5 text-amber';
    default:
      return 'border-emerald/30 bg-emerald/5 text-emerald';
  }
}

export function RiskWatchlist({ risks }: RiskWatchlistProps) {
  const safeRisks = risks || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45 }}
      className="rounded-xl border border-border bg-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-amber/10">
          <ShieldAlert className="h-5 w-5 text-amber" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Risk Watchlist</h3>
          <p className="text-sm text-muted-foreground">Issues to monitor and mitigate early</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {safeRisks.map((risk, index) => (
          <motion.div
            key={`${risk.title}-${index}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 + index * 0.08 }}
            className={`rounded-xl border p-4 ${levelStyle(risk.level)}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-semibold text-foreground">{risk.title}</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {risk.description}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-current/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
                {risk.level}
              </span>
            </div>

            <div className="mt-4 rounded-lg bg-background/70 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Mitigation
              </p>
              <p className="mt-1 text-sm text-foreground/90 leading-relaxed">{risk.mitigation}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
