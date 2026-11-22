/* Same first-screen matrix, with stored projections mapped to actual stages.
 * Cells are references to existing observations, never extra original log types.
 */
(() => {
  const applyOriginal = window.applyLiveTraceVerification;
  window.applyLiveTraceVerification = (tools, records) => {
    applyOriginal?.(tools, records);
    const receipt = ["저장 검증 수치", "/trace-connections/hal-verification.json"];
    const sourceView = ["실행별 원본·수집 도구", "/trace-dashboard.html?run=luna-live-pair-20261122-datawise&view=sources"];
    const baselineView = ["Baseline 원본", "/trace-dashboard.html?run=luna-live-pair-20261122-baseline&view=sources"];
    const historicalView = ["11.19 복구 사례 원본", "/trace-dashboard.html?run=responses-run-79-a1&view=sources"];
    const saved = (id, label, brief, source, join, description, example) => ({id, label, brief, source, join, description, example});
    const phoenix = tools.find(t => t.id === "otel");
    Object.assign(phoenix, {label: "OTel → Phoenix", status: "두 실행 · 23/23 저장 재조회", badge: "실기록 · 23/23", systemStage: 5,
      source: "원본 이벤트 → OTLP → Phoenix 저장 스팬", join: "run_id → trace_id · span_id · parent_span_id",
      brief: "11.22 두 실행의 23스팬을 Phoenix에서 재조회했습니다.",
      description: "요청·모델·실행·제어·종료 구간을 기존 원본 ID에 연결한 메타데이터입니다. Weave 저장 경로는 아래 행에 따로 표시합니다.",
      example: "23스팬은 두 실제 실행의 관측을 투영한 수입니다. 수집·재전송을 추가 모델 호출이나 과제 성공으로 세지 않습니다.",
      columns: ["요청 스팬", "응답 스팬", "실행 스팬", "피드백 참조", "상태 참조", null]});
    delete phoenix.shared;
    const weave = {id: "weave", label: "W&B Weave", role: "replay", confirmed: true, badge: "메타 · 38/38",
      status: "세 저장실행 · 38/38스팬 재조회", source: "OTLP → Weave 저장소 · 메타데이터",
      join: "run_id → trace_id · span_id · parent_span_id", brief: "실행 3·모델 19·Python 16구간의 부모 관계와 입출력 토큰을 대조했습니다.",
      description: "11.22 두 실행과 11.19 복구 사례의 저장 기록 재생입니다. 본문·코드·stdout·stderr는 보내지 않았습니다.",
      example: "38스팬은 추가 모델 호출 38회가 아닙니다. SDK·Phoenix·Weave의 같은 호출 토큰을 다시 더하지 않습니다. 자동 금액·hosted UI는 별도 미확인입니다.",
      docs: [receipt, sourceView, baselineView, historicalView, ["Weave OTLP 공식 문서", "https://docs.coreweave.com/products/wandb/weave/guides/tracking/trace-agents-otel"]],
      columns: [
        saved("identity", "실행 3·부모 연결", "세 실행의 루트와 자식 스팬을 원본 실행 ID에 연결했습니다.", "Weave 저장 스팬 · 로컬 대응표", "run_id → trace_id → parent_span_id", "루트 3개 아래 모델·Python 스팬을 배치했습니다. 지시문이나 전체 입력 본문을 저장한 칸이 아닙니다.", "원본 시각으로 관측을 재생했으며 새 에이전트 실행은 추가하지 않았습니다."),
        saved("model", "모델 19·토큰", "모델 호출 19개의 응답 ID·입출력 토큰을 저장 후 대조했습니다.", "Responses 사용량 → Weave 모델 스팬", "call_id → response_id → span_id", "11.22 두 실행의 10호출과 11.19 복구 사례의 9호출입니다. 공식 추론 요약 본문은 원본 Responses·보호 화면에서 확인합니다.", "같은 response_id의 사용량은 한 번 집계합니다. 캐시·추론 토큰의 모든 Weave 표시나 자동 금액까지 검증한 것은 아닙니다."),
        saved("python", "Python 16구간", "하네스가 실행한 Python 16구간을 메타데이터 스팬으로 연결했습니다.", "실제 Python 관측 → Weave execute_tool 스팬", "operation_id / event_id → span_id", "11.22의 8구간과 과거 복구 사례의 8구간입니다. 하네스 Python이며 native OpenAI tool call로 바꾸지 않았습니다.", "코드·stdout·stderr 본문은 Weave에 전송하지 않았습니다. 원본 또는 아래 Docent 경로에서 구분해 확인합니다."),
        null, null,
        saved("stored", "저장 대조 38/38", "38개 스팬을 다시 읽어 부모 관계·입출력 토큰·구간 상태를 대조했습니다.", "Weave query 응답 · 검증 영수증", "trace_id · span_id → read-back", "수집·재조회 성공과 과제의 유효 제출·점수 달성은 다릅니다. 이 칸은 최종 점수 저장을 뜻하지 않습니다.", "Weave 루트 OK는 저장 기록 투영의 완료입니다. Baseline의 실제 Python 실패는 자식 스팬과 원본 실행 결과에 보존했습니다."),
      ]};
    const docent = tools.find(t => t.id === "viewers");
    Object.assign(docent, {badge: "정제 본문 104", status: "3실행 · 104메시지 재조회", docs: [receipt, sourceView, baselineView, historicalView, ["Docent 공식 저장소", "https://github.com/TransluceAI/docent"]],
      columns: [
        saved("input", "입력 19·지시 18", "요청 19개와 시스템 지시 18개를 정제한 본문으로 보존했습니다.", "요청 원본 → Docent transcript", "event_id · call_id · part → message_index", "세 저장실행에서 수집된 본문이며 API 키·로컬 경로를 정제했습니다. 요청하지 않은 지시문을 새로 만들지 않았습니다.", "정제된 본문과 원본 이벤트 대응을 재조회했습니다. 원본 전체 입출력은 허용된 보호 화면에 보존합니다."),
        saved("response", "응답 본문 19", "실제 모델 응답 19개의 정제 본문을 저장하고 다시 읽었습니다.", "모델 응답 원본 → Docent transcript", "response event_id · part=output → message", "응답을 transcript로 변환한 기록입니다. 내부 CoT를 수집하거나 새로운 응답을 생성한 것이 아닙니다.", "공식 추론 요약은 API가 실제 반환한 범위만 원본에서 확인합니다."),
        saved("python", "코드·출력 16세트", "코드 16·stdout 16·stderr 16개 메시지를 각각 보존했습니다.", "실제 실행 입출력 → Docent transcript", "operation/event_id → code · stdout · stderr", "총 48메시지입니다. 비어 있는 stdout·stderr도 누락과 구분했습니다. native tool call을 만들어 붙이지 않았습니다.", "하네스의 Python 결과를 사용자 문맥으로 옮긴 role mapping을 메타데이터에 명시했습니다."),
        saved("feedback", "후속 입력 참조", "오류가 실린 후속 요청 본문은 같은 요청 transcript를 참조합니다.", "기존 후속 요청 입력 재사용", "실패 event_id → 후속 call_id → input message", "별도의 새 피드백 원본으로 추가 집계하지 않습니다. 첨부 해시·전달 여부의 판정은 기존 하네스·전송 원본 검사를 사용합니다.", "본문에 오류가 들어 있다는 사실만으로 모델이 그 진단을 활용했다고 단정하지 않습니다."),
        saved("repair", "수정 응답 참조", "수정·정리 단계의 응답은 이미 저장한 모델 응답을 원본 ID로 찾습니다.", "기존 모델 응답·실행 결과 재사용", "call_id → response event_id → 다음 실행", "Docent가 자동으로 수정의 효과를 판정한 칸이 아닙니다. rubric 분석과 사람 검토는 아래 후속 행에 따로 표시합니다.", "과거 Python 복구 사례와 11.22 제어 진단 대응을 서로 다른 사례로 유지했습니다."),
        saved("provenance", "104메시지 대조", "3실행·104메시지의 정제 본문과 원본 event_id·part가 일치했습니다.", "Docent 재조회 · 원본/정제본 해시 대응", "agent_run_id → transcript → event_id · part", "지시 18 + 요청 19 + 응답 19 + 코드·출력 48 = 104입니다. 최종 평가 점수나 숨은 정답을 모델 피드백에 추가하지 않았습니다.", "저장 검증까지입니다. Docent 자동 판정·임베딩·사람 검토는 실행하지 않았습니다."),
      ]});
    delete docent.shared;
    tools.splice(tools.indexOf(docent), 0, weave);
    const pending = (id, label, brief, join, description) => ({id, label, state: "planned", brief, join, description,
      source: "후속 구축·검증 대상 · 현재 원본 없음", example: "이 칸은 수집 완료가 아닌 후속 항목입니다. 과거에 관측하지 않은 기록을 새로 만들어 넣지 않습니다."});
    tools.push({id: "next", label: "후속 계측·분석", role: "candidate", badge: "미구현·미실행", status: "별도 구축·검증 필요",
      brief: "변수 경계·행동 판정·자동 금액·운영 이력 통합은 후속입니다.", source: "후속 범위 · 현재 미검증", join: "새 관측·분석 → 원본 event_id 연결 예정",
      description: "현재 확인한 수집 로그와 아직 없는 정보·판정 기능을 분리합니다.", example: "모델 내부 CoT·서버 내부 추론 단계별 시간은 이 API의 공개 관측 범위 밖입니다.",
      docs: [["현재 범위와 한계", "#scope/limits"], ["후속 실행 계획", "#plan/analysis"]],
      columns: [{...pending("operations", "수집 이력 통합", "설정·재전송·검증 영수증은 별도 보존했으며 하나의 타임라인 통합은 미구현입니다.", "수집 작업 ID → 실행 ID 대응 예정", "에이전트 실행 시각과 그 기록을 나중에 재전송한 시각을 구분해야 합니다."), source: "로컬 검증 영수증 존재 · 통합 작업 이벤트 미구현"}, null,
        pending("variables", "변수 경계 계측", "전처리·학습 경계의 변수 상태를 수집하는 전용 계측은 아직 없습니다.", "코드 버전 · operation_id → 경계 상태 예정", "현재는 명시적으로 출력·계측한 값만 확인합니다. 모든 변수·파일 접근·라이브러리 호출을 추적하지 않습니다."), null,
        pending("rubric", "행동 판정·검토", "Docent 자동 rubric 분석·사람 검토는 미실행입니다.", "rubric 버전 → 근거 event_id → 판정 예정", "구조 규칙 검사는 일부 적용했으나 의미 판정이나 수정의 인과 효과를 확정하지 않습니다."),
        pending("cost", "Weave 자동 금액", "원본 사용량은 대조했지만 Weave의 자동 금액 계산은 미검증입니다.", "response_id → 가격 근거 → 추정 비용", "현재의 로컬 추정 비용·실제 청구액·Weave 자동 금액을 서로 구분합니다.") ]});
    const short = {"trial-config": "조건", "request-input": "입력", "queue-events": "배정", "transport-attempt": "HTTP 전송", "model-response": "응답·요약", "stream-receipt": "SSE 수신"};
    records.forEach(record => { if (short[record.id]) record.short = short[record.id]; });
    tools.find(t => t.id === "responses").short = "OpenAI Responses";
    tools.find(t => t.id === "responses").badge = "필수 · 10/10";
    tools.find(t => t.id === "agents-sdk").badge = "필수 · 수신 2건";
    tools.find(t => t.id === "agents-sdk").short = "OpenAI Agents SDK";
    window.traceMatrixProjection = tools.filter(t => ["weave", "viewers", "next"].includes(t.id)).map(t => ({id:t.id, columns:t.columns}));
  };
})();
