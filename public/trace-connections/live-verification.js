/* Public, allowlisted facts from the actual pair's trace-coverage.json.
 * Spans below are projections of these observations, not additional model calls.
 * Raw inputs, outputs and provider identifiers remain in the protected viewer.
 */
window.applyLiveTraceVerification = (tools, records) => {
  const dashboard = "/trace-dashboard.html?run=luna-live-pair-20261122-datawise&view=coverage";
  const baseline = "/trace-dashboard.html?run=luna-live-pair-20261122-baseline&view=coverage";
  const toolUpdates = {
    responses: {
      status: "실제 10/10 재조회", badge: "실제 확인",
      brief: "응답 10건을 재조회했고, 공식 요약은 Baseline 0개·DatawiseAgent 9개입니다.",
      description: "두 하네스 모두 store=true·summary=auto·stream=true로 요청했습니다. 요약 0개는 저장 응답에서도 API 미반환을 확인한 상태입니다.",
      example: "Baseline 1회·DatawiseAgent 9회 호출입니다. SSE 5,002건의 번호 공백·중복·순서 역전은 없었습니다.",
    },
    harness: {
      status: "실제 입력·전이 확인", badge: "실제 확인",
      brief: "실험 2건의 조건·전송 입력·피드백·최종 상태를 연결합니다.",
      description: "Level 3·Luna low·standard에서 각각 1회 실행했습니다. 모델 호출 전 준비 실패는 실제 모델 호출과 따로 보존했습니다.",
      example: "빈 코드에 대한 제어 피드백 1건을 후속 요청 7회에서 해시로 대조했습니다. Python 오류 복구 분기는 이번 DatawiseAgent 실행에서 발생하지 않았습니다.",
    },
    worker: {
      status: "실제 입출력 8/8", badge: "실제 확인",
      brief: "Python 8구간의 코드·stdout·stderr와 프로세스·자원 기록을 확인했습니다.",
      description: "Baseline 1구간과 DatawiseAgent 7구간입니다. 시작 시 코드, 종료 시 출력을 쓰는 분할 기록은 같은 operation_id로 합쳐 검사했습니다.",
      example: "Baseline은 특징값의 무한대 또는 float32 범위 초과로 실패했습니다. DatawiseAgent의 Python 실행에서는 예외가 발생하지 않았습니다.",
    },
    evaluator: {
      status: "유효 제출 1 · 채점 불가 1", badge: "실제 확인",
      brief: "DatawiseAgent는 제출·채점 완료, Baseline은 실행 실패로 채점하지 않았습니다.",
      description: "공개 출력 검사와 숨은 최종 평가는 별도 기록입니다. 최종 정답·점수는 실행 중 모델 피드백에 넣지 않습니다.",
      example: "DatawiseAgent Macro ROC-AUC 0.8957·F1 0.5935입니다. 한 번의 실행을 하네스의 일반적인 우열로 해석하지 않습니다.",
    },
    "agents-sdk": {
      status: "실제 2트레이스 전송 수신", badge: "실기록 투영", role: "replay", confirmed: true,
      brief: "두 실행의 메타데이터 전송 수신을 확인했습니다. OpenAI 웹 표시는 별도입니다.",
      description: "실제 관측을 SDK 스팬으로 투영합니다. 원본·SDK·Relay·Phoenix에 같은 사실이 보여도 호출이나 토큰을 다시 세지 않습니다.",
      example: "SDK HTTP 수신 확인 2건입니다. OpenAI hosted Traces 화면의 로그인 후 렌더링까지 검증했다는 뜻은 아닙니다.",
      columns: ["요청 참조", "응답 참조", "실행 참조", "제어 피드백 참조", "상태 전이 참조", "종료·평가 참조"],
    },
    relay: {
      status: "실제 23구간 경계·부모 확인", badge: "실기록 투영", role: "replay", confirmed: true,
      brief: "실제 이벤트를 반영한 23구간의 시작·끝과 부모 관계를 확인했습니다.",
      description: "NeMo Relay ATOF의 uuid·parent_uuid를 앱 원본 이벤트와 연결합니다. 저장 이벤트의 투영이며 독립된 모델 호출을 추가하는 도구가 아닙니다.",
      example: "합성 검증에서 실제 두 하네스의 기록으로 범위를 넓혔습니다. 구간 23개는 10번의 모델 호출과 동일한 집계 단위가 아닙니다.",
      columns: ["시도 경계", "호출 경계", "실행 경계", null, null, "종료 경계"],
    },
    otel: {
      label: "OTel → Phoenix · Weave", status: "저장 재조회 23/23 · 38/38", badge: "실기록 저장", role: "replay", confirmed: true,
      source: "원본 이벤트 → OTLP → Phoenix·Weave 저장소", join: "run_id → trace_id · span_id · parent_span_id",
      brief: "Phoenix는 기존 23스팬, 새 Weave는 세 실행의 38스팬을 저장·재조회했습니다.",
      description: "Weave에서 루트 3·모델 19·Python 16의 부모 관계와 호출별 입출력 토큰을 대조했습니다. 원본·SDK·Phoenix 경로를 유지했습니다.",
      example: "Weave에는 메타데이터만 전송했습니다. 자동 금액과 hosted UI는 별도 미확인입니다. 같은 호출의 토큰을 도구별로 더하지 않습니다.",
      shared: ["Phoenix · 2실행 23/23", "Weave · 3실행 38/38"],
    },
    viewers: {
      label: "Docent · HAL", status: "3실행 · 104메시지 재조회", badge: "실기록 저장", role: "replay", confirmed: true,
      source: "로컬 Docent → 정제 transcript 저장·재조회", join: "agent_run_id → transcript → event_id · part",
      docs: [["Docent 공식 저장소", "https://github.com/TransluceAI/docent"], ["HAL 논문", "https://arxiv.org/html/2510.11977"]],
      brief: "정제된 요청·응답·코드·stdout·stderr를 로컬 Docent에 저장하고 다시 읽었습니다.",
      description: "104메시지의 본문과 event_id·part를 대조했습니다. 이번 단계는 저장 검증이며 rubric 자동 분석·사람 검토는 아직 진행하지 않았습니다.",
      example: "11.22 두 실행과 11.19 Python 복구 사례를 재생했습니다. 추가 모델 호출은 0회입니다. Langfuse·LangSmith는 연결 후보로 남아 있습니다.",
      shared: ["정제 transcript · 원본 이벤트 연결"],
    },
  };
  tools.forEach(tool => {
    Object.assign(tool, toolUpdates[tool.id]);
    if (tool.id === "responses") delete tool.inputCheckStage;
    if (tool.id !== "viewers") tool.docs = [...(tool.docs || []), ["11.22 실제 검증", dashboard]];
    if (["otel", "viewers"].includes(tool.id)) tool.docs = [...(tool.docs || []), ["HAL 저장 검증 수치", "/trace-connections/hal-verification.json"]];
  });

  const updates = {
    "trial-config": ["각 1회 · Luna low · standard · Level 3", "모델·입력·출력 상한 128,000토큰을 대조했습니다. 호출 상한은 Baseline 1회·DatawiseAgent 40회입니다.", "manifest · 실제 전송 설정", "run_id → attempt_id → call_id"],
    "request-input": ["준비 입력 10건과 실제 전송 본문 10건이 일치합니다.", "Baseline 1건·DatawiseAgent 9건입니다. 입력 해시, 서버 요청 ID와 호출 관계를 확인했습니다.", "호출 전 입력 · wire JSON", "call_id → transport_attempt_id → response_id"],
    "queue-events": ["두 실행의 배정·시작·종료 기록을 보존했습니다.", "대기열 이벤트는 모델 호출·도구 실행과 별도로 셉니다. 준비 실패 후 재개 이력도 남깁니다.", "스케줄러 queue_event", "예정 실행 → trial_id → attempt_id"],
    "transport-attempt": ["10회 호출의 실제 HTTP 전송 입력을 대조했습니다.", "한 전송의 시작과 헤더 수신을 두 번의 모델 호출로 합산하지 않습니다. 준비 단계의 CLI 실패는 API 호출 0회입니다.", "전송 경계 · wire body", "call_id → transport_attempt_id → x-request-id"],
    "model-response": ["응답 10/10 재조회 · 공식 요약 0개 / 9개", "Baseline은 API가 요약을 반환하지 않았고 DatawiseAgent는 9건 모두 요약이 있습니다. 내부 비공개 CoT는 수집 범위 밖입니다.", "Responses 저장 응답 · 요약 반환 상태", "call_id ↔ response_id"],
    "stream-receipt": ["실제 SSE 5,002건 · 번호 공백·중복 0", "Baseline 1,423건·DatawiseAgent 3,579건입니다. 10개 스트림의 종결 이벤트와 수신 순서를 대조했습니다.", "실제 SSE 수신 journal", "call_id → sequence_number → 수신 시각"],
    "python-execution": ["Python 코드·stdout·stderr 8/8구간 확인", "Baseline 1구간은 특징값 오류로 실패했습니다. DatawiseAgent 7구간은 실행됐고 Python 예외는 없었습니다.", "실행 journal · 분할 입출력 sidecar", "operation_id → code · stdout · stderr"],
    "execution-result": ["Baseline 특징값 오류와 DatawiseAgent 실행 출력을 보존했습니다.", "같은 operation_id의 시작·끝 기록을 합쳐 코드와 stdout·stderr를 확인했습니다. 비어 있는 stdout도 누락과 구분합니다.", "worker 실행 결과 · 입출력 sidecar", "operation_id → 실행 종료·출력"],
    "worker-lifecycle": ["worker 생성·종료와 셀 실행을 따로 기록했습니다.", "프로세스 생명주기와 코드 셀 실행 구간을 분리합니다. PID·worker 세대는 원본 기록에 보존합니다.", "worker_lifecycle 이벤트", "attempt_id → worker_id / epoch"],
    "resource-sample": ["worker CPU·메모리·I/O 표본을 실행에 연결했습니다.", "자원 표본만으로 무한 루프나 원인을 확정하지 않습니다. 실행 시간·출력·프로세스 상태를 함께 읽습니다.", "OS 프로세스 자원 표본", "worker_id → 수집 시각 → 실행 구간"],
    "feedback-reference": ["빈 코드 진단 1건 → 후속 요청 7회에서 전달 확인", "DatawiseAgent의 Execution needs a code cell 진단입니다. Python 예외를 고친 복구와 구분하며 입력 첨부가 진단의 실제 활용을 자동 증명하지는 않습니다.", "controller_feedback · wire 입력 대조", "call-02 → 후속 call-03…09"],
    attachment: ["결과 첨부 31개 관계의 해시와 후속 응답을 대조했습니다.", "누적 입력에서 같은 결과가 여러 후속 요청에 포함될 수 있습니다. 31개는 고유 오류나 모델 호출의 개수가 아닙니다. 제어 진단은 후속 요청 7회에서 확인했습니다.", "attachment 이벤트 · 실제 wire 입력", "result_id → next_call_id · input_index"],
    "state-transition": ["DatawiseAgent의 상태 전이 9건을 보존했습니다.", "이번 실행의 Python 오류 복구 분기는 미발생입니다. 제어 피드백 뒤의 실행 진행과 Python self-debugging을 구별합니다.", "state_transition journal", "call_id → 이전 상태 → 다음 상태"],
    "follow-up-responses": ["제어 피드백이 실린 후속 요청 7회에 응답이 있습니다.", "수신 여부는 같은 call_id의 응답으로 대조했습니다. Python 예외 수정 요청이 발생한 사례로 표시하지 않습니다.", "Responses 응답 원본 참조", "call-03…09 → response_id"],
    checkpoint: ["코드 체크포인트 7건 · 이번 롤백 동작은 별도 미검증", "채택 버전과 부모 관계를 기록합니다. 체크포인트가 존재한다는 사실만으로 되돌리기 기능을 실행 검증했다고 보지 않습니다.", "checkpoint journal", "checkpoint_id → parent_checkpoint_id"],
    reexecution: ["실제 코드 실행은 확인 · Python 오류 복구 분기는 미발생", "이번 DatawiseAgent 실행에는 Python 예외가 없어 오류 수정의 전후 비교는 적용되지 않습니다. 11월 19일 복구 사례는 과거 검증 탭에서 따로 확인합니다.", "worker 실행 원본 참조", "operation_id → code hash → 실행 결과"],
    "public-validation": ["DatawiseAgent 공개 출력 검사 통과", "Baseline은 Python 실행 실패로 유효 제출을 만들지 못했습니다. 유효 제출과 숨은 정답 기준의 점수는 별도로 확인합니다.", "public_validation journal", "attempt_id → 검사 결과"],
    submission: ["DatawiseAgent 제출 1건 · Baseline 제출 실패", "최종 선택된 제출물은 해시로 식별합니다. 실패 실행의 중간 파일을 유효 제출로 세지 않습니다.", "submission journal · artifact hash", "attempt_id → submission_id → SHA-256"],
    evaluation: ["DatawiseAgent AUC 0.8957 · F1 0.5935", "Baseline은 채점 불가입니다. 각 1회 검증이므로 하네스의 평균 성능이나 인과 효과를 결론 내리지 않습니다.", "최종 evaluation 기록", "submission hash → evaluator version → score"],
    termination: ["실제 실행 2건 종료 · 준비 실패 이력 별도 보존", "Baseline의 API 호출 전 CLI 실패는 수정 후 재개했으며 실제 모델 호출은 1회입니다. DatawiseAgent의 완료 결과는 재실행하지 않았습니다.", "manifest · termination journal", "run_id → attempt_id → 최종 상태"],
    "artifact-lineage": ["DatawiseAgent 산출물 계보 2건을 기록했습니다.", "앱이 계측한 파일 경계의 생성·검사 관계입니다. 모든 Python 라이브러리 내부 파일 접근을 추적했다는 뜻은 아닙니다.", "artifact_lineage journal", "execution_id → artifact_id → hash"],
    "collector-health": ["관측된 저장 실패 0 · 열린 구간 0", "Relay 23구간·Phoenix 23/23 저장·SDK 2건 수신을 별도로 확인했습니다. 수신 ACK와 hosted UI 렌더링은 다른 검증 단계입니다.", "수집기 heartbeat · export receipt · read-back", "event_id → trace_id / span_id"],
  };
  records.forEach(record => {
    const [brief, explanation, source, join] = updates[record.id];
    if (record.state === "planned") record.state = "saved";
    Object.assign(record, {brief, description: explanation, example: "11월 22일 실제 2회 검증. " + explanation, source, join});
    if (["transport-attempt", "stream-receipt", "attachment", "collector-health"].includes(record.id)) record.short = record.label;
    const labels = {
      "follow-up-responses": ["피드백 후속 응답", "후속 응답 참조"],
      checkpoint: ["코드 체크포인트", "코드 체크포인트"],
      reexecution: ["후속 코드 실행", "후속 실행 참조"],
      "resource-sample": ["CPU·메모리·I/O", "자원 표본"],
    };
    if (labels[record.id]) [record.label, record.short] = labels[record.id];
    record.docs = [["같은 실행의 기록 검증", dashboard], ["Baseline 실행", baseline]];
  });
};
