import type { Run, TraceEvent } from "./trace-dashboard-data";

export function dollars(value: number) {
  if (value > 0 && value < 0.000001) return "<$0.000001";
  return "$" + value.toLocaleString("en-US", { minimumFractionDigits: 6, maximumFractionDigits: 6 });
}

export function costFor(runs: Run[], call?: string | null) {
  const responses = new Map<string, NonNullable<TraceEvent["cost"]>>();
  let calls = 0, measured = 0, unobservedRetries = 0;
  for (const run of runs) {
    const requests = new Set(run.events.filter(event => event.call && (
      event.kind === "request_input" || event.kind === "model_response" || event.kind === "model_error"
    )).map(event => event.call!));
    if (call !== undefined) {
      for (const id of requests) if (id !== call) requests.delete(id);
    }
    calls += requests.size;
    for (const id of requests) {
      const records = run.events.filter(event => event.call === id && event.kind === "model_response");
      const priced = records.filter(event => event.cost);
      if (priced.length && records.every(event => event.cost)) measured++;
      for (const event of priced) responses.set(event.cost!.responseKey, event.cost!);
    }
    unobservedRetries += run.events.filter(event => (call === undefined || event.call === call)
      && event.kind === "transport_attempt" && ["retried_without_headers", "headers_unobserved"].includes(event.recordedStatus ?? "")).length;
  }
  const costs = [...responses.values()];
  return { usd: costs.reduce((sum, cost) => sum + cost.usd, 0), costs, calls, measured,
    complete: calls > 0 && calls === measured && unobservedRetries === 0, unobservedRetries,
    fixture: runs.every(run => run.group === "fixture" || run.group === "queue") };
}

export function costText(summary: ReturnType<typeof costFor>) {
  if (summary.fixture) return "고정 응답";
  if (!summary.calls) return "모델 호출 없음";
  return summary.costs.length ? dollars(summary.usd) + (summary.complete ? "" : " + 미확인") : "비용 미확인";
}

export function costCohort(experiments: Run[][]) {
  return experiments.map(attempts => costFor(attempts))
    .filter(summary => summary.complete && !summary.fixture && summary.costs.length > 0)
    .map(summary => summary.usd).sort((a, b) => a - b);
}

export function costPosition(summary: ReturnType<typeof costFor>, cohort: number[]) {
  if (!summary.complete || summary.fixture || cohort.length < 2) return null;
  const target = Math.round(summary.usd * 1e12);
  const amounts = cohort.map(value => Math.round(value * 1e12));
  const below = amounts.filter(value => value < target).length;
  const equal = amounts.filter(value => value === target).length;
  if (!equal) return null;
  return {
    percentile: Math.round((below + (equal - 1) / 2) / (amounts.length - 1) * 100),
    rank: 1 + amounts.filter(value => value > target).length, total: amounts.length, tied: equal,
  };
}

export function positionText(summary: ReturnType<typeof costFor>, cohort: number[]) {
  const position = costPosition(summary, cohort);
  if (position) return "P" + position.percentile;
  if (summary.fixture || !summary.calls) return costText(summary);
  return summary.complete ? "비교 없음" : "미확인";
}

export function callShare(runs: Run[], call: string | null, denominator = runs) {
  const total = costFor(denominator);
  const part = costFor(runs, call);
  if (!total.complete || !part.complete || total.usd <= 0) return null;
  const fraction = part.usd / total.usd;
  return fraction > 1 + 1e-9 ? null : Math.min(1, fraction);
}

export function percentage(fraction: number | null) {
  if (fraction === null) return "미확인";
  if (fraction > 0 && fraction < 0.001) return "<0.1%";
  return (fraction * 100).toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + "%";
}

export const KRW_REFERENCE = {
  date: "2026-11-20",
  usd: 1.099,
  krw: 1472.04,
  source: "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml",
};

export function won(usd: number) {
  const amount = usd * KRW_REFERENCE.krw / KRW_REFERENCE.usd;
  if (amount > 0 && amount < 0.01) return "<0.01원";
  return amount.toLocaleString("ko-KR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "원";
}

