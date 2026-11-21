import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpRight, Braces, Check, ChevronDown,
  CircleAlert, CircleCheck, Clock3, Code2, Database, Fingerprint, GitCompareArrows, Layers3,
  ListTree, Radio, Search, Terminal, Workflow,
} from "lucide-react";
import {
  checksFor, comparePaths, conditionLabel, elapsed, eventGroup, eventLabel, eventOutcome, firstEvent,
  harnessLabel, issueLabels, issuesFor, relatedRuns, safeLink, snapshotSchema, sourceFields, stageLabel, statusLabels,
  type Run, type Snapshot, type TraceEvent,
} from "./trace-dashboard-data";
import "./trace-dashboard.css";

const PLAN = "https://scienceagentbench-research.vercel.app/trace-connections/";
const SAMPLE = import.meta.env.BASE_URL + "data/trace-dashboard.sample.json";
const methods = [
  { id: "VCC", label: "원본 행", href: "https://arxiv.org/abs/2603.29678" },
  { id: "AgentRx", label: "단계 검사", href: "https://aclanthology.org/2026.findings-emnlp.598/" },
  { id: "SSCBench", label: "오류 전달", href: "https://arxiv.org/abs/2610.11514" },
  { id: "TraceProbe", label: "경로 비교", href: "https://arxiv.org/abs/2607.06184" },
  { id: "Signals", label: "반복 오류", href: "https://arxiv.org/abs/2611.04507" },
] as const;
type Method = (typeof methods)[number]["id"];
type OpenEvidence = (id: string, sourceRun?: Run) => void;

function Dot({ status }: { status: string }) {
  return <i className={"dot dot-" + status} aria-hidden="true" />;
}

function listIcon(event: TraceEvent) {
  const role = eventGroup(event);
  if (event.status === "fail") return <CircleAlert size={16} />;
  if (role === "model") return <Radio size={15} />;
  if (role === "worker") return <Terminal size={15} />;
  if (role === "proof") return <Check size={15} />;
  return event.kind === "attachment" ? <ArrowRight size={15} /> : <Workflow size={15} />;
}

function RunList({ snapshot, selected, selectRun, group, setGroup }: {
  snapshot: Snapshot; selected: Run; selectRun: (run: Run) => void;
  group: string; setGroup: (value: string) => void;
}) {
  const [query, setQuery] = useState("");
  const selectedRef = useRef<HTMLButtonElement>(null);
  const runs = snapshot.runs.filter(run => (group === "all" || run.group === group) &&
    [run.name, harnessLabel(run), conditionLabel(run), statusLabels[run.outcome]].join(" ")
      .toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(b.id === snapshot.recommendedRun) - Number(a.id === snapshot.recommendedRun));
  useEffect(() => { selectedRef.current?.scrollIntoView({ block: "nearest" }); }, [selected.id]);
  return <aside className="run-pane pane" aria-label="실행 목록">
    <div className="pane-title"><h2>실행 목록</h2><span className="mono subtext">{runs.length} / {snapshot.runs.length}</span></div>
    <div className="run-controls">
      <label className="search-field"><Search size={15}/><input aria-label="실행 검색" placeholder="실행, 조건 또는 상태 검색"
        value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label className="select-field"><Layers3 size={15}/><select aria-label="기록 묶음" value={group} onChange={event => setGroup(event.target.value)}>
        <option value="all">전체 기록</option>
        {snapshot.groups.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
      </select><ChevronDown size={13}/></label>
    </div>
    <div className="run-list scroller">
      {runs.length ? runs.map(run => {
        const active = run.id === selected.id;
        return <button className={"run-row" + (active ? " selected" : "")} key={run.id} onClick={() => selectRun(run)}
          aria-current={active ? "true" : undefined} ref={active ? selectedRef : undefined}>
          <span className="run-row-main"><strong>{harnessLabel(run)}</strong><Dot status={run.outcome}/></span>
          <span className="run-row-id mono">{run.name}</span>
          <span className="run-row-meta"><span>{conditionLabel(run) || "단독 검증"}</span><span>{statusLabels[run.outcome]}</span></span>
        </button>;
      }) : <p className="empty-note">검색과 일치하는 실행이 없습니다.</p>}
    </div>
  </aside>;
}

function SummaryMetric({ icon, label, value, tone, action }: {
  icon: ReactNode; label: string; value: string; tone?: string; action?: () => void;
}) {
  const content = <>{icon}<span><small>{label}</small><strong>{value}</strong></span>{action && <ArrowUpRight size={14} className="metric-arrow"/>}</>;
  return action ? <button className={"metric " + (tone ?? "")} onClick={action}>{content}</button>
    : <div className={"metric " + (tone ?? "")}>{content}</div>;
}

function Timeline({ run, selected, includeAll, open }: {
  run: Run; selected: TraceEvent | undefined; includeAll: boolean; open: OpenEvidence;
}) {
  const active = useRef<HTMLButtonElement>(null);
  const currentSelected = selected?.id;
  const span = Math.max(run.elapsedMs, 1);
  const events = run.events.filter(event => includeAll || event.primary || event.id === currentSelected);
  useEffect(() => {
    const row = active.current;
    if (row?.parentElement) row.parentElement.scrollTop = Math.max(0, row.offsetTop - row.parentElement.clientHeight * 0.36);
  }, [currentSelected, includeAll]);
  return <>
    <div className="timeline-head timeline-grid" aria-hidden="true">
      <span>활동</span>
      <span className="timeline-axis mono"><span>0</span><span>{elapsed(span / 2)}</span><span>{elapsed(span)}</span></span>
      <span>소요</span>
    </div>
    <div className="timeline-list scroller" aria-label="실행 타임라인">
      {!events.length && <p className="empty-note">이 실행에서 표시할 이벤트가 없습니다.</p>}
      {events.map(event => {
        const selectedRow = event.id === currentSelected;
        const left = Math.min(98, (event.offsetMs ?? 0) / span * 100);
        const width = Math.min((event.durationMs ?? 0) / span * 100, 100 - left);
        return <button key={event.id} className={"timeline-row timeline-grid" + (selectedRow ? " selected" : "")}
          aria-pressed={selectedRow} onClick={() => open(event.id)} ref={selectedRow ? active : undefined}>
          <span className="timeline-meta">
            <span className={"event-icon ink-" + (event.status === "fail" ? "fail" : eventGroup(event))}>{listIcon(event)}</span>
            <span className="timeline-label"><strong>{eventLabel(event)}</strong><small>{[event.call, event.stage && stageLabel(event.stage)].filter(Boolean).join(" · ") || eventOutcome(event)}</small></span>
          </span>
          <span className={"time-track ink-" + (event.status === "fail" ? "fail" : eventGroup(event))} aria-hidden="true">
            {event.offsetMs !== null && <i style={{ left: left + "%", width: width ? "max(5px, " + width + "%)" : "5px" }} className={width ? "time-bar" : "time-point"} />}
          </span>
          <span className="event-duration mono">{event.durationMs === null ? eventOutcome(event) : elapsed(event.durationMs)}</span>
        </button>;
      })}
    </div>
  </>;
}

function EvidenceLink({ run, id, open, label }: { run: Run; id: string | null; open: OpenEvidence; label?: string }) {
  const event = run.events.find(item => item.id === id);
  return event ? <button className="evidence-link" onClick={() => open(event.id, run)}>
    <span>{label ?? eventLabel(event)}</span><span className="mono">L{event.line}</span><ArrowUpRight size={13} />
  </button> : <span className="subtext">{label ?? "기록 미확인"}</span>;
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
      <button className="plain-button" onClick={showOriginal}><ListTree size={16}/>원본 행 전체 보기<ArrowRight size={15}/></button>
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
      <p className="analysis-copy">같은 기록 묶음 {peers.length}건에서 실패 유형별로 발생한 실행을 집계합니다.</p>
      {issues.length ? <div className="analysis-list">{issues.map(issue => <div className="issue-row" key={issue.code}>
        <div><strong>{issueLabels[issue.code] ?? issue.code}</strong><small className="mono">{issue.matches.length} / {peers.length}건</small></div>
        <div className="issue-meter" aria-hidden="true"><i style={{ width: issue.matches.length / peers.length * 100 + "%" }}/></div>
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

function SourcePanel({ run, open }: { run: Run; open: OpenEvidence }) {
  const events = run.events;
  const sources: Array<{
    name: string; caption: string; kinds: string[];
    proof?: Run["proof"][string]; select?: (event: TraceEvent) => boolean;
  }> = [
    { name: "OpenAI Responses", proof: run.proof.responses,
      kinds: ["model_response", "response_retrieval"], caption: run.group === "fixture" ? "고정 응답 기록" : "저장 응답·사용량" },
    { name: "HTTPX · SSE", kinds: ["transport_attempt", "stream_receipt"], caption: "HTTP 시도·수신 이벤트" },
    { name: "Python · psutil", kinds: ["worker_lifecycle", "resource_sample", "python_execution"], caption: "워커·자원·실행 구간" },
    { name: "OpenAI Agents SDK", proof: run.proof.agents, kinds: [], caption: "플랫폼 수신 확인",
      select: (e: TraceEvent) => Boolean(run.proof.agents && e.primary && e.call) },
    { name: "NVIDIA NeMo Relay", proof: run.proof.relay, kinds: [], caption: "ATOF 구간 연결",
      select: (e: TraceEvent) => e.details.atof_scope === true },
    { name: "OpenTelemetry · Phoenix", proof: run.proof.otel, kinds: [], caption: "저장 스팬 대조",
      select: (e: TraceEvent) => Boolean(run.proof.otel && (e.kind === "trial_config" || e.durationMs !== null)) },
    { name: "하네스 · ClinTox", kinds: ["queue_event", "public_validation", "submission", "evaluation"], caption: "대기열·제출·채점" },
  ];
  return <div className="source-items">
    {sources.map(item => {
      const observed = events.filter(e => item.select?.(e) ?? item.kinds.includes(e.kind));
      const count = item.proof?.count ?? observed.length;
      const link = item.proof?.link ? safeLink(item.proof.link) : undefined;
      const state = item.proof?.verified ? "검증" : count ? "수집" : "미계측";
      const heading = <><div><strong>{item.name}</strong><small>{item.caption}</small></div>
        <span className={count ? "source-state collected" : "source-state"}><Dot status={count ? "passed" : "pending"}/>{state}{count ? " " + count : ""}</span></>;
      return observed.length || link ? <details className="source-entry" key={item.name}>
        <summary className="source-item">{heading}<ChevronDown size={14}/></summary>
        <div className="source-evidence">
          {link && <a className="evidence-link" href={link} target="_blank" rel="noreferrer">도구의 기록 열기<ArrowUpRight size={13}/></a>}
          {observed.map(event => <EvidenceLink key={event.id} run={run} id={event.id} open={open}/>)}
        </div>
      </details> : <div className="source-item" key={item.name}>{heading}</div>;
    })}
  </div>;
}

function Inspector({ run, selected, tab, setTab, open }: {
  run: Run; selected: TraceEvent | undefined; tab: "event" | "sources"; setTab: (tab: "event" | "sources") => void; open: OpenEvidence;
}) {
  const [copied, setCopied] = useState("");
  const raw = selected ? JSON.stringify({
    event: selected.kind, line: selected.line, call: selected.call, recorded_status: selected.recordedStatus,
    observed_at: selected.at, ...selected.details,
  }, null, 2) : "";
  const matching = run.feedback.find(item => {
    if (!selected) return false;
    if (item.attachment === selected.id || item.origin === selected.id) return true;
    const origin = run.events.find(event => event.id === item.origin);
    return item.exactFailure && origin &&
      (selected.links.includes(origin.id) || origin.links.includes(selected.id));
  });
  const otherLinks = selected?.links.filter(id => !matching || ![matching.origin, matching.attachment, matching.response].includes(id)) ?? [];
  const data = selected && Object.entries(selected.details);
  return <aside className="inspector pane" aria-label="이벤트 근거와 수집 도구">
    <div className="pane-title"><h2>근거</h2><Fingerprint size={17}/></div>
    <nav className="inspector-tabs" aria-label="근거 종류">
      <button aria-pressed={tab === "event"} onClick={() => setTab("event")}>선택 이벤트</button>
      <button aria-pressed={tab === "sources"} onClick={() => setTab("sources")}>수집 도구</button>
    </nav>
    <div className="inspector-content scroller">
      {tab === "sources" ? <SourcePanel run={run} open={open}/> : selected ? <>
        <div className="event-heading" key={selected.id}>
          <span className={"event-icon ink-" + (selected.status === "fail" ? "fail" : eventGroup(selected))}>{listIcon(selected)}</span>
          <h3>{eventLabel(selected)}</h3><span className={"event-state state-" + selected.status}>{eventOutcome(selected)}</span>
        </div>
        <div className="origin mono" title={selected.source + " 원본 " + selected.line + "행"}>{selected.source} <span>· L{selected.line}</span></div>
        <dl className="facts"><div><dt>호출</dt><dd>{selected.call ?? "—"}</dd></div>
          <div><dt>단계</dt><dd>{stageLabel(selected.stage)}</dd></div>
          <div><dt>시작 위치</dt><dd>+{elapsed(selected.offsetMs)}</dd></div>
          <div><dt>소요 시간</dt><dd>{elapsed(selected.durationMs)}</dd></div></dl>
        {matching && <div className="relation">
          <h4>{matching.exactFailure ? "같은 진단이 다음 요청에 실렸습니다" : "연결된 피드백 기록"}</h4>
          <EvidenceLink run={run} id={matching.origin} open={open} label={matching.origin ? "실행 결과" : "발생 근거 미확인"}/>
          <EvidenceLink run={run} id={matching.attachment} open={open} label="후속 요청 입력"/>
          <EvidenceLink run={run} id={matching.response} open={open} label={matching.response ? "후속 응답" : "후속 응답 미확인"}/>
        </div>}
        {data?.length ? <dl className="detail-facts">{data.map(([key, value]) =>
          <div key={key}><dt>{sourceFields[key] ?? key}</dt><dd>{value === null ? "—" : String(value)}</dd></div>)}</dl> : null}
        {otherLinks.length ? <div className="related"><h4>연결 이벤트</h4>{otherLinks.map(id =>
          <EvidenceLink key={id} run={run} id={id} open={open}/>)}</div> : null}
        <details className="raw" key={selected.id}>
          <summary><Braces size={15}/>마스킹된 이벤트 JSON<ChevronDown size={14}/></summary>
          <pre tabIndex={0}>{raw}</pre>
          <button className="plain-button" onClick={async () => {
            try { await navigator.clipboard.writeText(raw); setCopied(selected.id); }
            catch { setCopied("unavailable"); }
          }}>{copied === selected.id ? "복사됨" : copied === "unavailable" ? "복사 권한 미확인" : "JSON 복사"}</button>
        </details>
      </> : <p className="empty-note">타임라인에서 근거를 확인할 이벤트를 선택하세요.</p>}
    </div>
  </aside>;
}

async function fetchSnapshot(url: string) {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) throw new Error("Could not load traces");
  return snapshotSchema.parse(await response.json());
}

const readLocation = () => new URLSearchParams(window.location.search);

function Workbench({ snapshot, fileOpen, reset, fileName }: {
  snapshot: Snapshot; fileOpen: () => void; reset?: () => void; fileName?: string;
}) {
  const [runId, setRunId] = useState(readLocation().get("run") ?? snapshot.recommendedRun);
  const run = snapshot.runs.find(item => item.id === runId) ?? snapshot.runs.find(item => item.id === snapshot.recommendedRun) ?? snapshot.runs[0];
  const [eventId, setEventId] = useState(readLocation().get("event") ?? firstEvent(run));
  const selected = run.events.find(event => event.id === eventId) ?? run.events.find(event => event.id === firstEvent(run));
  const [group, setGroup] = useState(snapshot.scope === "sample" ? "all" : run.group);
  const [includeAll, setIncludeAll] = useState(false);
  const [view, setView] = useState<"timeline" | "analysis">("timeline");
  const [inspect, setInspect] = useState<"event" | "sources">("event");
  const [method, setMethod] = useState<Method>("AgentRx");

  function choose(nextRun: Run, id: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("run", nextRun.id);
    url.searchParams.set("event", id);
    window.history.replaceState(null, "", url);
    setRunId(nextRun.id);
    setEventId(id);
    setInspect("event");
  }

  const open: OpenEvidence = (id, other = run) => {
    if (group !== "all" && other.group !== group) setGroup(other.group);
    choose(other, id);
    setView("timeline");
  };
  const failure = run.events.find(event => event.id === run.firstFailure);
  const delivered = run.feedback.find(path => path.exactFailure) ?? run.feedback.find(path => path.status === "matched_input" && path.response);
  const dataGroup = snapshot.groups.find(item => item.id === run.group);
  const fileDate = new Date(snapshot.createdAt);
  const date = Number.isFinite(+fileDate) ? new Intl.DateTimeFormat("ko-KR", { month: "short", day: "numeric" }).format(fileDate) : "";

  return <div className="dashboard">
    <header className="top-nav">
      <a href={PLAN} className="brand"><span><Activity size={19}/></span>ClinTox 연구실</a>
      <span className="top-divider"/><span className="active-section">실행 트레이스</span>
      <div className="top-right"><a className="nav-link" href={PLAN}><ArrowLeft size={15}/>트레이스 연결도</a>
        <button className="file-button" onClick={fileOpen}><ArrowDownToLine size={16}/>기록 열기</button></div>
    </header>
    <main className="shell">
      <div className="heading">
        <div><h1>실행 트레이스</h1><p>실패 지점에서 후속 요청과 최종 판정까지 확인합니다.</p></div>
        <div className="snapshot">
          <span title={fileName}><Dot status="passed"/>{fileName ? "불러온 기록" : snapshot.scope === "workspace" ? "로컬 기록" : "공개 검증 기록"}</span>
          <small>{snapshot.runs.length}개 실행{date && " · 스냅샷 " + date}</small>
          {reset && <button className="reset-button" onClick={reset}>기본 기록</button>}
        </div>
      </div>
      <div className="workbench">
        <RunList snapshot={snapshot} selected={run} group={group} setGroup={setGroup} selectRun={item => {
          choose(item, firstEvent(item));
          setView("timeline");
          setIncludeAll(false);
        }}/>
        <section className="center-pane pane" aria-label="실행 흐름과 분석">
          <div className="run-title">
            <div><div className="run-heading"><h2>{harnessLabel(run)}</h2><span className={"badge badge-" + run.outcome}><Dot status={run.outcome}/>{statusLabels[run.outcome]}</span></div>
              <p className="run-caption"><span className="mono">{run.name}</span>{dataGroup && <span>{dataGroup.label}</span>}</p></div>
            <div className="run-facts"><strong className="mono">{elapsed(run.elapsedMs)}</strong><span>{run.calls}회 호출{conditionLabel(run) && " · " + conditionLabel(run)}</span></div>
          </div>
          <div className="summary-strip">
            <SummaryMetric icon={failure ? <CircleAlert size={17}/> : <Clock3 size={17}/>} label="첫 실패"
              value={failure ? eventLabel(failure) : "관측 없음"} tone={failure ? "metric-fail" : undefined} action={failure ? () => open(failure.id) : undefined}/>
            <SummaryMetric icon={<Workflow size={17}/>} label="오류 전달"
              value={delivered?.response ? "후속 응답 확인" : run.feedback.length ? "첨부 기록 있음" : "기록 없음"} action={run.feedback.length ? () => { setView("analysis"); setMethod("SSCBench"); } : undefined}/>
            <SummaryMetric icon={<CircleCheck size={17}/>} label="최종 제출"
              value={run.valid ? "검증 통과" : run.submission ? "제출 기록 있음" : "기록 없음"} tone={run.valid ? "metric-pass" : undefined}
              action={run.submission ? () => open(run.submission!) : undefined}/>
          </div>
          <div className="view-toolbar">
            <nav aria-label="대시보드 보기">
              <button aria-pressed={view === "timeline"} onClick={() => setView("timeline")}><ListTree size={16}/>타임라인</button>
              <button aria-pressed={view === "analysis"} onClick={() => setView("analysis")}><GitCompareArrows size={16}/>논문 분석</button>
            </nav>
            {view === "timeline" && <button className="toggle-events" aria-pressed={includeAll} onClick={() => setIncludeAll(!includeAll)}>
              <Code2 size={15}/>{includeAll ? "주요 단계만" : "모든 이벤트"}
            </button>}
          </div>
          {view === "timeline" ? <Timeline run={run} selected={selected} includeAll={includeAll} open={open}/>
            : <PaperAnalysis run={run} all={snapshot.runs} method={method} setMethod={setMethod} open={open}
              showOriginal={() => { setIncludeAll(true); setView("timeline"); }}/>}
        </section>
        <Inspector run={run} selected={selected} tab={inspect} setTab={setInspect} open={open}/>
      </div>
    </main>
  </div>;
}

function App() {
  const input = useRef<HTMLInputElement>(null);
  const [builtIn, setBuiltIn] = useState<Snapshot>();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [fileName, setFileName] = useState<string>();
  const [error, setError] = useState("");
  useEffect(() => {
    let mounted = true;
    const local = import.meta.env.DEV ? fetchSnapshot("/__clintox_trace_workspace.json") : Promise.reject();
    local.catch(() => fetchSnapshot(SAMPLE)).then(value => {
      if (mounted) { setBuiltIn(value); setSnapshot(value); }
    }).catch(() => { if (mounted) setError("기본 기록을 불러오지 못했습니다. 스냅샷 JSON 파일을 열어 주세요."); });
    return () => { mounted = false; };
  }, []);

  async function receive(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    try {
      if (file.size > 30 * 1024 * 1024) throw new Error("File too large");
      const value = snapshotSchema.parse(JSON.parse(await file.text()));
      setSnapshot(value); setFileName(file.name); setError("");
    } catch {
      setError("읽을 수 없는 파일입니다. 트레이스 스냅샷 JSON과 파일 크기를 확인해 주세요.");
    }
  }
  return <>
    <input ref={input} type="file" accept=".json,application/json" hidden onChange={receive}/>
    {error && <div className="notice" role="alert"><CircleAlert size={16}/>{error}<button onClick={() => setError("")}>닫기</button></div>}
    {snapshot ? <Workbench key={snapshot.createdAt + snapshot.scope} snapshot={snapshot} fileName={fileName} fileOpen={() => input.current?.click()}
      reset={fileName && builtIn ? () => { setSnapshot(builtIn); setFileName(undefined); setError(""); } : undefined}/>
      : <div className="initial"><Database size={24}/><h1>실행 트레이스</h1><p>{error ? "스냅샷을 선택하세요." : "기록을 불러오는 중입니다."}</p>
        {error && <button className="file-button" onClick={() => input.current?.click()}>기록 열기</button>}</div>}
  </>;
}

createRoot(document.getElementById("root")!).render(<App/>);
