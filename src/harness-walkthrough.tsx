import { ArrowLeft, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import type { HarnessTrace } from "./harness-traces";

type ExampleStage = {
  from: string;
  to: string;
  payload: string;
  summary: ReactNode;
  artifactLabel: string;
  artifact: string;
  detail: ReactNode;
  feedback?: string;
  backward?: boolean;
  error?: boolean;
};

const csvHeader = "smiles,FDA_APPROVED,CT_TOX";
const columnError = "KeyError: 'SMILES'";
const correctedLookup = 'train["smiles"]';
const trainingRow = {
  artifactLabel: "clintox_train.csv · 실제 첫 학습 행",
  artifact: csvHeader + "\nCCC(/C=C/Cl)(C#C)O,1,0",
  detail: <>이 행의 라벨은 FDA 승인 1, 임상시험 독성 0입니다.</>,
};

const evaluation: ExampleStage = {
  from: "평가 실행기",
  to: "ClinTox 채점기",
  payload: "재실행에서 만든 예측 CSV",
  summary: <>평가 실행기가 최종 Python을 다시 실행합니다. 별도 채점기는 예측 CSV를 테스트 정답과 비교합니다.</>,
  artifactLabel: "채점기가 읽는 파일",
  artifact: "pred_results/clintox_test_pred.csv\n" + csvHeader,
  detail: <>예측 CSV의 두 라벨 열에는 양성 확률이 들어갑니다. 논문 성공 기준은 ROC-AUC ≥ 0.77이고, 우리 저장소는 임계값 0.5에서 두 라벨의 양성 F1을 평균합니다.</>,
};

const direct = [
  {
    ...trainingRow,
    from: "과제 카드",
    to: "모델",
    payload: "과제와 CSV 미리보기",
    summary: <>모델은 과제 지시, CSV 경로와 학습 행 미리보기를 받습니다.</>,
  },
  {
    from: "모델",
    to: "제출 수집기",
    payload: "Python 코드 한 번 생성",
    summary: <>모델이 Python 전체를 한 번 작성합니다. 이 예시의 첫 코드에는 열 이름 오타가 남아 있습니다.</>,
    artifactLabel: "생성한 코드의 한 줄",
    artifact: 'train["SMILES"]',
    detail: <>이 단계에서는 생성한 코드를 실행하지 않습니다.</>,
  },
  {
    from: "제출 수집기",
    to: "평가 실행기",
    payload: "생성한 Python 그대로 전달",
    summary: <>수집기가 응답에서 Python을 추출해 평가 실행기로 넘깁니다.</>,
    artifactLabel: "평가에 넘기는 프로그램",
    artifact: "pred_clintox_nn.py",
    detail: <>제출 전에 시험 실행이나 수정 요청이 없습니다.</>,
  },
  {
    from: "제출 Python",
    to: "평가 실행기",
    payload: "제출 후 첫 실행",
    summary: <>평가 실행기에서 이 코드가 처음 실행됩니다. 실제 CSV에는 소문자 <code>smiles</code> 열이 있어 여기서 실패합니다.</>,
    artifactLabel: "첫 실행의 오류 예시",
    artifact: columnError,
    detail: <>예측 CSV를 만들지 못해 정답 비교로 이어지지 않습니다. 이 오류로 모델에 수정을 다시 요청하지 않습니다.</>,
    error: true,
  },
] satisfies readonly ExampleStage[];

const debug = [
  {
    ...trainingRow,
    from: "과제 카드",
    to: "모델",
    payload: "과제와 CSV 미리보기",
    summary: <>모델은 과제 지시, CSV 경로, 학습 행 미리보기를 받고 첫 Python 프로그램을 작성합니다.</>,
  },
  {
    from: "모델",
    to: "시험 실행기",
    payload: "실행 오류 반환",
    summary: <>첫 코드가 <code>train["SMILES"]</code>를 읽으려다 실패합니다. CSV의 실제 열 이름은 소문자 <code>smiles</code>입니다.</>,
    artifactLabel: "실행 오류 메시지 예시",
    artifact: columnError,
    detail: <>하네스는 이 오류를 원래 프롬프트와 직전 응답에 붙여 전체 코드 수정을 요청합니다. 수정 요청은 최대 10회입니다.</>,
    backward: true,
    error: true,
  },
  {
    from: "하네스",
    to: "평가 실행기",
    payload: "수정된 전체 Python",
    summary: <>모델이 열 이름을 <code>smiles</code>로 고친 전체 Python을 반환합니다.</>,
    artifactLabel: "수정한 줄",
    artifact: correctedLookup,
    detail: <>이 예시에서는 재실행이 종료 코드 0과 지정 CSV의 존재를 확인한 뒤, 하네스가 최종 Python을 넘깁니다.</>,
  },
  evaluation,
] satisfies readonly ExampleStage[];

const agent = [
  {
    ...trainingRow,
    from: "과제 카드",
    to: "CodeAct",
    payload: "과제와 CSV 미리보기",
    summary: <>CodeAct는 같은 미리보기와 작업 공간 경로를 받습니다. 필요하면 도구로 CSV 파일을 직접 열어볼 수 있습니다.</>,
  },
  {
    from: "CodeAct",
    to: "작업 공간 도구",
    payload: "줄 수정·재실행 요청",
    feedback: "오류·CSV 헤더 관찰",
    summary: <>CodeAct가 실행 도구의 오류를 보고 CSV 헤더를 확인합니다. 그다음 도구 행동으로 문제 줄을 고치고 다시 실행합니다.</>,
    artifactLabel: "도구가 돌려준 관찰 예시",
    artifact: columnError + "\nCSV 헤더: " + csvHeader,
    detail: <>Self-Debug에서는 하네스가 오류를 돌려주고 전체 코드를 요청합니다. CodeAct에서는 에이전트가 다음 도구 행동을 고릅니다.</>,
    error: true,
  },
  {
    from: "작업 공간",
    to: "평가 실행기",
    payload: "수정한 최종 Python",
    summary: <>에이전트가 고친 코드를 지정된 작업 공간 경로에 저장합니다.</>,
    artifactLabel: "작업 공간에서 수정한 줄",
    artifact: correctedLookup,
    detail: <>공통 평가에는 최종 Python을 넘깁니다.</>,
  },
  evaluation,
] satisfies readonly ExampleStage[];

const examples: Record<HarnessTrace["id"], readonly ExampleStage[]> = {direct, debug, agent};

function TransferLine({label, backward = false, delayed = false}: {label: string; backward?: boolean; delayed?: boolean}) {
  return <div className="walkthrough-route" data-return={backward} data-delayed={delayed}>
    <span>{label}</span>
    <div className="walkthrough-rail">
      {backward ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}
      <span className="walkthrough-signal" />
    </div>
  </div>;
}

export function HarnessWalkthrough({harness, step}: {harness: HarnessTrace["id"]; step: number}) {
  const {from, to, payload, summary, artifactLabel, artifact, detail, feedback, backward, error} = examples[harness][step];
  const forward = from + " → " + to;
  const reverse = to + " → " + from;
  const transferLabel = feedback
    ? reverse + " · " + feedback + ". " + forward + " · " + payload
    : (backward ? reverse : forward) + " · " + payload;

  return <article className="trace-step walkthrough-example">
    <p className="walkthrough-note">실제 ClinTox 학습 행으로 보는 가상 실행</p>
    <div className="walkthrough-transfer" role="img" aria-label={transferLabel}>
      <span className="walkthrough-endpoint">{from}</span>
      <div className="walkthrough-lines">
        {feedback && <TransferLine label={feedback} backward />}
        <TransferLine label={payload} backward={backward} delayed={Boolean(feedback)} />
      </div>
      <span className="walkthrough-endpoint">{to}</span>
    </div>
    <p className="trace-summary">{summary}</p>
    <div className="walkthrough-artifact" data-error={Boolean(error)}>
      <p>{artifactLabel}</p>
      <pre><code>{artifact}</code></pre>
    </div>
    <p className="walkthrough-detail">{detail}</p>
  </article>;
}
