import { useState } from "react";
import { ArrowRight, ArrowUpRight, Database, FileCode2, FlaskConical, Repeat2, ShieldCheck } from "lucide-react";
import { harnessSources, harnessTraces, type SourceKey } from "./harness-traces";
import "./harness-pipeline.css";

const icons = [Database, FlaskConical, FileCode2, ShieldCheck];
const phaseLabels = ["첫 입력", "처리", "제출", "최종 평가"];
const sourceNumbers = Object.keys(harnessSources);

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

function ClinToxInputs() {
  return <div className="trace-input">
    <div className="trace-input-heading">
      <Database size={19} aria-hidden="true" />
      <div><strong>같은 ClinTox 과제</strong><p>SMILES를 바탕으로 FDA 승인과 임상시험 독성의 양성 확률을 예측합니다.</p></div>
    </div>
    <details>
      <summary>프롬프트와 CSV는 어떻게 전달되나요?</summary>
      <dl className="trace-fields">
        <div><dt>원 논문의 모델 프롬프트</dt><dd><code>clintox_train.csv</code>와 <code>clintox_test.csv</code> 경로, 과제 지시, 학습 행 미리보기(<code>smiles,FDA_APPROVED,CT_TOX</code>)를 줍니다. 지식 포함 조건에서는 ECFP와 DeepChem 다중 과제 분류기 안내가 추가됩니다.</dd></div>
        <div><dt>우리 실험의 실행 환경</dt><dd>학습·검증 CSV에는 SMILES와 두 라벨이 있습니다. 테스트 입력은 SMILES만 제공합니다. Direct와 Self-Debug는 생성된 프로그램이 CSV를 읽고, OpenHands는 모델도 도구를 통해 파일을 조사할 수 있습니다.</dd></div>
        <div><dt>제출과 채점</dt><dd>최종 Python과 <code>pred_results/clintox_test_pred.csv</code>가 대상입니다. 우리 실험 설계에서 테스트 정답은 채점 단계에만 제공됩니다.</dd></div>
      </dl>
      <Citations sources={["task", "prompts", "localSplit"]} />
    </details>
  </div>;
}

export function HarnessComparisonFlow() {
  const [selection, setSelection] = useState({lane: 1, step: 1});
  const harness = harnessTraces[selection.lane];
  const stage = harness.steps[selection.step];
  const isFinal = selection.step === 3;
  const isDebugRun = harness.id === "debug" && selection.step === 1;

  return <section className="harness-trace panel" id="harness-flow" aria-labelledby="harness-trace-title">
    <header className="trace-heading">
      <h3 id="harness-trace-title">ClinTox 하네스 비교</h3>
      <p>세 경로에서 단계 하나를 선택해 입력, 처리, 산출물을 확인하세요.</p>
    </header>
    <ClinToxInputs />
    <div className="trace-picker" role="group" aria-label="하네스 선택">
      {harnessTraces.map((lane, laneIndex) => <button key={lane.id} type="button"
        aria-pressed={laneIndex === selection.lane} aria-controls="trace-lanes"
        onClick={() => setSelection(current => ({...current, lane: laneIndex}))}>
        {["Direct", "Self-Debug", "CodeAct"][laneIndex]}
      </button>)}
    </div>
    <div className="trace-lanes" id="trace-lanes" aria-label="하네스별 실행 단계">
      {harnessTraces.map((lane, laneIndex) => <article className="trace-lane" data-harness={lane.id}
        data-selected={laneIndex === selection.lane} key={lane.id}>
        <header><h4>{lane.name}</h4><p>{lane.takeaway}</p></header>
        <ol>
          {lane.steps.map((item, stepIndex) => {
            const Icon = icons[stepIndex];
            const selected = laneIndex === selection.lane && stepIndex === selection.step;
            return <li key={item.label}>
              {stepIndex > 0 && <svg className="trace-connector" data-lit={selected} width="19" height="12"
                viewBox="0 0 19 12" fill="none" aria-hidden="true">
                <path d="M1 6h15m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                {selected && <circle className="trace-signal" cx="2" cy="6" r="2.5" fill="currentColor" />}
              </svg>}
              <button type="button" aria-pressed={selected} aria-controls="trace-inspector"
                aria-label={lane.name + " · " + item.label}
                onClick={() => setSelection({lane: laneIndex, step: stepIndex})}>
                <Icon size={16} aria-hidden="true" /><span><small>{stepIndex + 1}. {phaseLabels[stepIndex]}</small>{item.label}</span>
              </button>
            </li>;
          })}
        </ol>
        {lane.loop && <p className="trace-feedback">
          <Repeat2 size={15} aria-hidden="true" />{lane.loop}
        </p>}
      </article>)}
    </div>
    <div className="trace-inspector" id="trace-inspector" data-harness={harness.id}>
      <header className="trace-inspector-head" aria-live="polite">
        <p className="kicker">{harness.name} · {selection.step + 1}/4 · {phaseLabels[selection.step]}</p>
        <h4>{stage.label}</h4>
        <p>{stage.summary}</p>
      </header>
      <div key={harness.id + selection.step} className="trace-inspector-body">
        {isDebugRun && <div className="trace-boundary" aria-label="시험 실행과 최종 채점의 경계">
          <div><FlaskConical size={16} aria-hidden="true" /><span><strong>시험 실행</strong>실패하면 오류를 수정 루프로 반환</span></div>
          <span className="trace-handoff"><ArrowRight size={15} aria-hidden="true" /> 제출</span>
          <button type="button" onClick={() => setSelection({lane: 1, step: 3})}>
            <ShieldCheck size={16} aria-hidden="true" /><span><strong>별도 채점</strong>정답과 비교하는 단계 보기</span><ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>}
        <dl className="trace-fields">
          <div><dt>입력</dt><dd>{stage.input}</dd></div>
          <div><dt>처리</dt><dd>{stage.process}</dd></div>
          <div><dt>산출물</dt><dd>{stage.output}</dd></div>
        </dl>
        {isFinal && <div className="trace-score" aria-label="평가 기준 비교">
          <div><span>원 논문 · 성공 기준</span><strong>ROC-AUC ≥ 0.77</strong></div>
          <div><span>우리 저장소 · 주요 점수</span><strong>두 라벨 F1 평균 @ 0.5</strong></div>
        </div>}
        <details>
          <summary>코드 단위와 종료 조건</summary>
          <p className="trace-code">{stage.code}</p>
          <Citations sources={stage.sources} />
        </details>
      </div>
    </div>
    <details className="trace-paper-list">
      <summary>하네스별 참고 논문과 프롬프트</summary>
      {harnessTraces.map(lane => <section key={lane.id} aria-label={lane.name}>
        <h4>{lane.name}</h4>
        <Citations sources={lane.papers} />
      </section>)}
    </details>
  </section>;
}
