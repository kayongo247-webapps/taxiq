import React from 'react';

export interface TopToolRow {
  rank: number;
  toolCode: string;
  name: string;
  category: string;
  sessions: number;
  growthPct: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  Calculate: 'bg-[#fb923c]/15 text-foreground',
  'Exam Prep': 'bg-[#34d399]/15 text-success',
  Learn: 'bg-[#a78bfa]/15 text-muted-foreground',
};

/** Real ranking from GET /api/admin/insights (lib/admin/insights.ts::getTopTools). */
export default function InsightsTopTools({
  topTools,
  periodLabel,
}: {
  topTools: TopToolRow[];
  periodLabel: string;
}) {
  return (
    <div className="bg-card border border-border rounded-2xl p-6">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="font-display font-semibold text-base text-foreground">
            Top Tools by Usage
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Ranked by sessions this period · growth vs prior period
          </p>
        </div>
        <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-lg font-medium">
          {periodLabel}
        </span>
      </div>

      {topTools.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">
          No tool sessions recorded in this period yet.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-8">
                  #
                </th>
                <th className="text-left pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Tool
                </th>
                <th className="text-left pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Category
                </th>
                <th className="text-right pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Sessions
                </th>
                <th className="text-right pb-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Growth
                </th>
              </tr>
            </thead>
            <tbody>
              {topTools.map((t) => (
                <tr key={t.toolCode} className="border-b border-border last:border-0">
                  <td className="py-3 text-muted-foreground font-mono tabular-nums">{t.rank}</td>
                  <td className="py-3 font-medium text-foreground">{t.name}</td>
                  <td className="py-3">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${CATEGORY_COLORS[t.category] ?? 'bg-muted text-muted-foreground'}`}
                    >
                      {t.category}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums">
                    {t.sessions.toLocaleString()}
                  </td>
                  <td
                    className={`py-3 text-right font-mono tabular-nums font-semibold ${t.growthPct >= 0 ? 'text-success' : 'text-danger'}`}
                  >
                    {t.growthPct >= 0 ? '+' : ''}
                    {t.growthPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
