const paper = "https://arxiv.org/html/2410.05080v2";
const sab = "https://github.com/OSU-NLP-Group/ScienceAgentBench/blob/main";
const repo = "https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/blob/main";

export const harnessSources = {
  paper: { title: "ScienceAgentBench · §3 실험 설정", url: paper + "#S3" },
  prompts: { title: "ScienceAgentBench · 부록 H 프롬프트", url: paper + "#A8" },
  task: { title: "ScienceAgentBench · ClinTox 과제 카드", url: "https://huggingface.co/datasets/osunlp/ScienceAgentBench/viewer/default/verified?row=0" },
  direct: { title: "ScienceAgentBench · 과제 조립과 모델 호출", url: sab + "/run_infer.py#L10-L54" },
  extract: { title: "ScienceAgentBench · write_program()", url: sab + "/agent.py#L71-L85" },
  selfDebug: { title: "Chen et al. · Teaching Large Language Models to Self-Debug · ICLR 2024", url: "https://openreview.net/forum?id=KuPixIqPiq" },
  loop: { title: "ScienceAgentBench · step() 실행과 solve_task() 반복문", url: sab + "/agent.py#L137-L218" },
  codeAct: { title: "Wang et al. · Executable Code Actions Elicit Better LLM Agents · ICML 2024", url: "https://proceedings.mlr.press/v235/wang24h.html" },
  openHands: { title: "Wang et al. · OpenHands: An Open Platform for AI Software Developers as Generalist Agents · ICLR 2025", url: "https://arxiv.org/abs/2407.16741" },
  actions: { title: "ScienceAgentBench · 부록 E.1 실제 행동 기록", url: paper + "#A5.SS1" },
  recover: { title: "ScienceAgentBench · OpenHands 제출 코드 추출", url: sab + "/recover_pred_from_log.py#L34-L43" },
  evaluation: { title: "ScienceAgentBench · §2.3 및 표 1", url: paper + "#S2.SS3" },
  evaluator: { title: "ScienceAgentBench · 제출 코드 평가 실행기", url: sab + "/run_eval.py" },
  localSplit: { title: "프로젝트 · ClinTox 분할과 평가 설정", url: repo + "/benchmark/clintox_experiment_matrix.json" },
  localEval: { title: "프로젝트 · clintox_eval.py", url: repo + "/evaluation/clintox_eval.py" },
};

export type SourceKey = keyof typeof harnessSources;

type TraceStep = {
  label: string;
  summary: string;
  input: string;
  process: string;
  output: string;
  code: string;
  sources: readonly SourceKey[];
};

export type HarnessTrace = {
  id: "direct" | "debug" | "agent";
  name: string;
  takeaway: string;
  loop?: string;
  papers: readonly SourceKey[];
  steps: readonly [TraceStep, TraceStep, TraceStep, TraceStep];
};

const finalEvaluation: TraceStep = {
  label: "제출 후 채점",
  summary: "최종 Python을 별도 실행하고 ClinTox 예측값을 정답과 비교합니다.",
  input: "최종 Python 프로그램. 실행으로 생성한 SMILES·두 라벨의 양성 확률 CSV와 평가용 정답.",
  process: "공통 평가 실행기가 제출 프로그램을 실행하고 출력 유효성을 확인합니다. 과제별 채점기가 정답을 사용해 성능을 판정합니다.",
  output: "실행·산출물 유효성과 과제 점수. 이 결과는 생성·수정 프롬프트에 돌아가지 않습니다.",
  code: "제출 프로그램 → run_eval.py 또는 컨테이너 평가 실행기 → ClinTox 과제별 채점 스크립트. 논문 표 1의 성공 기준은 ROC-AUC ≥ 0.77입니다. 우리 저장소의 clintox_eval.py는 별도 구현으로, 확률 0.5에서 두 라벨의 양성 F1을 평균합니다.",
  sources: ["evaluation", "evaluator", "localEval"],
};

export const harnessTraces: readonly HarnessTrace[] = [
  {
    id: "direct", name: "Direct Prompting", takeaway: "한 번 생성하고 평가 환경에서 처음 실행",
    papers: ["paper", "prompts"],
    steps: [
      { label: "프롬프트 수신", summary: "과제·파일 경로·폴더 구조·미리보기를 읽습니다.",
        input: "ClinTox 과제와 CSV 경로, 폴더 구조, 일부 SMILES·라벨 행. 실험 조건에 따라 전문가 지식을 추가합니다.",
        process: "모델은 텍스트를 읽고 Python 프로그램을 설계합니다. 생성 중 CSV를 직접 열 수 있는 도구는 주어지지 않습니다.",
        output: "한 번의 모델 호출에 들어갈 프롬프트.",
        code: "format_task_dict() → get_sys_msg() → solve_task(). H.1은 독립 실행 가능한 Python 프로그램 전체를 요청합니다.",
        sources: ["task", "direct", "prompts"] },
      { label: "코드 1회 생성", summary: "전체 Python을 응답으로 받고 파일을 저장합니다.",
        input: "직전에 만든 ClinTox 프롬프트.",
        process: "프로그램은 실행될 때 학습 CSV를 읽고 SMILES를 특징으로 변환해 두 목표를 학습하도록 작성됩니다.",
        output: "모델 응답 속 Python 코드 블록.",
        code: "solve_task()가 respond()를 한 번 호출합니다. write_program()이 첫 Python 블록을 추출합니다.",
        sources: ["direct", "extract", "paper"] },
      { label: "그대로 제출", summary: "생성 코드에 실행 피드백을 주지 않습니다.",
        input: "추출한 Python 프로그램.",
        process: "추론 단계의 파일을 고정해 평가 환경에 넘깁니다. 파싱이나 의존성 오류가 나도 수정 요청으로 되돌아가지 않습니다.",
        output: "평가할 Python 파일 한 개.",
        code: "use_self_debug=False이면 solve_task()가 시험 실행 루프를 건너뜁니다.",
        sources: ["loop", "paper"] },
      finalEvaluation,
    ],
  },
  {
    id: "debug", name: "Self-Debug", takeaway: "하네스가 시험 실행하고 실패하면 전체 코드를 재요청",
    loop: "시험 실패 → 오류 전달 → 전체 코드 수정 · 최대 10회",
    papers: ["selfDebug", "paper", "prompts"],
    steps: [
      { label: "프롬프트 수신", summary: "공통 입력에 실행 오류를 받아 고치라는 지시가 추가됩니다.",
        input: "과제, ClinTox CSV 경로·폴더 구조·미리보기, 선택적 전문가 지식.",
        process: "첫 응답은 전체 Python입니다. 모델에 직접 실행 도구를 주는 대신 하네스가 생성 코드를 받아 실행합니다.",
        output: "시험 실행할 첫 Python 파일.",
        code: "get_sys_msg()가 Self-Debug 지시를 추가하고, solve_task()가 최초 respond()를 호출합니다.",
        sources: ["prompts", "loop", "extract"] },
      { label: "외부 시험 실행", summary: "프로세스 종료 코드와 출력 파일의 존재를 검사합니다.",
        input: "현재 Python 파일과 하네스 실행 환경에서 읽을 수 있는 ClinTox 파일.",
        process: "하네스가 의존성을 준비하고 sci-agent-eval에서 실행합니다. 종료 코드 0과 지정 파일 존재 여부만 통과 조건으로 봅니다.",
        output: "통과 신호 또는 설치·실행·시간 초과·파일 누락 오류. 정답과 비교한 점수는 여기서 계산하지 않습니다.",
        code: "solve_task() → step() → install() → subprocess.run(). 프로그램 실행 1회에 최대 900초입니다. 같은 Conda 환경 이름을 쓸 수 있어도 시험 실행과 최종 채점은 서로 다른 호출입니다.",
        sources: ["loop", "evaluator"] },
      { label: "수정 후 제출", summary: "최초 생성 1회와 수정 요청 최대 10회.",
        input: "원래 프롬프트, 직전 모델 응답, 이번 실행 오류.",
        process: "실패할 때만 전체 Python을 다시 요청합니다. 실행 통과 또는 직전 코드와 동일하면 조기 종료합니다.",
        output: "마지막 Python 파일. 최대 모델 요청은 11회입니다.",
        code: "solve_task()는 step()을 최대 10번 호출합니다. 10번째 시험 실패로 생성된 수정본은 이 루프 안에서 재실행되지 않고 최종 평가로 넘어갈 수 있습니다. 논문의 독립 실행 3회는 이 전체 과정의 반복입니다.",
        sources: ["loop", "extract", "paper"] },
      finalEvaluation,
    ],
  },
  {
    id: "agent", name: "OpenHands CodeAct", takeaway: "작업 공간을 열고 에이전트가 다음 도구 행동을 선택",
    loop: "도구 행동 → 관찰 기록 → 다음 행동 선택",
    papers: ["codeAct", "openHands", "paper"],
    steps: [
      { label: "프롬프트 + 작업 공간", summary: "과제와 경로를 받고, 도구로 파일을 직접 조사할 수 있습니다.",
        input: "공통 프롬프트, 작업 공간 경로, 최종 Python 저장·실행 지시. 런타임에서 접근할 수 있는 데이터 파일이 별도로 주어집니다.",
        process: "첫 모델 호출에는 과제와 데이터 미리보기가 들어갑니다. 전체 CSV는 에이전트가 파일 도구로 읽을 수 있으며 자동으로 프롬프트에 들어가는 것은 아닙니다.",
        output: "파일 읽기, 편집, 실행 등 첫 도구 행동.",
        code: "논문의 H.3은 프로그램과 예측 결과의 작업 공간 경로를 지정합니다. 논문 실험은 CodeActAgent v1.9를 사용했습니다.",
        sources: ["prompts", "paper"] },
      { label: "행동 → 관찰", summary: "셸·Python 등으로 조사하고 실행 결과를 다음 결정에 씁니다.",
        input: "과제와 누적된 행동·관찰. 예를 들어 CSV 헤더나 RDKit 파싱 오류.",
        process: "모델이 다음 행동을 고르고, 런타임이 실행해 관찰을 남깁니다. 에이전트는 전체 스크립트를 다시 쓰거나 일부 함수만 수정할 수 있습니다.",
        output: "작업 공간에 갱신된 파일과 도구 실행 기록.",
        code: "CodeAct의 단위는 도구 행동과 관찰입니다. 논문 부록 E.1에는 브라우저 사용과 파일 편집을 시도한 기록이 있습니다.",
        sources: ["actions", "codeAct"] },
      { label: "작업 공간에서 제출", summary: "지정 경로의 Python 파일을 평가에 넘깁니다.",
        input: "작업 공간에 작성하고 시험한 최종 Python 파일.",
        process: "모델이 작업을 마치거나 실행 한도에 닿으면 기록에서 제출 코드를 회수합니다. 도구 행동 1회와 전체 수정 요청 1회는 별도로 셉니다.",
        output: "공통 평가 환경에서 재실행할 Python 프로그램.",
        code: "recover_pred_from_log.py의 OpenHands 분기가 기록에서 제출 코드를 추출합니다. 논문 당시 CodeAct의 정확한 행동 상한은 확인되지 않았습니다.",
        sources: ["recover", "paper"] },
      finalEvaluation,
    ],
  },
];
