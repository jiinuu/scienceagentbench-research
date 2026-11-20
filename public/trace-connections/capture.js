(() => {
  const records = [
    {
      id: "trial-config", stage: 0, state: "saved", label: "실험 조건",
      description: "어떤 모델·하네스·입력 레벨과 예산에서 이 시도를 배정했는지 확인합니다.",
      source: "실험 스케줄러 · manifest.json", join: "run_id → attempt_id",
      example: "저장 배치에서 예정된 시도 80건과 완료 기록 80건을 대조했습니다.",
    },
    {
      id: "request-input", stage: 0, state: "saved", label: "요청 입력",
      description: "하네스가 모델에 보내려고 준비한 입력·옵션·이전 실행 피드백을 확인합니다.",
      source: "모델 호출 코드 · 요청 JSON", join: "attempt_id → call_id",
      example: "04번의 요청 설정은 14행에서, 05번에 담긴 실패 코드와 진단은 19–20행에서 확인합니다.",
    },
    {
      id: "queue-events", stage: 0, state: "planned", label: "대기열·배정",
      description: "작업이 대기열에 들어간 시각, 실행 슬롯 배정, 재배정이나 취소의 이유를 남깁니다.",
      source: "실험 스케줄러의 대기열 이벤트", join: "job_id → attempt_id",
      example: "기존 매니페스트의 계획·시작 시각을 바탕으로, 슬롯 대기와 시도 내부 시간을 분리할 수 있습니다.",
    },
    {
      id: "transport-attempt", stage: 0, state: "planned", label: "HTTP 전송 시도",
      description: "전송 시도별 시작, 응답 헤더 수신, 타임아웃 또는 재시도 사유를 남깁니다.",
      source: "앱 HTTP 클라이언트의 전송 경계", join: "call_id → transport_attempt_id → x-request-id",
      example: "일부 수신 헤더는 저장돼 있습니다. 응답 없이 끊겨도 앱 요청 ID와 전송 시도를 대조할 수 있게 보완합니다.",
    },
    {
      id: "model-response", stage: 1, state: "saved", label: "최종 응답·사용량",
      description: "반환한 출력, 종료 상태, 토큰·캐시와 공식 추론 요약 유무를 응답 한 건에 보존합니다.",
      source: "OpenAI Responses 응답 JSON · Responses Logs 조회", join: "call_id ↔ response_id",
      example: "04번은 15행에서 완료됐고 2,314토큰을 사용했습니다. 배치 전체 응답 287건을 대조했습니다.",
    },
    {
      id: "stream-receipt", stage: 1, state: "planned", label: "스트림 수신 순서",
      description: "SSE 첫 이벤트·첫 텍스트·종결의 앱 수신 시각과 이벤트 번호를 남깁니다.",
      source: "앱의 Responses 스트림 수신기", join: "call_id · response_id · sequence_number",
      example: "기존 호출은 동기 방식입니다. 중간 번호 공백과 종결 미수신 판정은 합성 기록에서 확인했습니다.",
    },
    {
      id: "python-execution", stage: 2, state: "saved", label: "Python 실행 구간",
      description: "모델이 코드를 반환한 뒤 실제 실행을 시작했는지, 얼마나 걸렸고 어떻게 끝났는지 확인합니다.",
      source: "Python 실행기 · execution-events.jsonl", join: "call_id · epoch · event_id",
      example: "04번은 16행에서 실행을 시작해 17행에서 실패했습니다. 저장 배치의 시작·종료 252쌍을 확인했습니다.",
    },
    {
      id: "execution-result", stage: 2, state: "saved", label: "실행 진단·출력",
      description: "실행이 만든 출력과 오류 세부 내용을 보존해 어떤 상황에서 실패했는지 확인합니다.",
      source: "worker 반환값 · trajectory.json의 result", join: "call_id → 실행 결과",
      example: "04번의 실패 코드와 진단이 05번 요청의 입력과 일치했습니다.",
    },
    {
      id: "worker-lifecycle", stage: 2, state: "planned", label: "worker 가동·종료",
      description: "프로세스 생성, 중단 요청, 강제 종료, 실제 종료 코드의 시점을 남깁니다.",
      source: "worker를 실행·감시하는 하네스", join: "attempt_id → worker_id · epoch",
      example: "완료 시 기록되는 셀 실행 구간에 더해, worker가 도중에 내려갈 때 남는 증거를 확보합니다.",
    },
    {
      id: "resource-sample", stage: 2, state: "planned", label: "CPU·메모리·I/O",
      description: "실행 중 일정 간격으로 CPU, 메모리와 I/O 사용량을 관측해 지연 구간의 자원 상태를 확인합니다.",
      source: "OS 프로세스 지표 수집기", join: "worker_id · 실행 구간 · 수집 시각",
      example: "같은 긴 실행이라도 메모리가 증가하는 경우와 CPU 활동이 줄어든 경우를 구별할 수 있습니다.",
    },
    {
      id: "feedback-reference", stage: 3, state: "reference", label: "요청 입력 참조 ↗",
      description: "별도 첨부 기록이 없는 저장본에서 05번 요청 입력과 04번 실행 결과를 대조합니다.",
      source: "① 요청 입력 + ③ 실행 진단 + 후속 응답", join: "origin_call 04 → call-05",
      example: "05번 입력에 실패 코드·진단이 실렸고 21행에 후속 응답이 있습니다. 진단 활용 여부는 후속 행동에서 별도로 확인합니다.",
    },
    {
      id: "attachment", stage: 3, state: "planned", label: "결과 첨부·제외",
      description: "어느 결과가 어느 입력 위치에 포함·제외·축약됐는지 직렬화할 때 남깁니다.",
      source: "후속 요청을 구성하는 하네스", join: "result_id → next_call_id · input_index",
      example: "결과 ID로 원본을 가리킵니다. 요청 전체와 결과 본문은 각 생산 지점에 보존합니다.",
    },
    {
      id: "state-transition", stage: 4, state: "saved", label: "하네스 상태 전이",
      description: "하네스가 계획·실행·수정·코드 정리 사이에서 어떤 상태로 이동했는지 확인합니다.",
      source: "DatawiseAgent 실행기 · trajectory.json", join: "call_id · stage → next_state",
      example: "05번은 수정 후 실행을 통과해 정리 단계로 전이했고, 06번의 정리 코드도 재실행을 통과했습니다.",
    },
    {
      id: "checkpoint", stage: 4, state: "planned", label: "코드 채택·롤백",
      description: "어느 코드 버전이 실제로 채택되거나 되돌아갔는지 이전 버전·새 버전과 함께 남깁니다.",
      source: "채택 코드 목록과 체크포인트 갱신 지점", join: "checkpoint_id · parent_checkpoint_id",
      example: "수정본의 시험 통과와 최종 코드 목록 반영을 별도의 사건으로 추적합니다.",
    },
    {
      id: "public-validation", stage: 5, state: "saved", label: "공개 출력 검사",
      description: "제출을 채점하기 전에 공개 행 ID와 출력 구조 검사를 통과했는지 확인합니다.",
      source: "공개 검증기 · public_validation 실행 이벤트", join: "attempt_id · call_id(있는 경우)",
      example: "이 사례는 최종 공개 검사를 51행에서 통과했습니다. 중간 검사 결과도 각각 남습니다.",
    },
    {
      id: "submission", stage: 5, state: "saved", label: "제출 파일·해시",
      description: "실행에서 제출로 확정한 파일의 내용과 그 파일을 식별하는 해시를 확인합니다.",
      source: "제출 디렉터리의 CSV · 추출한 SHA-256", join: "attempt_id → 파일 해시",
      example: "저장 배치에서 유효 제출 파일 68개를 확인했습니다.",
    },
    {
      id: "evaluation", stage: 5, state: "saved", label: "채점 결과",
      description: "공개 출력 검사를 마친 제출이 평가에서 어떤 점수를 받았는지 확인합니다.",
      source: "평가기 · evaluation.json", join: "attempt_id → 평가 결과",
      example: "이 사례에서 53행은 채점 실행의 종료를, 별도 평가 파일은 점수를 기록합니다.",
    },
    {
      id: "termination", stage: 5, state: "saved", label: "실행 종료 사유",
      description: "시도 전체의 최종 상태와 실패 지점·종료 사유를 읽습니다.",
      source: "하네스 종료 요약 · summary.json / manifest.json", join: "attempt_id → 최종 판정",
      example: "최초 코드 오류와 예산 소진 같은 최종 중단 사유를 독립적으로 확인할 수 있습니다.",
    },
    {
      id: "artifact-lineage", stage: 5, state: "planned", label: "파일 생성·변경",
      description: "입력 파일과 중간 파일이 언제 읽히거나 바뀌었고, 어떤 실행이 최종 파일을 만들었는지 남깁니다.",
      source: "파일 접근·저장 경계의 계측", join: "execution_id · artifact_id · 이전/이후 해시",
      example: "같은 이름의 파일을 새로 만들었는지, 이전 worker가 남긴 파일을 다시 사용했는지 확인할 수 있습니다.",
    },
    {
      id: "collector-health", stage: null, state: "planned", label: "전 구간 · 수집기 상태",
      description: "로컬 저장 실패, 내보내기 대기·유실, 수신기 도착 여부를 수집 경계에서 남깁니다.",
      source: "로컬 기록기 / NeMo Relay·OpenTelemetry 수집기", join: "run_id · event_id · trace_id",
      example: "같은 원본 ID를 전달합니다. NeMo Relay의 OTLP 전송은 합성 사례로 확인했습니다.",
    },
  ];

  const statusLabels = {
    saved: "저장본에서 확인",
    planned: "추가 계측",
    reference: "기존 원본 참조",
  };
  const defaultRecord = "python-execution";
  const byId = new Map(records.map(record => [record.id, record]));
  const stageLinks = Array.from(document.querySelectorAll(".stage"));
  const fields = Object.fromEntries(
    ["title", "status", "description-label", "description", "source", "join", "example-label", "example"]
      .map(name => [name, document.getElementById("capture-" + name)])
  );

  function makeLink(record) {
    const link = document.createElement("a");
    link.className = "capture-link";
    link.href = "#methods/" + record.id;
    link.dataset.record = record.id;
    link.dataset.state = record.state;
    link.textContent = record.label;
    return link;
  }

  for (const lane of document.querySelectorAll("[data-capture-lane]")) {
    const state = lane.dataset.captureLane;
    for (let stage = 0; stage < stageLinks.length; stage += 1) {
      const cell = lane.insertCell();
      const matches = records.filter(record => record.stage === stage && (
        record.state === state || (record.state === "reference" && state === "saved")
      ));
      cell.append(...matches.map(makeLink));
    }
  }

  const collector = byId.get("collector-health");
  document.getElementById("cross-stage-record").append(makeLink(collector));
  document.getElementById("saved-count").textContent = "저장본 " +
    records.filter(record => record.state === "saved").length + "종";
  document.getElementById("planned-count").textContent = "추가 계측 " +
    records.filter(record => record.state === "planned").length + "종";

  const recordLinks = document.querySelectorAll("[data-record]");

  function selectRecord() {
    const [view, id] = location.hash.slice(1).split("/");
    const record = byId.get(view === "methods" ? id : null) || byId.get(defaultRecord);
    const planned = record.state === "planned";
    fields.title.textContent = record.label.replace(" ↗", "");
    fields.status.textContent = statusLabels[record.state];
    fields.status.dataset.state = record.state;
    fields["description-label"].textContent = planned ? "확보할 증거" : "확인할 수 있는 것";
    fields.description.textContent = record.description;
    fields.source.textContent = record.source;
    fields.join.textContent = record.join;
    fields["example-label"].textContent = planned ? "현재 범위와 활용" : "저장 기록의 근거";
    fields.example.textContent = record.example;
    for (const link of recordLinks) {
      if (link.dataset.record === record.id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
    stageLinks.forEach((link, index) => link.classList.toggle("is-active", record.stage === index));
  }

  addEventListener("hashchange", selectRecord);
  selectRecord();
})();
