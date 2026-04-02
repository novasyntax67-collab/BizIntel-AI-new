'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

interface SupervityOutputsProps {
  outputs: Record<string, unknown>;
}

type RenderableSection = {
  key: string;
  label: string;
  normalizedKey: string;
  value: unknown;
};

function normalizeKey(key: string) {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function titleFromKey(key: string) {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function findHtml(value: unknown, depth = 0): string | undefined {
  if (depth > 5 || value === undefined || value === null) return undefined;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/<[a-z][\s\S]*>/i.test(trimmed)) return trimmed;
    return undefined;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findHtml(item, depth + 1);
      if (found) return found;
    }
    return undefined;
  }

  if (!isRecord(value)) return undefined;

  const preferredKeys = ['html', 'markup', 'content', 'renderedHtml', 'body'];
  for (const key of preferredKeys) {
    const found = findHtml(value[key], depth + 1);
    if (found) return found;
  }

  for (const nested of Object.values(value)) {
    const found = findHtml(nested, depth + 1);
    if (found) return found;
  }

  return undefined;
}

function findImage(value: unknown, depth = 0): string | undefined {
  if (depth > 5 || value === undefined || value === null) return undefined;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^data:image\//i.test(trimmed)) return trimmed;
    if (/^https?:\/\/.+\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(trimmed)) return trimmed;
    return undefined;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findImage(item, depth + 1);
      if (found) return found;
    }
    return undefined;
  }

  if (!isRecord(value)) return undefined;

  for (const key of ['image', 'imageUrl', 'screenshot', 'preview']) {
    const found = findImage(value[key], depth + 1);
    if (found) return found;
  }

  for (const nested of Object.values(value)) {
    const found = findImage(nested, depth + 1);
    if (found) return found;
  }

  return undefined;
}

function findText(value: unknown, depth = 0): string | undefined {
  if (depth > 5 || value === undefined || value === null) return undefined;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    if (/<[a-z][\s\S]*>/i.test(trimmed)) return undefined;
    return trimmed;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (Array.isArray(value)) {
    const parts = value
      .map((item) => findText(item, depth + 1))
      .filter((item): item is string => Boolean(item));
    return parts.length ? parts.join('\n\n') : undefined;
  }

  if (!isRecord(value)) return undefined;

  for (const key of ['text', 'summary', 'description', 'content', 'details']) {
    const found = findText(value[key], depth + 1);
    if (found) return found;
  }

  return undefined;
}

function sanitizeHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\son\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '');
}

function buildIframeDocument(html: string) {
  const safeHtml = sanitizeHtml(html);

  if (/<html[\s\S]*>/i.test(safeHtml)) {
    return safeHtml;
  }

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
      :root {
        --background: #ffffff;
        --foreground: #0f172a;
        --primary: #4f46e5;
        --border: #e2e8f0;
        --muted: #64748b;
        --card: #f8fafc;
      }
      
      * {
        box-sizing: border-box;
      }

      html, body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: var(--foreground);
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        line-height: 1.6;
        -webkit-font-smoothing: antialiased;
      }

      body {
        padding: 24px;
        overflow: hidden;
      }

      h1, h2, h3, h4, h5, h6 {
        color: #1e293b;
        font-weight: 700;
        line-height: 1.25;
        margin-top: 1.5rem;
        margin-bottom: 1rem;
      }

      h1 { font-size: 1.875rem; border-bottom: 2px solid var(--primary); padding-bottom: 0.5rem; }
      h2 { font-size: 1.5rem; color: var(--primary); }

      p { margin-bottom: 1rem; color: #334155; }
      
      ul, ol { margin-bottom: 1.25rem; padding-left: 1.25rem; }
      li { margin-bottom: 0.4rem; color: #475569; }

      table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        margin: 1.5rem 0;
        background: #ffffff;
        border-radius: 8px;
        overflow: hidden;
        border: 1px solid #e2e8f0;
      }

      th, td {
        padding: 10px 14px;
        text-align: left;
        border-bottom: 1px solid #f1f5f9;
      }

      th {
        background: #f8fafc;
        color: #475569;
        font-weight: 600;
        font-size: 0.75rem;
        text-transform: uppercase;
      }

      /* Visual Elements & Icons */
      img, canvas {
        max-width: 100%;
        height: auto;
        border-radius: 8px;
        border: 1px solid #e2e8f0;
      }

      svg {
        max-width: 100%;
        height: auto;
        display: inline-block;
        vertical-align: middle;
      }

      /* Smart Icon Handling: If an SVG is standalone or small, don't let it blow up */
      svg:not([width]), 
      svg[width^="1"], svg[width^="2"], svg[width^="3"], svg[width^="4"] {
        max-width: 42px;
        max-height: 42px;
        color: var(--primary);
        margin: 0.5rem 0;
      }

      .icon-box {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        background: #f5f3ff;
        border-radius: 10px;
        margin-bottom: 0.75rem;
        color: var(--primary);
      }

      code {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        background: #f1f5f9;
        padding: 0.2rem 0.4rem;
        border-radius: 4px;
        font-size: 0.875em;
        color: #e11d48;
      }
    </style>
  </head>
  <body>${safeHtml}</body>
</html>`;
}

function sectionPriority(normalizedKey: string) {
  const order = [
    'financialsnapshot',
    'performancesnapshot',
    'businesshealthscore',
    'industryhealthscore',
    'businesshealth',
    'healthassessment',
    'keyproblemsidentification',
    'keyproblems',
    'businessdiagnosis',
    'diagnosis',
    'marketintelligence',
    'marketanalysis',
    '30dayactionplan',
    '30daytacticalroadmap',
    'tacticalroadmap',
    'strategicrecommendations',
    'priorityrecommendations',
    'riskanalysis',
    'riskanalysismitigation',
    'riskwatchlist',
    'scenariosimulation',
    'scenariosimulations',
    'graphicalblueprint',
    'blueprint',
  ];

  const index = order.findIndex((item) => normalizedKey.includes(item));
  return index === -1 ? order.length : index;
}

function getSections(outputs: Record<string, unknown>): RenderableSection[] {
  return Object.entries(outputs)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => ({
      key,
      value,
      label: titleFromKey(key),
      normalizedKey: normalizeKey(key),
    }))
    .sort((a, b) => {
      const diff = sectionPriority(a.normalizedKey) - sectionPriority(b.normalizedKey);
      return diff !== 0 ? diff : a.label.localeCompare(b.label);
    });
}

export function hasPreviewableSupervityOutputs(outputs?: Record<string, unknown>) {
  if (!outputs) return false;
  return getSections(outputs).some((section) => {
    return Boolean(findHtml(section.value) || findImage(section.value));
  });
}

export function SupervityOutputs({ outputs }: SupervityOutputsProps) {
  const sections = getSections(outputs);
  const [heights, setHeights] = useState<Record<string, number>>({});

  return (
    <div className="space-y-6">
      {sections.map((section, index) => {
        const html = findHtml(section.value);
        const image = findImage(section.value);

        if (!html && !image) {
          return null;
        }

        const isGenericWrapper = ['displaydata', 'content', 'html', 'body', 'renderedhtml'].includes(
          section.normalizedKey
        );

        return (
          <motion.section
            key={section.key}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * index }}
            className="rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            {!isGenericWrapper && (
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-foreground">{section.label}</h2>
                <p className="text-xs text-muted-foreground">Live output from Supervity</p>
              </div>
            )}

            {html ? (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <iframe
                  title={section.label}
                  srcDoc={buildIframeDocument(html)}
                  sandbox="allow-same-origin"
                  scrolling="no"
                  className="w-full"
                  style={{ height: heights[section.key] ?? 900, border: 0 }}
                  onLoad={(event) => {
                    const iframe = event.currentTarget;
                    const doc = iframe.contentDocument;
                    if (!doc) return;
                    const nextHeight = Math.max(
                      doc.documentElement?.scrollHeight ?? 0,
                      doc.body?.scrollHeight ?? 0,
                      320
                    );
                    setHeights((current) =>
                      current[section.key] === nextHeight ? current : { ...current, [section.key]: nextHeight }
                    );
                  }}
                />
              </div>
            ) : image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image}
                alt={section.label}
                className="w-full rounded-xl border border-border bg-white object-contain"
              />
            ) : null}
          </motion.section>
        );
      })}
    </div>
  );
}
