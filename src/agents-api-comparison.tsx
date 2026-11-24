import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, CircleAlert } from "lucide-react";
import { firstEvent, type AgentsApiComparison, type Run } from "./trace-dashboard-data";
import "./agents-api-comparison.css";

type Props = { comparison: AgentsApiComparison; selected: Run; runs: Run[]; open: (id: string, run?: Run) => void; selectTask: (run: Run) => void };
const recipes: Record<string, string> = { logistic: "로지스틱 회귀", forest: "랜덤 포리스트", hist_gradient_boosting: "히스토그램 부스팅" };
const candidates: Record<string, string> = { keep_feature: "압력 포함", drop_feature: "압력 제외", descriptors: "설명 변수", with_fingerprints: "분자 지문 포함" };
const number = (value: number) => value.toLocaleString("ko-KR");

export function AgentsComparison({ comparison, selected, runs, open, selectTask }: Props) {
  const [tab, setTabState] = useState<"score" | "recovery" | "conditions">(() => {
    const saved = new URLSearchParams(window.location.search).get("comparisonSection");
    return saved === "recovery" || saved === "conditions" ? saved : "score";
  });
  const [round, setRound] = useState(0);
  const [showUsage, setShowUsage] = useState(false);
  const task = comparison.tasks.find(item => item.task === selected.group) ?? comparison.tasks[0];
  const native = task.arms.find(arm => arm.kind === "agents_api")!;
  const nativeRun = runs.find(run => run.id === native.run)!;
  const active = task.history[round] ?? task.history[0];
  function setTab(next: typeof tab) {
    const url = new URL(window.location.href);
    url.searchParams.set("comparisonSection", next);
    window.history.replaceState(null, "", url);
    setTabState(next);
  }
  function evidence(id: string | null, run = nativeRun) {
    if (id) open(id, run);
  }
  return <section className="agents-comparison scroller" aria-label="Agents API와 기존 하네스 비교">
    <div className="agents-context">
      <nav aria-label="비교 과제">{comparison.tasks.map(item => <button key={item.task} type="button"
        aria-pressed={task.task === item.task} onClick={() => {
          const target = runs.find(run => run.id === item.arms.find(arm => arm.kind === "agents_api")?.run);
          if (target) selectTask(target);
          setRound(0);
        }}>{item.label}</button>)}</nav>
      <span>{comparison.model} · {comparison.effort} · 각 1회</span>
    </div>
    <p className="agents-headline">{task.comparisonDelta === 0
      ? <>Agents API와 v4.3.0의 최종 점수는 <strong>{native.score.toFixed(4)}</strong>로 같습니다.</>
      : <>Agents API의 최종 {task.metric}는 <strong>{native.score.toFixed(4)}</strong>입니다.</>}</p>
    <p className="agents-outcome"><Check size={13} aria-hidden="true"/>세 방식 모두 유효 제출
      <span>목표 {task.target.toFixed(2)} · {native.score >= task.target ? "Agents API 달성" : "Agents API 미달"}</span></p>
    <nav className="agents-tabs" aria-label="비교 질문">
      <button type="button" aria-pressed={tab === "score"} onClick={() => setTab("score")}>점수·비용</button>
      <button type="button" aria-pressed={tab === "recovery"} onClick={() => setTab("recovery")}>오류·복구</button>
      <button type="button" aria-pressed={tab === "conditions"} onClick={() => setTab("conditions")}>조건·선택 근거</button>
    </nav>
    {tab === "score" && <div className="agents-tab-content">
      <table className={`agents-table${showUsage ? " is-usage" : ""}`}>
        <caption className="agents-sr-only">{task.label}의 최종 테스트 점수와 실행 비용 비교</caption>
        <thead><tr><th scope="col">{task.metric}</th>{task.arms.map(arm => <th scope="col" key={arm.run}>
          {arm.kind === "first" ? "단일 선택" : arm.kind === "search" ? "Datawise v4.3.0" : "Agents API"}</th>)}</tr></thead>
        <tbody>
          <tr className="agents-score-row"><th scope="row">최종 테스트</th>{task.arms.map(arm => <td key={arm.run}>
            <strong className="mono">{arm.score.toFixed(4)}</strong><span className="agents-score-track" aria-hidden="true"><i style={{ width: `${arm.score * 100}%` }}/></span>
            <small>{arm.score >= task.target ? "기준 달성" : "기준 미달"}</small>
          </td>)}</tr>
          {!showUsage && <><tr><th scope="row">토큰 환산액</th>{task.arms.map(arm => <td key={arm.run} className="mono">${arm.cost.usd.toFixed(4)}{!arm.cost.cacheWriteKnown && " +α"}</td>)}</tr>
          <tr><th scope="row">실행 환경 비용</th>{task.arms.map(arm => <td key={arm.run}>{arm.hostedReferenceUsd != null ? <>
            <span className="mono">${arm.hostedReferenceUsd.toFixed(2)} / 20분</span><small>4 GB 공시 기준</small></> : <>로컬<small>비용 미계측</small></>}</td>)}</tr></>}
          {showUsage && <><tr><th scope="row">모델 요청·생성</th>{task.arms.map(arm => <td key={arm.run}>{arm.calls}회<small>출력 {number(arm.usage.output_tokens)}토큰</small></td>)}</tr>
          <tr><th scope="row">기록된 전체 시간</th>{task.arms.map(arm => <td key={arm.run}>{arm.elapsed.toFixed(1)}초</td>)}</tr>
          <tr><th scope="row">입력 / 캐시</th>{task.arms.map(arm => <td key={arm.run}><span className="mono">{number(arm.usage.input_tokens)}</span><small>캐시 {number(arm.usage.cached_tokens)}</small></td>)}</tr></>}
        </tbody>
        <tfoot><tr><th scope="row">실행 근거</th>{task.arms.map(arm => <td key={arm.run}><button type="button" onClick={() => {
          const run = runs.find(item => item.id === arm.run);
          if (run) open(firstEvent(run), run);
        }}>로그 보기<ArrowUpRight size={12} aria-hidden="true"/></button></td>)}</tr></tfoot>
      </table>
      <p className="agents-footnote">{showUsage ? "기존 요청·원격 생성 스팬 기준. 준비·회수 시간 범위는 실행기별로 다릅니다."
        : "α 캐시 쓰기 미공개 · 호스팅 공시 기준 · 실제 청구액 미확인"}</p>
      <div className="agents-score-actions">
        <button type="button" aria-pressed={showUsage} onClick={() => setShowUsage(!showUsage)}>{showUsage ? "비용 비교로" : "호출·토큰·시간 근거"}</button>
        <button type="button" onClick={() => setTab("recovery")}>무엇을 복구했나요?<ArrowRight size={13} aria-hidden="true"/></button>
      </div>
    </div>}
    {tab === "recovery" && <div className="agents-tab-content" aria-live="polite">
      <p className="agents-recovery-summary"><strong>예측 생성 후 확인 명령 {native.failures}/{nativeRun.verification.workerPairs ?? 0}건</strong>이 실패했고, 후속 검증을 통과했습니다. 기존 두 방식의 실패 셀은 각 0건입니다.</p>
      <div className="agents-recoveries">{task.failures.map((item, index) => <article className="agents-recovery" key={item.label}>
        <h3><CircleAlert size={14} aria-hidden="true"/>{item.label}</h3>
        <div className="agents-code-change"><code>{item.before}</code><ArrowRight size={13} aria-hidden="true"/><code>{item.after}</code></div>
        <div className="agents-recovery-steps" aria-label={`복구 사례 ${index + 1}`}>
          <button type="button" disabled={!item.failure} onClick={() => evidence(item.failure)}>오류 관측</button>
          <span className="agents-trace-gap">후속 입력 전문 미제공</span>
          <button type="button" disabled={!item.repair} onClick={() => evidence(item.repair)}>명령 변경</button>
          <button type="button" disabled={!item.verified} onClick={() => evidence(item.verified)}>후속 검증 통과</button>
        </div>
        <details className="agents-case-detail"><summary>무엇을 고쳤나요?</summary><p>{item.explanation} 오류 원문의 재전달은 확인되지 않았습니다.</p></details>
      </article>)}</div>
      <button type="button" className="agents-evidence agents-recovery-next" onClick={() => setTab("conditions")}>비교 조건과 최고 후보 확인<ArrowRight size={14} aria-hidden="true"/></button>
    </div>}
    {tab === "conditions" && <div className="agents-tab-content" aria-live="polite">
      <p className="agents-answer">같은 분할·후보 코드에서 <strong>{recipes[task.history.at(-1)!.incumbent.recipe]} · {candidates[task.history.at(-1)!.incumbent.candidate]}</strong>를 보존했습니다.</p>
      <div className="agents-selection-flow" aria-label="후보 비교 순서">{task.history.map((item, index) => <button key={item.round} type="button"
        aria-pressed={round === index} onClick={() => setRound(index)}><span>{recipes[item.recipe]}</span><b className="mono">{Math.max(...item.scores.map(score => score.score)).toFixed(4)}</b>
        <small>{item.improved ? "최고 갱신" : "최고 유지"}</small></button>)}</div>
      <p className="agents-decision">{active.round === 1
        ? "기존 실험과 같은 첫 모델로 두 표현을 비교했습니다. 이후에도 이 검증 데이터를 기준으로 최고 후보를 보존했습니다."
        : `직전 비교 결과를 근거로 ${recipes[active.recipe]}를 시험했습니다. 이번 검증 뒤 최고 ${active.incumbent.score.toFixed(4)}를 ${active.improved ? "갱신" : "유지"}했습니다.`}</p>
      <button type="button" className="agents-evidence" onClick={() => evidence(active.event)}>선택·측정 원본 명령<ArrowUpRight size={13} aria-hidden="true"/></button>
      <details className="agents-conditions">
        <summary>동일한 조건과 남은 차이 확인</summary>
        <p>학습 {number(task.rows.train)} · 검증 {number(task.rows.validation)} · 테스트 {number(task.rows.test)}행. 입력 해시·후보 코드·평가기와 주요 패키지를 대조했습니다.</p>
        {comparison.notes.map(note => <p key={note}>{note}</p>)}
        <p><a href={comparison.pricingSource} target="_blank" rel="noreferrer">OpenAI 요금 근거 · {comparison.pricedAt}</a></p>
        {task.validation_differences.length > 0 && <p>KAMP 로지스틱 검증 AP에 최대 {Math.max(...task.validation_differences.map(item => Math.abs(item.native - item.reference))).toFixed(6)}의 수치 차이가 있었습니다. 최고 후보와 최종 AP는 같습니다.</p>}
      </details>
      <button type="button" className="agents-next" onClick={() => setTab("score")}>점수·비용으로 돌아가기<ArrowRight size={14} aria-hidden="true"/></button>
    </div>}
  </section>;
}
