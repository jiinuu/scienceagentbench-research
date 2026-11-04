import { paper } from "./research-data";

type Citation = readonly [label: string, url: string];
export type LineageNode = {
  id: string;
  title: string;
  date: string;
  relation: string;
  contribution: string;
  limit: string;
  response: string;
  sources: readonly Citation[];
};
const cite = (label: string, anchor: string): Citation => [label, paper + "#" + anchor];
const table2 = cite("ScienceAgentBench · 표 2", "S2.T2");
const related = cite("ScienceAgentBench · 부록 B", "A2");
const intro = cite("ScienceAgentBench · 서론", "S1");
const setup = cite("ScienceAgentBench · §3", "S3");

export const root: LineageNode = {
  id: "fourth", title: "The Fourth Paradigm", date: "2009", relation: "서론이 인용한 문제 배경",
  contribution: "데이터를 수집하고 분석해 발견에 이르는 데이터 집약적 과학을 설명한 책입니다. ScienceAgentBench는 기존 데이터에서 새로운 발견을 도출하는 연구 흐름을 소개하며 이를 인용합니다.",
  limit: "연구 패러다임을 다루는 배경 문헌입니다. LLM 에이전트의 실행 능력이나 과제별 성공률을 평가하는 연구는 이후의 문제입니다.",
  response: "데이터 처리·모델링·분석·시각화처럼 실제 연구에서 수행되는 작업을 평가 단위로 삼았습니다.",
  sources: [["Hey 외 · Microsoft Research", "https://www.microsoft.com/en-us/research/publication/fourth-paradigm-data-intensive-scientific-discovery/"], intro],
};

export const destination: LineageNode = {
  id: "sab", title: "ScienceAgentBench", date: "2024.10 · ICLR 2025", relation: "세 연구 흐름이 만나는 지점",
  contribution: "논문과 연구 코드를 바탕으로 실제 과제를 구성하고, 에이전트가 제출한 독립 실행 Python 파일과 산출물을 채점합니다.",
  limit: "전 과정 자동화 주장을 판단하려면 그 안에 포함된 개별 작업을 실제로 수행할 수 있는지부터 확인해야 한다는 것이 저자들의 문제의식입니다.",
  response: "네 분야의 102개 과제를 전문가가 검증했습니다. 실행·성공·유사도·비용을 나누고, 생성한 프로그램을 단계별 루브릭으로도 평가했습니다.",
  sources: [intro, cite("과제 구성 · Figure 2", "S2.F2"), cite("평가 · §2.3", "S2.SS3")],
};

export const piBench: LineageNode = {
  id: "pi-bench", title: "π-Bench", date: "2026.05 · arXiv v3", relation: "장기 상호작용의 능동성 평가",
  contribution: "5개 사용자 역할의 100개 다중 턴 과제로 숨은 요구와 세션 간 의존성을 평가합니다. Proactivity는 숨은 요구 중 먼저 해결하거나 구체적 질문으로 끌어낸 비율, Completeness는 요구사항 충족도입니다.",
  limit: "기존 평가는 명시된 목표의 수행이나 기억 재사용에 집중해, 장기 대화에서 아직 말하지 않은 요구를 먼저 발견하고 해결하는 능력을 충분히 다루지 못했습니다.",
  response: "ScienceAgentBench(2024) 이후의 연구로, 확인한 v3에 직접 인용은 없습니다. 직접 계승으로 연결하지 않습니다. 여기서는 실행 성공과 요구 발견을 비교하는 관련 연구로 배치합니다.",
  sources: [
    ["Zhang 외 · π-Bench 원문", "https://arxiv.org/abs/2605.14678"],
    ["π-Bench · 평가 방식 §3.5", "https://arxiv.org/html/2605.14678v3#S3.SS5"],
  ],
};

export const branches: { id: string; name: string; nodes: readonly LineageNode[] }[] = [
  { id: "agents", name: "에이전트의 행동", nodes: [
    { id: "react", title: "ReAct", date: "2022 공개 · 2023 발표", relation: "서론의 배경 인용",
      contribution: "추론과 행동을 번갈아 생성하고, 도구나 환경에서 얻은 관찰을 다음 행동에 반영합니다.",
      limit: "ReAct가 평가한 질의응답과 상호작용 과제로는 과학 데이터에서 완결된 분석 프로그램을 만드는 능력까지 판단하기 어렵습니다.",
      response: "ScienceAgentBench는 추론·도구 사용의 발전을 배경으로 소개하고, 실제 과학 과제를 수행하는 Python 파일을 별도로 평가합니다.",
      sources: [["Yao 외 · ReAct", "https://arxiv.org/abs/2210.03629"], intro] },
    { id: "execution", title: "Self-Debug · CodeAct", date: "2023–24 공개", relation: "실행과 피드백을 다룬 관련 방법",
      contribution: "Self-Debugging은 실행 결과를 이용해 코드를 고칩니다. CodeAct는 도구 호출의 행동 표현으로 실행 가능한 코드를 제안합니다.",
      limit: "두 방법은 각각 코드 수정 방식과 행동 표현을 다룹니다. 실행 피드백이 과학 산출물의 정답 여부까지 보장하는지는 과제와 평가기에 달려 있습니다.",
      response: "ScienceAgentBench는 생성만 하는 Direct Prompting, 자체 재구현한 Self-Debug, 대화형 OpenHands CodeAct를 서로 다른 조건으로 비교합니다.",
      sources: [["Chen 외 · Self-Debugging", "https://arxiv.org/abs/2304.05128"], ["Wang 외 · CodeAct", "https://arxiv.org/abs/2402.01030"], setup] },
    { id: "openhands", title: "OpenHands CodeAct", date: "2024.07 공개", relation: "§3의 실제 실행 기준선",
      contribution: "에이전트가 Python, 셸, 브라우저를 통해 작업 환경을 탐색하고 코드를 실행하거나 수정할 수 있습니다.",
      limit: "행동 공간이 넓어도 도구를 효율적으로 쓴다는 보장은 없습니다. 논문은 Bash 편집 명령을 잘못 쓴 사례를 부록 E.1에서 보여줍니다.",
      response: "CodeActAgent v1.9을 사용했습니다. 표 3에서는 모델과 하네스의 조합별로 성공률과 비용을 비교해, 실행 자유도의 효과를 따로 관찰합니다.",
      sources: [["Wang 외 · OpenHands", "https://arxiv.org/abs/2407.16741"], setup, cite("행동 공간 · 부록 E.1", "A5.SS1")] },
  ] },
  { id: "benchmarks", name: "평가 과제의 출처", nodes: [
    { id: "taskbench", title: "TaskBench", date: "2023 공개 · 2024 발표", relation: "표 2의 합성 도구 호출 기준",
      contribution: "도구 간 관계를 그래프로 표현하고, 지시에서 필요한 도구와 인자를 선택하는 능력을 평가합니다.",
      limit: "ScienceAgentBench 표 2에서 과제는 합성이고 산출물은 JSON 형태 도구 호출입니다. 실제 과학 파일을 처리하는 독립 프로그램의 실행과는 평가 단위가 다릅니다.",
      response: "연구 논문에서 과제를 가져오고, 고정된 호출 목록 대신 완결된 Python 프로그램과 산출물을 요구했습니다.",
      sources: [["Shen 외 · TaskBench", "https://arxiv.org/abs/2311.18760"], table2, related] },
    { id: "repository", title: "저장소 기반 평가", date: "2023–24", relation: "표 2의 코드 과제 비교",
      contribution: "SWE-bench는 GitHub 이슈 수정, BioCoder-Py는 생물정보학 함수 구현, ML-Bench는 ML 저장소 작업, MLAgentBench는 ML 실험을 다룹니다.",
      limit: "저자들은 GitHub·Kaggle 기반 출처와 코드 수정·함수·일부 코드 생성 같은 평가 단위를, 논문에서 추출한 연구 작업과 구분했습니다.",
      response: "연구 출판물과 공개 연구 코드를 함께 확인해 과제를 구성하고, 기존 파일의 일부를 고치는 대신 독립적으로 실행할 전체 파일을 받았습니다.",
      sources: [["SWE-bench", "https://arxiv.org/abs/2310.06770"], ["BioCoder", "https://arxiv.org/abs/2308.16458"], ["ML-Bench", "https://arxiv.org/abs/2311.09835"], ["MLAgentBench", "https://arxiv.org/abs/2310.03302"], table2] },
    { id: "publications", title: "논문 기반 평가", date: "2024.07–08", relation: "표 2와 부록 B가 비교한 과학 벤치마크",
      contribution: "DiscoveryBench-Real은 데이터에서 발견한 가설로 결과를 평가합니다. SciCode는 과학 문제의 함수 구현과 테스트를, BLADE는 데이터 분석에서 가능한 선택과 분석 명세를 다룹니다.",
      limit: "ScienceAgentBench는 DiscoveryBench의 가설을 통한 간접 평가와 SciCode·BLADE의 평가 단위를, 전체 프로그램 및 산출물을 검사하는 자신의 단위와 구분했습니다.",
      response: "이질적인 실제 데이터를 입력으로 제공하고, 독립 Python 파일을 실행해 예측·분석·그림 등 결과가 과제별 기준을 충족하는지 확인했습니다.",
      sources: [["DiscoveryBench", "https://arxiv.org/abs/2407.01725"], ["SciCode", "https://arxiv.org/abs/2407.13168"], ["BLADE", "https://arxiv.org/abs/2408.09667v1"], table2, related] },
  ] },
  { id: "scope", name: "어디까지 검증할까", nodes: [
    { id: "matplot", title: "MatPlotAgent", date: "2024.02 공개", relation: "§2.3의 그림 채점 방법 출처",
      contribution: "과학 데이터 시각화에서 생성한 그림을 평가하는 방법을 연구했습니다.",
      limit: "그림의 적합성은 중요한 평가 항목이지만, 데이터 로딩이나 분류 모델의 예측 성공까지 설명하지는 않습니다.",
      response: "ScienceAgentBench는 그림 과제에서 MatPlotAgent의 채점 프롬프트를 사용하고, 다른 산출물에는 별도의 과제별 성공 기준을 적용했습니다.",
      sources: [["Yang 외 · MatPlotAgent", "https://arxiv.org/abs/2402.11453"], cite("그림 평가 · §2.3", "S2.SS3")] },
    { id: "scientist", title: "The AI Scientist", date: "2024.08 공개", relation: "서론이 직접 논의한 전 과정 자동화",
      contribution: "아이디어 생성, 실험, 논문 작성, 자동 검토까지 연결한 연구 시스템을 제시했습니다.",
      limit: "ScienceAgentBench 저자들은 최종 논문의 자동 평가만으로는 모델 개발, 데이터 분석, 시각화 중 어디서 실패했는지 파악하기 어렵다고 봤습니다.",
      response: "논문 전체를 결과물로 보는 대신 연구 과정의 필수 작업을 떼어내, 실행 가능한 프로그램과 산출물로 성공 여부를 검사했습니다.",
      sources: [["Lu 외 · The AI Scientist", "https://arxiv.org/abs/2408.06292"], intro, related] },
  ] },
];

export const abstractReading = [
  { title: "왜 연구를 시작했나", body: "추론·도구 사용·코드 생성이 발전하면서 과학 연구 전체를 자동화하자는 주장이 나왔습니다. 저자들은 자동화에 필요한 모델 개발·분석·시각화 같은 개별 작업에서 먼저 실력을 확인할 평가가 부족하다고 봤습니다.", source: intro },
  { title: "실제 연구를 어떻게 과제로 바꿨나", body: "44편의 논문에서 네 분야의 102개 과제를 만들고, 분야 전문가 9명이 현실성·지시·루브릭을 검토했습니다. 주석 작성과 교차 검증을 거쳤으며, 가능한 과제에서 테스트 항목을 일부 제거하고 모델 개발 과제를 재분할해 정답을 평가기에만 남기는 방식으로 암기와 편법을 줄이려 했습니다.", source: cite("과제 수집·오염 완화 · §2.2", "S2.SS2") },
  { title: "어떤 증거로 성공을 판단했나", body: "과제 지시, 데이터 정보, 선택적인 전문가 지식을 받고 독립 실행 Python 파일을 생성합니다. 유효 실행(VER), 과제별 산출물 성공(SR), 참조 코드 유사도(CBS), API 비용을 측정합니다. 단계별 루브릭은 어느 작업에서 실패했는지 보완합니다.", source: cite("평가 설계 · §2.3", "S2.SS3") },
  { title: "32.4%와 34.3%의 의미", body: "주 비교의 5개 모델 × 3개 방식 가운데 Claude-3.5-Sonnet + Self-Debug의 과제 성공률은 전문가 지식 없이 32.4%, 제공 시 34.3%였습니다. 과제별 독립 실행 3회 중 SR·VER·CBS·비용 순으로 최선의 실행을 골라 집계한 값입니다. o1은 별도 참조 조건이며 Self-Debug에서 42.2% / 41.2%였습니다.", source: cite("주 비교와 o1 참고값 · 표 3", "S4.T3") },
  { title: "결과가 뒷받침하는 범위", body: "현실적인 과학 데이터 작업에서 유효한 코드를 생성하는 능력이 제한적이었습니다. 평가 범위는 Python 프로그램이며, 실행을 약 10분 안에 마칠 수 있는 과제를 수집했습니다. 문헌 조사·아이디어 제안·실험 계획 같은 능력은 별도 평가가 필요하다고 부록 A에서 설명합니다.", source: cite("범위와 제약 · 부록 A", "A1") },
] satisfies {title: string; body: string; source: Citation}[];

export const disciplinePaths = [
  { name: "생물정보학", data: "세포 이미지", sourceName: "CellProfiler", sourceContext: "세포 이미지를 분석하고 표현형을 정량화하는 도구 연구", task: "BBBC002 이미지에서 초파리 세포 수를 세는 모델 개발", output: "테스트 이미지별 세포 수를 count 단일 열 CSV로 저장", source: ["Carpenter 외 · CellProfiler", "https://doi.org/10.1186/gb-2006-7-10-r100"], appendix: cite("부록 I.1 · 출처 목록", "A9.T1"), example: cite("부록 C.1 · 예시 과제", "A3.T1") },
  { name: "계산화학", data: "분자 구조", sourceName: "MoleculeNet", sourceContext: "분자 머신러닝의 공통 데이터와 평가 체계를 정리한 연구", task: "ClinTox의 SMILES로 FDA 승인과 임상시험 독성 확률 예측", output: "두 목표의 양성 확률을 CSV로 저장하고 논문 예시 기준으로 ROC-AUC ≥ 0.77 확인", source: ["Wu 외 · MoleculeNet", "https://doi.org/10.1039/C7SC02664A"], appendix: cite("부록 I.1 · 출처 목록", "A9.T1"), example: cite("표 1 · ClinTox 성공 기준", "S2.T1") },
  { name: "지리정보과학", data: "이동 좌표·공간 자료", sourceName: "엘크 행동 연구", sourceContext: "Ciuti 외의 엘크 행동 연구 등 공간 분석 관련 자료", task: "엘크 이동 궤적으로 활동 범위와 서식지 선호를 분석", output: "이동·서식지·공간 군집 결과를 지도와 시각화로 제시", source: ["Ciuti 외 · 부록 I.2 인용 항목", paper + "#A9.T2"], appendix: cite("Figure 1 · 이질적 데이터 예시", "S0.F1"), example: cite("부록 C.2 · 예시 과제", "A3.T2") },
  { name: "심리·인지신경과학", data: "생리 신호·시계열", sourceName: "NeuroKit2", sourceContext: "신경생리 신호 처리 도구를 정리한 연구", task: "ECG에서 R 피크를 검출하고 이상치를 보정", output: "처리된 ECG 신호의 개요를 그림으로 저장", source: ["Makowski 외 · NeuroKit2", "https://doi.org/10.3758/s13428-020-01516-y"], appendix: cite("부록 I.2 · 출처 목록", "A9.T2"), example: cite("부록 C.2 · 예시 과제", "A3.T2") },
] satisfies {name: string; data: string; sourceName: string; sourceContext: string; task: string; output: string; source: Citation; appendix: Citation; example: Citation}[];
