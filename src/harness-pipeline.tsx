import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { harnessSources, harnessTraces, type HarnessTrace, type SourceKey } from "./harness-traces";
import { HarnessWalkthrough } from "./harness-walkthrough";
import "./harness-pipeline.css";

const comparisonHref = "#harness/original";
const phases = ["input", "process", "submission", "evaluation"];
const sourceNumbers = Object.keys(harnessSources);
const walkthroughNav = {
  direct: {
    phases: ["입력", "코드 생성", "제출", "첫 실행·채점"],
    next: ["코드 생성 보기", "제출 보기", "첫 실행 보기"],
  },
  debug: {
    phases: ["입력", "시험 실행", "수정·제출", "채점"],
    next: ["시험 실행 보기", "수정과 제출 보기", "별도 채점 보기"],
  },
  agent: {
    phases: ["입력", "도구와 수정", "제출", "채점"],
    next: ["도구와 수정 보기", "제출 보기", "별도 채점 보기"],
  },
};

function Citations({sources}: {sources: readonly SourceKey[]}) {
  return <ul className="trace-citations">
    {sources.map(key => {
      const {title, url} = harnessSources[key];
      return <li key={key}>
        <span>[{sourceNumbers.indexOf(key) + 1}]</span>
        <a href={url} target="_blank" rel="noreferrer">{title}<ArrowUpRight size={13} aria-hidden="true" /></a>
      </li>;
    })}
  </ul>;
}

function BackLink({href, children}: {href: string; children: string}) {
  return <a className="trace-link" href={href}><ArrowLeft size={16} aria-hidden="true" />{children}</a>;
}

function Overview() {
  return <section className="trace-page trace-overview" aria-labelledby="trace-title">
    <h1 id="trace-title" data-chapter-heading tabIndex={-1}>ClinTox 하네스 비교</h1>
    <ul className="trace-overview-list">
      {harnessTraces.map(harness => <li key={harness.id}>
        <a className="trace-overview-row" href={comparisonHref + "/" + harness.id}>
          <h2>{harness.name}</h2>
          <span>흐름 보기<ArrowRight size={17} aria-hidden="true" /></span>
          <p className="trace-overview-flow">{harness.overview.map((label, index) => <span key={label}>
            {index > 0 && <span className="trace-overview-arrow">→</span>}{label}
          </span>)}</p>
        </a>
      </li>)}
    </ul>
    <a className="trace-link" href="#harness/live">Luna로 실제 실행 비교<ArrowRight size={15} aria-hidden="true" /></a>
    <a className="trace-link" href={comparisonHref + "/inputs"}>공통 입력과 실험 조건<ArrowRight size={15} aria-hidden="true" /></a>
  </section>;
}

function ClinToxInputs() {
  return <section className="trace-page" aria-labelledby="trace-title">
    <BackLink href={comparisonHref}>하네스 비교</BackLink>
    <header>
      <h1 id="trace-title" data-chapter-heading tabIndex={-1}>공통 입력과 실험 조건</h1>
      <p>SMILES를 바탕으로 FDA 승인과 임상시험 독성의 양성 확률을 예측합니다.</p>
    </header>
    <dl className="trace-fields">
      <div><dt>모델 프롬프트</dt><dd>원 논문은 <code>clintox_train.csv</code>와 <code>clintox_test.csv</code> 경로, 과제 지시, 학습 행 미리보기(<code>smiles,FDA_APPROVED,CT_TOX</code>)를 줍니다. 지식 포함 조건에는 ECFP와 DeepChem 다중 과제 분류기 안내가 추가됩니다.</dd></div>
      <div><dt>실행 환경</dt><dd>우리 실험의 학습·검증 CSV에는 SMILES와 두 라벨이 있습니다. 테스트 입력은 SMILES만 제공합니다. Direct와 Self-Debug는 생성된 프로그램이 CSV를 읽고, OpenHands는 에이전트도 도구로 파일을 조사할 수 있습니다.</dd></div>
      <div><dt>제출과 채점</dt><dd>최종 Python과 <code>pred_results/clintox_test_pred.csv</code>를 제출합니다. 우리 실험 설계에서는 채점 단계에 테스트 정답을 제공합니다.</dd></div>
    </dl>
    <Citations sources={["task", "prompts", "localSplit"]} />
    <a className="trace-link" href={comparisonHref + "/settings"}>논문 설정과 재현 조건 비교<ArrowRight size={15} aria-hidden="true" /></a>
  </section>;
}

function HarnessDetail({harness, phase, showCode}: {harness: HarnessTrace; phase: string; showCode: boolean}) {
  const base = comparisonHref + "/" + harness.id;
  if (phase === "sources") {
    return <section className="trace-page" aria-labelledby="trace-title">
      <BackLink href={base}>{harness.name + " 흐름"}</BackLink>
      <h1 id="trace-title" data-chapter-heading tabIndex={-1}>{harness.name} 참고 논문</h1>
      <Citations sources={harness.papers} />
    </section>;
  }

  const stepIndex = Math.max(0, phases.indexOf(phase));
  const stage = harness.steps[stepIndex];
  const stepHref = base + "/" + phases[stepIndex];

  if (showCode) {
    return <section className="trace-page" aria-labelledby="trace-title">
      <BackLink href={stepHref}>{stage.label}</BackLink>
      <header>
        <p className="trace-context">{harness.name} · {stage.label}</p>
        <h1 id="trace-title" data-chapter-heading tabIndex={-1}>코드와 근거</h1>
      </header>
      <p className="trace-code">{stage.code}</p>
      <Citations sources={stage.sources} />
      <details>
        <summary>입력·처리·산출물 상세</summary>
        <p className="trace-code">{stage.summary}</p>
        <dl className="trace-fields">
          <div><dt>입력</dt><dd>{stage.input}</dd></div>
          <div><dt>처리</dt><dd>{stage.process}</dd></div>
          <div><dt>산출물</dt><dd>{stage.output}</dd></div>
        </dl>
      </details>
    </section>;
  }

  const navigation = walkthroughNav[harness.id];
  const nextPhase = phases[stepIndex + 1];
  return <section className="trace-page" aria-labelledby="trace-title">
    <BackLink href={comparisonHref}>하네스 비교</BackLink>
    <header>
      <p className="trace-context">{harness.name} · {stepIndex + 1}/4</p>
      <h1 id="trace-title" data-chapter-heading tabIndex={-1}>{stage.label}</h1>
    </header>
    <nav aria-label="하네스 실행 단계">
      <ol className="trace-steps">
        {phases.map((id, index) => <li key={id}>
          <a href={base + "/" + id} aria-current={index === stepIndex ? "step" : undefined}>
            {navigation.phases[index]}
          </a>
        </li>)}
      </ol>
    </nav>
    <HarnessWalkthrough key={stepHref} harness={harness.id} step={stepIndex} />
    <div className="trace-actions">
      {nextPhase && <a className="trace-next" href={base + "/" + nextPhase}>
        {navigation.next[stepIndex]}<ArrowRight size={16} aria-hidden="true" />
      </a>}
      <a className="trace-link" href={stepHref + "/code"}>코드와 근거<ArrowRight size={15} aria-hidden="true" /></a>
      <a className="trace-link" href={base + "/sources"}>참고 논문<ArrowRight size={15} aria-hidden="true" /></a>
    </div>
  </section>;
}

export function HarnessComparisonFlow({detail}: {detail: string}) {
  if (detail === "inputs") return <ClinToxInputs />;
  const [id, phase, layer] = detail.split("/");
  const harness = harnessTraces.find(item => item.id === id);
  return harness ? <HarnessDetail harness={harness} phase={phase ?? ""} showCode={layer === "code"} /> : <Overview />;
}
