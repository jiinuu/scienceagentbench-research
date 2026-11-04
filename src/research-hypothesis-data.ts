export const hypothesis = "같은 모델과 실행 예산에서, 목표를 합의하고 오류의 위치를 근거로 재계획하면 최종 과제 성공률이 높아진다.";

export const hypothesisSources = {
  clarify: {title: "SciConvBench", url: "https://arxiv.org/html/2605.18630v1", detail: "누락·충돌을 질문으로 해소했는지와 최종 명세의 충실도를 평가합니다. 이후 도구 실행은 별도의 검증 대상입니다."},
  act: {title: "ReAct", url: "https://arxiv.org/abs/2210.03629", detail: "도구 행동과 관찰을 번갈아 사용해 다음 행동을 결정하는 기준선입니다."},
  detect: {title: "SciAgentGym §6.3", url: "https://arxiv.org/html/2602.12984v1#S6.SS3", detail: "과학 도구 오류에 대한 반응, 인자 수정, 전략 전환, 루프 탈출을 분리해 측정합니다."},
  locate: {title: "ParaRecover", url: "https://aclanthology.org/2026.emnlp-main.975/", detail: "병렬 도구 호출에서 오류 위치 진단과 의존관계를 반영한 재계획을 평가합니다."},
  replan: {title: "LLM-Modulo", url: "https://proceedings.mlr.press/v235/kambhampati24a.html", detail: "LLM이 제안한 계획을 외부 검증기로 검사하고 피드백으로 수정하는 구조를 제안합니다."},
  verify: {title: "SCI-AGENT-EXAM §3.4", url: "https://arxiv.org/html/2610.32441v1#S3.SS4", detail: "파일 상태를 재채점해 진행과 퇴행, 회복을 구분합니다. 여기서는 최종 성공률을 먼저 비교하고 궤적으로 차이를 설명합니다."},
  intervene: {title: "Beyond Prompts", url: "https://aclanthology.org/2026.findings-emnlp.1455/", detail: "범용 도구 환경에서 실패 유형에 따라 하네스 개입 지점을 나눴습니다. ClinTox에서의 효과는 새로 검증합니다."},
} as const;

export type ReplayFrame = {
  node: string;
  via: string;
  heading: string;
  action: string;
  signalLabel: string;
  signal: string;
  source?: keyof typeof hypothesisSources;
  plan: "대기" | "v1" | "v2";
  gate: "대기" | "미검증" | "차단" | "통과";
};

export const hypothesisFrames = [
  {node: "", via: "", heading: "무엇을 예측해야 할까요?", action: "예측 대상, 성공 조건, 제출물이 달라질 수 있는 빈칸부터 확인합니다.", signalLabel: "모호한 요청", signal: "“ClinTox로 독성을 분석해줘.”", source: "clarify", plan: "대기", gate: "대기"},
  {node: "clarify", via: "", heading: "예측 대상과 제출물을 합의", action: "“임상시험 독성만 볼까요, FDA 승인도 함께 예측할까요?” 예시 답변은 두 타깃의 양성 확률을 CSV로 받는 것입니다.", signalLabel: "확정된 목표", signal: "FDA_APPROVED · CT_TOX 양성 확률 / 테스트 SMILES 원순서 / 지정 CSV", source: "clarify", plan: "대기", gate: "대기"},
  {node: "plan", via: "to-plan", heading: "계획 v1과 단계별 통과 기준", action: "입력 확인 → 특징 생성·학습 → 예측 → 내보내기. 각 도구 호출에 필요한 입력과 확인할 출력을 적습니다.", signalLabel: "완료 조건", signal: "자체 실행 Python 프로그램과 pred_results/clintox_test_pred.csv", source: "replan", plan: "v1", gate: "대기"},
  {node: "run", via: "to-run", heading: "도구의 출력으로 다음 행동 결정", action: "pandas로 스키마를 확인하고, Python에서 특징 생성·학습·추론을 수행합니다. 내보내기 전 예측과 입력 행 ID를 보관합니다.", signalLabel: "확인 지점", signal: "test 입력 → 추론 결과 → CSV 내보내기", source: "act", plan: "v1", gate: "미검증"},
  {node: "detect", via: "to-detect", heading: "프로그램은 끝났지만 검증기가 차단", action: "CSV와 원본 테스트 SMILES의 순서를 비교합니다. 첫 불일치가 발견되어 제출을 멈추고 원인을 조사합니다.", signalLabel: "검증 신호", signal: "예시 · SMILES 순서 검사 실패", source: "detect", plan: "v1", gate: "차단"},
  {node: "locate", via: "to-locate", heading: "오류 위치를 내보내기로 좁힘", action: "원본과 추론 직후의 순서는 일치합니다. CSV 직전 로그에서 SMILES 기준 정렬을 발견해 최초 불일치 지점을 특정합니다.", signalLabel: "최초 불일치", signal: "추론 직후 일치 → 내보내기 직후 불일치", source: "locate", plan: "v1", gate: "차단"},
  {node: "replan", via: "to-replan", heading: "계획 v2에서 내보내기만 수정", action: "가설은 정렬이 행 순서를 바꿨다는 것입니다. 기존 예측을 보존하고 원본 행 ID 순서로 복원한 뒤 내보내기부터 다시 실행합니다.", signalLabel: "계획 변경", signal: "v1 → v2 · 영향 범위는 내보내기 · 목표와 채점 기준 고정", source: "replan", plan: "v2", gate: "차단"},
  {node: "run", via: "retry", heading: "수정한 계획대로 재실행", action: "도구 호출 전에 v2의 허용 단계인지 검사하고 내보내기만 실행합니다. 원본 행 ID가 중복되거나 빠지면 제출을 보류합니다.", signalLabel: "재실행 범위", signal: "기존 예측 재사용 → 행 ID 순서 복원 → CSV 저장", plan: "v2", gate: "미검증"},
  {node: "verify", via: "to-verify", heading: "구조 검사 통과, 공식 채점으로 전달", action: "행 수·순서·열·확률 범위를 다시 확인합니다. 별도 평가기가 제출 프로그램을 실행하고 예측 성능을 채점하는 단계로 넘어갑니다.", signalLabel: "예시 결과", signal: "CSV 구조 검사 통과 · 예측 성능은 미측정", source: "verify", plan: "v2", gate: "통과"},
] as const satisfies readonly ReplayFrame[];
