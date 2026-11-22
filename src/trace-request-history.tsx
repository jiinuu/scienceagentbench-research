import { useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { conditionLabel, harnessLabel, stageLabel, type Run, type TraceEvent } from "./trace-dashboard-data";
import { callShare, percentage } from "./trace-cost-data";

function responseState(run: Run, request: TraceEvent) {
  const result = run.events.slice(run.events.indexOf(request) + 1)
    .find(event => event.call === request.call && ["model_response", "model_error"].includes(event.kind));
  if (!result) return "응답 기록 없음";
  if (result.kind === "model_error" || result.status === "fail") return "요청 실패";
  return result.status === "pass" ? "응답 완료" : "응답 미완료";
}

const fields = [
  ["instructions", "API 지시문"],
  ["system", "시스템 메시지"],
  ["input", "모델 입력"],
] as const;
const transportLabels: Record<string, string> = {
  started: "전송 시작", headers_unobserved: "응답 헤더 미수신", retried_without_headers: "헤더 미수신 후 재시도",
};

function RequestBody({ request, local }: { request: TraceEvent; local: boolean }) {
  if (!local) return null;
  const parts = request.body?.parts;
  const stored = fields.flatMap(([key, label]) => parts?.[key] ? [{ label, part: parts[key] }] : []);
  if (!stored.length) return <p className="request-note">이 호출의 요청 본문이 스냅샷에 없습니다.</p>;
  return <>
    {stored.map(({ label, part }) => <div className="request-message" key={label}>
      <h4>{label}<span className="mono">{part.chars.toLocaleString("ko-KR")}자</span></h4>
      {part.omittedAt && <p className="request-note">이 파일에는 일부 본문만 저장되어 있습니다.</p>}
      <pre aria-label={label} tabIndex={0}>{part.text}</pre>
    </div>)}
    {request.wireRequests?.map((attempt, index) => <details className="request-wire" key={index}>
      <summary>HTTP 전송 시도 {index + 1}의 JSON 전문
        <span className="mono">{attempt.httpStatus !== null ? `HTTP ${attempt.httpStatus}` : transportLabels[attempt.status] ?? attempt.status}</span>
      </summary>
      <pre aria-label={`전송 시도 ${index + 1} JSON`} tabIndex={0}>{attempt.payload}</pre>
    </details>)}
  </>;
}

export function RequestHistory({ run, local, close, open, denominator, showCost }: {
  run: Run; local: boolean; close: () => void; open: (id: string) => void;
  denominator: Run[]; showCost: (call: string) => void;
}) {
  const requests = run.events.filter(event => event.kind === "request_input");
  const [active, setActive] = useState(requests[0]?.id);
  const articles = useRef(new Map<string, HTMLElement>());
  const complete = local ? requests.filter(row => row.body?.parts.input && !row.body.parts.input.omittedAt
    && !row.body.parts.system?.omittedAt && !row.body.parts.instructions?.omittedAt).length : 0;
  const steps = requests.map((event, index) => ({
    event, label: event.call?.replace(/^call-/, "호출 ") ?? `요청 ${index + 1}`,
    status: responseState(run, event),
  }));
  return <section className="request-history" aria-labelledby="request-heading">
    <div className="request-history-heading">
      <div>
        <button className="recovery-back" onClick={close}><ArrowLeft size={15}/>실행 로그</button>
        <h1 id="request-heading">요청 전문</h1>
        <p>{[harnessLabel(run), conditionLabel(run), run.name].filter(Boolean).join(" · ")}</p>
      </div>
      <span className="subtext">{local ? `메시지 전문 ${complete}/${requests.length}건` : `요청 ${requests.length}건`}</span>
    </div>
    {!local && <p className="request-note"><strong>요청 전문 보기</strong>를 누르면 이 PC에 저장된 모든 요청 본문이 표시됩니다.</p>}
    <div className="request-history-layout">
      <nav className="request-turns scroller" aria-label="호출 선택">
        {steps.map(({ event, label, status }) => <div className="request-turn-nav" key={event.id}>
          <button type="button" className="request-turn-select" aria-current={event.id === active ? "true" : undefined}
          onClick={() => {
            setActive(event.id);
            const article = articles.current.get(event.id);
            article?.scrollIntoView({ block: "start" });
            article?.focus({ preventScroll: true });
          }}>
          <span>{label} {event.stage && "· " + stageLabel(event.stage)}</span>
          <small>{status}</small>
          </button>
          {event.call && <button type="button" className="request-turn-cost mono" onClick={() => showCost(event.call!)}
            aria-label={label + "의 비용 비중과 원화 금액 보기"}>{percentage(callShare([run], event.call, denominator))}</button>}
        </div>)}
      </nav>
      <div className="request-turn-content scroller" aria-label="순서대로 저장된 모든 요청">
        {!steps.length && <p className="empty-note">이 실행에서 관측된 Luna 요청이 없습니다.</p>}
        {steps.map(({ event, label, status }) => <article className="request-turn" key={event.id} tabIndex={-1}
          ref={element => { if (element) articles.current.set(event.id, element); else articles.current.delete(event.id); }}>
          <header>
            <div><h2>{label} {event.stage && <small>{stageLabel(event.stage)}</small>}</h2>
              <p>{status}{local && event.body && " · " + event.body.source}</p></div>
            <button className="evidence-link" onClick={() => open(event.id)}>기록 L{event.line}<ArrowUpRight size={13}/></button>
          </header>
          <RequestBody request={event} local={local}/>
        </article>)}
      </div>
    </div>
  </section>;
}
