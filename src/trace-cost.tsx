import { useEffect, useRef } from "react";
import { ChevronDown, X } from "lucide-react";
import { harnessLabel, type Run } from "./trace-dashboard-data";
import { callShare, costFor, costPosition, dollars, KRW_REFERENCE, percentage, positionText, won } from "./trace-cost-data";

type CostContext = { runs: Run[]; call?: string; denominator?: Run[]; cohort: number[] };
const partNames = { input: "일반 입력", cached: "캐시 읽기", write30m: "캐시 쓰기 · 30분", write12h: "캐시 쓰기 · 12시간", output: "출력" };

function CostBreakdown({ runs, call, denominator = runs, cohort }: CostContext) {
  const summary = costFor(runs, call);
  const first = summary.costs[0];
  const position = costPosition(summary, cohort);
  if (!first) return <p className="cost-empty">{summary.fixture ? "고정 응답으로 실행한 검증 기록입니다." : summary.calls
    ? "저장된 응답에서 요금 계산에 필요한 사용량·처리 등급을 확인하지 못했습니다."
    : "이 실행에 기록된 모델 API 호출이 없습니다."}</p>;
  return <>
    <div className="cost-amount">
      <span>원화 환산 추정액</span>
      <strong>{won(summary.usd)}{!summary.complete && <small> + 미확인</small>}</strong>
      <small className="mono">{dollars(summary.usd)}</small>
    </div>
    {call ? <p>실험 총비용의 <b>{percentage(callShare(runs, call, denominator))}</b></p> :
      position && <p>비용 높은 순 <b>{position.rank}/{position.total}위</b>
        {position.tied > 1 && (" · 동일 비용 " + position.tied + "개")}
        <br/>비용 백분위 <b>P{position.percentile}</b> · 숫자가 클수록 높은 비용입니다.</p>}
    {!call && <p>대시보드에서 비용이 모두 확인된 실험 {cohort.length}개를 비교합니다. 각 실험의 재시도를 합산합니다.</p>}
    <p>{first.model} · {summary.costs.every(cost => cost.tier === first.tier) ? first.tier : "응답별 처리 등급"}
      {" · "}{summary.measured}/{summary.calls}호출 산정</p>
    <table aria-label={call ? "호출 원화 비용 내역" : "실험 원화 비용 내역"}>
      <thead><tr><th>항목</th><th>토큰</th><th>비용 · 원</th></tr></thead>
      <tbody>{Object.entries(partNames).map(([key, label]) => {
        const part = key as keyof typeof partNames;
        const tokens = summary.costs.reduce((sum, cost) => sum + cost.parts[part].tokens, 0);
        const usd = summary.costs.reduce((sum, cost) => sum + cost.parts[part].usd, 0);
        return <tr key={key}><th scope="row">{label}</th><td>{tokens.toLocaleString("ko-KR")}</td>
          <td>{won(usd)}</td></tr>;
      })}</tbody>
    </table>
    {!summary.complete && <p className="cost-unverified">일부 호출·전송의 비용은 미확인입니다. 총액과 비율의 확정에는 해당 기록이 필요합니다.</p>}
    <p>추론 토큰은 출력에 포함하며 같은 응답 ID는 한 번만 합산합니다.</p>
    <p>{first.pricedAt} 공개 요율과 저장된 사용량 기준의 추정액입니다. 세금·계약 할인·장비 비용은 별도입니다.</p>
    <p>ECB {KRW_REFERENCE.date} 기준 · 1 USD = {(KRW_REFERENCE.krw / KRW_REFERENCE.usd).toLocaleString("ko-KR", {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    })}원. 실제 결제 환율에 따라 달라집니다.</p>
    <div className="cost-sources">
      <a href="https://developers.openai.com/api/docs/pricing" target="_blank" rel="noreferrer">OpenAI 요율 ↗</a>
      <a href={KRW_REFERENCE.source} target="_blank" rel="noreferrer">ECB 환율 ↗</a>
    </div>
  </>;
}

export function CostDetails({ runs, call, denominator = runs, cohort, compact = false }: CostContext & { compact?: boolean }) {
  const summary = costFor(runs, call);
  const value = call ? percentage(callShare(runs, call, denominator)) : positionText(summary, cohort);
  return <details className={"cost-detail" + (compact ? " cost-detail-compact" : "")}>
    <summary><span>{call ? "실험 내 비용 비중" : "총비용 · 백분위"}</span>
      <strong className="mono">{value}</strong><ChevronDown size={14}/></summary>
    <div className="cost-detail-body"><CostBreakdown runs={runs} call={call} denominator={denominator} cohort={cohort}/></div>
  </details>;
}

export function CostDialog({ runs, call, denominator, cohort, close }: CostContext & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="io-dialog cost-dialog" aria-labelledby="cost-dialog-title" onClose={close}>
    <header className="io-header">
      <div><h2 id="cost-dialog-title">{call ? call.replace(/^call-/, "호출 ") + " 비용" : "실험 총비용"}</h2>
        <p className="subtext">{harnessLabel(runs[0])} · {runs[0].publicId ?? runs[0].name}</p></div>
      <button type="button" className="io-close" aria-label="비용 닫기" onClick={() => dialog.current?.close()}><X size={20}/></button>
    </header>
    <div className="cost-detail-body">
      <CostBreakdown runs={runs} call={call} denominator={denominator} cohort={cohort}/>
    </div>
  </dialog>;
}
