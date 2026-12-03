import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, Brain, Check, ChevronRight, Code2, Pause, Play, Terminal } from "lucide-react";
import { elapsed, type Run } from "./trace-dashboard-data";
import { TraceMessage } from "./trace-message";
import "./trace-react-compare.css";

type Step = NonNullable<Run["reactTrace"]>["steps"][number];
const stages: Record<string, string> = { prepare: "라벨 전처리", features: "분자 특징", train: "모델 학습", predict: "예측·검증", code: "생성 코드", test: "최종 테스트" };
const operations: Record<string, string> = {
  require_complete: "라벨 완전성 검사", drop_incomplete: "라벨 결측 행 제외", combined: "Morgan 지문 + 분자 기술자",
  morgan: "Morgan 지문", descriptors: "분자 기술자", logistic: "로지스틱 회귀",
  extra_trees: "Extra Trees", random_forest: "Random Forest", probability: "양성 클래스 확률", rank: "예측값 순위", execute_python: "생성 Python 실행",
};
const facts: Record<string, string> = {
  eligible_rows: "사용 가능 행", feature_count: "특징 개수", finite: "유한 값 검사", training_rows: "학습 행",
  targets_fit: "학습한 타깃", validation_auc: "검증셋 AUC", validation_macro_f1: "검증셋 F1", prediction_rows: "검증셋 예측 행", error: "오류",
};
const decisions: Record<string, string> = {
  continue: "계획 갱신·탐색 계속", goal_met: "검증 목표 달성", stagnation: "개선 정체로 종료",
  candidate_budget: "후보 상한으로 종료", resource_budget: "자원 상한으로 종료",
  no_valid_candidate: "유효 후보 없이 종료", api_error: "API 오류로 종료",
};

function Action({ action }: { action: Step["action"] }) {
  if (typeof action.code === "string") return <div className="react-action react-code-action">
    <strong>모델이 직접 작성한 Python · {action.code.split("\n").length}줄</strong>
    <details><summary>작성 코드 전체 보기</summary><pre>{action.code}</pre></details>
  </div>;
  return <div className="react-action">{Object.entries(action).map(([key, value]) => <span key={key}>
    <strong>{operations[value] ?? value}</strong><code>{key}: {value}</code>
  </span>)}</div>;
}

function stdoutFallback(status?: string) {
  if (status === "not_returned_on_timeout") return "(시간 초과로 종료되어 부분 stdout을 회수하지 못했습니다.)";
  if (status === "not_returned_on_worker_failure") return "(worker가 응답을 반환하지 않아 부분 stdout을 회수하지 못했습니다.)";
  return "(빈 출력)";
}

function Observations({ observations }: { observations: Step["observations"] }) {
  const fresh = observations.filter(item => !item.reused);
  const reused = observations.filter(item => item.reused);
  return <>
    {fresh.map(item => <div key={item.eventId}>
      {fresh.length > 1 && <p className="react-observation-stage">{stages[item.stage] ?? item.stage} · {operations[item.operation] ?? item.operation}</p>}
      <dl className="react-facts">{Object.entries(item.details).map(([key, value]) => <div key={key}>
        <dt>{facts[key] ?? key}</dt><dd>{value === null ? key === "error" ? item.ok ? "없음" : "종류 미반환 (실행 실패)" : "미측정" : typeof value === "boolean" ? value ? "통과" : "실패" :
          typeof value === "number" && !Number.isInteger(value) ? value.toFixed(4) : String(value)}</dd>
      </div>)}</dl>
      {!item.ok && <p role="status">실행 실패 · 원본 관측을 확인하세요.</p>}
    </div>)}
    {reused.length > 0 && <details className="react-reused"><summary>앞 단계 결과 {reused.length}개 재사용</summary>
      {reused.map(item => <p key={item.eventId}>{stages[item.stage] ?? item.stage} · {operations[item.operation] ?? item.operation}</p>)}
    </details>}
  </>;
}

function Handoff({ step, terminalMessage }: { step: Step; terminalMessage?: string }) {
  const next = step.nextRequest;
  if (!next) return <div className="react-terminal"><Check size={16}/><span>{terminalMessage ?? "마지막 단계 · 다음 모델 요청 없이 제출·테스트 채점으로 종료"}</span></div>;
  let included: { thought: string; action: Step["action"] } | undefined;
  try { included = JSON.parse(next.transmittedStep); } catch { /* Exact raw body remains available below. */ }
  let performance: { last_score?: number; best_score?: number } | undefined;
  try { if (next.performanceFeedback) performance = JSON.parse(next.performanceFeedback); } catch { /* Keep exact body available. */ }
  return <div className="react-handoff">
    <div className="react-handoff-proof"><Check size={16}/><strong>{next.verified ? "다음 요청에 전달 확인" : "전달 확인 필요"}</strong>
      <span className="mono">trajectory[{next.trajectoryIndex}]</span></div>
    <p className="subtext">이 단계의 Thought·Action·Observation → {next.callId.replace(/.*-c/, "호출 ")}</p>
    {typeof performance?.last_score === "number" && <p className="react-feedback-value">검증 F1 {performance.last_score.toFixed(6)} · 최고 {performance.best_score?.toFixed(6)}를 다음 계획에 전달</p>}
    <details><summary>다음 요청에 포함된 이 단계 기록</summary>
      {included && <div className="react-included"><small>전송 본문에서 읽은 Thought</small><p>{included.thought}</p>
        <Action action={included.action}/></div>}
      <details><summary>전달된 기록의 정확한 JSON</summary><pre>{next.transmittedStep}</pre></details>
    </details>
    <details><summary>다음 요청 전문</summary><TraceMessage kind="input" title="다음 모델 요청" part={{ text: next.body, chars: next.body.length, omittedAt: null }}/></details>
    {next.performanceFeedback && <details className="react-feedback-sent"><summary>다음 계획으로 전달된 성능 평가</summary><pre>{next.performanceFeedback}</pre></details>}
  </div>;
}

function PerformanceEvaluation({ run, step }: { run: Run; step: Step }) {
  const loop = run.performanceLoop;
  const current = loop?.rounds.find(item => item.round === step.step);
  if (!loop || !current) return null;
  return <section className="react-performance-evaluation" aria-label={`후보 ${step.step} 성능 평가`}>
    <h3>후보 {current.round} 평가 · 검증 Macro-F1 <span>목표 {loop.target.toFixed(2)}</span></h3>
    <dl><div><dt>이번 후보</dt><dd>{current.score?.toFixed(6) ?? "무효"}</dd></div>
      <div><dt>지금까지 최고</dt><dd>{current.bestScore?.toFixed(6) ?? "없음"}</dd></div>
      <div><dt>최근 {loop.window}회 개선량</dt><dd>{current.windowGain?.toFixed(6) ?? "비교 대기"}</dd></div></dl>
    <p><strong>{decisions[current.decision] ?? current.decision}</strong>
      <span>{current.windowGain === null ? `비교 기준 대기 · 최소 후보 ${loop.window + 1}개` : `최소 개선 기준 ${loop.minimumGain}`}</span></p>
  </section>;
}

function Column({ run, step, open }: { run: Run; step: Step | undefined; open: (run: Run, event: string) => void }) {
  const finalTimeout = !run.valid && run.events.some(event => event.stage === "test" && event.details.error_type === "TimeoutError");
  return <article className="react-column" aria-label={`ReAct 실행 ${run.reactTrace?.runIndex}`}>
    <header className="react-column-head"><div><h2>실행 {run.reactTrace?.runIndex}</h2><span className="subtext">{run.condition.model} · {run.condition.effort} · {run.condition.reasoning_mode} · {run.condition.input_level?.replace('level_', 'L')}</span></div>
      <dl><div><dt>{run.performanceLoop ? "최종 테스트 F1" : "테스트 F1"}</dt><dd>{run.f1?.toFixed(4) ?? "—"}</dd></div>
        <div><dt>테스트 AUC</dt><dd>{run.metrics?.rocAuc.toFixed(4) ?? "—"}</dd></div></dl>
      <button onClick={() => open(run, step?.sourceEvent ?? run.events[0].id)}>실행 로그<ChevronRight size={14}/></button>
    </header>
    {run.performanceLoop && <div className="react-goal-status"><strong>검증 목표 {run.performanceLoop.goalMet ? "달성" : "미달"}</strong>
      <span>{decisions[run.performanceLoop.stopReason] ?? run.performanceLoop.stopReason} · 최종 선택 후보 {run.performanceLoop.selectedRound}</span></div>}
    {!run.valid && run.reactTrace?.finalReplay && <p className="react-goal-status" role="status">
      {finalTimeout ? "최종 테스트 실행 시간 초과 · test 점수를 생성하지 못했습니다." : "최종 테스트 결과 미생성 · 아래 테스트 재실행 기록을 확인하세요."}
    </p>}
    {step && <PerformanceEvaluation run={run} step={step}/>}
    {step ? <div className="react-column-body" key={step.callId}>
      <section className="react-block"><h3><Brain size={17}/><span>Thought <small>모델이 직접 출력한 행동 설명</small></span></h3>
        <p className="react-thought">{step.thought}</p>
        <span className="react-source mono">출처 · assistant.output_text.thought</span>
      </section>
      <div className="react-connector" aria-hidden="true"><ArrowDown size={17}/></div>
      <section className="react-block"><h3><Code2 size={17}/>Action <small>{run.reactTrace?.codePolicy ? "직접 작성한 코드" : "선택한 연산"}</small></h3><Action action={step.action}/></section>
      <div className="react-connector" aria-hidden="true"><ArrowDown size={17}/></div>
      <section className="react-block"><h3><Terminal size={17}/>Observation <small>실제 실행에서 생성</small></h3>
        <Observations observations={step.observations}/>
        <details className="react-executions"><summary>실행 코드·stdout·stderr ({step.executions.length}구간)</summary>
          <p className="subtext">{run.reactTrace?.codePolicy ? "모델이 작성한 소스를 Python worker에서 실행했습니다. 아래 코드와 출력은 실제 실행 기록입니다." : "모델이 선택한 연산을 기존 고정 Python 실행기가 수행했습니다."}</p>
          {step.executions.map(item => <details key={item.id}><summary>{stages[item.stage] ?? item.stage} · {operations[item.operation] ?? item.operation}</summary>
            <h4>실제 실행 코드</h4><pre>{item.code}</pre>
            <h4>실행 결과</h4><pre>{item.result}</pre>
            <h4>stdout</h4><pre>{item.stdout || stdoutFallback(item.stdoutStatus)}</pre>
            <h4>{item.stdoutStatus && item.stdoutStatus !== "captured" ? "실행기 진단" : "stderr"}</h4><pre>{item.stderr || "(빈 출력)"}</pre>
            {item.adapterCode && <details><summary>입출력 어댑터를 포함한 전체 실행 코드</summary><pre>{item.adapterCode}</pre></details>}
            {item.workerStderr && <details><summary>worker 프로세스 stderr · 네이티브 경고 포함</summary><pre>{item.workerStderr}</pre></details>}
          </details>)}
        </details>
      </section>
      <div className="react-connector" aria-hidden="true"><ArrowDown size={17}/></div>
      <section className="react-block"><h3><ArrowRight size={17}/>다음 요청 <small>원문 대조</small></h3><Handoff step={step}
        terminalMessage={run.performanceLoop ? `${decisions[run.performanceLoop.stopReason]} · ${run.valid ? "최고 후보를 제출하고 최종 테스트 평가" : "최종 테스트 결과 미생성 · 재실행 기록 확인"}` : undefined}/></section>
      <div className="react-extras">
        {run.reactTrace?.finalReplay && <details className="react-final-replay"><summary>최종 선택 후보 {run.reactTrace.finalReplay.selectedRound} · 테스트 재실행</summary>
          <p className="subtext">탐색 종료 후 최고 검증 후보의 코드를 그대로 실행했습니다. 이 결과는 모델에 전달하지 않았습니다.</p>
          <h4>선택한 실제 코드</h4><pre>{run.reactTrace.finalReplay.code}</pre>
          <h4>최종 실행 결과</h4><pre>{run.reactTrace.finalReplay.result}</pre>
          <h4>stdout</h4><pre>{run.reactTrace.finalReplay.stdout || stdoutFallback(run.reactTrace.finalReplay.stdoutStatus)}</pre>
          <h4>stderr</h4><pre>{run.reactTrace.finalReplay.stderr || "(빈 출력)"}</pre>
          {run.reactTrace.finalReplay.adapterCode && <details><summary>입출력 어댑터를 포함한 전체 실행 코드</summary><pre>{run.reactTrace.finalReplay.adapterCode}</pre></details>}
          {run.reactTrace.finalReplay.workerStderr && <details><summary>worker 프로세스 stderr · 네이티브 경고 포함</summary><pre>{run.reactTrace.finalReplay.workerStderr}</pre></details>}
        </details>}
        <details className="react-provider-summary"><summary>별도 기록 · OpenAI 공식 추론 요약 ({step.officialSummary.length})</summary>
          <p className="subtext">위 ReAct Thought와 별개로 API reasoning 항목에서 반환된 요약입니다.</p>
          {step.officialSummary.length ? step.officialSummary.map((text, index) => <p className="react-summary-text" key={index}>{text}</p>)
            : <p>요약이 반환되지 않았습니다. ReAct Thought는 위 응답 본문에 존재합니다.</p>}
        </details>
        <details><summary>현재 호출의 요청·응답 전문</summary>
          <TraceMessage kind="input" title="모델 요청" part={{ text: step.request, chars: step.request.length, omittedAt: null }}/>
          <TraceMessage kind="output" title="모델 응답" part={{ text: step.response, chars: step.response.length, omittedAt: null }}/>
        </details>
      </div>
    </div> : <div className="react-column-body"><p>{run.performanceLoop
      ? `이 실행은 후보 ${run.performanceLoop.rounds.length}에서 ${decisions[run.performanceLoop.stopReason]}했습니다. 최고 후보 ${run.performanceLoop.selectedRound}를 보존했습니다.`
      : "이 실행에는 대응하는 단계가 없습니다."}</p></div>}
    <footer className="react-column-foot"><span>{run.calls}호출 · {elapsed(run.elapsedMs)}</span>
      <span>ReAct Thought {run.reactTrace?.steps.length}개 · 공식 요약 {run.reactTrace?.steps.filter(item => item.officialSummary.length > 0).length}/{run.calls}호출</span></footer>
  </article>;
}

type EffortPair = { effort: string; runs: Run[]; reusedExisting: boolean };
function meanValue(runs: Run[], value: (run: Run) => number | null | undefined) {
  const values = runs.map(value).filter((x): x is number => typeof x === "number" && Number.isFinite(x));
  return values.length ? values.reduce((sum, x) => sum + x, 0) / values.length : null;
}

export function ReActCompare({ runs, close, open, effortPairs, feedbackPairs, selectPair }: {
  runs: Run[]; close: () => void; open: (run: Run, event: string) => void;
  effortPairs?: EffortPair[]; feedbackPairs?: { label: string; runs: Run[] }[]; selectPair?: (run: Run) => void;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [scoresOpen, setScoresOpen] = useState(() => new URLSearchParams(window.location.search).get("scores") === "1");
  const length = Math.max(...runs.map(run => run.reactTrace?.steps.length ?? 0), 1);
  const performance = runs[0]?.performanceLoop;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (index >= length - 1) setPlaying(false);
      else setIndex(index + 1);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [playing, index, length]);
  function select(next: number) { setPlaying(false); setIndex(Math.min(length - 1, Math.max(0, next))); }
  return <section className="react-compare center-pane" aria-label="ReAct 두 실행 나란히 비교">
    <header className="react-compare-head"><div><span className="react-kicker">ReAct · {runs[0]?.reactTrace?.codePolicy ? "Python 직접 작성" : "고정 연산 선택"} · {runs[0]?.condition.model} · {runs[0]?.condition.effort} · 실제 2회 실행</span>
      <h1>{performance ? "계획 → 실행 → F1 평가 → 재계획" : "생각을 출력하고, 실행 결과를 다음 요청으로"}</h1>
      <p>{performance ? `검증 F1 목표 ${performance.target.toFixed(2)} · 최근 ${performance.window}회 개선량 < ${performance.minimumGain}이면 종료 · 최고 후보 보존`
        : "Thought는 모델 응답 본문입니다. OpenAI 공식 추론 요약은 각 열 아래에서 별도로 확인합니다."}</p></div>
      <div className="react-head-actions">
        {performance && feedbackPairs && selectPair && <label className="react-effort-select">실험 조건<select aria-label="F1 피드백 조건"
          value={runs[0]?.reactTrace?.pairId} onChange={event => {
            const pair = feedbackPairs.find(item => item.runs[0]?.reactTrace?.pairId === event.target.value);
            if (pair?.runs[0]) selectPair(pair.runs[0]);
          }}>
          {feedbackPairs.map(pair => <option key={pair.runs[0].reactTrace?.pairId} value={pair.runs[0].reactTrace?.pairId}>{pair.label}</option>)}
        </select></label>}
        {effortPairs && selectPair && <>
          <label className="react-effort-select">추론 강도<select aria-label="ReAct 추론 강도" value={runs[0]?.condition.effort ?? "low"}
            onChange={event => { const pair = effortPairs.find(item => item.effort === event.target.value); if (pair?.runs[0]) selectPair(pair.runs[0]); }}>
            {effortPairs.map(pair => <option value={pair.effort} key={pair.effort}>{pair.effort}</option>)}
          </select></label>
          <details className="react-effort-scores" open={scoresOpen} onToggle={event => setScoresOpen(event.currentTarget.open)}>
            <summary>5단계 점수 비교</summary><div className="react-score-panel">
              <h2>추론 강도별 점수</h2><p>Luna · standard · L3 · 각 2회 · 성공 실행 평균</p>
              <table><thead><tr><th>추론 강도</th><th>유효 제출</th><th>F1 평균</th><th>AUC 평균</th><th>AUC ≥ .77</th><th>평균 시간</th><th>기록</th></tr></thead>
                <tbody>{effortPairs.map(pair => {
                  const valid = pair.runs.filter(run => run.valid);
                  return <tr key={pair.effort} className={pair.effort === runs[0]?.condition.effort ? "selected-effort" : ""}>
                    <th>{pair.effort}{pair.reusedExisting && <small>기존</small>}</th><td>{valid.length}/{pair.runs.length}</td>
                    <td>{meanValue(valid, run => run.f1)?.toFixed(4) ?? "—"}</td>
                    <td>{meanValue(valid, run => run.metrics?.rocAuc)?.toFixed(4) ?? "—"}</td>
                    <td>{valid.filter(run => (run.metrics?.rocAuc ?? 0) >= .77).length}/{pair.runs.length}</td>
                    <td>{((meanValue(pair.runs, run => run.elapsedMs) ?? 0) / 1000).toFixed(1)}초</td>
                    <td><button aria-label={`${pair.effort} 두 실행 기록`} onClick={() => {
                      setScoresOpen(false); if (pair.runs[0]) selectPair(pair.runs[0]);
                    }}><ChevronRight size={17}/></button></td>
                  </tr>;
                })}</tbody></table>
              <p>low는 기존 2회 결과입니다. 2회 관측이므로 일반적인 성능 우위로 해석하지 않습니다.</p>
            </div>
          </details>
        </>}
        <button className="react-back" onClick={close}><ArrowLeft size={15}/>실행 목록</button>
      </div></header>
    <nav className="react-stage-nav" aria-label="두 실행의 동기화 단계">
      {Array.from({ length }, (_, current) => <button key={current} aria-pressed={index === current} onClick={() => select(current)}>
        <span>{current + 1}</span>{performance ? `후보 ${current + 1}` : stages[runs[0]?.reactTrace?.steps[current]?.stage ?? ""] ?? `단계 ${current + 1}`}
      </button>)}
      <button className="react-play" aria-pressed={playing} onClick={() => { if (index === length - 1) setIndex(0); setPlaying(!playing); }}>
        {playing ? <Pause size={16}/> : <Play size={16}/>}<span>{playing ? "재생 멈춤" : "두 실행 함께 재생"}</span></button>
    </nav>
    <div className="react-compare-grid">{runs.map(run => <Column key={run.id} run={run} step={run.reactTrace?.steps[index]} open={open}/>)}</div>
    <footer className="react-navigation"><button disabled={index === 0} onClick={() => select(index - 1)}><ArrowLeft size={16}/>이전 단계</button>
      <span role="status">{index + 1} / {length} · 같은 단계를 나란히 보고 있습니다.</span>
      <button disabled={index === length - 1} onClick={() => select(index + 1)}>다음 단계<ArrowRight size={16}/></button></footer>
  </section>;
}
