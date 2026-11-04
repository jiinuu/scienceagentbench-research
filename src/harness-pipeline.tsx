import { useEffect, useId, useState } from "react";
import { ArrowDown, Braces, ClipboardCheck, FileCode2, FileInput, Pause, Play, Repeat2, RotateCcw, Terminal, Wrench } from "lucide-react";
import "./harness-pipeline.css";

type Mode = "direct" | "agent" | "debug";
type Step = { title: string; actor: string; detail: string };
export type Pipeline = {
  mode: Mode;
  steps: readonly [Step, Step, Step, Step, Step];
  feedback?: { label: string; detail: string };
};
type Harness = {name: string; pipeline: Pipeline};

const modes = {
  direct: {
    steps: [0, 1, 2, 3, 4, 4, 4],
    icons: [Braces, FileCode2, Terminal, ClipboardCheck],
    execution: "공통 평가 환경에서만 실행",
    waiting: "모델이 코드를 한 번 생성한 뒤 평가기로 넘깁니다.",
  },
  agent: {
    steps: [0, 1, 2, 1, 2, 3, 4],
    icons: [Wrench, Terminal, FileCode2, ClipboardCheck],
    execution: "OpenHands 작업 공간에서 도구 실행",
    waiting: "에이전트가 도구를 고르고 작업 공간에서 결과를 관찰합니다.",
  },
  debug: {
    steps: [0, 1, 2, 1, 2, 3, 4],
    icons: [Braces, Terminal, FileCode2, ClipboardCheck],
    execution: "모델 밖의 실행기가 시험 실행",
    waiting: "하네스가 코드를 실행하고 모델에 결과를 전달합니다.",
  },
};

const frames = [
  "공통 요청 전달", "코드 생성 또는 도구 선택", "생성 파일 추출 또는 실행",
  "피드백이 갈리는 지점", "재실행 또는 산출물 채점", "최종 코드 저장 또는 제출", "공통 평가",
];
const graphHeight = 190;
const rowCenters = [27, 74, 121, 168];
const inputPath = "M 27 0 V 7";
const forward = rowCenters.slice(0, -1).map((y, index) => `M 27 ${y+18} V ${rowCenters[index+1]-20}`);
const feedbackPath = "M 256 74 H 277 Q 288 74 288 64 V 37 Q 288 27 277 27 H 258";

function startPacket(animation: SVGAnimateMotionElement | null) {
  animation?.beginElement();
}

function HarnessLane({harness, frame, playing}: {harness: Harness; frame: number; playing: boolean}) {
  const {name, pipeline} = harness;
  const {mode, steps, feedback} = pipeline;
  const config = modes[mode];
  const step = config.steps[frame];
  const previous = config.steps[Math.max(0, frame-1)];
  const returning = step < previous;
  const scored = step === 4;
  const motion = returning ? feedbackPath : step > previous ? (previous === 0 ? inputPath : forward[previous-1]) : undefined;
  const id = useId();
  const titleId = id + "-title";
  const nextMarker = id + "-next";
  const feedbackMarker = id + "-feedback";
  const note = returning ? feedback?.detail : frame === 0 ? config.waiting : steps[step].detail;

  return <article className="harness-lane" data-mode={mode} aria-labelledby={titleId}>
    <header className="harness-lane-head">
      <h4 id={titleId}>{name}</h4>
      <p><Terminal size={13} aria-hidden="true" />{config.execution}</p>
    </header>
    <div className="harness-lane-graph">
      <svg viewBox={`0 0 300 ${graphHeight}`} preserveAspectRatio="none" aria-hidden="true" className="harness-lane-wires">
        <defs>
          <marker id={nextMarker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">
            <path className="lane-arrowhead" d="M 1 1 L 6 4 L 1 7" />
          </marker>
          <marker id={feedbackMarker} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
            <path className="lane-arrowhead lane-return-head" d="M 1 1 L 6 4 L 1 7" />
          </marker>
        </defs>
        {[inputPath, ...forward].map((path, index) => <path key={path} className="lane-edge" d={path}
          data-active={step > previous && previous === index} markerEnd={`url(#${nextMarker})`} vectorEffect="non-scaling-stroke" />)}
        {feedback && <path className="lane-edge lane-return" data-active={returning} d={feedbackPath}
          markerEnd={`url(#${feedbackMarker})`} vectorEffect="non-scaling-stroke" />}
        {playing && motion && <circle key={frame} className="lane-packet" data-feedback={returning} r="4">
          <animateMotion ref={startPacket} begin="indefinite" path={motion} dur={returning ? ".8s" : ".32s"} fill="freeze" />
        </circle>}
      </svg>
      <ol className="harness-lane-steps">
        {steps.slice(1).map((item, index) => {
          const Icon = config.icons[index];
          return <li key={item.title} aria-current={step === index+1 ? "step" : undefined}
            data-reached={step > index+1} data-return={returning && step === index+1}
            style={{top: (rowCenters[index] / graphHeight) * 100 + "%"}}>
            <span className="lane-icon"><Icon size={15} strokeWidth={1.8} aria-hidden="true" /></span>
            <strong>{item.title}</strong><small>{item.actor}</small>
          </li>;
        })}
      </ol>
    </div>
    <div className="harness-lane-feedback" data-active={returning}>
      {feedback ? <Repeat2 size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />}
      <span>{feedback?.label ?? "모델에 돌아가는 피드백 없음"}</span>
    </div>
    <div className="harness-lane-note">
      <strong>{returning ? "피드백 반환" : scored ? "채점 단계 도달" : frame === 0 ? "요청 대기" : steps[step].actor}</strong>
      <p>{note}</p>
    </div>
  </article>;
}

export function HarnessComparisonFlow({harnesses}: {harnesses: readonly Harness[]}) {
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = frame === frames.length - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (last) setPlaying(false);
      else setFrame(frame+1);
    }, last ? 750 : frame === 3 ? 2400 : 1400);
    return () => window.clearTimeout(timer);
  }, [frame, last, playing]);

  const label = playing ? "일시정지" : last ? "다시 재생" : frame ? "이어서 재생" : "세 흐름 재생";
  const PlaybackIcon = playing ? Pause : last ? RotateCcw : Play;

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
    } else {
      if (last) setFrame(0);
      setPlaying(true);
    }
  }

  return <section className="harness-race panel" id="harness-flow" aria-labelledby="harness-race-title">
    <div className="harness-race-head">
      <div><h3 id="harness-race-title">같은 ClinTox 요청, 세 실행 흐름</h3>
        <p>실행 위치와 피드백 경로를 비교합니다. 재생 단계와 오류 메시지는 설명용 예시입니다.</p>
      </div>
      <button type="button" className="harness-race-play" onClick={togglePlayback}>
        <PlaybackIcon size={15} aria-hidden="true" />{label}
      </button>
    </div>
    <div className="harness-common-request">
      <FileInput size={18} aria-hidden="true" />
      <div><strong>공통 요청</strong><p>FDA 승인과 임상시험 독성의 확률을 예측하고, 테스트 SMILES와 함께 <code>pred_results/clintox_test_pred.csv</code>에 저장합니다.</p></div>
    </div>
    <div className="harness-race-progress">
      <label htmlFor="harness-frame">재생 시점</label>
      <input id="harness-frame" type="range" min={0} max={frames.length-1} value={frame}
        aria-valuetext={frames[frame]} onChange={event => {
          setPlaying(false);
          setFrame(Number(event.target.value));
        }} />
      <span role="status" data-feedback={frame === 3}>{frames[frame]}</span>
    </div>
    <div className="harness-race-lanes">
      {harnesses.map(harness => <HarnessLane key={harness.pipeline.mode} harness={harness} frame={frame} playing={playing} />)}
    </div>
  </section>;
}
