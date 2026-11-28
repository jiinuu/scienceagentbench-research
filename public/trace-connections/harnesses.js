(() => {
  const v = window.traceLatest;
  const common = ["trial-config", "request-input", "model-response", "execution-result", "submission", "termination"];
  const definitions = [
    {id: "datawise", label: "DatawiseAgent", status: "우리 ClinTox 적용 · 실측", nodes: ["과제·계획", "셀 코드 생성", "Python 실행", "결과·오류 반환", "상태·재검증", "제출·별도 평가"],
      note: "계획·실행을 점진적으로 진행합니다. 오류가 있을 때만 디버깅·필터링으로 돌아갑니다. 이번 실행에는 오류 복구가 발생하지 않았습니다.",
      ids: (window.traceMapCatalog || []).map(r => r.id).filter(id => !["feedback-reference"].includes(id)), source: ["11.28 실제 실행 근거", "#checks/latest"]},
    {id: "mini", label: "mini-SWE-agent v2", status: "SWE-bench 공통 하네스 · 문헌", nodes: ["지시·메시지 이력", "모델 행동 선택", "bash 행동 실행", "관측을 이력에", "다음 step 반복", "제출·종료"],
      note: "공식 SWE-bench bash-only 모델 비교에 사용됩니다. query → execute_actions → 관측 추가를 반복합니다. 아래 밝은 칸은 공개 trajectory와 대응하는 종류이며 우리 환경에서 실행한 기록이 아닙니다.",
      ids: common, source: ["공식 제어 흐름·trajectory", "https://mini-swe-agent.com/latest/advanced/control_flow/"]},
    {id: "openhands", label: "OpenHands SDK v1", status: "다중 벤치 평가 기반 · 문헌", nodes: ["대화·이벤트 상태", "LLM 행동 선택", "도구·workspace", "observation 이벤트", "상태·문맥 갱신", "완료·평가는 별도"],
      note: "SWE-bench·GAIA 등의 공식 평가 구현이 공개돼 있습니다. Action/Observation 이벤트와 대화 상태를 보존합니다. 밝은 칸은 구조상 대응이며 우리 계정의 OpenHands 수집 완료를 뜻하지 않습니다.",
      ids: [...common, "state-transition", "feedback-reference", "follow-up-responses"], source: ["SDK 논문 §4.2–4.7 · §5.4", "https://arxiv.org/html/2511.03690v2"]},
    {id: "baseline", label: "Baseline", status: "단일 코드 생성 · 실측", nodes: ["과제·조건 입력", "전체 코드 1회 생성", "Python 실행", "출력·오류 보존", "자동 수정 없음", "제출·별도 평가"],
      note: "이번 Baseline은 1호출·1회 코드 실행으로 유효 제출을 만들었습니다. 실행 결과를 받아 모델을 다시 호출하는 자동 복구 루프는 없습니다.",
      ids: ["trial-config", "request-input", "queue-events", "transport-attempt", "model-response", "stream-receipt", "python-execution", "execution-result", "worker-lifecycle", "resource-sample", "public-validation", "submission", "evaluation", "termination", "artifact-lineage", "collector-health"], source: ["Baseline 실제 로그", "/trace-dashboard.html?run=luna-live-pair-20261128-baseline&view=coverage"]},
  ];
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const link = (text, href) => { const n = el("a", text); n.href = href; return n; };
  const options = document.getElementById("harness-options");
  let selected = definitions[0], filter = "original";
  definitions.forEach(h => {
    const button = el("button", undefined, "harness-row"); button.type = "button"; button.dataset.harness = h.id;
    const label = el("span", undefined, "harness-label"); label.append(el("b", h.label), el("small", h.status)); button.append(label);
    h.nodes.forEach((text, index) => { const node = el("span", text, "harness-node"); node.dataset.step = index; button.append(node); });
    button.setAttribute("aria-label", h.label + " 선택 · " + h.status); button.addEventListener("click", () => { location.hash = "methods/harness/" + h.id; }); options.append(button);
  });
  function illuminate() {
    const reference = ["mini", "openhands"].includes(selected.id);
    document.querySelector(".overview-board").dataset.harness = selected.id;
    for (const button of options.children) button.setAttribute("aria-pressed", String(button.dataset.harness === selected.id));
    const caption = document.getElementById("harness-caption");
    caption.replaceChildren(el("span", reference ? "문헌 대응 · 미실행" : "11.28 실제 검증", "harness-mode"), el("span", selected.note), link(...selected.source));
    for (const a of document.querySelectorAll("[data-record]")) a.classList.toggle("is-harness-lit", selected.ids.includes(a.dataset.record));
    for (const a of document.querySelectorAll(".tool-coverage")) a.classList.toggle("is-harness-lit", !reference && selected.id === "datawise");
    for (const row of document.querySelectorAll("#trace-tool-rows tr")) {
      const original = ["responses", "harness", "worker", "evaluator"].includes(row.dataset.toolRow);
      row.dataset.pathHidden = String(row.dataset.toolRow !== "next" && (filter === "original" && !original || filter === "stores" && original));
    }
    for (const b of document.querySelectorAll("[data-path-filter]")) b.setAttribute("aria-pressed", String(b.dataset.pathFilter === filter));
    document.getElementById("saved-count").textContent = reference ? selected.ids.length + "종 구조 대응" : "계측 분류 19종";
    const run = v.runs[selected.id];
    for (const row of document.querySelectorAll("#trace-tool-rows tr")) {
      const badge = row.querySelector(".tool-link small");
      const tool = window.traceToolCatalog.find(t => t.id === row.dataset.toolRow);
      if (!badge || !tool) continue;
      badge.textContent = reference ? "구조 대응 · 미실행" : tool.badge || "실제 확인";
      if (run && tool.id === "responses") badge.textContent = `선택 실행 · ${run.stored_responses}/${run.responses}`;
      if (run && tool.id === "weave") badge.textContent = `선택 메타 · ${run.weave_spans}/${run.weave_spans}`;
      if (run && tool.id === "viewers") badge.textContent = `선택 정제 본문 ${run.docent_messages}`;
      if (run && ["relay", "otel", "agents-sdk"].includes(tool.id)) badge.textContent = "두 실행 합계 · " + tool.badge;
    }
    document.getElementById("planned-count").textContent = reference ? "실측 데이터 아님" : `${run.responses}호출 · SSE ${run.sse_receipts.toLocaleString()}건`;
    document.getElementById("harness-range").textContent = reference ? "밝은 칸: 공개 하네스 기록과 대응 · 흐린 칸: 별도 계측/평가 필요 · 계측 도구를 실제 연결한 상태가 아닙니다" : "밝은 칸: 선택 실행의 관측 범위 · 오류 복구는 미발생 · 원본과 저장·조회를 같은 호출로 연결";
    document.querySelectorAll(".stage small, .stage span").forEach(n => n.classList.toggle("architecture-reference", reference));
  }
  function explainReference() {
    if (!["mini", "openhands"].includes(selected.id)) return;
    const record = window.traceMapCatalog.find(r => r.id === window.traceSelection?.recordId);
    const match = record && selected.ids.includes(record.id);
    document.getElementById("capture-title").textContent = selected.label + (record ? " · " + record.label : " · 수집 경로 대응");
    document.getElementById("capture-status").textContent = match ? "문헌 대응 · 미실행" : "추가 계측 필요";
    document.getElementById("capture-status").dataset.state = "planned";
    document.getElementById("capture-description").textContent = match ? "공개 하네스의 기록을 현재 로그 분류에 대응한 위치입니다. 실제 실험 건수나 저장 성공을 표시한 칸이 아닙니다." : "이 칸의 우리 계측을 해당 하네스에 연결·검증하지 않았습니다. 자동 수집으로 간주하지 않습니다.";
    document.getElementById("capture-source").textContent = selected.id === "mini" ? "공식 DefaultAgent 제어 흐름·serialize/messages" : "SDK 논문 · Action/Observation·ConversationState·EventStore";
    document.getElementById("capture-join").textContent = selected.id === "mini" ? "task → step → action → observation (우리 ID 대응은 제안)" : "conversation → event/action → observation (우리 ID 대응은 제안)";
    document.getElementById("capture-context").textContent = selected.note;
    document.getElementById("capture-example").textContent = "Python worker는 우리 실행기의 이름입니다. 외부 하네스에서는 shell·tool·workspace 경계로 대응합니다. HTTP/SSE·프로세스 자원·최종 평가·첨부 해시 대조는 별도 계측이 필요합니다.";
    document.getElementById("capture-docs").replaceChildren(link(...selected.source));
    document.getElementById("capture-use-text").textContent = "설계·Runner: 필요한 기록 종류를 고른 뒤 실제 실행 경계에 계측을 붙일 위치를 확인합니다.";
  }
  function explainActual() {
    const run = v.runs[selected.id], id = window.traceSelection?.recordId;
    if (!run || !id) return;
    const text = {
      "request-input": `준비 입력 ${run.requests}건과 실제 전송 ${run.wire_bodies}건 대조`,
      "model-response": `저장 응답 ${run.stored_responses}/${run.responses} 재조회 · 공식 요약 반환 ${run.summary_responses}/${run.responses}응답`,
      "stream-receipt": `SSE ${run.sse_receipts.toLocaleString()}건 · 번호 공백·중복·역전 0`,
      "python-execution": `Python ${run.python_executions}구간 실제 실행`,
      "execution-result": `코드·stdout·stderr ${run.python_io_complete}/${run.python_executions}구간 · Python 예외 ${run.python_failures}건`,
      attachment: `결과 첨부 ${run.attachments_verified}개 대조 · 후속 응답 ${run.attachments_with_response}개 확인`,
      "state-transition": `상태 전이 ${run.counts_by_kind.state_transition || 0}건 · 오류 복구 분기 미발생`,
      checkpoint: `코드 체크포인트 ${run.counts_by_kind.checkpoint || 0}건 · 롤백 미검증`,
      submission: "유효 제출 1건 · 선택된 파일 해시 보존",
      evaluation: `AUC ${run.scores.macro_roc_auc.toFixed(4)} · F1 ${run.scores.macro_f1.toFixed(4)} · 단일 실행 결과`,
    }[id];
    if (text) document.getElementById("capture-description").textContent = selected.label + " · " + text;
    document.getElementById("capture-docs").replaceChildren(link("이번 실제 검증", "#checks/latest"), link("선택 실행의 로그", "/trace-dashboard.html?run=" + run.run_id + "&view=coverage"));
  }
  function update() {
    const [view, kind, id] = location.hash.slice(1).split("/");
    if (view === "methods" && kind === "harness") selected = definitions.find(h => h.id === id) || definitions[0];
    const tool = window.traceSelection?.toolId;
    if (view === "methods" && ["tool", "coverage"].includes(kind) && !["responses", "harness", "worker", "evaluator", "next"].includes(tool)) filter = "all";
    illuminate(); explainReference(); explainActual();
  }
  for (const button of document.querySelectorAll("[data-path-filter]")) button.addEventListener("click", () => { filter = button.dataset.pathFilter; illuminate(); explainReference(); explainActual(); });
  addEventListener("hashchange", update); addEventListener("trace-selection", update); update();
  const target = document.getElementById("latest-results");
  const table = el("table", undefined, "audit-table");
  const header = table.createTHead().insertRow(); ["이번 실제 검증", "Baseline", "DatawiseAgent"].forEach(s => header.append(el("th", s)));
  const b = v.runs.baseline, d = v.runs.datawise;
  const rows = [["요청·저장 응답 재조회", `${b.stored_responses}/${b.requests}`, `${d.stored_responses}/${d.requests}`], ["공식 요약 반환 응답", `${b.summary_responses}/${b.responses}`, `${d.summary_responses}/${d.responses} · 2건은 API 미반환`], ["Python 입출력", `${b.python_io_complete}/${b.python_executions}`, `${d.python_io_complete}/${d.python_executions}`], ["Python 오류 / 제어 진단", "0 / 0 · 복구 미발생", "0 / 0 · 복구 미발생"], ["유효 제출 · AUC / F1", `${b.scores.macro_roc_auc.toFixed(4)} / ${b.scores.macro_f1.toFixed(4)}`, `${d.scores.macro_roc_auc.toFixed(4)} / ${d.scores.macro_f1.toFixed(4)}`]];
  const body = table.createTBody(); rows.forEach(row => { const tr = body.insertRow(); row.forEach(s => tr.append(el("td", s))); });
  target.append(table, el("p", "Relay 19구간 · Phoenix 19/19 · SDK 2건 ACK · Weave 15/15 · Docent 38메시지 재조회. SDK·Weave hosted UI와 Docent 자동 판정은 미검증입니다.", "handoff-limit"), el("p", "기존 241개 공개 실행을 유지했습니다. 이번 각 1회 결과로 일반 성능 차이나 복구 효과를 주장하지 않습니다.", "handoff-limit"));
  const detail = el("details", undefined, "proof-detail");
  detail.append(el("summary", "서비스 상태·도구 사용·요약 미반환 범위"), el("p", "11.28 서비스 확인 시점: Phoenix·Docent·로컬 비공개 입출력 서버 HTTP 200. 대상 배치 수집기 heartbeat와 실제 저장·재조회를 확인했습니다. OpenAI native tool call은 0건이며 하네스의 Python 실행 6구간과 구분합니다. DatawiseAgent의 2응답에는 공식 요약이 반환되지 않았고 저장본에서도 같은 상태였습니다."));
  target.append(detail);
})();
