const papers = {
  vcc: {
    overview: "요약·화면·원본을 같은 줄 번호로 잇습니다.",
    connection: "11.19 사례의 실패 이벤트를 원본 JSONL 17행에 연결했습니다.",
    title: "VCC · 요약에서 원본 찾기",
    method: "같은 JSONL에서 전체 원본, 사용자 화면, 필요한 부분만 고른 뷰를 만듭니다. 뷰를 나누기 전에 줄 번호를 부여해 어떤 화면에서든 원래 근거의 위치를 찾습니다.",
    scope: "우리 적용",
    adaptation: "기존 11.19 사례의 Python 실패를 event-017과 원본 JSONL 17행으로 연결했습니다. 11.22 실기록은 대시보드의 별도 run_id와 원본 이벤트로 찾습니다.",
    evidence: "AppWorld에서는 회고 에이전트에 넣는 형식을 바꿔 과제 목표 통과율이 1.1~4.2%p 높아졌습니다. 우리 검증은 원본 위치가 보존되는지 확인했습니다.",
    source: "https://arxiv.org/html/2603.29678v3",
    next: ["원본 줄 복원 결과 보기 →", "#checks/replay"],
  },
  agentrx: {
    overview: "단계마다 규칙 위반과 근거를 남깁니다.",
    connection: "같은 호출 번호가 다른 시도에 섞이는지 검사합니다.",
    title: "AgentRx · 규칙 위반 지점 찾기",
    method: "정책·도구 스키마·앞선 관측에서 적용 조건과 검사 규칙을 만들고, 단계별 위반과 근거를 남깁니다. 판정 모델이 그 기록으로 핵심 실패 단계와 유형을 고릅니다.",
    scope: "구조 검사 적용",
    adaptation: "같은 호출 번호도 다른 시도에 속하면 연결하지 않습니다. 같은 이벤트 ID에 다른 내용이 들어오면 충돌한 원본 줄을 표시합니다.",
    evidence: "논문에는 11개 설정의 실패 기록 170개에 대한 사람 주석이 있습니다. 우리 검증기는 ID와 로그 구조에 대한 규칙을 검사합니다.",
    source: "https://aclanthology.org/2026.findings-emnlp.598/",
    next: ["요청·응답 ID 검증 보기 →", "#checks/ids"],
  },
  sscbench: {
    overview: "증거가 노출된 시점과 사용된 시점을 구분합니다.",
    connection: "11.19 Python 오류와 11.22 제어 진단의 전달을 따로 확인합니다.",
    title: "SSCBench · 증거가 보인 시점",
    method: "증거에 접근할 수 있었는지, 언제 실제로 노출됐는지, 잘못된 정보를 처음 사용한 행동이 언제였는지를 구분합니다.",
    scope: "우리 적용",
    adaptation: "11.19 Python 실패의 전달 사례를 보존했습니다. 11.22에는 빈 코드 제어 진단을 후속 요청 7회에서 확인했습니다. 입력 첨부, 후속 응답, 실제 진단 활용은 구분합니다.",
    evidence: "논문의 WriteEffect에서 오류를 채택하고 이후 반증을 받은 44건 중 첫 사용 전 도착은 17건, 이후 도착은 27건이었습니다.",
    source: "https://arxiv.org/html/2610.11514v1",
    next: ["피드백 전달 사례 보기 →", "#checks/feedback"],
  },
  traceprobe: {
    overview: "행동과 결과를 정렬해 두 실행의 차이를 찾습니다.",
    connection: "같은 조건의 실행에서 반복 구간과 분기점을 비교합니다.",
    title: "TraceProbe · 두 경로 비교",
    method: "행동을 아홉 유형과 관측된 효과로 정규화합니다. Insight로 한 실행의 반복을 찾고, Converge로 두 실행의 행동을 정렬해 달라진 구간을 표시합니다.",
    scope: "후속 적용",
    adaptation: "계획·실행·검증·수정으로 행동을 분류하고, 같은 입력 레벨과 모드의 실행을 맞춰 봅니다. 처음 갈라진 단계와 성공 전 반복 구간을 원본에 연결합니다.",
    evidence: "논문은 SWE-bench Verified 실행 2,500개에 적용했습니다. 경로 비교는 검토할 지점을 알려줍니다.",
    source: "https://arxiv.org/html/2607.06184v1",
    next: ["비교의 기준이 될 사례 보기 →", "#checks/feedback"],
  },
  signals: {
    overview: "관련 문제를 근거와 함께 묶고 재검사 기준을 둡니다.",
    connection: "첨부 누락의 빈도와 원본 위치를 함께 남깁니다.",
    title: "Signals · 반복 문제 묶기",
    method: "45개 문제 유형별로 근거 요건을 두고 실패·위험·비효율을 살핍니다. 관련 사례를 같은 이슈에 묶어 조치와 재검사 기준을 함께 제시합니다.",
    scope: "후속 적용",
    adaptation: "같은 구성요소에서 확인된 결과 첨부 누락을 하나의 이슈로 모읍니다. 확인 대상 수, 발생 건수와 원본 위치를 같이 남겨 재검사합니다.",
    evidence: "논문의 이슈 일치 F1은 91.43%였습니다. 구성요소·문제 유형의 일치를 평가했고, 인용 근거와 수정 효과는 그 지표의 평가 범위 밖입니다.",
    source: "https://arxiv.org/html/2611.04507v2",
    next: ["미첨부·미확인 판정 보기 →", "#checks/replay"],
  },
};

const checkViews = ["latest", "stability", "live", "hal", "ids", "feedback", "replay"];
const viewLinks = document.querySelectorAll("[data-view]");
const viewPanels = Array.from(document.querySelectorAll("[data-view-panel]"));
const paperLinks = document.querySelectorAll("[data-paper]");
const checkLinks = document.querySelectorAll("[data-check]");
const checkPanels = document.querySelectorAll("[data-check-panel]");
const paperSource = document.getElementById("paper-source");
const paperNext = document.getElementById("paper-next");
const paperFields = Object.fromEntries(
  ["title", "overview", "scope", "connection", "method", "adaptation", "evidence"]
    .map(field => [field, document.getElementById("paper-" + field)])
);

function markCurrent(links, key, choice) {
  for (const link of links) {
    if (link.dataset[key] === choice) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function updateView() {
  const focused = document.activeElement;
  const [requestedView, subview] = location.hash.slice(1).split("/");
  const view = viewPanels.some(panel => panel.dataset.viewPanel === requestedView) ? requestedView : "methods";
  for (const panel of viewPanels) panel.hidden = panel.dataset.viewPanel !== view;
  markCurrent(viewLinks, "view", view);

  if (view === "papers") {
    const key = Object.hasOwn(papers, subview) ? subview : "vcc";
    const paper = papers[key];
    for (const [field, node] of Object.entries(paperFields)) node.textContent = paper[field];
    paperSource.href = paper.source;
    paperNext.textContent = paper.next[0];
    paperNext.href = paper.next[1];
    markCurrent(paperLinks, "paper", key);
  }
  if (view === "checks") {
    const choice = checkViews.includes(subview) ? subview : "stability";
    for (const panel of checkPanels) panel.hidden = panel.dataset.checkPanel !== choice;
    markCurrent(checkLinks, "check", choice);
  }
  if (focused?.closest("[hidden]")) {
    const heading = document.querySelector("[data-view-panel]:not([hidden]) h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

addEventListener("hashchange", updateView);
updateView();
