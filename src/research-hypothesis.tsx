import { useEffect, useId, useState } from "react";
import { ArrowUpRight, ClipboardCheck, FileSearch, GitBranch, ListChecks, MessageSquareText, Pause, Play, RotateCcw, ShieldAlert, Terminal } from "lucide-react";
import { hypothesis, hypothesisFrames, hypothesisSources, type ReplayFrame } from "./research-hypothesis-data";
import "./research-hypothesis.css";

const nodes = [
  {id: "clarify", title: "요청 명시화", caption: "목표와 제출물 합의", icon: MessageSquareText},
  {id: "plan", title: "계획 수립", caption: "도구·단계·통과 기준", icon: ListChecks},
  {id: "run", title: "도구 실행", caption: "관찰과 산출물 기록", icon: Terminal},
  {id: "verify", title: "목표 검증", caption: "통과하면 공식 채점", icon: ClipboardCheck},
  {id: "detect", title: "이상 감지", caption: "기준 위반으로 차단", icon: ShieldAlert},
  {id: "locate", title: "오류 위치 진단", caption: "최초 불일치 추적", icon: FileSearch},
  {id: "replan", title: "재계획", caption: "영향받은 단계만 수정", icon: GitBranch},
] as const;

const edges = [
  {id: "to-plan", path: "M 230 36 H 266"},
  {id: "to-run", path: "M 480 36 H 516"},
  {id: "to-verify", path: "M 730 36 H 766"},
  {id: "to-detect", path: "M 875 72 V 100", recovery: true},
  {id: "to-locate", path: "M 770 140 H 734", recovery: true},
  {id: "to-replan", path: "M 520 140 H 484", recovery: true},
  {id: "retry", path: "M 375 104 V 94 Q 375 87 385 87 H 615 Q 625 87 625 80 V 75", recovery: true},
];

function Workflow({frame, index}: {frame: ReplayFrame; index: number}) {
  const markerId = useId();
  const visited = new Set(hypothesisFrames.slice(0, index).map(item => item.node));
  const failure = frame.gate === "차단";
  const edge = edges.find(item => item.id === frame.via);
  return <div className="hypothesis-workflow" aria-label="기본 실행과 실패 시 복구 경로">
    <svg className="hypothesis-wires" viewBox="0 0 1000 176" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <marker id={markerId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M1 1 L6 4 L1 7" className="hypothesis-arrow" />
        </marker>
      </defs>
      {edges.map(item => <path key={item.id} d={item.path} vectorEffect="non-scaling-stroke"
        data-recovery={item.recovery} data-active={edge === item || (item.id === "to-verify" && failure)}
        markerEnd={"url(#" + markerId + ")"} />)}
      {edge && <path key={index} className="hypothesis-trace" d={edge.path}
        vectorEffect="non-scaling-stroke" data-recovery={edge.recovery} pathLength={1} />}
    </svg>
    <ol className="hypothesis-nodes">
      {nodes.map(({id, title, caption, icon: Icon}) => <li className={"hypothesis-node hypothesis-node-" + id}
        key={id} aria-current={frame.node === id ? "step" : undefined}
        data-visited={visited.has(id)} data-blocked={id === "verify" && failure}>
        <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
        <div><strong>{title}</strong><small>{id === "verify" && failure ? "SMILES 순서 불일치" : caption}</small></div>
      </li>)}
    </ol>
    <span className="hypothesis-recovery-key"><i aria-hidden="true" /> 검증 실패 시 복구</span>
  </div>;
}

function ReferenceLink({source}: {source: (typeof hypothesisSources)[keyof typeof hypothesisSources]}) {
  return <a className="source" href={source.url} target="_blank" rel="noreferrer">
    {source.title}<ArrowUpRight size={13} aria-hidden="true" />
  </a>;
}

function HypothesisReplay() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = index === hypothesisFrames.length - 1;
  const frame: ReplayFrame = hypothesisFrames[index];
  const sliderId = useId();

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (last) setPlaying(false);
      else setIndex(index + 1);
    }, last ? 500 : frame.gate === "차단" ? 2200 : 1700);
    return () => window.clearTimeout(timer);
  }, [frame.gate, index, last, playing]);

  const PlaybackIcon = playing ? Pause : last ? RotateCcw : Play;
  const label = playing ? "일시정지" : last ? "다시 재생" : index ? "이어서 재생" : "ClinTox 흐름 재생";

  function togglePlayback() {
    if (last && !playing) setIndex(0);
    setPlaying(!playing);
  }

  return <section className="hypothesis-replay panel" aria-labelledby="hypothesis-replay-title">
    <header className="hypothesis-head">
      <div>
        <h3 id="hypothesis-replay-title">모호한 요청에서 검증 가능한 결과까지</h3>
        <p>{hypothesis}</p>
      </div>
      <button type="button" className="hypothesis-play" onClick={togglePlayback}>
        <PlaybackIcon size={16} aria-hidden="true" />{label}
      </button>
    </header>
    <div className="hypothesis-input">
      <MessageSquareText size={17} aria-hidden="true" />
      <strong>{index ? "확정 목표" : "예시 요청"}</strong>
      <span>{index ? "FDA 승인·임상시험 독성의 양성 확률을 테스트 SMILES 원순서대로 CSV에 저장" : "“ClinTox로 독성을 분석해줘.”"}</span>
      <small>설명용 시뮬레이션</small>
    </div>
    <Workflow frame={frame} index={index} />
    <div className="hypothesis-scrubber">
      <label htmlFor={sliderId}>재생 단계</label>
      <input id={sliderId} type="range" min={0} max={hypothesisFrames.length - 1} value={index}
        aria-valuetext={frame.heading} onChange={event => {
          setPlaying(false);
          setIndex(Number(event.target.value));
        }} />
      <span>{index + 1} / {hypothesisFrames.length}</span>
    </div>
    <div className="hypothesis-readout" data-gate={frame.gate}>
      <div className="hypothesis-event">
        <h4 role="status">{frame.heading}</h4>
        <p>{frame.action}</p>
        {frame.source && <ReferenceLink source={hypothesisSources[frame.source]} />}
      </div>
      <dl className="hypothesis-state">
        <div><dt>{frame.signalLabel}</dt><dd>{frame.signal}</dd></div>
        <div className="hypothesis-state-row"><dt>계획</dt><dd>{frame.plan}</dd><dt>CSV 검사</dt><dd>{frame.gate}</dd></div>
      </dl>
    </div>
  </section>;
}

const conditions = [
  {name: "A · 기준선", change: "ReAct 도구 실행 루프와 일반 로그를 사용합니다."},
  {name: "B · 목표 명시화", change: "A에 확인 질문과 합의된 목표·완료 조건을 기록하는 단계를 추가합니다."},
  {name: "C · 제안 하네스", change: "B에 검증기 신호, 오류 위치 진단, 계획 버전 관리와 영향 범위 재실행을 추가합니다."},
];

function HypothesisEvaluation() {
  return <section className="hypothesis-evaluation panel" aria-labelledby="hypothesis-evaluation-title">
    <header className="hypothesis-head"><div>
      <h3 id="hypothesis-evaluation-title">같은 예산에서 최종 성공률이 높아지는가</h3>
      <p>동일 과제와 시드에 하네스를 짝지어 비교합니다. 최종 성공이 1차 지표이고, 과정 지표는 차이의 원인을 설명합니다.</p>
    </div></header>
    <div className="hypothesis-evaluation-grid">
      <div>
        <table className="hypothesis-conditions">
          <thead><tr><th scope="col">비교 조건</th><th scope="col">하네스 차이</th></tr></thead>
          <tbody>{conditions.map(item => <tr key={item.name}><th scope="row">{item.name}</th><td>{item.change}</td></tr>)}</tbody>
        </table>
        <dl className="hypothesis-metrics">
          <div><dt>1차 · 최종 과제 성공</dt><dd>숨겨진 라벨을 쓰는 동일 평가기로 실행·산출물·예측 성능을 채점합니다. 최소 개선 폭을 사전 정의하고, 짝지은 성공률 차이와 불확실성을 보고합니다.</dd></div>
          <div><dt>2차 · 어디서 개선됐나</dt><dd>목표 명세 일치율, 최초 실패부터 감지까지의 시간·호출 수, 오류 위치 정확도, 차단 기준 회복률, 전체 비용을 기록합니다.</dd></div>
          <div><dt>실험 통제</dt><dd>모델·도구·예산·데이터 분할·질문 답변 규칙을 고정합니다. 모호한 요청과 정상 요청을 함께 넣고, 위치가 알려진 주입 오류와 자연 실패는 구분해 분석합니다.</dd></div>
        </dl>
      </div>
      <div className="hypothesis-references">
        <h4>설계에 참고한 연구</h4>
        <ul>{Object.values(hypothesisSources).map(source => <li key={source.url}>
          <ReferenceLink source={source} /><p>{source.detail}</p>
        </li>)}</ul>
      </div>
    </div>
  </section>;
}

export function HypothesisLab({chapter}: {chapter: string}) {
  return chapter === "evaluation" ? <HypothesisEvaluation /> : <HypothesisReplay />;
}
