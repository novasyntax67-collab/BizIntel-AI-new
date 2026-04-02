'use client';

import { motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import type { KeyProblem } from '@/lib/types';

interface KeyProblemsProps {
  problems: KeyProblem[];
}

function severityStyle(severity: KeyProblem['severity']) {
  switch (severity) {
    case 'High':
      return 'border-rose/30 bg-rose/5 text-rose';
    case 'Medium':
      return 'border-amber/30 bg-amber/5 text-amber';
    default:
      return 'border-emerald/30 bg-emerald/5 text-emerald';
  }
}

export function KeyProblems({ problems }: KeyProblemsProps) {
  const safeProblems = problems || [];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35 }}
      className="rounded-xl border border-border bg-card p-6"
    >
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-rose/10">
          <AlertTriangle className="h-5 w-5 text-rose" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-foreground">Key Problems</h3>
          <p className="text-sm text-muted-foreground">Main barriers affecting current performance</p>
        </div>
      </div>

      <div className="space-y-4">
        {safeProblems.map((problem, index) => (
          <motion.div
            key={`${problem.title}-${index}`}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + index * 0.08 }}
            className={`rounded-xl border p-4 ${severityStyle(problem.severity)}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="font-semibold text-foreground">{problem.title}</h4>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {problem.description}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-current/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide">
                {problem.severity}
              </span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
