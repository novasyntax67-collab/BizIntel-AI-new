import type {
  ActionPlanWeek,
  BusinessInputs,
  DashboardData,
  HealthScore,
  KeyProblem,
  MarketInsight,
  RiskItem,
  StrategicRecommendation,
} from './types';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function parseJsonString(value: string): unknown {
  const trimmed = value.trim();
  if (!trimmed) return value;
  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return value;
    }
  }
  return value;
}

function normalizeUnknown(value: unknown): unknown {
  if (typeof value === 'string') {
    const parsed = parseJsonString(value);
    if (parsed !== value) return normalizeUnknown(parsed);
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeUnknown(item));
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [key, normalizeUnknown(nestedValue)])
    );
  }

  return value;
}

function collectObjects(value: unknown, bag: UnknownRecord[] = []): UnknownRecord[] {
  if (Array.isArray(value)) {
    value.forEach((item) => collectObjects(item, bag));
    return bag;
  }

  if (isRecord(value)) {
    bag.push(value);
    Object.values(value).forEach((item) => collectObjects(item, bag));
  }

  return bag;
}

function findFirstValue(sources: UnknownRecord[], keys: string[]): unknown {
  const normalizedKeys = keys.map((key) => normalizeKey(key));

  for (const source of sources) {
    for (const key of keys) {
      if (key in source && source[key] !== undefined && source[key] !== null) {
        return source[key];
      }
    }

    for (const [sourceKey, sourceValue] of Object.entries(source)) {
      if (sourceValue === undefined || sourceValue === null) continue;
      if (normalizedKeys.includes(normalizeKey(sourceKey))) {
        return sourceValue;
      }
    }
  }
  return undefined;
}

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const match = value.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    const parsed = match ? Number(match[0]) : Number.NaN;
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function asString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return undefined;
}

function dedupeStrings(items: string[]): string[] {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function collectTextSnippets(value: unknown, depth = 0): string[] {
  if (depth > 4 || value === undefined || value === null) return [];

  const direct = asString(value);
  if (direct) return [direct];

  if (Array.isArray(value)) {
    return dedupeStrings(value.flatMap((item) => collectTextSnippets(item, depth + 1)));
  }

  if (!isRecord(value)) return [];

  const preferredKeys = [
    'summary',
    'description',
    'detail',
    'details',
    'analysis',
    'report',
    'overview',
    'justification',
    'diagnosticJustification',
    'strategicIndustrySummary',
    'rootCauseAnalysis',
    'businessImpact',
    'expectedStrategicImpact',
    'strategicImplementationRoadmap',
    'mitigationStrategy',
    'mitigation',
    'title',
    'name',
    'heading',
    'problem',
    'issue',
    'threat',
    'opportunity',
  ];

  const preferredValues = preferredKeys.flatMap((key) => collectTextSnippets(value[key], depth + 1));
  if (preferredValues.length) return dedupeStrings(preferredValues);

  return dedupeStrings(Object.values(value).flatMap((item) => collectTextSnippets(item, depth + 1)));
}

function asText(value: unknown): string | undefined {
  const snippets = collectTextSnippets(value);
  if (!snippets.length) return undefined;
  return snippets.join(' ').replace(/\s+/g, ' ').trim();
}

function asStringArray(value: unknown): string[] | undefined {
  if (Array.isArray(value)) {
    const items = value
      .map((item) => asString(item))
      .filter((item): item is string => Boolean(item));
    return items.length ? items : undefined;
  }

  if (typeof value === 'string') {
    const items = value
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);
    return items.length ? items : undefined;
  }

  if (isRecord(value)) {
    const items = dedupeStrings(Object.values(value).flatMap((item) => collectTextSnippets(item)));
    return items.length ? items : undefined;
  }

  return undefined;
}

function pickNumber(sources: UnknownRecord[], keys: string[], fallback: number): number {
  const value = asNumber(findFirstValue(sources, keys));
  return value ?? fallback;
}

function pickString(sources: UnknownRecord[], keys: string[], fallback: string): string {
  const value = asText(findFirstValue(sources, keys));
  return value ?? fallback;
}

function pickStringArray(sources: UnknownRecord[], keys: string[], fallback: string[]): string[] {
  const value = asStringArray(findFirstValue(sources, keys));
  return value ?? fallback;
}

function toObjectArray(value: unknown): UnknownRecord[] | undefined {
  if (Array.isArray(value)) {
    const objects = value.filter((item): item is UnknownRecord => isRecord(item));
    return objects.length ? objects : undefined;
  }

  if (!isRecord(value)) return undefined;

  const nestedObjects = Object.values(value).filter((item): item is UnknownRecord => isRecord(item));
  if (nestedObjects.length) return nestedObjects;

  return [value];
}

function buildActionPlanFromStrings(tasks: string[]): ActionPlanWeek[] {
  return tasks.map((task, index) => ({
    week: index + 1,
    title: `Priority ${index + 1}`,
    focus: 'Execution',
    tasks: [task],
  }));
}

function inferWeekNumber(value: unknown, fallback: number): number {
  const numeric = asNumber(value);
  if (numeric !== undefined) return numeric;

  const text = asText(value);
  if (!text) return fallback;
  const match = text.match(/week\s*(\d+)/i) ?? text.match(/(\d+)/);
  return match ? Number(match[1]) : fallback;
}

function titleFromKey(key: string): string {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function pickRecordText(record: UnknownRecord, keys: string[]): string | undefined {
  for (const key of keys) {
    const text = asText(record[key]);
    if (text) return text;
  }
  return undefined;
}

function pickActionPlan(sources: UnknownRecord[], fallback: ActionPlanWeek[]): ActionPlanWeek[] {
  const actionPlanValue = findFirstValue(sources, [
      'actionPlan',
      'action_plan',
      'roadmap',
      'plan',
      '30DayActionPlan',
      'thirtyDayActionPlan',
    ]);
  const recordArray = toObjectArray(actionPlanValue);
  if (recordArray) {
    const normalized = recordArray.map((item, index) => ({
      week: inferWeekNumber(item.week ?? item.label ?? item.title, index + 1),
      title:
        pickRecordText(item, ['title', 'name', 'heading', 'label']) ??
        `Week ${index + 1}`,
      focus:
        pickRecordText(item, ['focus', 'theme', 'objective', 'strategy']) ??
        'Execution',
      tasks: dedupeStrings([
        ...(asStringArray(item.tasks) ?? []),
        ...(asStringArray(item.actions) ?? []),
        ...(asStringArray(item.items) ?? []),
        ...(asStringArray(item.strategicTasks) ?? []),
        ...(asStringArray(item.roadmap) ?? []),
        ...(asText(item.targetMilestone) ? [`Target milestone: ${asText(item.targetMilestone)}`] : []),
      ]),
    }));
    return normalized.filter((item) => item.tasks.length || item.title).length ? normalized : fallback;
  }

  if (isRecord(actionPlanValue)) {
    const nestedWeeks = Object.entries(actionPlanValue)
      .filter(([, value]) => isRecord(value))
      .map(([key, value], index) => {
        const record = value as UnknownRecord;
        return {
          week: inferWeekNumber(record.week ?? key, index + 1),
          title:
            pickRecordText(record, ['title', 'name', 'heading']) ??
            titleFromKey(key),
          focus:
            pickRecordText(record, ['focus', 'theme', 'objective', 'strategy']) ??
            'Execution',
          tasks: dedupeStrings([
            ...(asStringArray(record.tasks) ?? []),
            ...(asStringArray(record.actions) ?? []),
            ...(asStringArray(record.items) ?? []),
            ...(asStringArray(record.strategicTasks) ?? []),
            ...(asText(record.targetMilestone)
              ? [`Target milestone: ${asText(record.targetMilestone)}`]
              : []),
          ]),
        };
      });

    if (nestedWeeks.length) {
      return nestedWeeks;
    }
  }

  const taskList = asStringArray(
    actionPlanValue ?? findFirstValue(sources, [
      'actionPlan',
      'action_plan',
      'roadmap',
      'plan',
      '30DayActionPlan',
      'thirtyDayActionPlan',
    ])
  );
  return taskList ? buildActionPlanFromStrings(taskList) : fallback;
}

function pickInsights(sources: UnknownRecord[], fallback: MarketInsight[]): MarketInsight[] {
  const insightsValue = findFirstValue(sources, [
      'marketInsights',
      'market_insights',
      'insights',
      'marketIntelligence',
      'marketAnalysis',
      'opportunitiesAndThreats',
    ]);
  const recordArray = toObjectArray(insightsValue);
  if (!recordArray) return fallback;

  const normalized = recordArray
    .map((item) => {
      const title =
        pickRecordText(item, ['title', 'name', 'heading', 'label', 'opportunity', 'threat']) ??
        undefined;
      const description = pickRecordText(item, [
        'description',
        'summary',
        'detail',
        'analysis',
        'details',
        'notes',
      ]);
      if (!title || !description) return null;
      const typeHint =
        asString(item.type)?.toLowerCase() ??
        asString(item.category)?.toLowerCase() ??
        asString(item.group)?.toLowerCase() ??
        '';
      const type: MarketInsight['type'] =
        typeHint.includes('threat') || typeHint.includes('risk') ? 'threat' : 'opportunity';
      return { type, title, description };
    })
    .filter((item): item is MarketInsight => Boolean(item));

  if (normalized.length) return normalized;

  if (isRecord(insightsValue)) {
    const section = insightsValue;
    const mapped: MarketInsight[] = [];
    const groups: Array<{ keys: string[]; type: MarketInsight['type'] }> = [
      { keys: ['industryTrends', 'marketTrends', 'trends', 'localOpportunities', 'opportunities'], type: 'opportunity' },
      { keys: ['competitiveRisks', 'competitiveThreats', 'risks', 'threats'], type: 'threat' },
    ];

    groups.forEach(({ keys, type }) => {
      keys.forEach((key) => {
        const value = section[key];
        if (Array.isArray(value)) {
          value.forEach((entry, index) => {
            if (isRecord(entry)) {
              const title =
                pickRecordText(entry, ['title', 'name', 'heading', 'label']) ??
                `${titleFromKey(key)} ${index + 1}`;
              const description = pickRecordText(entry, [
                'description',
                'summary',
                'detail',
                'analysis',
                'details',
              ]);
              if (title && description) mapped.push({ type, title, description });
            } else {
              const description = asText(entry);
              if (description) mapped.push({ type, title: titleFromKey(key), description });
            }
          });
        }
      });
    });

    if (mapped.length) return mapped;
  }

  return fallback;
}

function pickRecommendations(
  sources: UnknownRecord[],
  fallback: StrategicRecommendation[]
): StrategicRecommendation[] {
  const recordArray = toObjectArray(
    findFirstValue(sources, [
      'recommendations',
      'recommendation',
      'strategicRecommendations',
      'priorityRecommendations',
      'recommendedActions',
      'actionRecommendations',
    ])
  );
  if (recordArray) {
    const normalized = recordArray
      .map((item) => {
        const title =
          pickRecordText(item, ['title', 'name', 'heading', 'recommendation']) ??
          undefined;
        const description = pickRecordText(item, [
          'description',
          'summary',
          'reason',
          'expectedStrategicImpact',
          'strategicImplementationRoadmap',
          'detail',
        ]);
        if (!title || !description) return null;
        const impactValue =
          asString(item.impact) ??
          asString(item.priority) ??
          asString(item.expectedImpact) ??
          asString(item.severity);
        const impact: StrategicRecommendation['impact'] =
          impactValue?.toLowerCase().includes('high')
            ? 'High'
            : impactValue?.toLowerCase().includes('low')
              ? 'Low'
              : 'Medium';
        return {
          title,
          description,
          impact,
          category:
            pickRecordText(item, ['category', 'pillar', 'type', 'track']) ?? 'Strategy',
        };
      })
      .filter((item): item is StrategicRecommendation => Boolean(item));

    return normalized.length ? normalized : fallback;
  }

  const items = asStringArray(
    findFirstValue(sources, [
      'recommendations',
      'recommendation',
      'strategicRecommendations',
      'priorityRecommendations',
      'recommendedActions',
      'actionRecommendations',
    ])
  );
  if (!items) return fallback;

  return items.map((item) => ({
    title: item,
    description: item,
    impact: 'Medium',
    category: 'Strategy',
  }));
}

function pickProblems(sources: UnknownRecord[], fallback: KeyProblem[]): KeyProblem[] {
  const recordArray = toObjectArray(
    findFirstValue(sources, [
      'keyProblems',
      'key_problems',
      'problems',
      'painPoints',
      'challenges',
      'problemAreas',
      'issues',
    ])
  );
  if (!recordArray) return fallback;

  const normalized = recordArray
      .map((item) => {
      const title =
        pickRecordText(item, ['title', 'name', 'heading', 'problem', 'issue', 'diagnosticItem']) ??
        undefined;
      const description = dedupeStrings([
        ...(asText(item.description) ? [asText(item.description)!] : []),
        ...(asText(item.summary) ? [asText(item.summary)!] : []),
        ...(asText(item.problem) ? [asText(item.problem)!] : []),
        ...(asText(item.rootCauseAnalysis) ? [`Root cause: ${asText(item.rootCauseAnalysis)}`] : []),
        ...(asText(item.businessImpact) ? [`Business impact: ${asText(item.businessImpact)}`] : []),
      ]).join(' ');
      if (!title || !description) return null;
      const severityValue =
        asString(item.severity) ?? asString(item.priority) ?? asString(item.level);
      const severity: KeyProblem['severity'] =
        severityValue?.toLowerCase().includes('high')
          ? 'High'
          : severityValue?.toLowerCase().includes('low')
            ? 'Low'
            : 'Medium';
      return { title, description, severity };
    })
    .filter((item): item is KeyProblem => Boolean(item));

  return normalized.length ? normalized : fallback;
}

function pickRisks(sources: UnknownRecord[], fallback: RiskItem[]): RiskItem[] {
  const recordArray = toObjectArray(
    findFirstValue(sources, [
      'risks',
      'riskAnalysis',
      'risk_analysis',
      'riskWatchlist',
      'riskAssessment',
      'watchlist',
    ])
  );
  if (!recordArray) return fallback;

  const normalized = recordArray
      .map((item) => {
      const title =
        pickRecordText(item, ['title', 'name', 'heading', 'risk', 'threat', 'potentialThreat']) ??
        undefined;
      const description =
        dedupeStrings([
          ...(asText(item.description) ? [asText(item.description)!] : []),
          ...(asText(item.summary) ? [asText(item.summary)!] : []),
          ...(asText(item.risk) ? [asText(item.risk)!] : []),
          ...(asText(item.potentialThreat) ? [asText(item.potentialThreat)!] : []),
          ...(asText(item.impact) ? [`Impact: ${asText(item.impact)}`] : []),
        ]).join(' ');
      if (!title || !description) return null;
      const levelValue =
        asString(item.level) ??
        asString(item.severity) ??
        asString(item.riskLevel) ??
        asString(item.priority);
      const level: RiskItem['level'] =
        levelValue?.toLowerCase().includes('high')
          ? 'High'
          : levelValue?.toLowerCase().includes('low')
            ? 'Low'
            : 'Medium';
      return {
        title,
        description,
        level,
        mitigation:
          pickRecordText(item, ['mitigation', 'mitigationStrategy', 'response']) ??
          'Review this area with your team.',
      };
    })
    .filter((item): item is RiskItem => Boolean(item));

  return normalized.length ? normalized : fallback;
}

export function generateDashboardFallback(inputs: BusinessInputs): DashboardData {
  const profit = inputs.revenue - inputs.expenses;
  const profitMargin = inputs.revenue > 0 ? (profit / inputs.revenue) * 100 : 0;

  return {
    inputs,
    snapshot: {
      revenue: inputs.revenue,
      expenses: inputs.expenses,
      profit,
      profitMargin: Math.round(profitMargin * 10) / 10,
    },
    healthScore: {
      score: Math.min(100, Math.max(0, Math.round(50 + profitMargin + inputs.business_age * 2))),
      riskLevel: profitMargin < 10 ? 'High' : profitMargin < 20 ? 'Medium' : 'Low',
      factors: [
        profitMargin > 15 ? 'Strong profit margins' : 'Profit margins need improvement',
        inputs.business_age > 3 ? 'Established market presence' : 'Building market presence',
        inputs.employees > 5 ? 'Growing team capacity' : 'Lean operations',
      ],
    },
    keyProblems: [
      {
        title: 'Cash Flow Management',
        description: `With ${Math.round((inputs.expenses / Math.max(inputs.revenue, 1)) * 100)}% expense ratio, optimizing cash flow is critical.`,
        severity: inputs.expenses / Math.max(inputs.revenue, 1) > 0.8 ? 'High' : 'Medium',
      },
      {
        title: inputs.biggest_challenge.split(' ').slice(0, 3).join(' ') || 'Market Competition',
        description: inputs.biggest_challenge || 'Addressing competitive pressures in your market segment.',
        severity: 'High',
      },
      {
        title: 'Growth Sustainability',
        description: `Current ${inputs.growth_trend.toLowerCase()} growth trend requires strategic planning.`,
        severity: inputs.growth_trend === 'Declining' ? 'High' : 'Low',
      },
    ],
    diagnosis: `Your ${inputs.business_type} business in ${inputs.location} shows ${inputs.growth_trend.toLowerCase()} growth patterns. With ${inputs.employees} employees and ${inputs.business_age} years of operation, you're positioned in the ${inputs.customer_type} market. The ${profitMargin.toFixed(1)}% profit margin indicates ${profitMargin > 20 ? 'healthy' : profitMargin > 10 ? 'moderate' : 'challenged'} financial performance. Key focus areas include ${inputs.biggest_challenge.toLowerCase() || 'operational efficiency'} and achieving your goal of ${inputs.business_goal.toLowerCase() || 'sustainable growth'}.`,
    marketInsights: [
      { type: 'opportunity', title: 'Digital Transformation', description: `${inputs.business_type} businesses are seeing 30% growth through digital channels.` },
      { type: 'opportunity', title: 'Market Expansion', description: `${inputs.location} market shows strong demand for ${inputs.customer_type} services.` },
      { type: 'opportunity', title: 'Automation Potential', description: 'Process automation could reduce operational costs by 15-25%.' },
      { type: 'threat', title: 'Economic Uncertainty', description: 'Market volatility may impact customer spending patterns.' },
      { type: 'threat', title: 'Competition Intensity', description: `Increasing competition in the ${inputs.business_type} sector requires differentiation.` },
      { type: 'threat', title: 'Rising Costs', description: 'Input costs trending upward across most categories.' },
    ],
    actionPlan: [
      {
        week: 1,
        title: 'Foundation & Analysis',
        focus: 'Data Collection',
        tasks: [
          'Audit current financial statements and cash flow',
          'Map all revenue streams and expense categories',
          'Identify top 3 cost reduction opportunities',
          'Set up tracking metrics for key KPIs',
        ],
      },
      {
        week: 2,
        title: 'Quick Wins Implementation',
        focus: 'Cost Optimization',
        tasks: [
          'Negotiate with top 3 vendors for better terms',
          'Implement expense approval workflow',
          'Review and optimize subscription services',
          'Launch customer feedback collection',
        ],
      },
      {
        week: 3,
        title: 'Revenue Enhancement',
        focus: 'Growth Initiatives',
        tasks: [
          'Analyze highest-margin products/services',
          'Develop upsell strategy for existing customers',
          'Test new marketing channel with limited budget',
          'Create referral program framework',
        ],
      },
      {
        week: 4,
        title: 'Sustainability & Scale',
        focus: 'Process Improvement',
        tasks: [
          'Document improved processes and procedures',
          'Train team on new efficiency measures',
          'Set 90-day goals based on learnings',
          'Schedule monthly review cadence',
        ],
      },
    ],
    recommendations: [
      {
        title: 'Implement Zero-Based Budgeting',
        description: 'Review all expenses from scratch to eliminate unnecessary costs and improve margin by 5-8%.',
        impact: 'High',
        category: 'Financial',
      },
      {
        title: 'Diversify Sales Channels',
        description: `Expand beyond ${inputs.sales_channel.join(', ')} to reduce dependency and increase reach.`,
        impact: 'High',
        category: 'Growth',
      },
      {
        title: 'Customer Retention Program',
        description: 'Implement loyalty program to increase repeat purchases and lifetime value by 25%.',
        impact: 'Medium',
        category: 'Marketing',
      },
      {
        title: 'Operational Automation',
        description: 'Automate repetitive tasks to free up team capacity for high-value activities.',
        impact: 'Medium',
        category: 'Operations',
      },
      {
        title: 'Strategic Partnerships',
        description: 'Explore partnerships with complementary businesses for cross-promotion.',
        impact: 'Medium',
        category: 'Growth',
      },
    ],
    risks: [
      {
        title: 'Cash Flow Shortage',
        description: 'Insufficient reserves for unexpected expenses or slow periods.',
        level: profitMargin < 15 ? 'High' : 'Medium',
        mitigation: 'Build 3-month operating expense reserve gradually.',
      },
      {
        title: 'Market Dependency',
        description: `Heavy reliance on ${inputs.customer_type} segment may limit growth.`,
        level: 'Medium',
        mitigation: 'Develop adjacent market entry strategy.',
      },
      {
        title: 'Talent Retention',
        description: 'Key employee departure could impact operations significantly.',
        level: inputs.employees < 10 ? 'High' : 'Low',
        mitigation: 'Cross-train team and document critical processes.',
      },
    ],
    simulation: {
      baseProfit: profit,
      baseMargin: profitMargin,
      scenarios: {
        revenueIncrease: [5, 10, 15, 20, 25],
        expenseReduction: [5, 10, 15, 20, 25],
      },
    },
  };
}

export function normalizeDashboardData(raw: unknown, inputs: BusinessInputs): DashboardData {
  const normalizedRaw = normalizeUnknown(raw);
  const base = generateDashboardFallback(inputs);
  const sources = collectObjects(normalizedRaw);

  const snapshotSource = isRecord(
    findFirstValue(sources, [
      'snapshot',
      'financialSnapshot',
      'financial_snapshot',
      'performanceSnapshot',
      'performance_snapshot',
      'financialOverview',
    ])
  )
    ? (findFirstValue(sources, [
        'snapshot',
        'financialSnapshot',
        'financial_snapshot',
        'performanceSnapshot',
        'performance_snapshot',
        'financialOverview',
      ]) as UnknownRecord)
    : {};
  const healthSource = isRecord(
    findFirstValue(sources, [
      'healthScore',
      'health_score',
      'businessHealth',
      'health',
      'healthMetrics',
      'riskProfile',
      'businessHealthScore',
      'industryHealthScore',
      'healthAssessment',
    ])
  )
    ? (findFirstValue(sources, [
        'healthScore',
        'health_score',
        'businessHealth',
        'health',
        'healthMetrics',
        'riskProfile',
        'businessHealthScore',
        'industryHealthScore',
        'healthAssessment',
      ]) as UnknownRecord)
    : {};

  const scoreValue =
    asNumber(healthSource.score) ??
    asNumber(healthSource.healthScore) ??
    asNumber(healthSource.auditScore) ??
    asNumber(healthSource.industryHealthScore) ??
    asNumber(findFirstValue(sources, [
      'score',
      'health_score',
      'businessScore',
      'business_score',
      'auditScore',
      'industryHealthScore',
    ]));
  const riskLevelValue =
    asString(healthSource.riskLevel) ??
    asString(healthSource.risk_level) ??
    asString(healthSource.riskProfile) ??
    asString(findFirstValue(sources, ['riskLevel', 'risk_level', 'risk', 'riskProfile']));
  const factorsValue =
    asStringArray(healthSource.factors) ??
    asStringArray(healthSource.drivers) ??
    asStringArray(findFirstValue(sources, ['factors', 'drivers', 'keyFactors', 'key_factors']));

  const safeHealthScore: HealthScore = {
    score: scoreValue ?? base.healthScore.score,
    riskLevel:
      riskLevelValue?.toLowerCase().includes('high')
        ? 'High'
        : riskLevelValue?.toLowerCase().includes('low')
          ? 'Low'
          : riskLevelValue?.toLowerCase().includes('medium')
            ? 'Medium'
            : base.healthScore.riskLevel,
    factors: factorsValue ?? base.healthScore.factors,
  };

  const revenue =
    asNumber(snapshotSource.revenue) ??
    asNumber(snapshotSource.monthlyRevenue) ??
    asNumber(snapshotSource.totalRevenue) ??
    pickNumber(sources, ['revenue', 'monthlyRevenue', 'totalRevenue'], base.snapshot.revenue);
  const expenses =
    asNumber(snapshotSource.expenses) ??
    asNumber(snapshotSource.monthlyExpenses) ??
    asNumber(snapshotSource.totalExpenses) ??
    pickNumber(sources, ['expenses', 'monthlyExpenses', 'totalExpenses'], base.snapshot.expenses);
  const profit =
    asNumber(snapshotSource.profit) ??
    asNumber(snapshotSource.netProfit) ??
    asNumber(snapshotSource.operatingProfit) ??
    pickNumber(sources, ['profit', 'netProfit', 'operatingProfit'], revenue - expenses);
  const profitMargin =
    asNumber(snapshotSource.profitMargin) ??
    asNumber(snapshotSource.profit_margin) ??
    asNumber(snapshotSource.margin) ??
    asNumber(findFirstValue(sources, ['profitMargin', 'profit_margin', 'margin'])) ??
    (revenue > 0 ? (profit / revenue) * 100 : base.snapshot.profitMargin);

  return {
    ...base,
    snapshot: {
      revenue,
      expenses,
      profit,
      profitMargin: Math.round(profitMargin * 10) / 10,
    },
    healthScore: safeHealthScore,
    diagnosis: pickString(
      sources,
      [
        'diagnosis',
        'summary',
        'executiveSummary',
        'executive_summary',
        'executiveSummaryText',
        'strategicIndustrySummary',
        'diagnosticJustification',
        'businessDiagnosis',
        'analysis',
        'report',
        'overview',
      ],
      base.diagnosis
    ),
    keyProblems: pickProblems(sources, base.keyProblems),
    marketInsights: pickInsights(sources, base.marketInsights),
    actionPlan: pickActionPlan(sources, base.actionPlan),
    recommendations: pickRecommendations(sources, base.recommendations),
    risks: pickRisks(sources, base.risks),
    simulation: {
      baseProfit: profit,
      baseMargin: Math.round(profitMargin * 10) / 10,
      scenarios: base.simulation.scenarios,
    },
  };
}
