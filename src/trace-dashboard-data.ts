import { z } from "zod";

const scalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const nullable = z.string().nullable();
const bodyPart = z.object({
  text: z.string(), chars: z.number().int().nonnegative(), omittedAt: z.enum(["start", "end"]).nullable(),
});
const costPart = z.object({ tokens: z.number().int().nonnegative(), rate: z.number().nonnegative(), usd: z.number().nonnegative() });
const responseCost = z.object({
  usd: z.number().nonnegative(), responseKey: z.string(), model: z.string(), tier: z.string(),
  longContext: z.boolean(), pricedAt: z.string(),
  parts: z.object({ input: costPart, cached: costPart, write30m: costPart, write12h: costPart, output: costPart }),
});
const traceEvent = z.object({
  id: z.string(), line: z.number().int().positive(), source: z.string(), kind: z.string(),
  call: nullable, stage: nullable, recordedStatus: nullable, recordedKind: z.string().optional(),
  observationId: z.string().optional(),
  status: z.enum(["pass", "fail", "observed", "pending"]),
  intervalStatus: z.enum(["pass", "fail", "observed", "pending"]).optional(),
  at: nullable, durationMs: z.number().nullable(), offsetMs: z.number().nullable(),
  details: z.record(z.string(), scalar), primary: z.boolean(), links: z.array(z.string()),
  bodyRef: z.string().optional(),
  cost: responseCost.optional(),
  body: z.object({
    source: z.string(), origin: z.enum(["saved", "observed", "reconstructed"]),
    parts: z.object({
      code: bodyPart.optional(), stdout: bodyPart.optional(), stderr: bodyPart.optional(),
      input: bodyPart.optional(), system: bodyPart.optional(), output: bodyPart.optional(), instructions: bodyPart.optional(),
    }),
  }).optional(),
  wireRequests: z.array(z.object({
    payload: z.string(), status: z.string(), httpStatus: z.number().nullable(),
  })).optional(),
  reasoningSummary: z.object({
    requestMode: nullable.optional(), count: z.number().int().nonnegative().nullable(),
    fragments: z.array(z.string()).optional(), publicExcerpts: z.array(z.string()).optional(),
  }).optional(),
});
const proof = z.object({ count: z.number(), verified: z.boolean(), link: z.string(),
  note: z.string().optional(),
  mode: z.enum(["archive_projection", "observed_projection"]).optional(), verifiedAt: z.string().optional(),
});
const recoveryCase = z.object({
  request: z.string(), failure: z.string(), feedback: z.string(), attachment: z.string(),
  repair: z.string(), filtered: z.string(), submission: z.string(),
  goalExcerpt: z.string(), failureExcerpt: z.string(), diagnosticExcerpt: z.string(),
  repairExcerpt: z.string(), stdoutExcerpt: z.string(), diagnosticChars: z.number().int().nonnegative(),
  replayedCells: z.number().int().positive(),
});
const harnessSection = z.object({
  label: z.string(),
  rows: z.array(z.object({ label: z.string(), value: z.string() })),
  evidence: z.array(z.object({ label: z.string(), event: z.string(), run: z.string().optional() })),
});
const evidenceAction = z.object({
  eligibility: z.enum(["not_reached", "invalid_evidence", "not_triggered", "required"]),
  feature: nullable, ks: z.number().nullable(), threshold: z.number(),
  recipe: nullable, selected: nullable, applied: z.boolean(), finalVerified: z.boolean(),
  candidates: z.array(z.object({
    id: z.string(), ap: z.number().min(0).max(1), rows: z.number().int().positive(),
    featureCount: z.number().int().positive(),
  })),
  events: z.record(z.string(), z.string()),
});
const candidateSearch = z.object({
  pair: z.string(), mode: z.enum(["first", "search"]), metric: z.string(),
  target: z.number(), evaluation: z.number().nullable(), verified: z.boolean(),
  repeat: z.object({ batch: z.string(), index: z.number().int().positive(), total: z.number().int().positive() }).optional(),
  effortSweep: z.object({
    batch: z.string(), index: z.number().int().positive(), total: z.number().int().positive(),
    reasoningTokens: z.number().int().nonnegative().nullable(), endEvent: nullable, failureReason: nullable,
  }).optional(),
  stop: nullable, stopEvent: nullable,
  rounds: z.array(z.object({
    round: z.number().int().positive(), recipe: z.string(),
    reason: z.object({ recipe: z.string(), candidate: z.string(), score: z.number(), hypothesis: z.string() }).nullable(),
    scores: z.array(z.object({ candidate: z.string(), score: z.number(), rows: z.number().int().positive() })),
    incumbent: z.object({ recipe: z.string(), candidate: z.string(), score: z.number() }),
    improved: z.boolean(), failed: z.boolean(), proposalEvent: nullable, measurementEvent: nullable,
  })),
});
const reactObservation = z.object({
  eventId: z.string(), stage: z.string(), operation: z.string(), ok: z.boolean(),
  reused: z.boolean(), details: z.record(z.string(), scalar),
});
const reactStep = z.object({
  step: z.number().int().positive(), callId: z.string(), responseId: z.string(), stage: z.string(),
  sourceEvent: z.string(), thought: z.string(), thoughtSource: z.literal("assistant_output.thought"),
  action: z.record(z.string(), z.string()), observations: z.array(reactObservation),
  officialSummary: z.array(z.string()), request: z.string(), response: z.string(),
  executions: z.array(z.object({
    id: z.string(), stage: z.string(), operation: z.string(), code: z.string(),
    stdout: z.string(), stderr: z.string(), result: z.string(),
    adapterCode: z.string().optional(),
    stdoutStatus: z.enum(["captured", "not_returned_on_timeout", "not_returned_on_worker_failure"]).optional(),
    workerStderr: z.string().optional(),
  })),
  nextRequest: z.object({
    callId: z.string(), trajectoryIndex: z.number().int().nonnegative(), verified: z.boolean(),
    transmittedStep: z.string(), body: z.string(),
    performanceFeedback: z.string().optional(),
  }).nullable(),
});
const traceRun = z.object({
  id: z.string(), name: z.string(), group: z.string(),
  captureAudit: z.object({
    verified: z.boolean(), checkedAt: z.string(), requests: z.number(), responses: z.number(),
    wireBodies: z.number(), storedResponses: z.number(), pythonExecutions: z.number(), pythonBodies: z.number(),
    pythonFailures: z.number(), pythonRepairs: z.number(), summaryResponses: z.number(), summaryFragments: z.number(),
    controllerFeedback: z.number(), controllerRequests: z.number(), sseEvents: z.number(), streamsVerified: z.boolean(),
    openSpans: z.number(), failedWrites: z.number(), preflightFailures: z.number(), auc: z.number().nullable(),
    note: z.string(), evidence: z.object({ request: nullable, response: nullable, python: nullable, controller: nullable, stream: nullable }),
  }).optional(),
  harnessVersion: z.string().optional(),
  harnessDetails: z.array(harnessSection).min(1).optional(),
  evidenceAction: evidenceAction.optional(),
  candidateSearch: candidateSearch.optional(),
  publicId: z.string().optional(),
  recoveryCase: recoveryCase.optional(),
  reactTrace: z.object({
    pairId: z.string(), runIndex: z.number().int().positive(), protocol: z.string(), steps: z.array(reactStep).min(1),
    codePolicy: z.literal("model_generated").optional(),
    finalReplay: z.object({selectedRound: z.number().int().positive(), id: z.string(), stage: z.string(),
      operation: z.string(), code: z.string(), stdout: z.string(), stderr: z.string(), result: z.string(), adapterCode: z.string().optional(),
      stdoutStatus: z.enum(["captured", "not_returned_on_timeout", "not_returned_on_worker_failure"]).optional(), workerStderr: z.string().optional()}).optional(),
  }).optional(),
  performanceLoop: z.object({
    metric: z.literal("validation_macro_f1"), target: z.number(), window: z.number(), minimumGain: z.number(), maxCandidates: z.number(),
    stopReason: z.string(), goalMet: z.boolean(), testGoalMet: z.boolean(), feedbackRequests: z.number(), selectedRound: z.number(),
    rounds: z.array(z.object({
      round: z.number(), score: z.number().nullable(), bestScore: z.number().nullable(),
      windowAnchor: z.number().nullable(), windowGain: z.number().nullable(), decision: z.string(), evaluationEvent: z.string(),
    })),
  }).optional(),
  experiment: z.object({ id: z.string(), name: z.string(), attempt: z.number().int().positive() }).optional(),
  outcome: z.enum(["passed", "recovered", "failed", "pending"]),
  condition: z.object({ harness: nullable, input_level: nullable, effort: nullable, reasoning_mode: nullable, model: nullable }),
  elapsedMs: z.number(), calls: z.number(), events: z.array(traceEvent),
  feedback: z.array(z.object({
    origin: nullable, attachment: z.string(), response: nullable, status: z.string(), exactFailure: z.boolean(),
  })),
  proof: z.record(z.string(), proof),
  verification: z.object({
    responseLinks: z.number().optional(), workerPairs: z.number().optional(),
    duplicates: z.number().optional(), openSpans: z.number().optional(), problems: z.number().optional(),
    streams: z.record(z.string(), z.object({
      received: z.number(), sequence_gaps: z.number().nullable(), duplicate_receipts: z.number().nullable(),
      terminal: z.string(),
    })).optional(),
  }),
  issues: z.array(z.object({ code: z.string(), evidence: z.string() })),
  firstFailure: nullable, submission: nullable, valid: z.boolean().nullable(), f1: z.number().nullable(),
  task: z.string().optional(),
  metrics: z.object({ averagePrecision: z.number().min(0).max(1), rocAuc: z.number().min(0).max(1) }).nullable().optional(),
});
const repeatSeries = z.object({
  version: z.string(),
  members: z.array(z.object({
    repeat: z.number().int().positive(), run: nullable,
    ap: z.number().min(0).max(1).nullable(), auc: z.number().min(0).max(1).nullable(),
    eligible: z.number().int().nonnegative().nullable(), recurrences: z.number().int().nonnegative().nullable(),
    rejectEvent: nullable.optional(),
  })),
});
const repeatComparison = z.object({
  id: z.string(), title: z.string(), series: z.tuple([repeatSeries, repeatSeries]),
});
const agentsApiComparison = z.object({
  id: z.string(), model: z.string(), effort: z.string(), repeats: z.number(),
  pricedAt: z.string(), pricingSource: z.string(), notes: z.array(z.string()),
  isolation: z.object({ limitation: z.string(), preservedFiles: z.number(), excludedAttempts: z.number() }).optional(),
  tasks: z.array(z.object({
    task: z.string(), label: z.string(), metric: z.string(), target: z.number(), comparisonDelta: z.number(),
    rows: z.object({ train: z.number(), validation: z.number(), test: z.number() }),
    arms: z.array(z.object({
      run: z.string(), label: z.string(), kind: z.string(), score: z.number(), valid: z.boolean(),
      calls: z.number(), elapsed: z.number(), failures: z.number(), recoveries: z.number(),
      usage: z.object({ input_tokens: z.number(), cached_tokens: z.number(), output_tokens: z.number() }),
      cost: z.object({ usd: z.number(), cacheWriteKnown: z.boolean(), maxUsd: z.number().optional(),
        uncachedEquivalentUsd: z.number().optional() }), hostedReferenceUsd: z.number().optional(),
      cache: z.object({ effective: z.enum(["disabled", "unavailable"]), verifiedCalls: z.number(),
        freshState: z.boolean(), evidence: z.string() }).optional(),
    })),
    failures: z.array(z.object({
      label: z.string(), before: z.string(), after: z.string(), explanation: z.string(), exactFeedback: z.boolean(),
      failure: nullable, repair: nullable, verified: nullable, feedback: nullable,
    })),
    history: z.array(z.object({
      round: z.number(), recipe: z.string(), reason: z.string(), improved: z.boolean(), event: z.string(),
      incumbent: z.object({ recipe: z.string(), candidate: z.string(), score: z.number() }),
      scores: z.array(z.object({ candidate: z.string(), score: z.number() })),
    })),
    validation_differences: z.array(z.object({ recipe: z.string(), candidate: z.string(), native: z.number(), reference: z.number() })),
  })),
});
export const snapshotSchema = z.object({
  version: z.literal(1), scope: z.enum(["sample", "workspace"]),
  captureProfile: z.object({ enabled: z.boolean(), streaming: z.boolean(), platformLogs: z.boolean(), checkedAt: nullable }).optional(),
  groups: z.array(z.object({ id: z.string(), label: z.string() })),
  costCohort: z.array(z.number().nonnegative()).optional(),
  recommendedRun: z.string(), createdAt: z.string(), runs: z.array(traceRun).min(1),
  repeatComparisons: z.array(repeatComparison).optional(),
  agentsApiComparisons: z.array(agentsApiComparison).optional(),
  reactEffortStudies: z.array(z.object({
    id: z.string(), label: z.string(), repetitions: z.number().int().positive(), fixedCondition: z.string(),
    pairs: z.array(z.object({ effort: z.string(), runIds: z.array(z.string()).min(1), reusedExisting: z.boolean() })),
  })).optional(),
});
export type Snapshot = z.infer<typeof snapshotSchema>;
export type Run = z.infer<typeof traceRun>;
export type TraceEvent = z.infer<typeof traceEvent>;
export type RepeatComparison = z.infer<typeof repeatComparison>;
export type AgentsApiComparison = z.infer<typeof agentsApiComparison>;

export const statusLabels = { passed: "통과", recovered: "복구 후 통과", failed: "실패", pending: "종료 미확인" };
export const stageLabels: Record<string, string> = {
  setup: "도구 등록", goal: "수치 목표 확정", explore: "사전 탐색",
  plan: "계획", plan_review: "계획 심사", execute: "실행", debug: "디버깅", filter: "수정 정리", final: "최종 재실행",
  action_compare: "후보 검증", action_decision: "결과 판정", action_apply: "선택 반영",
  candidate_search: "다음 후보 탐색",
};
const eventLabels: Record<string, string> = {
  performance_evaluation: "검증 F1 평가", performance_stop: "성능 기준 종료", react_thought: "ReAct Thought", validation_result: "출력 검증 결과",
  agents_generation: "Agents API 모델 생성", agents_command: "호스팅 명령 실행", budget_verification: "예산 사후 검증",
  cache_policy_verification: "캐시·세션 격리 검증",
  trial_config: "실행 조건", queue_event: "작업 배정", request_input: "모델 요청",
  model_call: "모델 호출", model_response: "모델 응답", model_error: "모델 오류",
  transport_attempt: "HTTP 전송", stream_receipt: "SSE 수신", stream_end: "스트림 종료",
  response_retrieval: "저장 응답 재조회", python_execution: "Python 실행", execution_result: "실행 결과",
  worker_lifecycle: "워커 상태", resource_sample: "자원 표본", attachment: "피드백 전달",
  plan_tool_observation: "도구 관찰", plan_proposal: "계획 제안", plan_review: "Luna 계획 심사", plan_guard: "계획 검증 결과",
  tool_defined: "도구 계약 등록", tool_selected: "Luna 도구 선택", goal_frozen: "수치 목표 확정",
  preparation_ready: "근거 메모리 통과", preparation_blocked: "사전 준비 중단",
  exploration_feedback: "탐색 보완 요청", goal_evaluation: "수치 목표 검증",
  evidence_action_required: "관측으로 비교 확정", evidence_action_checked: "비교 조건 확인",
  evidence_action_planned: "비교 계획 승인", evidence_action_compared: "후보 검증 완료",
  evidence_decision: "검증 결과로 후보 선택", evidence_decision_rejected: "선택 기준 검사 실패",
  evidence_action_applied: "선택한 설정 적용", evidence_action_verified: "최종 산출물에서 반영 확인",
  evidence_action_failed: "비교 또는 적용 실패",
  candidate_search_proposed: "다음 후보 선택 근거", candidate_search_measured: "후보 측정과 최고 후보 보존",
  candidate_search_selected: "보존한 최고 후보 적용", candidate_search_stopped: "탐색 종료 판단",
  candidate_search_rejected: "후보 근거 검사 실패", candidate_search_request_failed: "후보 요청 실패",
  state_transition: "단계 전환", checkpoint: "코드 체크포인트", controller_feedback: "하네스 진단",
  public_validation: "공개 스키마 검증", artifact_lineage: "예측 파일 변경", artifact_check: "산출물 검사",
  submission: "최종 제출", evaluation: "점수 평가", termination: "실행 종료",
  collector_health: "수집기 상태", span_start: "구간 시작", span_end: "구간 종료",
};
const queueLabels: Record<string, string> = {
  queued: "대기열에 등록", assigned: "실행 슬롯 배정", runner_started: "자식 프로세스 시작",
  runner_exited: "자식 프로세스 종료", record_reused: "기존 기록 사용",
};
export const issueLabels: Record<string, string> = {
  native_command: "호스팅 명령 실패",
  controller: "하네스 제어 피드백",
  python: "Python 실행 실패", validation: "공개 스키마 검사 실패",
  plan_reference: "관찰 참조 오분류",
  transport: "HTTP 전송 실패", model: "API 응답 문제", evaluation: "평가 오류",
  scheduler: "실행 프로세스 종료 오류", termination: "정상 완료 없이 종료",
};
export const sourceFields: Record<string, string> = {
  input_scope: "공개된 모델 입력 범위", generated_calls: "모델 생성 스팬 수", model: "모델", effort: "추론 강도",
  event_type: "이벤트 유형", sequence_number: "수신 순번", input_tokens: "입력 토큰",
  output_tokens: "출력 토큰", reasoning_tokens: "추론 토큰", cached_input_tokens: "캐시 적중 토큰",
  summary_fragments: "추론 요약 조각", request_id: "서버 요청 ID", response_id: "응답 ID",
  client_request_id: "클라이언트 요청 ID", http_status: "HTTP 상태", error_type: "오류 유형",
  max_output_tokens: "최대 출력 토큰", requested_summary: "요약 요청", streaming: "SSE 사용",
  output_types: "응답 항목 유형", returned_tool_count: "응답에 명시된 도구 수", service_tier: "API 서비스 등급",
  incomplete_reason: "미완료 사유", total_tokens: "전체 토큰",
  first_sequence: "첫 수신 순번", sequence_gaps: "누락 순번 수", duplicate_receipts: "중복 수신 수", out_of_order: "순서 역전",
  cpu_seconds: "누적 CPU 초", rss_bytes: "메모리 RSS 바이트", read_bytes: "읽기 바이트", write_bytes: "쓰기 바이트",
  input_index: "후속 입력 순번", field: "후속 입력 필드", schema_passed: "공개 형식 통과",
  tool_id: "도구 ID", plan_score: "심사 점수", plan_threshold: "통과 기준",
  tool_kind: "도구 유형", tool_contract_passed: "도구 출력 계약 통과", evidence_count: "저장 근거 수",
  exploration_calls: "탐색 호출", validation_ap: "검증 AP", target_validation_ap: "목표 검증 AP",
  target_submission_rows: "목표 제출 행", submission_rows: "검증된 제출 행", goal_met: "수치 목표 달성",
  validation_predictions_passed: "검증 예측 형식 통과",
  returncode: "프로세스 종료 코드", failed_writes: "기록 쓰기 실패 수", artifact_hash: "산출물 해시",
  macro_f1: "Macro-F1", average_precision: "불량 AP", roc_auc: "ROC-AUC",
  store: "서버 저장", received: "수신 수", accepted_cells: "채택 셀 수",
  worker_id: "워커 ID", operation: "실행 종류",
  execution_mode: "실행 방식", elapsed_ms: "실행 소요", timeout_seconds: "시간 제한",
  timed_out: "시간 초과", code_chars: "코드 문자 수", process_returncode: "실제 프로세스 종료 코드",
  failure_kind: "종료 원인", epoch: "워커 세대",
  artifact_status: "결과 파일 상태", before: "실행 전 파일 상태", after: "실행 후 파일 상태",
  verified_repairs: "검증된 복구 수", killed: "강제 종료",
  reason: "종료 사유", stdout_chars: "표준 출력 문자 수", stderr_chars: "오류 출력 문자 수",
  atof_scope: "Relay 구간 확인", atof_line: "Relay ATOF 원본 행", atof_id: "Relay 구간 ID",
  atof_parent: "Relay 상위 ID",
};

export function eventLabel(event: TraceEvent) {
  if (event.kind === "queue_event") return queueLabels[event.recordedStatus ?? ""] ?? eventLabels.queue_event;
  if (event.kind === "attachment" && event.details.field === "/plan_memory") return "계획 메모리 전달";
  if (event.kind === "attachment" && event.details.field === "/action_requirement") return "비교 조건 전달";
  if (event.kind === "attachment" && event.details.field === "/action_comparison") return "후보 검증 결과 전달";
  if (event.kind === "attachment" && event.details.field === "/search_state") return "검증 기록을 다음 후보 판단에 전달";
  if (event.kind === "attachment" && event.details.field === "/preparation_memory") return "탐색 근거 전달";
  if (event.kind === "span_end" && typeof event.details.operation === "string") {
    return (eventLabels[event.details.operation] ?? event.details.operation) + " 종료";
  }
  return eventLabels[event.kind] ?? event.kind;
}

export function stageLabel(stage: string | null) {
  return stage ? stageLabels[stage] ?? stage : "—";
}

export function conditionLabel(run: Run) {
  const { input_level, effort, reasoning_mode, model } = run.condition;
  return [run.candidateSearch || run.condition.harness === "agents_api" ? model : null, input_level?.replace("level_", "L").toUpperCase(), effort, reasoning_mode]
    .filter(Boolean).join(" · ");
}

export function harnessLabel(run: Run) {
  const name = run.condition.harness;
  if (name === "react") return "ReAct";
  if (name === "agents_api") return "OpenAI Agents API";
  if (run.group === "queue" || run.name.endsWith("-queue")) return "스케줄러 검증";
  if (run.group === "transport") return "Luna API 전송 검증";
  if (name === "reference") return "로지스틱 회귀 참조";
  return name === "datawise" ? "DatawiseAgent" : name === "baseline" ? "Baseline" : name === "luna-probe" ? "Luna API" : name ?? "실행 기록";
}

export function elapsed(ms: number | null) {
  if (ms === null) return "—";
  if (ms < 1000) return ms + " ms";
  if (ms < 60_000) return (ms / 1000).toFixed(2) + "초";
  return Math.floor(ms / 60_000) + "분 " + Math.floor(ms / 1000 % 60) + "초";
}

export function firstEvent(run: Run) {
  return run.firstFailure ?? run.events.find(event => event.kind === "model_call" || event.kind === "request_input")?.id ?? run.events[0]?.id ?? "";
}

export function executionIdentity(run: Run) {
  if (run.experiment) return run.experiment;
  const attempt = /^(.+)-a([1-9][0-9]*)$/.exec(run.name);
  return { id: run.group + "/" + (attempt?.[1] ?? run.name), name: attempt?.[1] ?? run.name, attempt: Number(attempt?.[2] ?? 1) };
}

export function executionGroups(runs: Run[]) {
  const groups = new Map<string, { id: string; name: string; attempts: Run[] }>();
  for (const run of runs) {
    const { id, name } = executionIdentity(run);
    const current = groups.get(id) ?? { id, name, attempts: [] };
    current.attempts.push(run);
    groups.set(id, current);
  }
  for (const group of groups.values()) {
    group.attempts.sort((a, b) => executionIdentity(b).attempt - executionIdentity(a).attempt);
  }
  return [...groups.values()];
}

type LogGroup = { id: string; label: string; events: TraceEvent[]; problems: number; stage: string | null };
export function logGroups(run: Run) {
  const groups = new Map<string, LogGroup>();
  const issues = new Set(run.issues.map(item => item.evidence));
  let beganCalls = false;
  for (const event of run.events) {
    const id = event.call ?? (beganCalls ? "final" : "setup");
    if (event.call) beganCalls = true;
    const label = event.call?.replace(/^call-/, "호출 ").replace(/^command-/, "명령 ").replace(/^generation-/, "생성 ") ?? (beganCalls ? "마무리·채점" : "실행 준비");
    const group = groups.get(id) ?? { id, label, events: [], problems: 0, stage: null };
    group.events.push(event);
    if (issues.has(event.id)) group.problems++;
    group.stage ??= event.stage;
    groups.set(id, group);
  }
  return [...groups.values()];
}

export function logLabel(event: TraceEvent) {
  if (event.recordedKind === "span_start" && event.kind !== "span_start") return eventLabel(event) + " 시작";
  if (event.kind === "execution_result" && typeof event.details.operation === "string") {
    return (eventLabels[event.details.operation] ?? "실행") + " 결과";
  }
  if (event.kind === "transport_attempt") {
    if (event.recordedStatus === "started") return "HTTP 전송 시도";
    if (event.details.http_status) return "HTTP 응답 헤더";
    return "HTTP 응답 미수신";
  }
  if (event.recordedKind === event.kind && ["python_execution", "public_validation", "evaluation"].includes(event.kind)) {
    return eventLabel(event) + (event.recordedStatus === "started" ? " 시작" : " 결과");
  }
  return eventLabel(event);
}

export function reasoningSummaryCount(event: TraceEvent) {
  const recorded = event.details.summary_fragments;
  return event.reasoningSummary?.count ?? (typeof recorded === "number" ? recorded : null);
}

export function problemLabel(run: Run, event: TraceEvent) {
  if (run.group === "kamp" && event.details.http_status === 401) return "OpenAI 인증 실패 · HTTP 401";
  const issue = run.issues.find(item => item.evidence === event.id);
  if (typeof event.details.http_status === "number" && event.details.http_status >= 400) {
    return "HTTP " + event.details.http_status + " 응답";
  }
  if (event.recordedStatus === "incomplete" || event.recordedStatus === "response.incomplete") return "모델 응답 미완료";
  return issueLabels[issue?.code ?? ""] ?? eventLabel(event);
}

export function eventGroup(event: TraceEvent): "model" | "worker" | "proof" | "flow" {
  const kind = (event.kind === "span_end" || event.kind === "execution_result") && typeof event.details.operation === "string"
    ? event.details.operation : event.kind;
  if (["request_input", "model_call", "model_response", "model_error", "stream_receipt", "stream_end", "transport_attempt", "response_retrieval", "agents_generation"].includes(kind)) return "model";
  if (["python_execution", "execution_result", "worker_lifecycle", "resource_sample", "agents_command"].includes(kind)) return "worker";
  if (["validation", "public_validation", "evaluation", "submission", "artifact_check", "artifact_lineage"].includes(kind)) return "proof";
  return "flow";
}

export function eventOutcome(event: TraceEvent) {
  const status = event.recordedStatus;
  if (status === "goal_below_target") return "목표 미달";
  if (event.kind === "plan_guard" || event.kind === "plan_review") {
    if (status === "rejected") return "반려";
    if (status === "accepted") return "승인";
  }
  if (event.status === "fail") return "실패";
  if (event.kind === "attachment") return status === "excluded" ? "제외" : "첨부";
  if (event.kind === "queue_event") return "관측";
  if (event.status === "pass") return "완료";
  if (event.status === "pending") return "미확인";
  if (status === "rollback") return "롤백";
  if (status === "accepted") return "채택";
  return "관측";
}

export function safeLink(value: string) {
  try {
    const url = new URL(value, "https://scienceagentbench-research.vercel.app");
    return (url.origin === "https://platform.openai.com" ||
      (url.origin === "https://scienceagentbench-research.vercel.app" && url.pathname.startsWith("/trace-connections/")) ||
      (url.origin === "http://127.0.0.1:6006" && url.pathname.startsWith("/projects/"))) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

type Check = { name: string; value: string; tone: "pass" | "fail" | "pending"; evidence?: string };
export function checksFor(run: Run): Check[] {
  if (run.condition.harness === "agents_api") return [
    { name: "네이티브 생성 기록", value: `${run.calls}개 스팬`, tone: "pass", evidence: "generation-1" },
    { name: "명령 실행", value: `${run.verification.workerPairs ?? 0}건 · 실패 ${run.issues.length}건`, tone: run.valid ? "pass" : "pending", evidence: run.firstFailure ?? undefined },
    { name: "최종 제출·채점", value: run.valid ? "독립 평가 통과" : "미확인", tone: run.valid ? "pass" : "pending", evidence: run.submission ?? undefined },
    { name: "후속 모델 입력", value: "시스템 지침만 공개", tone: "pending", evidence: "generation-1" },
  ];
  const responseCount = run.events.filter(e => e.kind === "model_response").length;
  const modelError = run.events.find(e => e.kind === "model_error");
  const workerError = run.events.find(e => e.id === run.issues.find(item => item.code === "python")?.evidence);
  const validationError = run.events.find(e => e.id === run.issues.find(item => item.code === "validation")?.evidence);
  const evaluation = run.events.filter(e => (e.kind === "evaluation" || e.details.operation === "evaluation") && e.status === "pass").at(-1);
  const responseLinks = run.verification.responseLinks ?? 0;
  const incomplete = !run.calls || !responseCount || responseLinks !== responseCount;
  const responseCheck: Check = modelError
    ? { name: "호출의 응답 관측", value: "오류 종료 기록", tone: "fail", evidence: modelError.id }
    : { name: "호출의 응답 관측", value: responseCount ? responseLinks + "/" + responseCount + " ID 대조" : "응답 기록 없음",
        tone: incomplete ? "pending" : "pass", evidence: run.events.find(e => e.kind === "model_response")?.id };
  const workerCheck: Check = workerError
    ? { name: "Python 실행 결과", value: "실행 실패 관측", tone: "fail", evidence: workerError.id }
    : { name: "Python 실행 결과", value: "실행 종료 확인", tone: "pass",
        evidence: run.events.find(e => (e.kind === "python_execution" || e.details.operation === "python_execution") && e.status === "pass")?.id };
  if (!workerCheck.evidence) {
    workerCheck.value = "실행 기록 없음";
    workerCheck.tone = "pending";
  }
  const publication: Check = run.valid === true
    ? { name: "최종 제출·채점", value: "공개 검증 통과", tone: "pass", evidence: run.submission ?? evaluation?.id }
    : { name: "최종 제출·채점", value: validationError ? "공개 검증 실패" : "유효 제출 미확인",
        tone: validationError ? "fail" : "pending", evidence: validationError?.id };
  return [responseCheck, workerCheck, publication];
}

function alignable(run: Run) {
  return run.events.filter(e => e.primary && e.kind !== "queue_event" && e.kind !== "termination");
}

function signature(event: TraceEvent) {
  const kind = event.kind === "request_input" ? "model_call" : event.kind;
  const effect = event.kind === "state_transition" ? event.details.next_state ?? event.details.next_stage : event.intervalStatus ?? event.status;
  return [kind, event.stage ?? "", effect ?? ""].join("/");
}

export function comparePaths(run: Run, peer: Run) {
  const a = alignable(run), b = alignable(peer);
  const width = b.length + 1;
  const table = new Uint32Array((a.length + 1) * width);
  const aa = a.map(signature), bb = b.map(signature);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const k = i * width + j;
      table[k] = aa[i] === bb[j] ? table[k + width + 1] + 1 : Math.max(table[k + 1], table[k + width]);
    }
  }
  const first = aa.findIndex((value, i) => value !== bb[i]);
  const pivot = first < 0 && a.length !== b.length ? a.length : first;
  return { common: table[0], count: a.length, otherCount: b.length, left: a[pivot], right: b[pivot] };
}

export function relatedRuns(all: Run[], run: Run) {
  const { input_level, effort, reasoning_mode, model } = run.condition;
  const fixedKampTask = run.group === "kamp" && run.task;
  if ((!input_level && !fixedKampTask) || !effort || !reasoning_mode || !model) return [];
  const identity = executionIdentity(run).id;
  return all.filter(r => executionIdentity(r).id !== identity && r.group === run.group && r.condition.input_level === input_level
    && (!fixedKampTask || r.task === run.task)
    && r.condition.effort === effort && r.condition.reasoning_mode === reasoning_mode && r.condition.model === model)
    .sort((a, b) => Number(a.condition.harness === run.condition.harness) - Number(b.condition.harness === run.condition.harness));
}

export function issuesFor(runs: Run[]) {
  const result = new Map<string, { run: Run; evidence: string }[]>();
  for (const run of runs) {
    for (const issue of run.issues) {
      const matches = result.get(issue.code) ?? [];
      if (!matches.some(item => executionIdentity(item.run).id === executionIdentity(run).id)) {
        matches.push({ run, evidence: issue.evidence });
      }
      result.set(issue.code, matches);
    }
  }
  return Array.from(result, ([code, matches]) => ({ code, matches })).sort((a, b) => b.matches.length - a.matches.length);
}
