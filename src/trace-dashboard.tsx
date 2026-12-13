import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { createRoot } from "react-dom/client";
import { CastingExample } from "./casting-example";
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Braces, Check, ChevronDown,
  CircleAlert, CircleCheck, Database, GitCompareArrows, Layers3,
  ListTree, LockKeyhole, Radio, Search, Terminal, Workflow, X,
} from "lucide-react";
import {
  checksFor, comparePaths, conditionLabel, elapsed, eventGroup, eventOutcome, executionGroups,
  executionIdentity, firstEvent, harnessLabel, issueLabels, issuesFor, logGroups, logLabel, problemLabel, reasoningSummaryCount,
  relatedRuns, safeLink, snapshotSchema, sourceFields, stageLabel, statusLabels,
  type RepeatComparison, type Run, type Snapshot, type TraceEvent,
} from "./trace-dashboard-data";
import { RecoveryFlow } from "./trace-recovery";
import { RequestHistory } from "./trace-request-history";
import { CaptureAudit } from "./trace-capture-audit";
import { AgentsComparison } from "./agents-api-comparison";
import { IOPanel } from "./trace-io-panel";
import { TraceMessage } from "./trace-message";
import { ReActCompare } from "./trace-react-compare";
import { CostDetails, CostDialog } from "./trace-cost";
import { callShare, costCohort, costFor, percentage, positionText } from "./trace-cost-data";
import "./trace-dashboard.css";

const PLAN = "https://scienceagentbench-research.vercel.app/trace-connections/";
const SAMPLE = import.meta.env.BASE_URL + "data/trace-dashboard.sample.json";
const LOCAL_RECORDS = "/__clintox_trace_workspace.json";
const LOOPBACK_RECORDS = "http://127.0.0.1:4185" + LOCAL_RECORDS;
const SHARED_RECORDS = import.meta.env.BASE_URL + "data/shared-trace.json";
const DATAWISE_AGENT_PAPER = "https://aclanthology.org/2025.emnlp-main.58/";
const methods = [
  { id: "VCC", label: "원본 행", href: "https://arxiv.org/abs/2603.29678" },
  { id: "AgentRx", label: "단계 검사", href: "https://aclanthology.org/2026.findings-emnlp.598/" },
  { id: "SSCBench", label: "오류 전달", href: "https://arxiv.org/abs/2610.11514" },
  { id: "TraceProbe", label: "경로 비교", href: "https://arxiv.org/abs/2607.06184" },
  { id: "Signals", label: "반복 오류", href: "https://arxiv.org/abs/2611.04507" },
] as const;
const inspectorFields: Record<string, string[]> = {
  request_input: ["store", "max_output_tokens", "requested_summary", "streaming"],
  model_response: ["output_types", "service_tier", "incomplete_reason", "input_tokens", "output_tokens", "cached_input_tokens", "returned_tool_count"],
  stream_end: ["received", "first_sequence", "sequence_gaps", "duplicate_receipts", "out_of_order"],
  response_retrieval: ["store", "summary_fragments"],
  evaluation: ["average_precision", "roc_auc"],
  tool_defined: ["tool_kind"],
  tool_selected: ["tool_kind"],
  plan_tool_observation: ["tool_kind", "tool_contract_passed"],
  preparation_ready: ["exploration_calls", "evidence_count"],
  preparation_blocked: ["exploration_calls"],
  goal_evaluation: ["validation_ap", "target_validation_ap", "submission_rows", "target_submission_rows", "goal_met"],
  evidence_action_required: ["tool_id", "validation_id", "metric"],
  evidence_action_planned: ["recipe", "validation_id"],
  evidence_action_compared: ["recipe", "candidate_count", "validation_id", "metric"],
  evidence_decision: ["candidate", "validation_score"],
  evidence_action_applied: ["recipe", "candidate", "applied"],
  evidence_action_verified: ["recipe", "candidate", "applied"],
  candidate_search_proposed: ["search_round", "recipe", "validation_score"],
  candidate_search_measured: ["search_round", "recipe", "validation_score", "best_score", "improved"],
  candidate_search_selected: ["recipe", "candidate", "validation_score"],
  candidate_search_stopped: ["search_round", "best_score", "reason"],
  worker_lifecycle: ["killed"],
  resource_sample: ["cpu_seconds", "rss_bytes", "read_bytes", "write_bytes"],
  artifact_check: ["artifact_status"],
  artifact_lineage: ["before", "after"],
  termination: ["verified_repairs"],
  collector_health: ["failed_writes"],
};
const pythonFields = ["execution_mode", "epoch", "elapsed_ms", "timeout_seconds", "timed_out",
  "process_returncode", "failure_kind", "code_chars", "stdout_chars", "stderr_chars"];
const factLabels: Record<string, string> = {
  cell: "셀 실행", replay: "코드 재실행", script: "스크립트 실행", exception: "셀 예외",
  worker_exit: "워커 종료", worker_transport: "워커 통신 오류", timeout: "시간 초과", process_exit: "프로세스 실패",
};
type Method = (typeof methods)[number]["id"];
type OpenEvidence = (id: string, sourceRun?: Run) => void;
type View = "logs" | "sources" | "analysis" | "recovery" | "requests" | "harness" | "repeats" | "coverage" | "search-repeats" | "agents-comparison" | "effort-comparison" | "react";
type PrivateSelection = { run: string; event?: string; view: View; showIO: boolean };

function Dot({ status }: { status: string }) {
  return <i className={"dot dot-" + status} aria-hidden="true" />;
}

function runOutcome(run: Run) {
  if (!run.performanceLoop) return statusLabels[run.outcome];
  if (!run.valid) return "유효 제출 실패";
  return run.performanceLoop.testGoalMet ? "F1 목표 달성" : "유효 제출 · F1 목표 미달";
}

function listIcon(event: TraceEvent) {
  const role = eventGroup(event);
  if (event.status === "fail") return <CircleAlert size={16} />;
  if (role === "model") return <Radio size={15} />;
  if (role === "worker") return <Terminal size={15} />;
  if (role === "proof") return <Check size={15} />;
  return event.kind === "attachment" ? <ArrowRight size={15} /> : <Workflow size={15} />;
}

function RunList({ snapshot, executions, selected, selectRun, group, setGroup, cohort, showCost }: {
  snapshot: Snapshot; executions: ReturnType<typeof executionGroups>; selected: Run; selectRun: (run: Run) => void;
  group: string; setGroup: (value: string) => void; cohort: number[]; showCost: (runs: Run[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [withIssues, setWithIssues] = useState(false);
  const selectedRef = useRef<HTMLButtonElement>(null);
  const selectedExecution = executionIdentity(selected).id;
  const grouped = executions.filter(execution => group === "all" || execution.attempts[0].group === group);
  const runs = grouped.filter(execution => (!withIssues || execution.attempts.some(run => run.issues.length)) &&
    [execution.name, ...execution.attempts.map(run => [run.name, harnessLabel(run), conditionLabel(run), runOutcome(run)].join(" "))].join(" ")
      .toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(b.attempts.some(run => run.id === snapshot.recommendedRun)) -
      Number(a.attempts.some(run => run.id === snapshot.recommendedRun)));
  useEffect(() => { selectedRef.current?.scrollIntoView({ block: "nearest" }); }, [selected.id]);
  return <aside className="run-pane pane" aria-label="에이전트 실행 목록">
    <div className="pane-title"><h2>에이전트 실행</h2><span className="mono subtext">{runs.length} / {executions.length}</span></div>
    <div className="run-controls">
      <label className="search-field"><Search size={15}/><input aria-label="실행 검색" placeholder="실행, 조건 또는 상태 검색"
        value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label className="select-field"><Layers3 size={15}/><select aria-label="기록 묶음" value={group} onChange={event => setGroup(event.target.value)}>
        <option value="all">전체 기록</option>
        {snapshot.groups.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
      </select><ChevronDown size={13}/></label>
      <div className="run-filters" aria-label="실행 상태">
        <button aria-pressed={!withIssues} onClick={() => setWithIssues(false)}>전체</button>
        <button aria-pressed={withIssues} onClick={() => setWithIssues(true)}>문제 있는 실행</button>
      </div>
    </div>
    <div className="run-list scroller">
      {runs.length ? runs.map(execution => {
        const active = execution.id === selectedExecution;
        const matchingAttempt = withIssues ? execution.attempts.find(attempt => attempt.issues.length) : undefined;
        const run = matchingAttempt ?? (active ? selected : execution.attempts[0]);
        const nativePrice = run.condition.harness === "agents_api"
          ? snapshot.agentsApiComparisons?.flatMap(item => item.tasks).flatMap(item => item.arms).find(item => item.run === run.id)?.cost
          : undefined;
        return <div className={"run-row" + (active ? " selected" : "")} key={execution.id}>
          <button type="button" className="run-row-select" onClick={() => selectRun(run)}
            aria-current={active ? "true" : undefined} ref={active ? selectedRef : undefined}>
          <span className="run-row-main"><strong>{harnessLabel(run)}{run.harnessVersion && run.condition.harness !== "agents_api" && ` v${run.harnessVersion}`}</strong><Dot status={run.outcome}/></span>
          <span className="run-row-id mono">{execution.name}</span>
          <span className="run-row-meta"><span>{execution.attempts.length > 1 ? execution.attempts.length + "회 시도" : conditionLabel(run) || "단독 검증"}</span>
            <span>{runOutcome(run)}</span></span>
          </button>
          {run.condition.harness === "agents_api" ? <span className="run-row-cost mono">{nativePrice ? `토큰 환산 $${nativePrice.usd.toFixed(4)} +α` : "비용 정보 미제공"}</span> :
            <button type="button" className="run-row-cost mono" onClick={() => showCost(execution.attempts)}
              aria-label={(run.publicId ?? run.id) + "의 비용 분포와 원화 금액 보기"}>비용 {positionText(costFor(execution.attempts), cohort)}</button>}
        </div>;
      }) : <p className="empty-note">검색과 일치하는 실행이 없습니다.</p>}
    </div>
  </aside>;
}

function ExecutionLogs({ run, groups, selected, expanded, expand, problemsOnly, open, denominator, showCost }: {
  run: Run; groups: ReturnType<typeof logGroups>; selected: TraceEvent | undefined;
  expanded: string | null; expand: (id: string | null) => void; problemsOnly: boolean; open: OpenEvidence;
  denominator: Run[]; showCost: (call: string) => void;
}) {
  const active = useRef<HTMLButtonElement>(null);
  const currentSelected = selected?.id;
  const span = Math.max(run.elapsedMs, 1);
  const issues = new Set(run.issues.map(issue => issue.evidence));
  const visible = problemsOnly ? groups.filter(group => group.problems) : groups;
  useEffect(() => {
    const row = active.current;
    const viewport = row?.closest<HTMLElement>(".timeline-list");
    if (!row || !viewport) return;
    const position = row.getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    if (position.top < bounds.top + 39 || position.bottom > bounds.bottom - 39) {
      viewport.scrollTop += position.top - bounds.top - viewport.clientHeight * 0.38;
    }
  }, [run.id, currentSelected, expanded, problemsOnly]);

  return <>
    <div className="timeline-head timeline-grid" aria-hidden="true">
      <span>호출과 관측 기록</span>
      <span className="timeline-axis mono"><span>0</span><span>{elapsed(span / 2)}</span><span>{elapsed(span)}</span></span>
      <span>총비용 대비</span>
      <span>기록</span>
    </div>
    <div className="timeline-list scroller" aria-label="호출별 원자 로그">
      {!visible.length && <p className="empty-note">{problemsOnly ? "이 시도에서 관측된 문제 로그가 없습니다." : "이 시도의 로그가 없습니다."}</p>}
      {visible.map(group => {
        const isOpen = problemsOnly || expanded === group.id;
        const rows = problemsOnly ? group.events.filter(event => issues.has(event.id)) : group.events;
        let start = Infinity, end = 0;
        for (const event of group.events) {
          if (event.offsetMs === null) continue;
          start = Math.min(start, event.offsetMs);
          end = Math.max(end, event.offsetMs);
        }
        const left = Number.isFinite(start) ? Math.min(98, start / span * 100) : null;
        const width = left === null ? 0 : Math.min((end - start) / span * 100, 100 - left);
        const label = <>
          <span className="call-name">
            {!problemsOnly && <ChevronDown size={15}/>}
            <strong>{group.label}</strong>{group.stage && <small>{stageLabel(group.stage)}</small>}
          </span>
          <span className={"time-track ink-" + (group.problems ? "fail" : "worker")} aria-hidden="true">
            {left !== null && <i className={width ? "time-bar" : "time-point"} style={{ left: left + "%", width: width ? "max(5px, " + width + "%)" : "5px" }}/>}
          </span>
        </>;
        return <section className={"call-block" + (group.problems ? " has-problem" : "")} key={group.id}>
          <div className={"call-row timeline-grid" + (isOpen ? " expanded" : "")}>
            {problemsOnly ? <div className="call-expand">{label}</div> :
              <button type="button" className="call-expand" aria-expanded={isOpen} aria-controls={"call-logs-" + group.id}
                onClick={() => expand(isOpen ? null : group.id)}>{label}</button>}
            {group.events.some(event => event.call) ? <button type="button" className="call-cost mono"
              aria-label={group.label + "의 비용 비중과 원화 금액 보기"} onClick={() => showCost(group.id)}>
              {percentage(callShare([run], group.id, denominator))}
            </button> : <span className="call-cost mono">—</span>}
            <span className="call-count">{group.problems ? <span className="call-problem"><CircleAlert size={13}/>문제 {group.problems}</span> : <span>{group.events.length}개</span>}</span>
          </div>
          <div id={"call-logs-" + group.id} hidden={!isOpen}>
            {isOpen && rows.map(event => {
              const selectedRow = event.id === currentSelected;
              const problem = issues.has(event.id);
              const summaryCount = event.kind === "model_response" ? reasoningSummaryCount(event) : null;
              return <button key={event.id} className={"timeline-row atomic-row" + (selectedRow ? " selected" : "")}
                aria-pressed={selectedRow} onClick={() => open(event.id)} ref={selectedRow ? active : undefined}>
                <span className="timeline-meta">
                  <span className={"event-icon ink-" + (problem ? "fail" : eventGroup(event))}>{problem ? <CircleAlert size={15}/> : listIcon(event)}</span>
                  <span className="timeline-label"><strong>{logLabel(event)}</strong><small className="mono">L{event.line}</small>
                    {summaryCount !== null && summaryCount > 0 && <small className="summary-badge">
                      {event.reasoningSummary?.publicExcerpts?.length ? "요약 보기" : "요약 " + summaryCount + "개"}
                    </small>}
                  </span>
                </span>
                <span className={problem ? "log-status log-status-problem" : "log-status"}>{problem ? "문제" : eventOutcome(event)}</span>
                <span className="event-duration mono">{event.offsetMs === null ? "—" : "+" + elapsed(event.offsetMs)}</span>
              </button>;
            })}
          </div>
        </section>;
      })}
    </div>
  </>;
}

function EvidenceLink({ run, id, open, label }: { run: Run; id: string | null; open: OpenEvidence; label?: string }) {
  const event = run.events.find(item => item.id === id);
  return event ? <button className="evidence-link" onClick={() => open(event.id, run)}>
    <span>{label ?? logLabel(event)}</span><span className="mono">L{event.line}</span><ArrowUpRight size={13} />
  </button> : <span className="subtext">{label ?? "기록 미확인"}</span>;
}

const actionCandidateLabels: Record<string, string> = {
  keep_feature: "포함", drop_feature: "제외", descriptors: "설명 변수", with_fingerprints: "설명 변수 + 지문",
};
const actionRecipeLabels: Record<string, string> = {
  logistic: "로지스틱 회귀", hist_gradient_boosting: "히스토그램 부스팅", forest: "랜덤 포리스트",
};

function EvidenceActionPanel({ run, selected, open }: { run: Run; selected?: TraceEvent; open: OpenEvidence }) {
  const action = run.evidenceAction;
  if (!action) return null;
  if (action.eligibility === "not_triggered") {
    return <p className="action-empty">분포 차이가 작업 기준에 미달해 추가 비교 없이 진행했습니다.</p>;
  }
  if (action.eligibility !== "required") {
    return <p className="action-empty">비교 조건을 확인할 근거가 준비되지 않았습니다.</p>;
  }
  const feature = action.feature === "Coolant_Pressure" ? "냉각수 압력" : action.feature;
  const rows = action.candidates[0]?.rows;
  const decision = action.selected ? actionCandidateLabels[action.selected] ?? action.selected : null;
  const proof = action.events.evidence_action_verified ?? action.events.evidence_action_applied ?? action.events.evidence_action_failed;
  const proofFailed = run.events.some(event => event.id === proof && event.status === "fail");
  const steps = [
    {
      label: "관측 → 비교 계획", id: action.events.evidence_action_planned ?? action.events.evidence_action_required,
      detail: <>{feature} <span className="mono">KS {action.ks?.toFixed(3)} ≥ {action.threshold}</span></>,
    },
    {
      label: rows ? `검증 AP · ${rows}건` : "후보 검증", id: action.events.evidence_action_compared,
      detail: rows ? action.candidates.map(item => <span className={item.id === action.selected ? "picked-score" : ""} key={item.id}>
        {actionCandidateLabels[item.id] ?? item.id} <span className="mono">{item.ap.toFixed(4)}</span>
      </span>) : "검증 결과 미확인",
    },
    {
      label: "선택 → 최종 반영", id: proof,
      detail: action.finalVerified ? "재실행·제출 파일 일치" : proofFailed ? "제출 파일 검증 실패" : "최종 확인 미완료",
    },
  ];
  return <section className="action-evidence" aria-label="근거가 바꾼 실행">
    <header><h3>{decision ? `${feature} ${decision} 선택` : "분포 차이를 후보 검증으로 연결"}</h3>
      {action.recipe && <span>{actionRecipeLabels[action.recipe] ?? action.recipe}</span>}
    </header>
    <div className="action-evidence-steps">
      {steps.map(step => <button type="button" key={step.label} disabled={!step.id}
        aria-pressed={selected?.id === step.id && !!step.id} aria-controls="selected-log" onClick={() => { if (step.id) open(step.id); }}>
        <span className="action-step-label">{step.label}<ArrowUpRight size={14} aria-hidden="true"/></span>
        <span className="action-step-detail">{step.detail}</span>
      </button>)}
    </div>
  </section>;
}

const searchStopLabels: Record<string, string> = {
  first_verified_selection: "첫 검증의 최고 후보로 마감",
  no_improvement_limit: "연속 비교에서 개선 없음",
  registered_candidates_exhausted: "등록한 모델 후보를 모두 시도",
  candidate_trial_limit: "후보 비교 횟수 한도 도달",
  reserved_submission_budget: "재실행에 필요한 예산 확보",
  proposal_unavailable: "다음 후보 응답 없음",
  proposal_evidence_mismatch: "다음 후보의 근거가 측정 기록과 불일치",
  preparation_blocked: "검증 근거 정리에서 중단",
  exploration_budget: "탐색 호출 한도 소진",
  max_output_tokens: "응답당 출력 8,000토큰 한도",
};

function CandidateSearchPanel({ run, all, open }: { run: Run; all: Run[]; open: OpenEvidence }) {
  const search = run.candidateSearch!;
  const [index, setIndex] = useState(search.rounds.length > 1 ? 1 : 0);
  const counterpart = all.find(other => other.candidateSearch?.pair === search.pair && other.id !== run.id);
  const first = search.mode === "first" ? search : counterpart?.candidateSearch;
  const iterative = search.mode === "search" ? search : counterpart?.candidateSearch;
  const metric = search.metric === "average_precision" ? "AP" : "Macro ROC-AUC";
  const difference = first?.evaluation != null && iterative?.evaluation != null ? iterative.evaluation - first.evaluation : null;
  const active = search.rounds[index];
  const recipeLabel = (name: string) => actionRecipeLabels[name] ?? name;
  const candidateLabel = (name: string) => actionCandidateLabels[name] ?? name;
  const preparationFailure = run.events.find(event => event.kind === "preparation_blocked" && event.status === "fail");
  const stopCode = search.stop ?? search.effortSweep?.failureReason;
  const stop = stopCode ? searchStopLabels[stopCode] ?? stopCode
    : preparationFailure ? searchStopLabels.preparation_blocked : "후보 비교 완료 전 종료";
  const finalProof = search.verified ? run.events.find(event => event.kind === "evidence_action_verified" && event.status === "pass") : undefined;
  return <section className="action-evidence candidate-search-panel" aria-label="최고 후보 탐색 비교">
    <header>
      <h3>최종 평가 {metric}</h3>
      {search.effortSweep ? <div className="search-comparison">
        <span>{run.condition.effort} · {search.effortSweep.index}회 <b className="mono">{search.evaluation?.toFixed(4) ?? "미채점"}</b></span>
        {search.effortSweep.reasoningTokens != null && <span>추론 <b className="mono">{search.effortSweep.reasoningTokens.toLocaleString("ko-KR")}</b>토큰</span>}
      </div> : <div className="search-comparison">
        <span>기존 <b className="mono">{first?.evaluation?.toFixed(4) ?? "미채점"}</b></span>
        <ArrowRight size={14} aria-hidden="true"/>
        <span>탐색 <b className="mono">{iterative?.evaluation?.toFixed(4) ?? "미채점"}</b></span>
        {difference !== null && <span className="search-delta">차이 <b className="mono">{difference > 0 ? "+" : ""}{difference.toFixed(4)}</b></span>}
      </div>}
      {counterpart && <button type="button" className="plain-button search-counterpart"
        onClick={() => open(counterpart.candidateSearch?.rounds[0]?.measurementEvent ?? firstEvent(counterpart), counterpart)}>
        {search.mode === "search" ? "기존 실행" : "탐색 실행"}<ArrowUpRight size={14} aria-hidden="true"/>
      </button>}
    </header>
    {active && <>
      <nav className="search-rounds" aria-label="검증 순서">
        {search.rounds.map((round, position) => <button key={round.round} type="button"
          aria-pressed={index === position} onClick={() => {
            setIndex(position);
            if (round.measurementEvent) open(round.measurementEvent);
          }}>
          {round.round}차 · {recipeLabel(round.recipe)}
        </button>)}
      </nav>
      <div className="search-round-detail" aria-live="polite">
        <div className="search-reason">
          {active.reason ? <>
            <b>인용한 검증 근거</b> {recipeLabel(active.reason.recipe)} · {candidateLabel(active.reason.candidate)} <b className="mono">{active.reason.score.toFixed(4)}</b>
            <p>{active.reason.hypothesis}</p>
          </> : <p>{search.effortSweep ? "모든 강도에서 같은 첫 모델과 검증 데이터를 사용했습니다."
            : "두 방식에서 고정한 첫 모델을 같은 검증 데이터에 적용했습니다."}</p>}
        </div>
        <div className="search-measurement">
          <span>{active.failed ? "검증 실패" : active.scores.map(item =>
            <span key={item.candidate}>{candidateLabel(item.candidate)} <b className="mono">{item.score.toFixed(4)}</b></span>)}</span>
          <strong>최고 {active.improved ? "갱신" : "유지"} <span className="mono">{active.incumbent.score.toFixed(4)}</span></strong>
        </div>
      </div>
    </>}
    <div className="search-evidence-links">
      {active?.proposalEvent && <EvidenceLink run={run} id={active.proposalEvent} open={open} label="선택 근거 로그"/>}
      {active?.measurementEvent && <EvidenceLink run={run} id={active.measurementEvent} open={open} label="검증·보존 로그"/>}
      <EvidenceLink run={run} id={search.stopEvent ?? search.effortSweep?.endEvent ?? preparationFailure?.id ?? null} open={open} label={stop}/>
      {finalProof && <EvidenceLink run={run} id={finalProof.id} open={open} label="최종 반영 확인"/>}
    </div>
  </section>;
}

type SearchRepeat = NonNullable<NonNullable<Run["candidateSearch"]>["repeat"]>;
type EffortSweep = NonNullable<NonNullable<Run["candidateSearch"]>["effortSweep"]>;

const effortOrder = ["low", "medium", "high", "xhigh", "max"];
const effortTasks = [{ id: "kamp", label: "KAMP" }, { id: "clintox", label: "ClinTox" }];

function EffortComparison({ sweep, runs, open }: { sweep: EffortSweep; runs: Run[]; open: OpenEvidence }) {
  const members = runs.filter(run => run.candidateSearch?.effortSweep?.batch === sweep.batch);
  const model = members[0]?.condition.model;
  const scored = members.filter(run => run.candidateSearch?.evaluation != null).length;
  const scoresMatch = effortTasks.every(task => {
    const scores = members.flatMap(run => run.group === task.id && run.candidateSearch?.evaluation != null
      ? [run.candidateSearch.evaluation] : []);
    return scores.length > 1 && new Set(scores).size === 1;
  });
  const mean = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  return <div className="repeat-panel effort-comparison scroller" aria-label="강도별 실험 결과">
    <p className="repeat-lead">{model === "gpt-6-luna" ? "GPT‑6 Luna" : model} · v4.3.0 · 조건당 {sweep.total}회 · 유효 채점 {scored}/{effortOrder.length * effortTasks.length * sweep.total}</p>
    {scoresMatch && <p className="repeat-lead"><strong>채점된 실행에서 두 과제 모두 최종 점수가 같았습니다.</strong></p>}
    <table className="repeat-table effort-table">
      <thead><tr>
        <th scope="col">추론 강도</th>
        <th scope="col">KAMP <small>불량 AP</small></th>
        <th scope="col">ClinTox <small>Macro ROC-AUC</small></th>
      </tr></thead>
      <tbody>{effortOrder.map(effort => <tr key={effort}>
        <th scope="row" className="mono">{effort}</th>
        {effortTasks.map(task => {
          const cases = members.filter(run => run.group === task.id && run.condition.effort === effort)
            .sort((a, b) => a.candidateSearch!.effortSweep!.index - b.candidateSearch!.effortSweep!.index);
          const scores = cases.flatMap(run => run.candidateSearch?.evaluation == null ? [] : [run.candidateSearch.evaluation]);
          const time = mean(cases.map(run => run.elapsedMs));
          return <td key={task.id}>
            <div className="effort-cell-value"><strong className="mono">{mean(scores)?.toFixed(4) ?? "미채점"}</strong>
              <small>유효 {scores.length}/{sweep.total}{time == null ? "" : ` · 평균 ${elapsed(time)}`}</small>
            </div>
            <div className="effort-run-links">{cases.map(run => {
              const search = run.candidateSearch!;
              const index = search.effortSweep!.index;
              const score = search.evaluation?.toFixed(4) ?? "미채점";
              return <button key={run.id} type="button" className="repeat-score-button"
                aria-label={`${task.label} ${effort} ${index}회 ${score} 로그`}
                onClick={() => open(search.effortSweep?.endEvent ?? run.firstFailure ?? firstEvent(run), run)}>
                {index}회 <span className="mono">{score}</span><ArrowUpRight size={12} aria-hidden="true"/>
              </button>;
            })}</div>
          </td>;
        })}
      </tr>)}</tbody>
    </table>
    <p className="repeat-lead effort-footnote">점수는 유효 제출의 평균입니다. 회차를 눌러 후보 선택과 종료 근거를 확인할 수 있습니다.</p>
  </div>;
}

function CandidateRepeatPanel({ cohort, runs, open }: { cohort: SearchRepeat; runs: Run[]; open: OpenEvidence }) {
  const members = runs.filter(item => item.candidateSearch?.repeat?.batch === cohort.batch);
  const domains = [...new Set(members.map(item => item.group))];
  const average = (values: number[]) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  const format = (value: number | null | undefined) => value == null ? "—" : value.toFixed(4);
  const delta = (value: number | null) => value == null ? "—" : (value > 0 ? "+" : "") + value.toFixed(4);
  return <div className="repeat-panel candidate-repeat-panel scroller" aria-label="태스크카드 반복 비교">
    <p className="repeat-lead">조건당 {cohort.total}회 · 동일 첫 후보와 분할 · Luna low · standard · 최대 40호출</p>
    <div className="candidate-repeat-grid">
      {domains.map(domain => {
        const cases = members.filter(item => item.group === domain);
        const metric = cases[0]?.candidateSearch?.metric === "average_precision" ? "불량 AP" : "Macro ROC-AUC";
        const pairs = Array.from({ length: cohort.total }, (_, offset) => {
          const index = offset + 1;
          const atIndex = cases.filter(item => item.candidateSearch?.repeat?.index === index);
          const first = atIndex.find(item => item.candidateSearch?.mode === "first");
          const search = atIndex.find(item => item.candidateSearch?.mode === "search");
          const a = first?.candidateSearch?.evaluation;
          const b = search?.candidateSearch?.evaluation;
          return { index, first, search, a, b, difference: a != null && b != null ? b - a : null };
        });
        const aScores = pairs.flatMap(item => item.a == null ? [] : [item.a]);
        const bScores = pairs.flatMap(item => item.b == null ? [] : [item.b]);
        const changes = pairs.flatMap(item => item.difference === null ? [] : [item.difference]);
        const winners = changes.filter(value => value > 0).length;
        const ties = changes.filter(value => value === 0).length;
        const completedSearches = pairs.flatMap(pair => {
          const search = pair.search?.candidateSearch;
          return search?.verified && search.rounds.length ? [search] : [];
        });
        const preserved = completedSearches.filter(search => {
          const seed = search.rounds[0].incumbent;
          const best = search.rounds.at(-1)?.incumbent;
          return best?.recipe === seed.recipe && best.candidate === seed.candidate;
        }).length;
        const recipes = new Map<string, number[]>();
        const stops = new Map<string, number>();
        for (const pair of pairs) {
          const reason = pair.search?.candidateSearch?.stop ?? (pair.search?.events.some(
            event => event.kind === "preparation_blocked" && event.status === "fail") ? "preparation_blocked" : null);
          if (reason) stops.set(reason, (stops.get(reason) ?? 0) + 1);
          for (const round of pair.search?.candidateSearch?.rounds ?? []) {
            if (!round.scores.length) continue;
            const values = recipes.get(round.recipe) ?? [];
            values.push(Math.max(...round.scores.map(item => item.score)));
            recipes.set(round.recipe, values);
          }
        }
        const scoreCell = (item: Run | undefined, value: number | null | undefined, label: string) => item
          ? <button type="button" className="repeat-score-button mono" aria-label={`${label} ${value == null ? "미채점" : format(value)} 로그`}
            onClick={() => open(item.candidateSearch?.stopEvent ?? item.events.find(event =>
              event.kind === "preparation_blocked" && event.status === "fail")?.id ?? firstEvent(item), item)}>
            {value == null ? "미채점" : format(value)}
          </button>
          : <span className="subtext">기록 없음</span>;
        return <section className="candidate-repeat-domain" key={domain} aria-label={`${domain === "kamp" ? "KAMP" : "ClinTox"} 반복 결과`}>
          <h3>{domain === "kamp" ? "KAMP" : "ClinTox"} <span>{metric}</span></h3>
          <p className="candidate-repeat-outcome">
            <strong>평균 차이 <span className="mono">{delta(average(changes))}</span></strong>
            <span>{winners}승 {ties}무 {changes.length - winners - ties}패 · 공통 유효 {changes.length}/{cohort.total}</span>
          </p>
          <table className="repeat-table candidate-repeat-table">
            <thead><tr><th scope="col">회차</th><th scope="col">기존</th><th scope="col">v4.3.0</th><th scope="col">차이</th></tr></thead>
            <tbody>
              <tr className="repeat-average"><th scope="row">평균</th>
                <td><strong className="mono">{format(average(aScores))}</strong><small>유효 {aScores.length}/{cohort.total}</small></td>
                <td><strong className="mono">{format(average(bScores))}</strong><small>유효 {bScores.length}/{cohort.total}</small></td>
                <td><strong className="mono">{delta(average(changes))}</strong></td>
              </tr>
              {pairs.map(({ index, first, search, a, b, difference }) => <tr key={index}>
                <th scope="row">{index}회</th>
                <td>{scoreCell(first, a, `기존 ${index}회`)}</td>
                <td>{scoreCell(search, b, `v4.3.0 ${index}회`)}</td>
                <td className="mono">{delta(difference)}</td>
              </tr>)}
            </tbody>
          </table>
          {!!recipes.size && <dl className="candidate-repeat-recipes" aria-label="모델군별 검증 평균">
            <dt>모델군별 검증 평균 {completedSearches.length > 0 &&
              <strong>{preserved === completedSearches.length
                ? `첫 후보 유지 ${preserved}/${completedSearches.length}`
                : `최고 후보 갱신 ${completedSearches.length - preserved}/${completedSearches.length}`}</strong>}</dt>
            {[...recipes].map(([recipe, values]) => <dd key={recipe}>
              <span>{actionRecipeLabels[recipe] ?? recipe}</span>
              <strong className="mono">{format(average(values))}</strong>
              <small>{values.length}/{cohort.total}회</small>
            </dd>)}
          </dl>}
          {!!stops.size && <p className="candidate-repeat-stops">
            {[...stops].map(([reason, count]) => <span key={reason}>{searchStopLabels[reason] ?? reason} <b>{count}회</b></span>)}
          </p>}
        </section>;
      })}
    </div>
    <p className="repeat-lead">회차 점수를 누르면 후보 선택과 종료 로그가 열립니다.</p>
  </div>;
}

function HarnessPanel({ sections, run, all, open }: {
  sections: NonNullable<Run["harnessDetails"]>; run: Run; all: Run[]; open: OpenEvidence;
}) {
  const [index, setIndex] = useState(0);
  const section = sections[index];
  return <div className="harness-panel scroller">
    <nav className="tool-learning-trail" aria-label="하네스 상세 항목">
      {sections.map(({ label }, item) => <button key={label} type="button"
        aria-pressed={item === index} onClick={() => setIndex(item)}>{label}</button>)}
    </nav>
    <dl className="harness-fields" aria-label={section.label}>
      {section.rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <div className="chain">
      {section.evidence.map(evidence => {
        const sourceRun = evidence.run ? all.find(item => item.id === evidence.run) : run;
        return sourceRun && <EvidenceLink key={sourceRun.id + "/" + evidence.event} run={sourceRun} id={evidence.event}
          label={evidence.label} open={open}/>;
      })}
      {index === 0 && <a className="evidence-link" href={DATAWISE_AGENT_PAPER} target="_blank" rel="noreferrer">
        <span>DatawiseAgent 원 논문</span><ArrowUpRight size={13}/>
      </a>}
    </div>
  </div>;
}

function RepeatPanel({ batch, runs, open }: { batch: RepeatComparison; runs: Run[]; open: OpenEvidence }) {
  const [left, right] = batch.series;
  const repeatNumbers = [...new Set(batch.series.flatMap(series => series.members.map(member => member.repeat)))].sort((a, b) => a - b);
  const metrics = batch.series.map(series => {
    const values = series.members.flatMap(member => member.ap === null ? [] : [member.ap]);
    return { count: values.length, average: values.length ? values.reduce((total, value) => total + value, 0) / values.length : null };
  });
  const [baseline, toolLearning] = metrics;
  const change = baseline.average !== null && toolLearning.average !== null ? toolLearning.average - baseline.average : null;
  const eligible = right.members.reduce((total, item) => total + (item.eligible ?? 0), 0);
  const recurrences = right.members.reduce((total, item) => total + (item.recurrences ?? 0), 0);
  const format = (value: number | null) => value === null ? "—" : value.toFixed(4);
  return <div className="repeat-panel scroller" aria-label="KAMP 반복 실험 결과">
    <p className="repeat-lead">동일 평가 631건 · Luna low · standard</p>
    <table className="repeat-table">
      <thead><tr><th scope="col">실험</th><th scope="col">v{left.version} 계획 심사</th>
        <th scope="col">v{right.version} 도구 학습</th></tr></thead>
      <tbody>
        <tr className="repeat-average"><th scope="row">평균 AP</th>{metrics.map((group, index) =>
          <td key={batch.series[index].version}><strong className="mono">{format(group.average)}</strong>
            <small>유효 {group.count}/{batch.series[index].members.length}</small></td>)}</tr>
        {repeatNumbers.map(number => <tr key={number}>
          <th scope="row">{number}회</th>
          {batch.series.map(series => {
            const member = series.members.find(item => item.repeat === number);
            const run = member?.run ? runs.find(item => item.id === member.run) : undefined;
            const value = member?.ap === null ? "미채점" : format(member?.ap ?? null);
            const recorded = run?.events.find(event => typeof event.details.average_precision === "number");
            return <td key={series.version}>
              {run ? <EvidenceLink run={run} id={recorded?.id ?? firstEvent(run)} label={`AP ${value} · 트레이스`} open={open}/>
                : <span>{value}</span>}
              {member?.eligible != null && <small>적법한 참조 {member.eligible}개 · 오분류 {member.recurrences}건</small>}
              {run && member?.rejectEvent && <EvidenceLink run={run} id={member.rejectEvent}
                label="참조 차단 근거" open={open}/>}
            </td>;
          })}
        </tr>)}
      </tbody>
    </table>
    <p className="repeat-lead">{change !== null && <span>평균 AP 차이 <strong className="mono">{change > 0 ? "+" : ""}{change.toFixed(4)}</strong> · </span>}
      <span>v{right.version} 관찰 참조 검사 <strong>{eligible}개 중 오분류 {recurrences}건</strong></span></p>
  </div>;
}

function Comparison({ run, all, open }: { run: Run; all: Run[]; open: OpenEvidence }) {
  const [peerId, setPeerId] = useState("");
  const peers = relatedRuns(all, run);
  const peer = peers.find(item => item.id === peerId) ?? peers[0];
  if (!peer) return <p className="empty-note">이 기록 묶음에 모델·입력 레벨·추론 강도·모드가 같은 비교 실행이 없습니다.</p>;
  const diff = comparePaths(run, peer);
  return <div className="compare">
    <label className="inline-field">같은 조건의 다른 실행<select value={peer.id} onChange={event => setPeerId(event.target.value)}>
      {peers.map(item => <option value={item.id} key={item.id}>{harnessLabel(item)} · {item.name}</option>)}
    </select></label>
    <div className="compare-counts">
      <div><small>선택 실행</small><strong>{diff.count}</strong><span>관측 단계</span></div>
      <div><small>공통 순서</small><strong>{diff.common}</strong><span>일치 단계</span></div>
      <div><small>비교 실행</small><strong>{diff.otherCount}</strong><span>관측 단계</span></div>
    </div>
    <h4>처음 달라진 단계</h4>
    {diff.left || diff.right ? <div className="compare-links">
      <EvidenceLink run={run} id={diff.left?.id ?? null} open={open} />
      <EvidenceLink run={peer} id={diff.right?.id ?? null} open={open} />
    </div> : <p className="subtext">관측 단계의 순서와 결과가 일치합니다.</p>}
  </div>;
}

function PaperAnalysis({ run, all, method, setMethod, open, showOriginal }: {
  run: Run; all: Run[]; method: Method; setMethod: (value: Method) => void; open: OpenEvidence; showOriginal: () => void;
}) {
  const policy = methods.find(item => item.id === method)!;
  const peers = all.filter(item => item.group === run.group);
  const totalExecutions = executionGroups(peers).length;
  const issues = issuesFor(peers);
  const paths = [...run.feedback].sort((a, b) => Number(b.exactFailure) - Number(a.exactFailure));
  return <div className="analysis-pane scroller">
    <nav className="methods" aria-label="논문 분석 방법">
      {methods.map(item => <button key={item.id} aria-pressed={item.id === method} onClick={() => setMethod(item.id)}>{item.label}</button>)}
    </nav>
    <div className="analysis-title"><h3>{policy.label}</h3><a href={policy.href} target="_blank" rel="noreferrer">{method}<ArrowUpRight size={13}/></a></div>
    {method === "VCC" && <>
      <p className="analysis-copy">요약의 판단을 선택하면 JSONL 원본 행과 연결된 이벤트를 확인할 수 있습니다.</p>
      <div className="analysis-list">
        <EvidenceLink run={run} id={run.firstFailure} open={open} label={run.firstFailure ? "최초 관측 실패" : "최초 실패 기록 없음"}/>
        <EvidenceLink run={run} id={paths[0]?.attachment ?? null} open={open} label="피드백 첨부"/>
        <EvidenceLink run={run} id={run.submission} open={open} label="최종 제출"/>
      </div>
      <button className="plain-button" onClick={showOriginal}><ListTree size={16}/>선택한 호출의 로그 열기<ArrowRight size={15}/></button>
    </>}
    {method === "AgentRx" && <>
      <p className="analysis-copy">ClinTox에 적용한 규칙으로 요청 연결, Python 실행 결과, 최종 제출을 검사합니다.</p>
      <div className="analysis-list">
        {checksFor(run).map(item => <div className="rule-row" key={item.name}>
          <span><Dot status={item.tone}/><strong>{item.name}</strong></span>
          {item.evidence ? <EvidenceLink run={run} id={item.evidence} open={open} label={item.value}/> : <small>{item.value}</small>}
        </div>)}
      </div>
    </>}
    {method === "SSCBench" && <>
      <p className="analysis-copy">결과 발생, 요청에 첨부, 후속 응답을 각 기록에서 확인합니다.</p>
      {paths.length ? paths.map(path => <div className="feedback-card" key={path.attachment}>
        <div><strong>{path.exactFailure ? "실패 진단 연결 확인" : "피드백"} </strong>
          <span className="subtext">{path.status === "matched_input" ? "입력 대조 완료" : path.status === "excluded" ? "입력에서 제외" : "저장 기록"}</span></div>
        <div className="chain"><EvidenceLink run={run} id={path.origin} open={open} label={path.origin ? "발생" : "발생 근거 미확인"}/><ArrowRight size={14}/>
          <EvidenceLink run={run} id={path.attachment} open={open} label={path.status === "excluded" ? "제외" : "첨부"}/><ArrowRight size={14}/>
          <EvidenceLink run={run} id={path.response} open={open} label={path.response ? "응답 수신" : "응답 미확인"}/></div>
      </div>) : <p className="empty-note">이 실행에 기록된 피드백 전달이 없습니다.</p>}
    </>}
    {method === "TraceProbe" && <>
      <p className="analysis-copy">같은 조건의 실행 두 개에서 활동 유형, 단계와 결과를 순서대로 맞춥니다.</p>
      <Comparison key={run.id} run={run} all={all} open={open}/>
    </>}
    {method === "Signals" && <>
      <p className="analysis-copy">같은 기록 묶음의 에이전트 실행 {totalExecutions}건에서 관측된 문제를 집계합니다.</p>
      {issues.length ? <div className="analysis-list">{issues.map(issue => <div className="issue-row" key={issue.code}>
        <div><strong>{issueLabels[issue.code] ?? issue.code}</strong><small className="mono">{issue.matches.length} / {totalExecutions}건</small></div>
        <div className="issue-meter" aria-hidden="true"><i style={{ width: issue.matches.length / totalExecutions * 100 + "%" }}/></div>
        <div className="issue-links">{issue.matches.slice(0, 3).map(proof => <EvidenceLink key={proof.run.id}
          run={proof.run} id={proof.evidence} open={open} label={proof.run.name}/>)}</div>
        {issue.matches.length > 3 && <details className="more-issues">
          <summary>나머지 {issue.matches.length - 3}건</summary>
          <div className="issue-links">{issue.matches.slice(3).map(proof => <EvidenceLink key={proof.run.id}
            run={proof.run} id={proof.evidence} open={open} label={proof.run.name}/>)}</div>
        </details>}
      </div>)}</div> : <p className="empty-note">이 기록 묶음에서 집계된 실패가 없습니다.</p>}
    </>}
  </div>;
}

function SourcePanel({ run, open, profile }: { run: Run; open: OpenEvidence; profile: Snapshot["captureProfile"] }) {
  const events = run.events;
  const sources: Array<{
    name: string; caption: string; kinds: string[];
    proof?: Run["proof"][string]; select?: (event: TraceEvent) => boolean;
  }> = [
    { name: "OpenAI Responses", proof: run.proof.responses,
      kinds: ["model_response", "response_retrieval"], caption: run.group === "fixture" ? "고정 응답 기록" : "저장 응답·사용량" },
    { name: "HTTPX · SSE", kinds: ["transport_attempt", "stream_receipt", "stream_end"], caption: "HTTP 시도·SSE 수신 검증" },
    { name: "Python · psutil", kinds: [], caption: "실행·출력·워커 자원",
      select: e => ["worker_lifecycle", "resource_sample", "python_execution"].includes(e.kind) || e.details.operation === "python_execution" },
    { name: "OpenAI Agents SDK", proof: run.proof.agents, kinds: [], caption: "플랫폼 수신 확인",
      select: (e: TraceEvent) => Boolean(run.proof.agents && (run.proof.agents.mode ? e.details.atof_scope : e.primary && e.call)) },
    { name: "NVIDIA NeMo Relay", proof: run.proof.relay, kinds: [], caption: "ATOF 구간 연결",
      select: (e: TraceEvent) => e.details.atof_scope === true },
    { name: "OpenTelemetry · Phoenix", proof: run.proof.otel, kinds: [], caption: "저장 스팬 대조",
      select: (e: TraceEvent) => Boolean(run.proof.otel && (e.kind === "trial_config" || e.durationMs !== null)) },
    { name: "하네스 · ClinTox", kinds: ["queue_event", "public_validation", "submission", "evaluation"], caption: "대기열·제출·채점" },
  ];
  if (run.proof.weave) sources.splice(6, 0, {
    name: "W&B Weave · HAL", proof: run.proof.weave, kinds: [], caption: "스팬 저장·부모·토큰 대조",
  });
  if (run.proof.docent) sources.splice(run.proof.weave ? 7 : 6, 0, {
    name: "Docent · HAL", proof: run.proof.docent, kinds: [], caption: "정제 transcript 저장·재조회",
  });
  if (run.proof.native_agents) sources.unshift({
    name: "OpenAI Agents API · Native OTLP", proof: run.proof.native_agents,
    kinds: ["agents_generation", "agents_command"], caption: "API에서 원격 생성·명령 스팬 다운로드 확인",
  });
  return <div className="source-items">
    {profile?.enabled && <div className="collector-profile"><strong><Check size={14}/>선택 실행의 수집 설정</strong>
      <p>계측한 모델·전송·Python·제출 기록을 확인합니다. 수집기 대상과 저장 검증은 선택 실행의 근거를 따릅니다.</p>
      {profile.checkedAt && <small>설정 확인 {new Date(profile.checkedAt).toLocaleString("ko-KR")}</small>}
    </div>}
    {sources.map(item => {
      const observed = events.filter(e => item.select?.(e) ?? item.kinds.includes(e.kind));
      const count = item.proof?.count ?? observed.length;
      const link = item.proof?.link ? safeLink(item.proof.link) : undefined;
      const projected = item.proof?.mode === "archive_projection";
      const state = item.proof?.verified ? "연결 검증" : count ? "수집" : "기록 없음";
      const heading = <><div><strong>{item.name}</strong><small>{item.caption}</small></div>
        <span className={count ? "source-state collected" : "source-state"}><Dot status={count ? "passed" : "pending"}/>{state}{count ? " " + count : ""}</span></>;
      return <details className="source-entry" key={item.name} name="trace-source">
        <summary className="source-item">{heading}<ChevronDown size={14}/></summary>
        <div className="source-evidence">
          {projected && <p className="source-explanation">저장된 실행 기록을 이 도구의 형식으로 변환했습니다. 당시 수집하지 않은 로그는 추가하지 않았습니다.</p>}
          {item.proof?.mode === "observed_projection" && <p className="source-explanation">실제로 관측한 원본을 종료 후 이 도구의 형식으로 투영했습니다. 원본 수집·전송 수신·저장 재조회·웹 표시는 서로 다른 확인 단계입니다.</p>}
          {item.proof?.note && <p className="source-explanation">{item.proof.note}</p>}
          {item.proof?.verifiedAt && <p className="source-explanation">수신·연결 확인 {new Date(item.proof.verifiedAt).toLocaleString("ko-KR")}</p>}
          {!count && <p className="source-explanation">이 실행에 남아 있는 기록이 없습니다.{profile?.enabled && " 새 실행에는 자동 수집 설정을 적용합니다."}</p>}
          {link && <a className="evidence-link" href={link} target="_blank" rel="noreferrer">{link.startsWith(PLAN) ? "검증 근거 열기" : "도구의 기록 열기"}<ArrowUpRight size={13}/></a>}
          {observed.map(event => <EvidenceLink key={event.id} run={run} id={event.id} open={open}/>)}
        </div>
      </details>;
    })}
  </div>;
}

function ReasoningSummary({ event, sample, fixture, openResponse }: {
  event: TraceEvent; sample: boolean; fixture: boolean; openResponse?: () => void;
}) {
  const count = reasoningSummaryCount(event);
  const fragments = sample ? event.reasoningSummary?.publicExcerpts : event.reasoningSummary?.fragments;
  const mode = event.reasoningSummary?.requestMode;
  const tokens = event.details.reasoning_tokens;
  const metadata = [mode && "요청 " + mode, typeof tokens === "number" && "추론 토큰 " + tokens.toLocaleString("ko-KR")].filter(Boolean);
  const label = sample && fragments?.length ? (fixture ? "고정 응답 예시" : "공개 발췌") :
    count === null ? "기록 미확인" : count === 0 ? "요약 없음" : count + "개";
  const heading = <><span>{openResponse ? "같은 호출의 공식 추론 요약" : "공식 추론 요약"}</span>
    <span className="summary-badge">{label}</span></>;
  const origin = openResponse && <button className="evidence-link summary-origin" onClick={openResponse}>
    Luna 응답 · L{event.line}<ArrowUpRight size={13}/>
  </button>;

  if (fragments?.length) {
    return <details className="response-summary">
      <summary>{heading}<ChevronDown size={14}/></summary>
      {metadata.length > 0 && <small>{metadata.join(" · ")}</small>}
      <div className="summary-text">{fragments.map((fragment, index) => <p key={index}>{fragment}</p>)}</div>
      {origin}
    </details>;
  }

  let message = "이 응답 로그에서 요약 수신 여부를 확인할 수 없습니다.";
  if (count === 0) {
    message = mode === null ? "이 호출에서 요약 옵션을 지정하지 않았습니다." : "이 응답에 반환된 요약 텍스트가 없습니다.";
  } else if (count !== null) {
    message = sample ? "요약이 수신됐으며 공개된 발췌는 없습니다." : "요약은 수신됐으며 본문은 이 스냅샷에 없습니다.";
  }
  return <div className="response-summary">
    <h4>{heading}</h4>
    <p>{message}</p>
    {metadata.length > 0 && <small>{metadata.join(" · ")}</small>}
    {origin}
  </div>;
}

type Body = NonNullable<TraceEvent["body"]>;
type IORecord = { event: TraceEvent; body: Body; label: string };

const requestParts = [
  ["input", "요청 입력"], ["system", "시스템 메시지"], ["instructions", "API 지시문"],
] as const;

function IODialog({ records, initial, close }: { records: IORecord[]; initial: IORecord; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [currentId, choose] = useState(initial.event.id);
  const [stderr, setStderr] = useState((initial.body.parts.stderr?.chars ?? 0) > 0);
  const [message, setMessage] = useState<(typeof requestParts)[number][0]>("input");
  const current = records.find(record => record.event.id === currentId) ?? initial;
  const { body, event } = current;
  const parts = body.parts;
  const source = { saved: "저장된 요청·응답", observed: "실행 시 수집", reconstructed: "저장 로그에서 복원" }[body.origin];
  const python = Boolean(parts.code || parts.stdout || parts.stderr);
  const messages = requestParts.filter(([key]) => parts[key]);
  const [messageKey, messageLabel] = messages.find(([key]) => key === message) ?? messages[0] ?? requestParts[0];
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  return <dialog ref={dialog} className="io-dialog" aria-labelledby="io-heading" onClose={close}>
    <header className="io-header">
      <div><h2 id="io-heading">호출 입출력</h2><p className="subtext">{event.call ? event.call.replace(/^call-/, "호출 ") : "최종 재실행"}
        {" · "}{source}{" · "}{body.source}</p></div>
      <button type="button" className="io-close" aria-label="입출력 닫기" onClick={() => dialog.current?.close()}><X size={20}/></button>
    </header>
    {records.length > 1 && <nav className="io-choices" aria-label="호출 기록">
      {records.map(record => <button type="button" key={record.event.id} aria-pressed={record.event.id === event.id} onClick={() => {
        choose(record.event.id);
        setStderr((record.body.parts.stderr?.chars ?? 0) > 0);
        setMessage("input");
      }}>{record.label}</button>)}
    </nav>}
    {python ? <div className="io-columns">
      <IOPanel key={event.id} part={parts.code} title={event.details.execution_mode === "replay" ? "재실행 코드" : "실행 코드"}/>
      <div className="io-output">
        <nav className="io-choices" aria-label="Python 출력 종류">
          <button type="button" aria-pressed={!stderr} onClick={() => setStderr(false)}>표준 출력</button>
          <button type="button" aria-pressed={stderr} onClick={() => setStderr(true)}>오류 출력</button>
        </nav>
        <IOPanel key={event.id + String(stderr)} part={stderr ? parts.stderr : parts.stdout} title={stderr ? "stderr" : "stdout"}/>
      </div>
    </div> : <div className="io-message">
      {messages.length > 1 && <nav className="io-choices" aria-label="Luna 요청 내용">
        {messages.map(([key, label]) => <button key={key} type="button"
          aria-pressed={messageKey === key} onClick={() => setMessage(key)}>{label}</button>)}
      </nav>}
      <TraceMessage key={event.id + messageKey} part={parts.output ?? parts[messageKey]}
        kind={parts.output ? "output" : messageKey === "input" ? "input" : "text"}
        title={parts.output ? "Luna가 반환한 응답" : messageKey === "input" ? "Luna에 보낸 입력" : messageLabel}/>
    </div>}
  </dialog>;
}

function Inspector({ run, selected, sample, open, showFeedback, connectIO, connecting, showIO, setShowIO, denominator, cohort }: {
  run: Run; selected: TraceEvent | undefined; sample: boolean; open: OpenEvidence; showFeedback?: () => void;
  connectIO: () => void; connecting: boolean; showIO: boolean; setShowIO: (value: boolean) => void;
  denominator: Run[]; cohort: number[];
}) {
  const [copied, setCopied] = useState("");
  const bodyButton = useRef<HTMLButtonElement>(null);
  const raw = selected ? JSON.stringify({
    kind: selected.recordedKind ?? selected.kind, event_id: selected.observationId ?? selected.id,
    call_id: selected.call, status: selected.recordedStatus, timestamp: selected.at,
    ...Object.fromEntries(Object.entries(selected.details).filter(([key]) => !key.startsWith("atof_"))),
  }, null, 2) : "";
  const isPython = selected?.kind === "python_execution" || selected?.details.operation === "python_execution";
  const relevant = selected
    ? [...new Set(["error_type", "http_status", "reason", "returncode", "schema_passed", "field",
        "tool_id", "plan_score", "plan_threshold",
        ...(inspectorFields[selected.kind] ?? []), ...(isPython ? pythonFields : [])])]
        .filter(key => key in selected.details).map(key => [key, selected.details[key]] as const)
    : [];
  const issue = run.issues.some(item => item.evidence === selected?.id);
  const matches = selected?.call && (issue || ["request_input", "model_call"].includes(selected.kind))
    && selected.kind !== "model_response"
    ? run.events.filter(event => event.kind === "model_response" && event.call === selected.call) : [];
  const nearbyResponse = matches.length === 1 ? matches[0] : undefined;
  const bodyId = selected?.bodyRef ?? selected?.id;
  const followup = run.feedback.find(path => path.exactFailure && (path.origin === bodyId || path.origin === selected?.id));
  const followupCall = run.events.find(event => event.id === followup?.attachment)?.call;
  const records: IORecord[] = sample || !selected ? [] : run.events.flatMap(event => {
    if (!event.body) return [];
    const delivered = Boolean(followupCall && event.call === followupCall && event.kind === "request_input" && event.call !== selected.call);
    if (event.id !== bodyId && !delivered && (!selected.call || selected.call !== event.call)) return [];
    const label = delivered ? "오류를 전달한 Luna 요청" : event.kind === "request_input" ? "Luna 요청" :
      event.kind === "model_response" ? "Luna 응답" : "Python 실행 · L" + event.line;
    return [{ event, body: event.body, label }];
  });
  const currentBody = records.find(record => record.event.id === bodyId) ?? records[0];
  const showBodyAction = isPython || selected?.bodyRef || (selected && ["request_input", "model_response", "model_error"].includes(selected.kind));
  return <aside className="inspector pane" aria-label="선택한 로그" id="selected-log">
    <div className="pane-title"><h2>선택한 로그</h2><span className="subtext">원본 1행</span></div>
    <div className="inspector-content scroller">
      {selected ? <>
        <div className="event-heading" aria-live="polite" key={selected.id}>
          <span className={"event-icon ink-" + (issue ? "fail" : eventGroup(selected))}>{issue ? <CircleAlert size={16}/> : listIcon(selected)}</span>
          <h3>{issue ? problemLabel(run, selected) : logLabel(selected)}</h3>
          <span className={"event-state state-" + (issue ? "fail" : selected.status)}>{issue ? "문제" : eventOutcome(selected)}</span>
        </div>
        <div className="origin mono" title={selected.source + " 원본 " + selected.line + "행"}>{selected.source} <span>· L{selected.line}</span></div>
        {typeof selected.details.evidence_note === "string" && <div className="trace-event-note">
          <strong>관측 요약</strong><p>{selected.details.evidence_note}</p>
        </div>}
        <dl className="facts">
          <div><dt>위치</dt><dd>{[selected.call, selected.stage && stageLabel(selected.stage)].filter(Boolean).join(" · ") || "실행 단위"}</dd></div>
          <div><dt>실행 시작 기준</dt><dd>{selected.offsetMs === null ? "—" : "+" + elapsed(selected.offsetMs)}</dd></div>
          {isPython && selected.durationMs !== null && <div><dt>실행 소요</dt><dd>{elapsed(selected.durationMs)}</dd></div>}
        </dl>
        {selected.call && <CostDetails runs={[run]} call={selected.call} denominator={denominator} cohort={cohort} compact/>}
        {(currentBody || sample && showBodyAction)
          ? <button ref={bodyButton} type="button" className="io-open" disabled={connecting} onClick={currentBody ? () => setShowIO(true) : connectIO}>
              <Braces size={16}/>{currentBody ? "호출 입출력 보기" : connecting ? "기록 연결 중…" : "비공개 입출력 보기"}<ArrowUpRight size={14}/>
            </button>
          : showBodyAction && !sample && <p className="summary-empty">이 행에는 열 수 있는 입출력 본문 기록이 없습니다.</p>}
        {relevant.length > 0 && <dl className="detail-facts">{relevant.map(([key, value]) =>
          <div key={key}><dt>{sourceFields[key] ?? key}</dt><dd>{
            key === "elapsed_ms" && typeof value === "number" ? elapsed(value) :
            typeof value === "boolean" ? (value ? "예" : "아니요") : value === null ? "—" :
            key === "timeout_seconds" ? value + "초" : factLabels[String(value)] ?? value.toLocaleString("ko-KR")
          }</dd></div>)}</dl>}
        {selected.kind === "model_response" && <ReasoningSummary event={selected} sample={sample} fixture={run.group === "fixture"}/>}
        {nearbyResponse && <ReasoningSummary event={nearbyResponse} sample={sample} fixture={run.group === "fixture"}
          openResponse={() => open(nearbyResponse.id)}/>}
        {issue && selected.call && selected.kind !== "model_response" && !nearbyResponse &&
          <p className="summary-empty">{run.condition.harness === "agents_api" ? "명령 원문과 네이티브 도구 스팬을 대조했습니다. 후속 모델 입력은 시스템 지침만 공개됩니다."
            : matches.length > 1 ? "같은 호출에 응답 기록이 여러 개 있습니다." : "같은 호출에 연결된 Luna 응답이 없습니다."}</p>}
        {run.condition.harness === "agents_api" && selected.body && <div className="native-inspector-evidence">
          {selected.body.parts.stderr && <><strong>관측한 오류</strong><pre>{selected.body.parts.stderr.text}</pre></>}
          {selected.body.parts.code && <details><summary>실제 명령 보기</summary><pre>{selected.body.parts.code.text}</pre></details>}
        </div>}
        <details className="raw" key={selected.id}>
          <summary><Braces size={15}/>이 행의 기록 필드<ChevronDown size={14}/></summary>
          <pre tabIndex={0}>{raw}</pre>
          <button className="plain-button" onClick={async () => {
            try { await navigator.clipboard.writeText(raw); setCopied(selected.id); }
            catch { setCopied("unavailable"); }
          }}>{copied === selected.id ? "복사됨" : copied === "unavailable" ? "복사 권한 미확인" : "JSON 복사"}</button>
        </details>
        {showFeedback && <button className="plain-button inspector-next" onClick={showFeedback}>오류 전달 분석 열기<ArrowRight size={14}/></button>}
        {showIO && currentBody && <IODialog records={records} initial={currentBody} close={() => {
          setShowIO(false);
          bodyButton.current?.focus();
        }}/>}
      </> : <p className="empty-note">호출을 펼쳐 로그를 선택하세요.</p>}
    </div>
  </aside>;
}

async function fetchSnapshot(url: string, options?: RequestInit) {
  const response = await fetch(url, { cache: "no-store", redirect: "error", ...options });
  if (!response.ok) throw new Error("Could not load traces");
  return snapshotSchema.parse(await response.json());
}

async function fetchSharedSnapshot() {
  const encodedKey = new URLSearchParams(window.location.hash.slice(1)).get("trace-key");
  if (!encodedKey || !/^[a-f\d]{64}$/.test(encodedKey)) throw new Error("Sharing key missing");
  const key = await crypto.subtle.importKey("raw",
    Uint8Array.from(encodedKey.match(/../g)!, hex => Number.parseInt(hex, 16)), "AES-GCM", false, ["decrypt"]);
  const response = await fetch(SHARED_RECORDS, { cache: "no-store", redirect: "error" });
  if (!response.ok) throw new Error("Shared records unavailable");
  const { encrypted } = await response.json();
  const data = Uint8Array.from(atob(encrypted), char => char.charCodeAt(0));
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12) }, key, data.slice(12));
  const stream = new Blob([plaintext]).stream().pipeThrough(new DecompressionStream("gzip"));
  const snapshot = snapshotSchema.parse(await new Response(stream).json());
  if (snapshot.scope !== "workspace" || snapshot.runs.length < 1) throw new Error("Invalid shared record");
  return snapshot;
}

const readLocation = () => new URLSearchParams(window.location.search);

function Workbench({ snapshot, fileOpen, reset, fileName, privateSelection, connecting, connect, shared }: {
  snapshot: Snapshot; fileOpen: () => void; reset?: () => void; fileName?: string;
  privateSelection?: PrivateSelection; connecting: boolean; connect: (selection: PrivateSelection) => void; shared: boolean;
}) {
  const featuredRecovery = snapshot.runs.find(item => item.recoveryCase);
  const [runId, setRunId] = useState(() => {
    const route = readLocation();
    return privateSelection?.run ?? route.get("run")
      ?? (route.get("view") === "recovery" ? featuredRecovery?.id : undefined) ?? snapshot.recommendedRun;
  });
  const run = snapshot.runs.find(item => item.id === runId || item.publicId === runId)
    ?? snapshot.runs.find(item => item.id === snapshot.recommendedRun) ?? snapshot.runs[0];
  const reactPairId = run.reactTrace?.pairId ?? snapshot.runs.find(item => item.reactTrace && !item.performanceLoop)?.reactTrace?.pairId;
  const reactRuns = snapshot.runs.filter(item => item.reactTrace?.pairId === reactPairId && item.reactTrace)
    .sort((a, b) => (a.reactTrace?.runIndex ?? 0) - (b.reactTrace?.runIndex ?? 0));
  const reactStudy = snapshot.reactEffortStudies?.find(study => study.pairs.some(pair => pair.runIds.includes(run.id)))
    ?? snapshot.reactEffortStudies?.[0];
  const reactEffortPairs = reactStudy?.pairs.map(pair => ({ ...pair, runs: pair.runIds.flatMap(id => {
    const member = snapshot.runs.find(item => item.id === id);
    return member ? [member] : [];
  }) }));
  const feedbackPairs = snapshot.runs.filter(item => item.performanceLoop && item.reactTrace?.runIndex === 1).map(first => ({
    label: `${first.reactTrace?.protocol === "react-freecode-metric-aligned-v1" ? "평가 정의 정렬" : first.reactTrace?.codePolicy ? "자유 코드" : "고정 연산"} · ${first.condition.input_level?.replace('level_', 'L')} · ${first.condition.model} · ${first.condition.effort} · 최소 개선 ${first.performanceLoop!.minimumGain}`,
    runs: snapshot.runs.filter(item => item.reactTrace?.pairId === first.reactTrace?.pairId)
      .sort((a, b) => (a.reactTrace?.runIndex ?? 0) - (b.reactTrace?.runIndex ?? 0)),
  }));
  const candidateRepeat = run.candidateSearch?.repeat;
  const effortSweep = run.candidateSearch?.effortSweep;
  const agentsComparison = snapshot.agentsApiComparisons?.find(item => item.tasks.some(task => task.arms.some(arm => arm.run === run.id)));
  const nativeAgent = run.condition.harness === "agents_api";
  const nativeCost = agentsComparison?.tasks.flatMap(task => task.arms).find(arm => arm.run === run.id)?.cost;
  const versionTitle = nativeAgent ? `${run.task} · OpenAI Agents API`
    : run.candidateSearch
    ? `${run.task} · ${run.candidateSearch.mode === "search" ? "후보 반복 탐색 v4.3.0" : "기존 단일 선택"}`
    : run.harnessVersion ? `DatawiseAgent 기반 KAMP 하네스 v${run.harnessVersion}` : "";
  const repeatComparison = snapshot.repeatComparisons?.find(batch =>
    batch.series.some(series => series.members.some(member => member.run === run.id)))
    ?? (run.group === "kamp" ? snapshot.repeatComparisons?.at(-1) : undefined);
  useEffect(() => {
    if (!versionTitle) return;
    const originalTitle = document.title;
    document.title = versionTitle + " · 실행 트레이스";
    return () => { document.title = originalTitle; };
  }, [versionTitle]);
  const executions = useMemo(() => executionGroups(snapshot.runs), [snapshot]);
  const cohort = useMemo(() => snapshot.costCohort ?? costCohort(executions.map(group => group.attempts)), [snapshot, executions]);
  const logSections = useMemo(() => logGroups(run), [run]);
  const execution = executionIdentity(run);
  const attempts = executions.find(group => group.id === execution.id)?.attempts ?? [run];
  const [eventId, setEventId] = useState(() => {
    const route = readLocation();
    return privateSelection?.event ?? route.get("event")
      ?? (route.get("view") === "recovery" ? run.recoveryCase?.request : undefined) ?? firstEvent(run);
  });
  const selected = run.events.find(event => event.id === eventId) ?? run.events.find(event => event.id === firstEvent(run));
  const toolLearningSteps = run.events.flatMap(event => typeof event.details.tool_learning_step === "string"
    ? [{ event, label: event.details.tool_learning_step }] : []);
  const [group, setGroup] = useState(snapshot.scope === "sample" ? "all" : run.group);
  const [expanded, setExpanded] = useState<string | null>(() =>
    logSections.find(section => section.events.some(event => event.id === selected?.id))?.id ?? null);
  const [problemsOnly, setProblemsOnly] = useState(false);
  const [view, setView] = useState<View>(() => {
    const route = privateSelection?.view ?? readLocation().get("view");
    if (route === "recovery" && run.recoveryCase) return "recovery";
    if (route === "requests" && run.calls) return "requests";
    if (route === "coverage" && run.captureAudit) return "coverage";
    if (route === "harness" && run.harnessDetails) return "harness";
    if (route === "react" && reactRuns.length) return "react";
    if (route === "repeats" && repeatComparison) return "repeats";
    if (route === "search-repeats" && candidateRepeat) return "search-repeats";
    if (route === "effort-comparison" && effortSweep) return "effort-comparison";
    if (route === "agents-comparison" && agentsComparison) return "agents-comparison";
    if (!route && nativeAgent && agentsComparison && !readLocation().get("event") && !privateSelection?.event) return "agents-comparison";
    return route === "sources" || route === "analysis" ? route : "logs";
  });
  const [method, setMethod] = useState<Method>("AgentRx");
  const [costFocus, setCostFocus] = useState<{ runs: Run[]; call?: string; denominator?: Run[] } | null>(null);
  const showCallCost = (call: string) => setCostFocus({ runs: [run], call, denominator: attempts });
  const [showIO, setShowIO] = useState(() => (shared && readLocation().get("io") === "1") ||
    Boolean(privateSelection?.showIO && selected?.id === privateSelection.event));
  const sample = snapshot.scope === "sample";
  const connectHere = (show: boolean) => connect({ run: run.id, event: selected?.id, view, showIO: show });

  function choose(nextRun: Run, id: string) {
    const url = new URL(window.location.href);
    const urlRun = sample || import.meta.env.DEV ? nextRun.id : nextRun.publicId;
    if (urlRun) {
      url.searchParams.set("run", urlRun);
      url.searchParams.set("event", id);
    } else {
      url.searchParams.delete("run");
      url.searchParams.delete("event");
    }
    url.searchParams.delete("view");
    url.searchParams.delete("io");
    window.history.replaceState(null, "", url);
    setRunId(nextRun.id);
    setEventId(id);
    setShowIO(false);
    const section = (nextRun.id === run.id ? logSections : logGroups(nextRun)).find(group => group.events.some(event => event.id === id));
    setExpanded(section?.id ?? null);
  }

  const open: OpenEvidence = (id, other = run) => {
    if (group !== "all" && other.group !== group) setGroup(other.group);
    choose(other, id);
    if (other.id !== run.id || !other.issues.some(issue => issue.evidence === id)) setProblemsOnly(false);
    setView("logs");
  };
  const openSearchRepeats = () => {
    const url = new URL(window.location.href);
    if (sample || run.publicId) url.searchParams.set("run", sample ? run.id : run.publicId!);
    url.searchParams.set("view", "search-repeats");
    window.history.replaceState(null, "", url);
    setView("search-repeats");
  };
  const openEffortComparison = () => {
    const url = new URL(window.location.href);
    if (sample || run.publicId) url.searchParams.set("run", sample ? run.id : run.publicId!);
    url.searchParams.delete("event");
    url.searchParams.set("view", "effort-comparison");
    window.history.replaceState(null, "", url);
    setView("effort-comparison");
  };
  const openAgentsComparison = () => {
    const url = new URL(window.location.href);
    if (sample || run.publicId) url.searchParams.set("run", sample ? run.id : run.publicId!);
    url.searchParams.set("view", "agents-comparison");
    window.history.replaceState(null, "", url);
    setView("agents-comparison");
  };
  const comparisonTitle = view === "agents-comparison" ? "Agents API · 동일 과제 비교"
    : view === "effort-comparison" ? "추론 강도 비교"
    : view === "search-repeats" ? "KAMP·ClinTox 반복 비교" : view === "repeats" ? repeatComparison?.title : null;
  const failure = run.events.find(event => event.id === run.firstFailure);
  function showFullView(nextView: "recovery" | "requests", target: Run, event: string) {
    open(event, target);
    const url = new URL(window.location.href);
    url.searchParams.set("view", nextView);
    window.history.replaceState(null, "", url);
    setView(nextView);
  }
  function openRecovery(target: Run) {
    if (!target.recoveryCase) return;
    showFullView("recovery", target, target.id === run.id ? selected?.id ?? target.recoveryCase.request : target.recoveryCase.request);
  }
  const closeFullView = () => open(selected?.id ?? firstEvent(run));
  const openRequests = () => showFullView("requests", run, selected?.id ?? firstEvent(run));
  const openReactPair = (target = reactRuns[0]) => {
    if (!target) return;
    choose(target, firstEvent(target));
    const url = new URL(window.location.href);
    url.searchParams.set("view", "react");
    url.searchParams.delete("scores");
    window.history.replaceState(null, "", url);
    setView("react");
  };
  const openReact = () => openReactPair();
  const feedback = run.feedback.find(path => path.origin === selected?.id || path.attachment === selected?.id);
  const dataGroup = snapshot.groups.find(item => item.id === run.group);
  const fileDate = new Date(snapshot.createdAt);
  const date = Number.isFinite(+fileDate) ? new Intl.DateTimeFormat("ko-KR", { month: "short", day: "numeric" }).format(fileDate) : "";

  return <div className="dashboard">
    <header className="top-nav">
      <a href={PLAN} className="brand"><span><Activity size={19}/></span>{run.task ? "과학 에이전트 연구실" : "ClinTox 연구실"}</a>
      <span className="top-divider"/><span className="active-section">
        {view === "react" ? "ReAct 두 실행 비교" : view === "recovery" ? "복구 사례" : view === "requests" ? "요청 전문" : "실행 트레이스"}
      </span>
      <div className="top-right"><a className="nav-link" href={PLAN}><ArrowLeft size={15}/>트레이스 연결도</a>
        {!run.performanceLoop && snapshot.runs.some(item => item.performanceLoop) && <button className="nav-link nav-button"
          onClick={() => openReactPair(snapshot.runs.find(item => item.performanceLoop))}><Workflow size={16}/>F1 피드백 실험</button>}
        {run.performanceLoop && reactEffortPairs && <button className="nav-link nav-button"
          onClick={() => openReactPair(reactEffortPairs.find(pair => pair.effort === "max")?.runs[0])}><ArrowLeft size={15}/>이전 강도별 실험</button>}
        {reactRuns.length > 0 && view !== "react" && <button className="nav-link nav-button" onClick={openReact}>
          <GitCompareArrows size={16}/>ReAct 2회 비교</button>}
        {view === "recovery" && run.calls > 0 && <button type="button" className="nav-link nav-button" onClick={openRequests}>
          <Radio size={15}/>요청 전문
        </button>}
        {view !== "recovery" && view !== "react" && featuredRecovery && <button type="button" className="nav-link nav-button"
          onClick={() => openRecovery(run.recoveryCase ? run : featuredRecovery)}><Workflow size={15}/>실제 복구 사례</button>}
        {reset && <button type="button" className="nav-link nav-button reset-records" onClick={reset}>기본 기록</button>}
        {shared ? <span className="subtext"><LockKeyhole size={14}/> 공유 기록 · 읽기 전용</span> :
          <button type="button" className="nav-link nav-button file-import" onClick={fileOpen} disabled={connecting}>
          <ArrowDownToLine size={15}/>파일로 열기
          </button>}
        {sample && <button type="button" className="file-button" onClick={() => connectHere(view === "logs")} disabled={connecting} aria-live="polite">
          <LockKeyhole size={16}/>{connecting ? "기록 연결 중…" :
            view === "requests" ? "요청 전문 보기" : view === "recovery" ? "전체 기록 보기" : "비공개 기록 보기"}
        </button>}
      </div>
    </header>
    <main className="shell">
      {(view === "recovery" || view === "requests") && <CostDetails runs={attempts} cohort={cohort}/>}
      {view === "react"
        ? <ReActCompare key={reactPairId} runs={reactRuns} effortPairs={run.performanceLoop ? undefined : reactEffortPairs} selectPair={openReactPair}
            feedbackPairs={run.performanceLoop ? feedbackPairs : undefined}
            close={closeFullView} open={(target, event) => open(event, target)}/>
        : view === "recovery" && run.recoveryCase
        ? <RecoveryFlow run={run} evidence={run.recoveryCase} local={!sample} initialFull={shared || Boolean(fileName || privateSelection)} open={open}
            close={closeFullView}/>
        : view === "requests"
        ? <RequestHistory run={run} local={!sample} open={open} close={closeFullView} denominator={attempts} showCost={showCallCost}/>
        : <>
      <div className="heading">
        <div><h1>실행 트레이스</h1><p>에이전트 실행을 선택하고 문제가 기록된 행을 엽니다.</p></div>
        <div className="snapshot">
          <span title={fileName}><Dot status="passed"/>{shared ? "공유 기록" : fileName ? "불러온 기록" : snapshot.scope === "workspace" ? "로컬 기록" : "공개 기록"}</span>
          <small>{executions.length}개 실행{date && " · 스냅샷 " + date}</small>
        </div>
      </div>
      <div className="workbench">
        <RunList snapshot={snapshot} executions={executions} selected={run} group={group} setGroup={setGroup}
          cohort={cohort} showCost={runs => setCostFocus({ runs })} selectRun={item => {
          choose(item, firstEvent(item));
          setView("logs");
          setProblemsOnly(false);
        }}/>
        <section className="center-pane pane" aria-label="실행 흐름과 분석">
          {comparisonTitle ? <div className="run-title">
            <div className="run-heading"><h2>{comparisonTitle}</h2></div>
          </div> : <>
          <div className="run-title">
            <div><div className="run-heading"><h2>{versionTitle || harnessLabel(run)}</h2><span className={"badge badge-" + run.outcome}><Dot status={run.outcome}/>{runOutcome(run)}</span></div>
              <p className="run-caption"><span className="mono">{execution.name}</span>{conditionLabel(run) && <span>{conditionLabel(run)}</span>}
                {run.task ? <span>{run.task}</span> : dataGroup && <span>{dataGroup.label}</span>}</p>
              {run.task && <p className="run-caption">
                <span>{run.valid ? "유효 제출" : "유효 제출 미확인"}</span>
                {run.metrics && <><span>불량 AP <strong>{run.metrics.averagePrecision.toFixed(4)}</strong></span>
                  <span>ROC-AUC <strong>{run.metrics.rocAuc.toFixed(4)}</strong></span></>}
              </p>}</div>
            <div className="run-facts"><strong className="mono">{elapsed(run.elapsedMs)}</strong><span>{run.calls}회 호출 · 로그 {run.events.length}행</span>
              {attempts.length > 1 && <select aria-label="실행 시도" value={run.id} onChange={event => {
                const next = attempts.find(attempt => attempt.id === event.target.value);
                if (next) open(firstEvent(next), next);
              }}>{attempts.map(attempt => <option value={attempt.id} key={attempt.id}>{attempt.harnessVersion
                ? `v${attempt.harnessVersion}` : `시도 ${executionIdentity(attempt).attempt}`} · {statusLabels[attempt.outcome]}</option>)}</select>}
            </div>
          </div>
          <div className="run-cost">{nativeAgent && nativeCost ? <span>토큰 환산액 ${nativeCost.usd.toFixed(4)} + 캐시 쓰기·호스팅 비용</span> : <CostDetails runs={attempts} cohort={cohort}/>}
            {attempts.length > 1 && <span className="run-attempt-cost">총비용은 {attempts.length}회 시도 합계</span>}
          </div>
          {failure ? <button className="problem-spotlight" aria-controls="selected-log" onClick={() => open(failure.id)}>
            <CircleAlert size={19}/><span><small>첫 관측 문제</small><strong>{problemLabel(run, failure)}</strong></span>
            <span className="problem-location"><strong>{[failure.call?.replace(/^call-/, "호출 "), failure.stage && stageLabel(failure.stage)].filter(Boolean).join(" · ") || "실행 단위"}</strong>
              <small className="mono">{failure.source} · L{failure.line}</small></span><ArrowUpRight size={16}/>
          </button> : !run.evidenceAction && !run.candidateSearch && <div className="problem-spotlight clear">
            <CircleCheck size={18}/><span><strong>{run.outcome === "pending" ? "종료 및 문제 기록 확인 중" : "관측된 문제 로그 없음"}</strong></span>
          </div>}
          </>}
          <div className="view-toolbar">
            <nav aria-label="대시보드 보기">
              {run.captureAudit && <button aria-pressed={view === "coverage"} onClick={() => setView("coverage")}><Check size={16}/>기록 검증</button>}
              <button aria-pressed={view === "logs"} onClick={() => {
                if (view === "search-repeats" || view === "agents-comparison" || view === "effort-comparison") open(selected?.id ?? firstEvent(run));
                else setView("logs");
              }}><ListTree size={16}/>실행 로그</button>
              {agentsComparison && <button type="button" aria-pressed={view === "agents-comparison"} onClick={openAgentsComparison}>
                <GitCompareArrows size={16}/>Agents API 비교</button>}
              {effortSweep && <button type="button" aria-pressed={view === "effort-comparison"} onClick={openEffortComparison}>
                <GitCompareArrows size={16}/>추론 강도 비교</button>}
              {candidateRepeat ? <button aria-pressed={view === "search-repeats"} onClick={openSearchRepeats}>
                <GitCompareArrows size={16}/>{candidateRepeat.total}회 비교
              </button> : repeatComparison && <button aria-pressed={view === "repeats"} onClick={() => setView("repeats")}><GitCompareArrows size={16}/>반복 비교</button>}
              {run.harnessDetails && <button aria-pressed={view === "harness"} onClick={() => setView("harness")}><Layers3 size={16}/>하네스 상세</button>}
              {run.recoveryCase && <button type="button" onClick={() => openRecovery(run)}><Workflow size={16}/>복구 흐름</button>}
              {run.calls > 0 && !nativeAgent && <button type="button" onClick={openRequests}><Radio size={16}/>요청 전문</button>}
              <button aria-pressed={view === "sources"} onClick={() => setView("sources")}><Database size={15}/>수집 도구</button>
              <button aria-pressed={view === "analysis"} onClick={() => setView("analysis")}><GitCompareArrows size={16}/>논문 분석</button>
            </nav>
            {view === "logs" && run.issues.length > 0 && <button className="toggle-events" aria-pressed={problemsOnly} onClick={() => setProblemsOnly(!problemsOnly)}>
              <CircleAlert size={14}/>문제 로그만 <span className="mono">{run.issues.length}</span>
            </button>}
          </div>
          {view === "logs" && !run.evidenceAction && !run.candidateSearch && toolLearningSteps.length > 0 && <nav className="tool-learning-trail" aria-label="도구 학습 흐름">
            {toolLearningSteps.map(({ event, label }) => <button key={event.id} type="button"
              aria-pressed={selected?.id === event.id} aria-controls="selected-log" onClick={() => open(event.id)}>{label}</button>)}
          </nav>}
          {view === "logs" && <EvidenceActionPanel run={run} selected={selected} open={open}/>}
          {view === "logs" && run.candidateSearch && <CandidateSearchPanel key={run.id} run={run} all={snapshot.runs} open={open}/>}
          {view === "logs" && <ExecutionLogs run={run} groups={logSections} selected={selected} expanded={expanded}
            expand={setExpanded} problemsOnly={problemsOnly} open={open} denominator={attempts} showCost={showCallCost}/>}
          {view === "coverage" && <CaptureAudit run={run} open={open}/>}
          {view === "agents-comparison" && agentsComparison && <AgentsComparison key={agentsComparison.id}
            comparison={agentsComparison} selected={run} runs={snapshot.runs} open={open} selectTask={target => {
              if (group !== "all" && group !== target.group) setGroup(target.group);
              choose(target, firstEvent(target));
              const url = new URL(window.location.href);
              url.searchParams.set("view", "agents-comparison");
              window.history.replaceState(null, "", url);
              setView("agents-comparison");
            }}/>}
          {view === "sources" && <div className="analysis-pane scroller" aria-label="선택 실행의 수집 도구"><SourcePanel key={run.id} run={run} open={open} profile={snapshot.captureProfile}/></div>}
          {view === "harness" && run.harnessDetails && <HarnessPanel key={run.id} sections={run.harnessDetails}
            run={run} all={snapshot.runs} open={open}/>}
          {view === "repeats" && repeatComparison && <RepeatPanel batch={repeatComparison} runs={snapshot.runs} open={open}/>}
          {view === "search-repeats" && candidateRepeat && <CandidateRepeatPanel cohort={candidateRepeat} runs={snapshot.runs} open={open}/>}
          {view === "effort-comparison" && effortSweep && <EffortComparison sweep={effortSweep} runs={snapshot.runs} open={open}/>}
          {view === "analysis" && <PaperAnalysis run={run} all={snapshot.runs} method={method} setMethod={setMethod} open={open}
            showOriginal={() => { if (selected) open(selected.id); setProblemsOnly(false); setView("logs"); }}/>}
        </section>
        <Inspector key={run.id + "/" + selected?.id} run={run} selected={selected} sample={sample} open={open}
          connectIO={() => connectHere(true)} connecting={connecting} showIO={showIO} setShowIO={setShowIO}
          denominator={attempts} cohort={cohort}
          showFeedback={feedback ? () => { setMethod("SSCBench"); setView("analysis"); } : undefined}/>
      </div>
        </>}
    </main>
    {costFocus && <CostDialog {...costFocus} cohort={cohort} close={() => setCostFocus(null)}/>}
  </div>;
}

function App() {
  const [shared] = useState(() => readLocation().get("share") === "1");
  const input = useRef<HTMLInputElement>(null);
  const [builtIn, setBuiltIn] = useState<Snapshot>();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [fileName, setFileName] = useState<string>();
  const [privateSelection, setPrivateSelection] = useState<PrivateSelection>();
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let mounted = true;
    const initial = shared ? fetchSharedSnapshot() :
      (import.meta.env.DEV ? fetchSnapshot(LOCAL_RECORDS).catch(() => fetchSnapshot(SAMPLE)) : fetchSnapshot(SAMPLE));
    initial.then(value => {
      if (mounted) { setBuiltIn(value); setSnapshot(value); }
    }).catch(() => { if (mounted) setError(shared ? "공유 기록을 열 수 없습니다. 전달받은 전체 링크를 확인해 주세요." :
      "기본 기록을 불러오지 못했습니다. 스냅샷 JSON 파일을 열어 주세요."); });
    return () => { mounted = false; };
  }, [shared]);

  async function connect(selection: PrivateSelection) {
    setConnecting(true);
    setError("");
    try {
      const options: RequestInit & { targetAddressSpace: "loopback" } = {
        targetAddressSpace: "loopback",
        credentials: "omit",
        signal: AbortSignal.timeout(45_000),
      };
      const value = await fetchSnapshot(LOOPBACK_RECORDS, options);
      if (value.scope !== "workspace") throw new Error("Expected local records");
      if (!value.runs.some(run => run.id === selection.run || run.publicId === selection.run)) {
        setError("이 PC에 저장된 기록에서 선택한 실행을 찾지 못했습니다.");
        return;
      }
      setFileName(undefined);
      setPrivateSelection(selection);
      setSnapshot({ ...value, costCohort: snapshot?.costCohort ??
        costCohort(executionGroups(snapshot?.runs ?? value.runs).map(group => group.attempts)) });
    } catch {
      setError("이 PC의 기록 서버에 연결하지 못했습니다. 서버가 켜져 있는지 확인하고 브라우저에서 로컬 네트워크 접근을 허용해 주세요.");
    } finally {
      setConnecting(false);
    }
  }

  async function receive(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    try {
      if (file.size > 30 * 1024 * 1024) throw new Error("File too large");
      const value = snapshotSchema.parse(JSON.parse(await file.text()));
      setSnapshot(value); setFileName(file.name); setPrivateSelection(undefined); setError("");
    } catch {
      setError("읽을 수 없는 파일입니다. 트레이스 스냅샷 JSON과 파일 크기를 확인해 주세요.");
    }
  }
  return <>
    {!shared && <input ref={input} type="file" accept=".json,application/json" hidden onChange={receive}/>}
    {error && <div className="notice" role="alert"><CircleAlert size={16}/>{error}<button onClick={() => setError("")}>닫기</button></div>}
    {snapshot ? <Workbench key={snapshot.createdAt + snapshot.scope + (fileName ?? "")} snapshot={snapshot} fileName={fileName}
      privateSelection={privateSelection} connecting={connecting} connect={connect} shared={shared} fileOpen={() => input.current?.click()}
      reset={(fileName || privateSelection) && builtIn ? () => {
        setSnapshot(builtIn); setFileName(undefined); setPrivateSelection(undefined); setError("");
      } : undefined}/>
      : <div className="initial"><Database size={24}/><h1>실행 트레이스</h1><p>{error ?
        (shared ? "전달받은 원본 공유 링크를 다시 열어 주세요." : "스냅샷을 선택하세요.") : "기록을 불러오는 중입니다."}</p>
        {error && !shared && <button className="file-button" onClick={() => input.current?.click()}>기록 열기</button>}</div>}
  </>;
}

const showCastingExample = new URLSearchParams(location.search).get("example") === "casting";
createRoot(document.getElementById("root")!).render(showCastingExample ? <CastingExample/> : <App/>);
