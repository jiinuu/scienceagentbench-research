import { ChevronDown } from "lucide-react";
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

const partNames = { input: "일반 입력", cached: "캐시 읽기", write30m: "캐시 쓰기 · 30분", write12h: "캐시 쓰기 · 12시간", output: "출력" };

export function CostDetails({ runs, call, compact = false }: { runs: Run[]; call?: string | null; compact?: boolean }) {
  const summary = costFor(runs, call);
  const first = summary.costs[0];
  return <details className={"cost-detail" + (compact ? " cost-detail-compact" : "")}>
    <summary><span>{call ? "이 호출의 추정 API 비용" : "총 추정 API 비용"}</span>
      <strong className="mono">{costText(summary)}</strong><ChevronDown size={14}/></summary>
    <div className="cost-detail-body">
      {first ? <>
        <p>{first.model} · {summary.costs.every(cost => cost.tier === first.tier) ? first.tier : "응답별 처리 등급"}
          {" · "}{summary.measured}/{summary.calls}호출 산정</p>
        <table aria-label={call ? "호출 비용 내역" : "실행 비용 내역"}>
          <thead><tr><th>항목</th><th>토큰</th><th>비용 · USD</th></tr></thead>
          <tbody>{Object.entries(partNames).map(([key, label]) => {
            const part = key as keyof typeof partNames;
            const tokens = summary.costs.reduce((sum, cost) => sum + cost.parts[part].tokens, 0);
            const usd = summary.costs.reduce((sum, cost) => sum + cost.parts[part].usd, 0);
            return <tr key={key}><th scope="row">{label}</th><td>{tokens.toLocaleString("ko-KR")}</td>
              <td>{dollars(usd)}</td></tr>;
          })}</tbody>
        </table>
        {!summary.complete && <p className="cost-unverified">사용량 또는 요율을 확인하지 못한 호출·전송의 비용은 미확인으로 남아 있습니다.</p>}
        <p>추론 토큰은 출력에 포함됩니다. 응답 ID가 같은 기록은 한 번만 합산합니다.</p>
        <p>{first.pricedAt} 공개 요율과 저장된 usage로 계산합니다. 세금·계약 할인·실행 장비 비용은 별도입니다.</p>
        <a href="https://developers.openai.com/api/docs/pricing" target="_blank" rel="noreferrer">OpenAI 요율 확인 ↗</a>
      </> : <p>{summary.fixture ? "고정 응답으로 실행한 검증 기록입니다." : summary.calls
        ? "저장된 응답에서 요금 계산에 필요한 사용량·처리 등급을 확인하지 못했습니다."
        : "이 실행에 기록된 모델 API 호출이 없습니다."}</p>}
    </div>
  </details>;
}
