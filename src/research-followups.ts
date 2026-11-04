export type Followup = {
  id: string;
  name: string;
  date: string;
  venue: string;
  link: "cited" | "related";
  question: string;
  gap: string;
  response: string;
  boundary: string;
  sources: readonly [label: string, url: string][];
};

type Branch = {
  id: string;
  title: string;
  summary: string;
  studies: readonly [Followup, Followup];
};

export const followupBranches: readonly Branch[] = [
  {
    id: "scope", title: "주어진 과제의 범위", summary: "전제를 검증하고 열린 문제로",
    studies: [
      {
        id: "arena", name: "SciAgentArena", date: "2026.06", venue: "프리프린트",
        link: "cited", question: "문제의 전제부터 틀렸다면?",
        gap: "ScienceAgentBench는 전문가가 검증한 과제의 분석과 산출물을 평가합니다. 문제의 전제가 틀렸을 때 에이전트는 이를 알아챌 수 있을까요?",
        response: "중간 산출물을 단계별로 검사하는 과제와, 의도적으로 결함이 있는 과학적 주장 검증 과제를 추가합니다. 예를 들어 IC50 측정 단위가 섞여 있다면, 순위 대신 비교 불가 사유를 밝혀야 합니다.",
        boundary: "원 논문을 부록 B에서 비교합니다. 위 검증 사례는 계산 약물 발견 과제입니다.",
        sources: [
          ["§2.2 · 약물 발견과 주장 검증", "https://arxiv.org/html/2606.12736v1#S2.SS2"],
          ["부록 B · 기존 벤치마크 비교", "https://arxiv.org/html/2606.12736v1#A2"],
        ],
      },
      {
        id: "unknown", name: "Into the Unknown", date: "2026.10", venue: "프리프린트",
        link: "related", question: "참조 정답이 없는 연구는 어떻게 평가할까?",
        gap: "ScienceAgentBench는 출판된 연구에서 과제를 추출하고 참조 코드와 산출물로 평가합니다. 미해결 질문에는 대조할 정답이 없습니다.",
        response: "기존 논문과 전문가가 정한 미발표 연구 방향을 주고, 후속 논문과 코드를 작성하게 합니다. 무결성·완결성·충분성을 전문가 루브릭으로 검증합니다.",
        boundary: "전문가가 새로 구성한 계산 연구 문제 15개에 적용했습니다.",
        sources: [["§1 · 과제 설계와 무결성 검사", "https://arxiv.org/html/2610.19159v1#S1"]],
      },
    ],
  },
  {
    id: "process", title: "실행 중 변화", summary: "제출본에서 실행 기록으로",
    studies: [
      {
        id: "gym", name: "SciAgentGym", date: "2026.02", venue: "ICML 2026",
        link: "related", question: "도구 호출에 실패한 뒤 무엇을 바꾸는가?",
        gap: "ScienceAgentBench의 Self-Debug는 오류를 돌려주지만, 도구 인자를 고치거나 도구를 바꾸고 반복을 탈출하는 행동을 각각의 능력으로 채점하는 설계는 아닙니다.",
        response: "4개 자연과학 분야의 1,780개 도구로 상호작용 환경을 구성합니다. 6,617개 오류 사례에서 오류 반응, 인자 수정, 전략 전환, 루프 탈출을 따로 측정합니다.",
        boundary: "주제상 연결입니다. SciAgentGym의 평가셋 SciAgentBench는 이름이 비슷한 별도 벤치마크입니다.",
        sources: [
          ["ICML 논문", "https://proceedings.mlr.press/v306/shen26aa.html"],
          ["오류 분석과 지표 정의", "https://arxiv.org/html/2602.12984v1#S6.SS3"],
        ],
      },
      {
        id: "exam", name: "SCI-AGENT-EXAM", date: "2026.10", venue: "프리프린트",
        link: "cited", question: "같은 최종 점수라도 과정은 얼마나 안정적이었나?",
        gap: "ScienceAgentBench는 제출된 프로그램을 5단계 인간 루브릭으로도 분석했습니다. 실행 중 파일의 상태를 시점별로 복원해 재채점하는 설계는 아니었습니다.",
        response: "파일 읽기·쓰기 뒤의 상태를 복원해 실행 결과와 보고서를 재채점합니다. 조기 도달, 퇴행, 회복, 최종 기준 상실을 구분합니다.",
        boundary: "표 1과 §4.1에서 원 논문을 비교합니다. 궤적에서 회복은 관측하지만 어떤 복구 정책이 회복을 일으켰는지는 실험하지 않습니다.",
        sources: [
          ["표 1 · 평가 범위 비교", "https://arxiv.org/html/2610.32441v1#S1.T1"],
          ["§3.4 · Figure 5 실행 궤적", "https://arxiv.org/html/2610.32441v1#S3.SS4"],
        ],
      },
    ],
  },
  {
    id: "recovery", title: "복구 정책의 검증", summary: "오류 관찰에서 진단과 개입으로",
    studies: [
      {
        id: "para", name: "ParaRecover", date: "2026.10", venue: "EMNLP 2026",
        link: "related", question: "병렬 실행에서 최초 오류는 어디서 시작됐나?",
        gap: "과학 프로그램과 산출물 중심의 평가만으로는, 서로 의존하는 병렬 도구 호출에서 어느 분기가 처음 실패했는지 분리하기 어렵습니다.",
        response: "계획 의존성, 도구 선택, 인자 매칭의 14개 오류 유형을 구성합니다. 10,626개 사례에서 구조의 일관성, 오류 진단, 전략 수정 과정을 채점합니다.",
        boundary: "범용 병렬 도구 벤치마크입니다. 과학 분석의 타당성까지 확인하는 평가는 범위 밖입니다.",
        sources: [["ACL Anthology · 초록과 원문", "https://aclanthology.org/2026.emnlp-main.975/"]],
      },
      {
        id: "prompts", name: "Beyond Prompts", date: "2026.10", venue: "Findings of EMNLP 2026",
        link: "related", question: "오류가 반복될 때 하네스의 어디를 고칠까?",
        gap: "ScienceAgentBench는 세 실행 틀을 비교했습니다. 같은 모델에서 프롬프트와 도구 입출력 처리 중 어느 부분의 변경이 실패를 줄이는지는 별도의 실험입니다.",
        response: "PRISM은 실패를 묶어 프롬프트, 도구 경계 미들웨어, 또는 양쪽에 수정을 배정합니다. 세 범용 벤치마크의 홀드아웃에서 평균 10.1~14.9%p 향상을 보고했습니다.",
        boundary: "범용 도구 실험 결과입니다. 과학 에이전트의 성능 향상 폭으로 옮겨 해석할 근거는 별도로 필요합니다.",
        sources: [["ACL Anthology · PRISM과 실험", "https://aclanthology.org/2026.findings-emnlp.1455/"]],
      },
    ],
  },
];
