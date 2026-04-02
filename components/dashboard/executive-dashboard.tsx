'use client';

import { DashboardHeader } from './dashboard-header';
import { KPICards } from './kpi-cards';
import { HealthScore } from './health-score';
import { Charts } from './charts';
import { ActionPlan } from './action-plan';
import { MarketInsights } from './market-insights';
import { Recommendations } from './recommendations';
import { ScenarioSimulator } from './scenario-simulator';
import { KeyProblems } from './key-problems';
import { RiskWatchlist } from './risk-watchlist';
import { SupervityOutputs, hasPreviewableSupervityOutputs } from './supervity-outputs';
import type { BusinessInputs, DashboardData } from '@/lib/types';

interface ExecutiveDashboardProps {
  data: DashboardData;
}

export function ExecutiveDashboard({ data }: ExecutiveDashboardProps) {
  const {
    inputs,
    snapshot,
    healthScore,
    diagnosis,
    marketInsights,
    actionPlan,
    recommendations,
    keyProblems,
    risks,
    supervityOutputs,
  } = data || {};

  const safeInputs: Partial<BusinessInputs> = inputs ?? {};
  const safeSalesChannels = Array.isArray(safeInputs.sales_channel) ? safeInputs.sales_channel : [];
  const showSupervityAssets = hasPreviewableSupervityOutputs(supervityOutputs);

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader inputs={safeInputs} />

      <main id="report" className="container mx-auto px-4 py-6 space-y-6">
        <section>
          <KPICards snapshot={snapshot} />
        </section>

        <section>
          <HealthScore healthScore={healthScore} diagnosis={diagnosis} />
        </section>

        <section>
          <KeyProblems problems={keyProblems} />
        </section>

        <section>
          <Charts snapshot={snapshot} salesChannels={safeSalesChannels} />
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ActionPlan actionPlan={actionPlan} />
          <MarketInsights insights={marketInsights} />
        </div>

        <section>
          <Recommendations recommendations={recommendations} />
        </section>

        <section>
          <RiskWatchlist risks={risks} />
        </section>

        <section>
          <ScenarioSimulator snapshot={snapshot} />
        </section>

        {showSupervityAssets && (
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-foreground">Generated Assets</h2>
              <p className="text-sm text-muted-foreground">
                Visual artifacts returned directly by Supervity.
              </p>
            </div>
            <SupervityOutputs outputs={supervityOutputs!} />
          </section>
        )}

        <footer className="text-center py-8 border-t border-border mt-8">
          <p className="text-sm text-muted-foreground">
            Generated on{' '}
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Powered by BizIntel AI</p>
        </footer>
      </main>
    </div>
  );
}
