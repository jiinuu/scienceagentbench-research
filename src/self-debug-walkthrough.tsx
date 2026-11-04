import { ArrowLeft, ArrowRight } from "lucide-react";

const example = [
  {
    from: "과제 카드",
    to: "모델",
    payload: "과제와 CSV 미리보기",
    summary: <>모델은 과제 지시, CSV 경로, 학습 행 미리보기를 받고 첫 Python 프로그램을 작성합니다.</>,
    artifactLabel: "clintox_train.csv · 실제 첫 학습 행",
    artifact: "smiles,FDA_APPROVED,CT_TOX\nCCC(/C=C/Cl)(C#C)O,1,0",
    detail: <>이 행의 라벨은 FDA 승인 1, 임상시험 독성 0입니다.</>,
  },
  {
    from: "시험 실행기",
    to: "모델",
    payload: "실행 오류 반환",
    summary: <>첫 코드가 <code>train["SMILES"]</code>를 읽으려다 실패합니다. CSV의 실제 열 이름은 소문자 <code>smiles</code>입니다.</>,
    artifactLabel: "실행 오류 메시지 예시",
    artifact: "KeyError: 'SMILES'",
    detail: <>하네스는 이 오류를 원래 프롬프트와 직전 응답에 붙여 전체 코드 수정을 요청합니다.</>,
  },
  {
    from: "하네스",
    to: "평가 실행기",
    payload: "수정된 전체 Python",
    summary: <>모델이 열 이름을 <code>smiles</code>로 고친 전체 Python을 반환합니다.</>,
    artifactLabel: "수정한 줄",
    artifact: 'train["smiles"]',
    detail: <>이 예시에서는 재실행이 종료 코드 0과 지정 CSV의 존재를 확인한 뒤, 하네스가 최종 Python을 넘깁니다.</>,
  },
  {
    from: "평가 실행기",
    to: "ClinTox 채점기",
    payload: "재실행에서 만든 예측 CSV",
    summary: <>평가 실행기가 최종 Python을 다시 실행합니다. 별도 채점기는 예측 CSV를 테스트 정답과 비교합니다.</>,
    artifactLabel: "채점기가 읽는 파일",
    artifact: "pred_results/clintox_test_pred.csv\nsmiles,FDA_APPROVED,CT_TOX",
    detail: <>예측 CSV의 두 라벨 열에는 양성 확률이 들어갑니다. 논문 성공 기준은 ROC-AUC ≥ 0.77이고, 우리 저장소는 임계값 0.5에서 두 라벨의 양성 F1을 평균합니다.</>,
  },
] as const;

export function SelfDebugWalkthrough({step}: {step: number}) {
  const {from, to, payload, summary, artifactLabel, artifact, detail} = example[step];
  const returnsError = step === 1;

  return <article className="trace-step debug-example">
    <p className="debug-example-note">실제 ClinTox 학습 행으로 보는 가상 실행</p>
    <div className="debug-transfer" data-return={returnsError} role="img"
      aria-label={from + " → " + to + " · " + payload}>
      <span className="debug-endpoint">{returnsError ? to : from}</span>
      <div className="debug-route">
        <span>{payload}</span>
        <div className="debug-rail" aria-hidden="true">
          {returnsError ? <ArrowLeft size={15} /> : <ArrowRight size={15} />}
          <span className="debug-signal" />
        </div>
      </div>
      <span className="debug-endpoint">{returnsError ? from : to}</span>
    </div>
    <p className="trace-summary">{summary}</p>
    <div className="debug-artifact" data-error={returnsError}>
      <p>{artifactLabel}</p>
      <pre><code>{artifact}</code></pre>
    </div>
    <p className="debug-detail">{detail}</p>
  </article>;
}
