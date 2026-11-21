import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, CircleCheck, Radio, Terminal, Workflow } from "lucide-react";
import { conditionLabel, elapsed, type Run, type TraceEvent } from "./trace-dashboard-data";

type RecoveryCase = NonNullable<Run["recoveryCase"]>;
type Part = keyof NonNullable<TraceEvent["body"]>["parts"];

function snippet(event: TraceEvent, part: Part, excerpt: string, full: boolean) {
  const recorded = event.body?.parts[part]?.text;
  if (!full || recorded === undefined) return excerpt;
  if (part === "input") {
    try { return JSON.stringify(JSON.parse(recorded), null, 2); } catch { return recorded; }
  }
  return recorded;
}

function RecoveryText({ label, value, empty = "출력 없음" }: { label: string; value: string; empty?: string }) {
  return <div className="recovery-evidence">
    <strong>{label}</strong>
    {value ? <pre aria-label={label} tabIndex={0}>{value}</pre> : <span className="recovery-empty">{empty}</span>}
  </div>;
}

function RecoveryStep({ event, style, icon, title, status, open, children }: {
  event: TraceEvent; style: "request" | "failure" | "feedback" | "repair"; icon: ReactNode;
  title: string; status: string; open: (id: string) => void; children: ReactNode;
}) {
  return <li className={"recovery-step recovery-" + style}>
    <header>
      <div className="recovery-step-context"><span>{icon}{event.call?.replace(/^call-/, "호출 ")}</span><small>{status}</small></div>
      <h2>{title}</h2>
    </header>
    <div className="recovery-step-content">{children}</div>
    <footer><button className="evidence-link" type="button" onClick={() => open(event.id)}>
      기록 L{event.line}<ArrowUpRight size={13}/>
    </button></footer>
    {style !== "repair" && <ArrowRight className="recovery-arrow" size={16} aria-hidden="true"/>}
  </li>;
}

export function RecoveryFlow({ run, evidence, local, initialFull, close, open }: {
  run: Run; evidence: RecoveryCase; local: boolean; initialFull: boolean; close: () => void; open: (id: string) => void;
}) {
  const [full, setFull] = useState(initialFull);
  const { request, failure, feedback, repair, attachment, filtered, submission } = evidence;
  const byId = new Map(run.events.map(event => [event.id, event]));
  const initial = byId.get(request), failed = byId.get(failure), next = byId.get(feedback), replay = byId.get(repair);
  const canViewFull = local && Boolean(initial?.body && failed?.body && next?.body && replay?.body);
  const showFull = full && canViewFull;
  if (!initial || !failed || !next || !replay) {
    return <div className="empty-note"><p>복구 단계의 실행 기록을 찾을 수 없습니다.</p>
      <button className="plain-button" onClick={close}>실행 로그로 돌아가기</button>
    </div>;
  }
  return <section className="recovery-view" aria-labelledby="recovery-heading">
    <div className="recovery-top">
      <div>
        <button type="button" className="recovery-back" onClick={close}><ArrowLeft size={15}/>실행 로그</button>
        <h1 id="recovery-heading">DatawiseAgent의 RDKit 오류 복구</h1>
        <p><code>arr=</code> 인자를 제거하고 생성한 지문을 <code>ConvertToNumpyArray()</code>로 배열에 채운 뒤 재실행이 통과했습니다.</p>
      </div>
      <div className="recovery-view-options">
        <span className="mono">{conditionLabel(run)} · 실제 실행</span>
        {canViewFull ? <div className="recovery-switch" aria-label="입출력 표시 범위">
          <button aria-pressed={!showFull} onClick={() => setFull(false)}>발췌</button>
          <button aria-pressed={showFull} onClick={() => setFull(true)}>전체 기록</button>
        </div> : <span>요청·코드·출력 발췌</span>}
      </div>
    </div>
    <ol className="recovery-grid" aria-label="검증된 복구 순서">
      <RecoveryStep event={initial} style="request" icon={<Radio size={16}/>} title="Luna 요청" status="실행 단계" open={open}>
        <p>분자 지문을 만들고 두 라벨의 확률 모델을 검증하도록 요청했습니다.</p>
        <RecoveryText label={showFull ? "Luna 요청 입력" : "current_goal"} value={snippet(initial, "input", evidence.goalExcerpt, showFull)}/>
        <small>채택된 이전 셀 {evidence.replayedCells - 1}개 포함</small>
      </RecoveryStep>
      <RecoveryStep event={failed} style="failure" icon={<Terminal size={16}/>} title="Python 셀 실행" status="실패" open={open}>
        <RecoveryText label="실행한 셀 코드" value={snippet(failed, "code", evidence.failureExcerpt, showFull)}/>
        <RecoveryText label="stdout" value={snippet(failed, "stdout", "", showFull)}/>
        <RecoveryText label="stderr" value={snippet(failed, "stderr", evidence.diagnosticExcerpt, showFull)}/>
        <small>{typeof failed.details.elapsed_ms === "number" && elapsed(failed.details.elapsed_ms)}</small>
      </RecoveryStep>
      <RecoveryStep event={next} style="feedback" icon={<Workflow size={16}/>} title="오류를 담은 Luna 요청" status="첨부 검증" open={open}>
        <p>실패한 셀과 같은 오류 출력 {evidence.diagnosticChars.toLocaleString("ko-KR")}자가 디버깅 요청에 들어갔습니다.</p>
        <RecoveryText label={showFull ? "Luna 디버깅 요청 입력" : "recent_diagnostic"} value={
          snippet(next, "input", evidence.diagnosticExcerpt.split("\n")[0], showFull)
        }/>
        <button className="evidence-link recovery-attachment" onClick={() => open(attachment)}>
          오류 첨부 기록 L{byId.get(attachment)?.line}<ArrowUpRight size={13}/>
        </button>
      </RecoveryStep>
      <RecoveryStep event={replay} style="repair" icon={<CircleCheck size={16}/>} title="수정 코드와 재실행" status="통과" open={open}>
        <RecoveryText label={showFull ? "이전 셀을 포함한 재실행 코드" : "재실행한 수정 코드"} value={
          snippet(replay, "code", evidence.repairExcerpt, showFull)
        }/>
        <RecoveryText label="stdout" value={snippet(replay, "stdout", evidence.stdoutExcerpt, showFull)}/>
        <RecoveryText label="stderr" value={snippet(replay, "stderr", "", showFull)}/>
        <small>이전 셀 포함 {evidence.replayedCells}개 재실행{typeof replay.details.elapsed_ms === "number" && " · " + elapsed(replay.details.elapsed_ms)}</small>
      </RecoveryStep>
    </ol>
    <div className="recovery-outcome">
      <CircleCheck size={17}/><strong>정리한 코드도 재실행을 통과했고, 최종 제출은 유효했습니다.</strong>
      <button className="evidence-link" onClick={() => open(filtered)}>정리 코드 검증<ArrowUpRight size={13}/></button>
      <button className="evidence-link" onClick={() => open(submission)}>최종 제출<ArrowUpRight size={13}/></button>
    </div>
  </section>;
}
