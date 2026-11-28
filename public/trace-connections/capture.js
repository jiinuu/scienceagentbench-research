(() => {
  const streamDocs = ["Responses 스트리밍", "https://developers.openai.com/api/reference/resources/responses/streaming-events"];
  const otelDocs = ["OpenTelemetry 스팬", "https://opentelemetry.io/docs/languages/python/instrumentation/"];
  const relayDocs = ["NeMo Relay 계측", "https://docs.nvidia.com/nemo/relay/getting-started/quick-start/python"];

  const tools = [
    {
      id: "responses", label: "OpenAI Responses API / Logs", short: "Responses API / Logs", role: "original",
      status: "저장본 확인",
      brief: "Luna 응답·사용량·공식 요약을 확인합니다.",
      description: "Luna가 반환한 응답 상태, 출력, 사용량과 공식 추론 요약을 확인합니다.",
      source: "Responses API · 응답 JSON", join: "call_id ↔ response_id",
      example: "같은 프로젝트의 저장 응답 287건을 ID로 대조했습니다. 전송 시도와 스트림은 클라이언트 쪽 계측 후보입니다.",
      inputCheckStage: 3,
      docs: [["응답 조회", "https://developers.openai.com/api/reference/resources/responses/methods/retrieve"]],
    },
    {
      id: "harness", label: "로컬 하네스 · JSONL", role: "original",
      status: "저장본 확인",
      brief: "실험 조건부터 같은 시도의 종료까지 연결합니다.",
      description: "실험 조건과 실제로 구성한 요청을 읽고, 피드백 전달과 하네스 상태 전이를 추적합니다.",
      source: "매니페스트 · 호출 전 요청 JSON · trajectory.json · 제출 파일", join: "attempt_id → call_id · event_id",
      example: "04번 실패 코드와 진단이 05번 입력에 들어간 것을 대조했습니다. 실험 종료 사유도 이 계층에서 읽습니다.",
    },
    {
      id: "worker", label: "Python worker", role: "original",
      status: "저장본 확인",
      brief: "실행 시각과 결과를 함께 봅니다.",
      description: "Python이 실제로 시작·종료한 구간과 반환한 출력·오류를 읽습니다.",
      source: "execution-events.jsonl · worker 결과", join: "call_id · epoch · event_id",
      example: "04번 Python 실패는 worker가 남긴 기록입니다. 프로세스 종료와 자원 상태는 추가 계측으로 연결할 수 있습니다.",
    },
    {
      id: "evaluator", label: "ClinTox 검사기·평가기", role: "original",
      status: "저장본 확인",
      brief: "출력 검사와 최종 점수를 확인합니다.",
      description: "공개 출력 구조 판정과 채점 결과를 각각 확인합니다.",
      source: "public_validation 이벤트 · evaluation.json", join: "attempt_id → 검사·평가 결과",
      example: "같은 시도의 원본 51행에서 공개 검사 통과를, 53행에서 채점 종료를 확인합니다.",
    },
    {
      id: "agents-sdk", label: "OpenAI Agents SDK Traces", short: "Agents SDK Traces", role: "replay",
      status: "별도 배치 재구성", badge: "별도 배치",
      brief: "별도 배치의 스팬을 원본 이벤트에 연결합니다.",
      description: "모델 호출·실행·피드백·검증·평가의 원본을 스팬으로 묶어 조회합니다.",
      source: "로컬 이벤트를 읽는 Agents SDK 내보내기", join: "trace_id → attempt_id · call_id",
      example: "별도 ClinTox 배치에서 재구성한 스팬을 확인했습니다. 표시한 항목은 해당 스팬에 대응하는 원본입니다.",
      columns: ["모델 스팬 시작", "모델 스팬 종료", "실행 스팬", "피드백 스팬", "재실행 스팬", "검증·채점 스팬"],
      docs: [["Agents SDK Tracing", "https://openai.github.io/openai-agents-python/tracing/"]],
    },
    {
      id: "relay", label: "NVIDIA NeMo Relay", role: "synthetic",
      status: "합성 확인 · 실제 적용 후보", badge: "합성",
      brief: "합성 사례에서 호출·실행 계측을 확인했습니다.",
      description: "앱이 감싼 모델 호출과 Python 실행의 시작·종료를 이벤트 또는 스팬으로 보냅니다.",
      source: "NeMo Relay ATOF 이벤트 · OTLP 내보내기", join: "uuid / parent_uuid → 앱 실행 ID",
      example: "합성 ATOF 이벤트 6개와 로컬 OTLP 스팬 3개를 확인했습니다. 운영 계측 후보는 호출·실행 구간입니다.",
      columns: [null, "호출 계측", "실행 계측", null, "재실행 계측", null],
      docs: [relayDocs],
    },
    {
      id: "otel", label: "OpenTelemetry", role: "synthetic",
      status: "합성 연결·전송 확인", badge: "합성 확인",
      brief: "합성 스팬의 관계와 OTLP 수신을 확인했습니다.",
      description: "앱·수집기에서 만든 스팬을 공통 ID로 연결해 OTLP로 전송합니다.",
      source: "OpenTelemetry SDK · OTLP 수신기", join: "trace_id · span_id · parent_span_id",
      example: "합성 부모·자식 스팬 두 개의 수신을 확인했습니다. HTTP와 실행 이벤트의 수집 지점에 붙일 수 있습니다.",
      shared: ["전 구간 · OTLP 스팬 전송"],
      docs: [otelDocs],
    },
    {
      id: "viewers", label: "비슷한 조회 도구", role: "candidate",
      status: "연결 후보", badge: "후보",
      brief: "트레이스 조회에 쓸 수 있는 후보입니다.",
      description: "Phoenix는 OTLP 스팬, Langfuse는 호출·도구 관측, LangSmith는 OpenAI·앱 함수 트레이스를 살펴볼 때 쓸 수 있습니다.",
      source: "각 도구가 지원하는 스팬 전송·조회 경로", join: "trace_id → 원본 이벤트 ID",
      example: "세 도구의 공통 역할은 같은 실행의 사건을 한 화면에서 조회하는 것입니다. 이 배치 연결은 후보 단계입니다.",
      shared: ["Phoenix · OTLP", "Langfuse · 호출·도구", "LangSmith · OpenAI·함수"],
      docs: [
        ["Phoenix", "https://arize.com/docs/phoenix/tracing/concepts-tracing/how-tracing-works"],
        ["Langfuse", "https://langfuse.com/docs/observability/data-model"],
        ["LangSmith", "https://docs.langchain.com/langsmith/trace-openai"],
      ],
    },
  ];

  const candidateDocs = {
    "queue-events": [otelDocs],
    "transport-attempt": [["HTTPX 이벤트 훅", "https://www.python-httpx.org/advanced/event-hooks/"]],
    "stream-receipt": [streamDocs],
    "worker-lifecycle": [["Python subprocess", "https://docs.python.org/3/library/subprocess.html"]],
    "resource-sample": [["psutil 프로세스 계측", "https://psutil.io/"]],
    attachment: [["Responses 입력 항목", "https://developers.openai.com/api/reference/resources/responses/subresources/input_items/methods/list"]],
    checkpoint: [otelDocs],
    "artifact-lineage": [["Python hashlib", "https://docs.python.org/3/library/hashlib.html"]],
    "collector-health": [relayDocs, otelDocs],
  };

  const records = [
    {
      id: "trial-config", stage: 0, state: "saved", tool: "harness", label: "실험 조건",
      brief: "배정된 모델·입력·예산을 확인합니다.",
      description: "어떤 모델·하네스·입력 레벨과 예산에서 이 시도를 배정했는지 확인합니다.",
      source: "실험 스케줄러 · manifest.json", join: "run_id → attempt_id",
      example: "저장 배치에서 예정된 시도 80건과 완료 기록 80건을 대조했습니다.",
    },
    {
      id: "request-input", stage: 0, state: "saved", tool: "harness", label: "요청 입력",
      brief: "04번 설정과 05번 피드백을 요청 원본에서 봅니다.",
      description: "하네스가 모델에 보내려고 준비한 입력·옵션·이전 실행 피드백을 확인합니다.",
      source: "모델 호출 코드 · 요청 JSON", join: "attempt_id → call_id",
      example: "04번의 요청 설정은 14행에서, 05번에 담긴 실패 코드와 진단은 19–20행에서 확인합니다.",
    },
    {
      id: "queue-events", stage: 0, state: "planned", tool: "harness", label: "대기열·배정",
      brief: "배정 대기와 실행 시간을 따로 기록합니다.",
      description: "작업이 대기열에 들어간 시각, 실행 슬롯 배정, 재배정이나 취소의 이유를 남깁니다.",
      source: "실험 스케줄러의 대기열 이벤트", join: "job_id → attempt_id",
      example: "스케줄러의 배정 이벤트를 JSONL이나 OpenTelemetry 스팬으로 남기면 대기와 실행 시간을 구분할 수 있습니다.",
    },
    {
      id: "transport-attempt", stage: 0, state: "planned", tool: "responses", label: "HTTP 전송 시도", short: "HTTPX · 요청/응답",
      brief: "HTTPX로 요청과 응답 경계를 기록할 수 있습니다.",
      description: "전송 시도별 시작, 응답 헤더 수신, 타임아웃 또는 재시도 사유를 남깁니다.",
      source: "앱 HTTP 클라이언트의 전송 경계", join: "call_id → transport_attempt_id → x-request-id",
      example: "후보는 HTTPX 요청·응답 훅입니다. 응답 없이 끊긴 시도는 앱의 예외 처리에서 별도로 기록할 수 있습니다.",
    },
    {
      id: "model-response", stage: 1, state: "saved", tool: "responses", label: "최종 응답·사용량", short: "응답·사용량",
      brief: "04번 응답은 완료됐고 2,314토큰을 사용했습니다.",
      description: "반환한 출력, 종료 상태, 토큰·캐시와 공식 추론 요약 유무를 응답 한 건에 보존합니다.",
      source: "OpenAI Responses 응답 JSON · Responses Logs 조회", join: "call_id ↔ response_id",
      example: "04번은 15행에서 완료됐고 2,314토큰을 사용했습니다. 배치 전체 응답 287건을 대조했습니다.",
    },
    {
      id: "stream-receipt", stage: 1, state: "planned", tool: "responses", label: "스트림 수신 순서", short: "SSE 수신",
      brief: "스트림 번호와 앱 수신 시각을 남깁니다.",
      description: "SSE 첫 이벤트·첫 텍스트·종결의 앱 수신 시각과 이벤트 번호를 남깁니다.",
      source: "앱의 Responses 스트림 수신기", join: "call_id · response_id · sequence_number",
      example: "후보는 Responses SSE와 앱 수신 시각입니다. 기존 동기 기록과 별도로, 번호 공백 판정은 합성 기록에서 확인했습니다.",
    },
    {
      id: "python-execution", stage: 2, state: "saved", tool: "worker", label: "Python 실행 구간", short: "실행 구간",
      brief: "04번 Python 실행은 1.19초 만에 실패했습니다.",
      description: "모델이 코드를 반환한 뒤 실제 실행을 시작했는지, 얼마나 걸렸고 어떻게 끝났는지 확인합니다.",
      source: "Python 실행기 · execution-events.jsonl", join: "call_id · epoch · event_id",
      example: "04번은 16행에서 실행을 시작해 17행에서 실패했습니다. 저장 배치의 시작·종료 252쌍을 확인했습니다.",
    },
    {
      id: "execution-result", stage: 2, state: "saved", tool: "worker", label: "실행 진단·출력", short: "진단·출력",
      brief: "04번 실행의 출력과 오류를 확인합니다.",
      description: "실행이 만든 출력과 오류 세부 내용을 보존해 어떤 상황에서 실패했는지 확인합니다.",
      source: "worker 반환값 · trajectory.json의 result", join: "call_id → 실행 결과",
      example: "04번의 실패 코드와 진단이 05번 요청의 입력과 일치했습니다.",
    },
    {
      id: "worker-lifecycle", stage: 2, state: "planned", tool: "worker", label: "worker 가동·종료", short: "생성·종료",
      brief: "프로세스 시작·중단·종료 코드를 남깁니다.",
      description: "프로세스 생성, 중단 요청, 강제 종료, 실제 종료 코드의 시점을 남깁니다.",
      source: "worker를 실행·감시하는 하네스", join: "attempt_id → worker_id · epoch",
      example: "Python subprocess의 생성·대기·중단 지점에서 기록할 수 있습니다. 셀 실행 구간과 별개로 프로세스 종료를 확인합니다.",
    },
    {
      id: "resource-sample", stage: 2, state: "planned", tool: "worker", label: "CPU·메모리·I/O", short: "psutil 자원",
      brief: "CPU·메모리·I/O를 실행 시간에 맞춰 봅니다.",
      description: "실행 중 일정 간격으로 CPU, 메모리와 I/O 사용량을 관측해 지연 구간의 자원 상태를 확인합니다.",
      source: "OS 프로세스 지표 수집기", join: "worker_id · 실행 구간 · 수집 시각",
      example: "psutil이 후보입니다. worker PID의 CPU·메모리·I/O를 일정 간격으로 읽어 실행 구간에 붙일 수 있습니다.",
    },
    {
      id: "feedback-reference", stage: 3, state: "reference", tool: "harness", label: "요청 입력 참조", short: "입력 참조",
      brief: "04번 실패 코드·진단을 05번 요청에서 확인했습니다.",
      description: "별도 첨부 기록이 없는 저장본에서 05번 요청 입력과 04번 실행 결과를 대조합니다.",
      source: "① 요청 입력 + ③ 실행 진단 + 후속 응답", join: "origin_call 04 → call-05",
      example: "05번 입력에 실패 코드·진단이 실렸고 21행에 후속 응답이 있습니다. 진단 활용 여부는 후속 행동에서 별도로 확인합니다.",
    },
    {
      id: "attachment", stage: 3, state: "planned", tool: "harness", label: "결과 첨부·제외", short: "첨부·제외",
      brief: "결과가 입력에 포함된 위치와 제외 사유를 남깁니다.",
      description: "어느 결과가 어느 입력 위치에 포함·제외·축약됐는지 직렬화할 때 남깁니다.",
      source: "후속 요청을 구성하는 하네스", join: "result_id → next_call_id · input_index",
      example: "앱에서 결과 ID와 포함 여부를 남깁니다. 저장된 Responses 입력 항목 조회는 포함된 입력을 대조하는 후보입니다.",
    },
    {
      id: "state-transition", stage: 4, state: "saved", tool: "harness", label: "하네스 상태 전이", short: "상태 전이",
      brief: "05번 수정 검증 후 코드 정리 단계로 넘어갔습니다.",
      description: "하네스가 계획·실행·수정·코드 정리 사이에서 어떤 상태로 이동했는지 확인합니다.",
      source: "DatawiseAgent 실행기 · trajectory.json", join: "call_id · stage → next_state",
      example: "05번은 수정 후 실행을 통과해 정리 단계로 전이했고, 06번의 정리 코드도 재실행을 통과했습니다.",
    },
    {
      id: "follow-up-responses", stage: 4, state: "reference", tool: "responses", label: "수정·정리 요청의 후속 응답", short: "05·06 응답 참조",
      brief: "수정과 정리 요청에 각각 응답이 돌아왔습니다.",
      description: "수정 요청과 정리 요청에 각각 후속 모델 응답이 돌아왔는지 확인합니다.",
      source: "OpenAI Responses 응답 JSON", join: "call-05 → event-021 · call-06 → event-027",
      example: "두 요청의 응답을 ②와 같은 종류의 원본으로 확인합니다. 코드를 실행한 결과는 같은 열의 Python worker에서 볼 수 있습니다.",
    },
    {
      id: "checkpoint", stage: 4, state: "planned", tool: "harness", label: "코드 채택·롤백", short: "채택·롤백",
      brief: "채택하거나 되돌린 코드 버전을 남깁니다.",
      description: "어느 코드 버전이 실제로 채택되거나 되돌아갔는지 이전 버전·새 버전과 함께 남깁니다.",
      source: "채택 코드 목록과 체크포인트 갱신 지점", join: "checkpoint_id · parent_checkpoint_id",
      example: "후보는 하네스 JSONL과 OpenTelemetry 스팬 이벤트입니다. 채택 코드가 바뀐 순간의 버전만 연결합니다.",
    },
    {
      id: "reexecution", stage: 4, state: "reference", tool: "worker", label: "수정·정리 코드 재실행", short: "재실행 결과 참조",
      brief: "05번 수정 코드와 06번 정리 코드가 모두 통과했습니다.",
      description: "Python 실행 기록에서 수정 코드와 정리 코드가 각각 검증을 통과했는지 확인합니다.",
      source: "Python 실행기 · execution-events.jsonl", join: "call-05 → event-023 · call-06 → event-029",
      example: "05번과 06번의 종료 이벤트에서 모두 통과를 확인했습니다. ③과 같은 종류의 원본을 참조합니다.",
    },
    {
      id: "public-validation", stage: 5, state: "saved", tool: "evaluator", label: "공개 출력 검사", short: "출력 검사",
      brief: "최종 출력은 공개 구조 검사를 통과했습니다.",
      description: "제출을 채점하기 전에 공개 행 ID와 출력 구조 검사를 통과했는지 확인합니다.",
      source: "공개 검증기 · public_validation 실행 이벤트", join: "attempt_id · call_id(있는 경우)",
      example: "이 사례는 최종 공개 검사를 51행에서 통과했습니다. 중간 검사 결과도 각각 남습니다.",
    },
    {
      id: "submission", stage: 5, state: "saved", tool: "harness", label: "제출 파일·해시", short: "제출·해시",
      brief: "제출 CSV를 SHA-256으로 식별합니다.",
      description: "실행에서 제출로 확정한 파일의 내용과 그 파일을 식별하는 해시를 확인합니다.",
      source: "제출 디렉터리의 CSV · 추출한 SHA-256", join: "attempt_id → 파일 해시",
      example: "저장 배치에서 유효 제출 파일 68개를 확인했습니다.",
    },
    {
      id: "evaluation", stage: 5, state: "saved", tool: "evaluator", label: "채점 결과",
      brief: "채점 종료와 최종 점수를 연결합니다.",
      description: "공개 출력 검사를 마친 제출이 평가에서 어떤 점수를 받았는지 확인합니다.",
      source: "평가기 · evaluation.json", join: "attempt_id → 평가 결과",
      example: "이 사례에서 53행은 채점 실행의 종료를, 별도 평가 파일은 점수를 기록합니다.",
    },
    {
      id: "termination", stage: 5, state: "saved", tool: "harness", label: "실행 종료 사유", short: "종료 사유",
      brief: "시도의 최종 상태와 종료 사유를 확인합니다.",
      description: "시도 전체의 최종 상태와 실패 지점·종료 사유를 읽습니다.",
      source: "하네스 종료 요약 · summary.json / manifest.json", join: "attempt_id → 최종 판정",
      example: "최초 코드 오류와 예산 소진 같은 최종 중단 사유를 독립적으로 확인할 수 있습니다.",
    },
    {
      id: "artifact-lineage", stage: 5, state: "planned", tool: "worker", label: "파일 생성·변경",
      brief: "파일을 변경한 실행과 앞뒤 해시를 연결합니다.",
      description: "입력 파일과 중간 파일이 언제 읽히거나 바뀌었고, 어떤 실행이 최종 파일을 만들었는지 남깁니다.",
      source: "파일 접근·저장 경계의 계측", join: "execution_id · artifact_id · 이전/이후 해시",
      example: "앱의 파일 쓰기 지점에서 hashlib로 이전·이후 해시를 남길 수 있습니다. 같은 이름으로 다시 쓰인 파일을 구분합니다.",
    },
    {
      id: "collector-health", stage: null, state: "planned", tool: "otel", label: "전 구간 · 수집기 상태", short: "수집기 상태",
      brief: "저장 실패·전송 유실·수신 여부를 기록합니다.",
      description: "로컬 저장 실패, 내보내기 대기·유실, 수신기 도착 여부를 수집 경계에서 남깁니다.",
      source: "로컬 기록기 / NeMo Relay·OpenTelemetry 수집기", join: "run_id · event_id · trace_id",
      example: "같은 원본 ID를 전달합니다. NeMo Relay의 OTLP 전송은 합성 사례로 확인했습니다.",
    },
  ];

  window.applyLiveTraceVerification?.(tools, records);
  window.traceMapCatalog = records.map(({id, stage, state, tool, label, source, join}) => ({id, stage, state, tool, label, source, join}));
  window.traceToolCatalog = tools.map(({id, label, role, status, badge, confirmed}) => ({id, label, role, status, badge, confirmed}));

  const statusLabels = {
    saved: "실제 기록",
    planned: "계측 후보",
    reference: "원본 참조",
  };
  const defaultRecord = "model-response";
  const byId = new Map(records.map(record => [record.id, record]));
  const toolsById = new Map(tools.map(tool => [tool.id, tool]));
  const coverageById = new Map();
  const stageLinks = Array.from(document.querySelectorAll(".stage"));
  const fields = Object.fromEntries(
    ["title", "status", "description", "source", "join", "context", "example", "docs"]
      .map(name => [name, document.getElementById("capture-" + name)])
  );

  function makeToolLabel(tool) {
    const link = document.createElement("a");
    const name = document.createElement("b");
    const scope = document.createElement("small");
    link.className = "tool-link";
    link.href = "#methods/tool/" + tool.id;
    link.dataset.tool = tool.id;
    link.setAttribute("aria-label", (tool.short || tool.label) + " · " + tool.status);
    name.textContent = tool.short || tool.label;
    scope.textContent = tool.badge || "실제 확인";
    link.append(name, scope);
    return link;
  }

  function makeLink(record) {
    const link = document.createElement("a");
    link.className = "capture-link";
    link.href = "#methods/" + record.id;
    link.dataset.record = record.id;
    link.dataset.state = record.state;
    link.textContent = record.short || record.label;
    link.setAttribute("aria-label", record.label + " · " + statusLabels[record.state]);
    link.title = record.label;
    return link;
  }

  function makeCoverageLink(tool, label, stage) {
    const link = document.createElement("a");
    link.className = "tool-coverage";
    if (typeof label === "object") {
      const item = {...label, tool: tool.id, stage, state: label.state || "reference", docs: label.docs || tool.docs};
      const key = tool.id + "/" + item.id;
      coverageById.set(key, item);
      link.href = "#methods/coverage/" + key;
      link.dataset.coverage = key;
      link.dataset.state = item.state;
      link.textContent = item.label;
      link.title = item.brief;
      link.setAttribute("aria-label", tool.label + " · " + item.label + " · " + (item.state === "planned" ? "후속" : "원본 재사용"));
      return link;
    }
    link.href = "#methods/tool/" + tool.id;
    link.textContent = label;
    link.setAttribute("aria-label", label + " · " + tool.status);
    return link;
  }

  function putCell(row, links) {
    const cell = row.insertCell();
    if (!links.length) return cell;
    const content = document.createElement("div");
    content.className = "matrix-items";
    content.append(...links);
    cell.append(content);
    return cell;
  }

  const tableBody = document.getElementById("trace-tool-rows");
  for (const tool of tools) {
    const row = tableBody.insertRow();
    row.dataset.toolRow = tool.id;
    row.dataset.role = tool.role;
    const label = document.createElement("th");
    label.className = "rail";
    label.scope = "row";
    label.append(makeToolLabel(tool));
    row.append(label);

    const ownRecords = records.filter(record => record.tool === tool.id);
    if (tool.shared) {
      const links = tool.shared.map(entry => makeCoverageLink(tool, entry));
      links.push(...ownRecords.map(makeLink));
      putCell(row, links).colSpan = stageLinks.length;
      continue;
    }
    for (let stage = 0; stage < stageLinks.length; stage += 1) {
      const links = ownRecords.filter(record => record.stage === stage || record.stage === null && tool.systemStage === stage).map(makeLink);
      const coverage = tool.columns?.[stage];
      if (coverage) links.push(makeCoverageLink(tool, coverage, stage));
      if (stage === tool.inputCheckStage) {
        const check = makeCoverageLink(tool, "저장 입력 조회");
        check.href = "#methods/attachment";
        check.dataset.state = "planned";
        check.setAttribute("aria-label", "저장 입력 조회 · 대조 후보");
        links.push(check);
      }
      putCell(row, links).dataset.gridStage = stage;
    }
  }

  document.getElementById("saved-count").textContent = "실제 기록 " +
    records.filter(record => record.state === "saved").length + "종";
  document.getElementById("planned-count").textContent = "10호출 · SSE 5,002건";

  const recordLinks = document.querySelectorAll("[data-record]");
  const toolLinks = tableBody.querySelectorAll("[data-tool]");
  const stageCells = tableBody.querySelectorAll("[data-grid-stage]");
  const coverageLinks = tableBody.querySelectorAll("[data-coverage]");

  function selectCapture() {
    const [view, id, toolId, coverageId] = location.hash.slice(1).split("/");
    const coverage = view === "methods" && id === "coverage" ? coverageById.get(toolId + "/" + coverageId) : null;
    const tool = view === "methods" && id === "tool" ? toolsById.get(toolId) : null;
    const record = tool || coverage ? null : byId.get(view === "methods" ? id : null) || byId.get(defaultRecord);
    const item = coverage || tool || record;
    const activeStage = coverage?.stage ?? record?.stage;
    const activeTool = tool?.id || coverage?.tool;
    fields.title.textContent = item.label;
    fields.status.textContent = coverage ? (coverage.state === "planned" ? "후속 · 미검증" : "저장·대조 확인") : tool ? tool.status : statusLabels[record.state];
    fields.status.dataset.state = coverage ? coverage.state : tool ? (tool.role === "original" ? "saved" : tool.confirmed ? "reference" : "planned") : record.state;
    fields.description.textContent = item.brief;
    fields.source.textContent = item.source;
    fields.join.textContent = item.join;
    fields.context.textContent = item.description;
    fields.example.textContent = item.example;
    const docs = coverage?.docs || tool?.docs || record?.docs || candidateDocs[record?.id] || [];
    fields.docs.replaceChildren(...docs.map(([label, url]) => {
      const link = document.createElement("a");
      link.textContent = label;
      link.href = url;
      return link;
    }));

    for (const link of toolLinks) {
      const selected = link.dataset.tool === activeTool;
      link.classList.toggle("is-source", link.dataset.tool === record?.tool);
      link.closest("tr").classList.toggle("is-selected-tool", selected);
      if (selected) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    for (const link of recordLinks) {
      if (link.dataset.record === record?.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    for (const link of coverageLinks) {
      if (link.dataset.coverage === (coverage ? coverage.tool + "/" + coverage.id : null)) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    stageLinks.forEach((link, index) => link.classList.toggle("is-active", activeStage === index));
    for (const cell of stageCells) cell.classList.toggle("is-stage", activeStage === Number(cell.dataset.gridStage));
    window.traceSelection = {recordId: record?.id || null, toolId: tool?.id || coverage?.tool || record?.tool, kind: coverage ? "coverage" : tool ? "tool" : "record"};
    dispatchEvent(new CustomEvent("trace-selection", {detail: window.traceSelection}));
  }

  addEventListener("hashchange", selectCapture);
  selectCapture();
})();
