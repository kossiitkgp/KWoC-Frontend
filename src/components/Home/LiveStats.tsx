import { useEffect, useState } from "react";
import { makeRequest } from "../../util/backend";
import { IOverallStats } from "../../util/types";
import "../../styles/Home/liveStats.css";

const REFRESH_INTERVAL_MS = 60_000;
const formatTotal = new Intl.NumberFormat();
const metrics = [
  ["total_commit_count", "Total commits"],
  ["total_pull_count", "Total PRs"],
  ["total_lines_added", "Total lines added"],
  ["total_lines_removed", "Total lines removed"],
] as const;

function LiveStats() {
  const [stats, setStats] = useState<IOverallStats | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "empty" | "error">(
    "loading",
  );

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let refreshTimer: number;

    async function refresh() {
      try {
        const result = await makeRequest("stats/overall", "get", null, null, {
          signal,
          cache: "no-cache",
        });
        if (signal.aborted) return;

        if (result.is_ok) {
          const latest = result.response?.[0] ?? null;
          setStats(latest);
          setStatus(latest ? "ready" : "empty");
        } else {
          setStatus("error");
        }
      } catch {
        if (!signal.aborted) setStatus("error");
      } finally {
        if (!signal.aborted) {
          refreshTimer = window.setTimeout(refresh, REFRESH_INTERVAL_MS);
        }
      }
    }

    refresh();
    return () => {
      controller.abort();
      window.clearTimeout(refreshTimer);
    };
  }, []);

  const messages = {
    loading: "Loading contribution stats…",
    ready: "",
    empty: "Contribution stats will appear after the first update.",
    error: stats
      ? "Unable to refresh. Showing the last available totals."
      : "Contribution stats are temporarily unavailable.",
  };

  return (
    <section className="live-stats" aria-labelledby="live-stats-title">
      <h2 id="live-stats-title">
        Live <span className="hl">KWoC</span> stats
      </h2>
      <dl className="live-stats-grid">
        {metrics.map(([key, label]) => (
          <div className="live-stats-metric" key={key}>
            <dt>{label}</dt>
            <dd>{stats ? formatTotal.format(stats[key]) : "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="live-stats-status" role="status">
        {messages[status]}
      </div>
    </section>
  );
}

export default LiveStats;
