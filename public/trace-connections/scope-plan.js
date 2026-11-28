(() => {
  const dashboard = "/trace-dashboard.html?run=luna-live-pair-20261128-datawise&view=sources";
  const docs = {
    responses: ["Responses API", "https://developers.openai.com/api/reference/resources/responses/methods/retrieve"],
    reasoning: ["공식 추론 요약", "https://developers.openai.com/api/docs/guides/reasoning#reasoning-summaries"],
    agents: ["Agents SDK Tracing", "https://openai.github.io/openai-agents-python/tracing/"],
    relay: ["NVIDIA NeMo Relay", "https://docs.nvidia.com/nemo/relay/latest/about-nemo-relay/overview"],
    otel: ["OpenTelemetry", "https://opentelemetry.io/docs/concepts/signals/traces/"],
    weave: ["Weave OTLP", "https://docs.coreweave.com/products/wandb/weave/guides/tracking/trace-agents-otel"],
    docent: ["Docent", "https://transluce.org/docent"],
    hal: ["HAL §2–3·A2·A7", "https://arxiv.org/html/2510.11977"],
    langsmith: ["LangSmith", "https://docs.langchain.com/langsmith/trace-openai"],
    langfuse: ["Langfuse", "https://langfuse.com/docs/observability/overview"],
  };
  const steps = [
    {id: "freeze", title: "기준 기록 고정", state: "done", answer: "서로 다른 문제를 담은 기존 세 실행을 원본 ID와 해시로 고정했습니다.",
      evidence: "11.22 Baseline 특징값 실패 · 11.22 DatawiseAgent 제어 진단 · 11.19 실제 Python 오류 복구",
      gate: "원본 변경 없음, 실험·호출·Python 실행의 단위를 각각 설명할 수 있음",
      detail: "11.19 기록을 오늘 새로 실행한 것으로 표시하지 않습니다. 기존 실험 결과와 스냅샷의 보존을 대조했습니다.", link: ["기준 실행의 근거", "#checks/live"]},
    {id: "openai", title: "OpenAI·실행 관측", state: "done", answer: "Responses와 Agents SDK를 필수로 유지하고 실제 전송·응답·Python 입출력을 연결했습니다.",
      evidence: "저장 응답 10/10 · 공식 요약 9개 · SSE 5,002건 · Python 입출력 8/8 · SDK 2트레이스 수신",
      gate: "준비 입력·실제 전송·응답 ID 일치, 구간 누락·중복과 요약 미반환을 구별",
      detail: "검증 분모는 11.22 두 실행입니다. SDK 수신 ACK와 hosted UI 표시는 다릅니다. 이번 DatawiseAgent의 Python 오류 복구 분기는 미발생이며 제어 진단 대응과 구분합니다.", link: ["실제 호출·실행 검증", "#checks/live"]},
    {id: "hal", title: "HAL 저장 연결", state: "done", answer: "같은 관측을 Weave 메타데이터와 로컬 Docent 정제 transcript로 저장·재조회했습니다.",
      evidence: "Relay 23구간 · Phoenix 23/23스팬 · Weave 38/38스팬 · Docent 3실행·104메시지",
      gate: "실행·부모 관계·사용량, 정제 본문과 원본 event_id·part가 재조회 결과와 일치",
      detail: "Phoenix는 기존 두 실행, Weave·Docent는 세 저장실행 기준입니다. Weave에는 본문을 보내지 않았습니다. Docent에는 요청·응답·코드·stdout·stderr의 정제 본문을 보존했습니다. 신규 모델 호출은 0회입니다. 전체 수집기 작업 타임라인과 미래 실행의 HAL 자동 동기화는 아직 미구현·미검증입니다.", link: ["HAL 저장 검증", "#checks/hal"]},
    {id: "analysis", title: "행동·오류 분석", state: "partial", answer: "원본에 연결한 결정적 검사는 적용했습니다. Docent 자동 판정과 사람 검토는 남아 있습니다.",
      evidence: "실제 Python 실패와 하네스 제어 진단 분리 · 본문 존재·ID·첨부 관계의 구조 검사",
      gate: "rubric 버전·적용 조건·근거 이벤트·판정자를 고정하고 정상·위반·미확인을 표본 검토",
      detail: "TRAIL·AgentRx를 참고한 구조 검사이며 논문의 전체 판정기를 재현한 것은 아닙니다. 먼저 분석 모델·건수·예산을 고정하고 분석 비용을 과제 수행 비용과 분리해야 합니다. 원본 단서만으로 수정의 인과 효과를 확정하지 않습니다.", link: ["논문 방법과 구현 차이", "#literature"]},
    {id: "boundaries", title: "변수 경계 계측", state: "pending", answer: "전처리 직후·학습 직전의 변수 상태를 기록하는 계측은 아직 추가하지 않았습니다.",
      evidence: "현재는 실행 코드·stdout·stderr와 프로세스 자원 표본까지 확보",
      gate: "허용한 경계의 shape·dtype·NaN/Inf·행 정렬을 코드·operation_id에 연결하고 수집 오버헤드 기록",
      detail: "Revisit의 실행 상태 계측을 참고할 계획입니다. 과거에 출력하지 않은 변수 값은 복원할 수 없습니다. 관측만 하는 조건과 그 정보를 모델에 다시 주는 조건은 나눠야 합니다.", link: ["지금 확인할 수 없는 정보", "#scope/limits"]},
    {id: "rerun", title: "통합 실제 확인", state: "pending", answer: "HAL과 후속 계측까지 함께 켠 새로운 작은 실험은 아직 실행하지 않았습니다.",
      evidence: "현재 확인은 기존 실제 세 기록의 재생·저장 검증이며 새 모델 호출 0회",
      gate: "작은 Baseline·DatawiseAgent 실행에서 발생한 필수 이벤트가 원본·수신·재조회까지 연결됨",
      detail: "앞 단계 검증 후 실행 조건·예산을 고정해 각 1회부터 확인합니다. 없는 오류·추론 요약·native tool call을 검증용으로 만들어 넣지 않습니다. 이 계획지도 갱신으로 새 실험을 시작하지 않습니다.", link: ["현재 확보 범위부터 확인", "#scope/records"]},
  ];
  const latestSteps = {
    freeze: {answer: "11.28 두 실행의 원본 ID·해시를 고정하고 기존 640회·두 80회·11.22 기록을 보존했습니다.", evidence: "Luna low · standard · Level 3 · 각 1회 · 과거 복구 사례는 별도 보존", link: ["최신 실제 검증", "#checks/latest"]},
    openai: {evidence: "저장 응답 7/7 · 요약 1/1 및 4/6응답 · SSE 4,458건 · Python 6/6 · SDK 2건 ACK", detail: "11.28 두 실제 실행입니다. 요약 2건 미반환과 미수집을 구분합니다. SDK hosted UI는 별도 미검증이며 Python 오류 복구는 미발생입니다.", link: ["최신 호출·실행 검증", "#checks/latest"]},
    hal: {evidence: "Relay 19구간 · Phoenix 19/19 · Weave 15/15 · Docent 2실행·38메시지", detail: "이번 실제 실행의 native 원본을 종료 후 투영했습니다. 메타데이터·정제 본문의 저장·재조회를 확인했으며 자동 의미 판정과 hosted UI는 별도 미검증입니다.", link: ["최신 저장 근거", "#checks/latest"]},
    rerun: {title: "통합 실제 확인", state: "done", answer: "Luna low로 Baseline과 DatawiseAgent 각 1회 실행을 완료하고 발생한 기록의 저장·전달을 대조했습니다.", evidence: "유효 제출 2건 · 7 API 호출 · 6 Python 구간 · 실제 오류 0건", detail: "관측된 정상 경로를 검증했습니다. 오류 복구·변수 경계 계측·Docent 자동 판정은 이 실행에서 검증한 범위가 아닙니다.", link: ["이번 실행의 전체 검증", "#checks/latest"]},
  };
  steps.forEach(s => Object.assign(s, latestSteps[s.id] || {}));
  const comparisons = [
    ["OpenAI Responses·Logs", "API 입력·출력 항목·상태·사용량과 지원 시 공식 요약을 확인합니다.", "필수 유지. 저장 응답 10/10과 요약 반환 상태를 대조했습니다.", "로컬 Python 실행·OS 자원·결과의 후속 첨부는 앱 계측으로 연결합니다.", ["responses", "reasoning"]],
    ["OpenAI Agents SDK", "SDK가 실행한 모델·함수 도구·handoff·guardrail과 custom span을 기록할 수 있습니다.", "기존 하네스는 유지하고 실제 관측의 메타데이터 2트레이스 수신을 확인했습니다.", "SDK Runner로 이관한 구현이 아닙니다. 임의 subprocess를 자동 추적하거나 내부 CoT를 공개하지 않습니다. hosted UI는 미확인입니다.", ["agents"]],
    ["Relay · OTel → Phoenix·Weave", "Relay는 감싼 작업의 생명주기, OTel은 구간·부모 관계를 전달하고 저장소는 이를 조회합니다.", "실제 기록 투영. Relay 23구간, Phoenix 23/23, Weave 38/38 저장 스팬을 대조했습니다.", "계측하지 않은 행동을 자동 복원하지 않습니다. 여러 저장소의 같은 호출·사용량을 다시 더하지 않습니다. Weave 자동 금액은 미검증입니다.", ["relay", "otel", "weave"]],
    ["Docent · HAL 분석", "transcript를 행동 기준에 따라 탐색·분석하고 근거를 검토합니다.", "로컬 Docent 3실행·104메시지의 정제 본문·이벤트 대응을 재조회했습니다.", "저장 검증까지입니다. rubric 자동 분석·사람 검토와 논문 전체 절차 재현은 미실행입니다.", ["docent", "hal"]],
    ["LangSmith · Langfuse", "클라이언트 래퍼·함수 계측 등으로 요청·응답·도구·시간·비용·평가를 모아 볼 수 있습니다.", "UI 참고·추가 저장 후보입니다. 우리 계정으로 전송·저장을 검증하지 않았습니다.", "우리만 가능한 기능이라는 비교가 아닙니다. 우리 구성의 초점은 원본 이벤트와 실제 Python·피드백·평가를 대조하는 방식입니다.", ["langsmith", "langfuse"]],
  ];
  for (const row of comparisons) {
    if (row[0].startsWith("OpenAI Responses")) row[2] = "11.28 저장 응답 7/7과 요약 반환 1/1·4/6을 대조했습니다.";
    if (row[0].startsWith("Relay")) row[2] = "이번 두 실행의 Relay 19구간·Phoenix 19/19·Weave 15/15를 확인했습니다.";
    if (row[0].startsWith("Docent")) row[2] = "이번 두 실행의 정제 38메시지를 로컬에서 저장·재조회했습니다.";
  }
  const limits = [
    ["API 응답과 공식 추론 요약", "확인", "설정·응답 ID·상태·출력·반환된 요약·토큰·캐시를 확인합니다.", "요약 0개는 API 미반환일 수 있습니다. 요약은 내부 CoT 원문이나 사고 과정 전체가 아닙니다.", "reasoning"],
    ["시간·HTTP·SSE", "확인", "앱 전송 시도·응답 헤더·SSE 수신 순서·수신 시각·실행 구간을 대조합니다.", "앱에서 관측한 시간입니다. 모델 서버의 내부 큐·GPU 커널·내부 추론 단계별 시간을 분해하지 못합니다.", "responses"],
    ["도구·Python·프로세스", "확인", "하네스가 실제 실행한 코드·stdout·stderr·종료와 worker·자원 표본을 봅니다.", "native OpenAI tool call과 하네스 Python은 별개입니다. 이번 실행에 native tool call이 없다는 것이 Python 수집 누락을 뜻하지 않습니다.", "agents"],
    ["피드백·수정·제출·비용", "확인·일부", "오류의 입력 첨부·후속 응답·코드 변화·선택한 산출물 해시·별도 평가·사용량/가격표 기반 추정 비용을 잇습니다.", "첨부는 오류를 실제 활용했다는 증명이 아닙니다. 비용 추정은 실제 청구액과 다르며, 경로 비교만으로 수정의 인과 효과를 확정하지 않습니다.", "otel"],
    ["변수·라이브러리·파일 내부", "추가 필요", "명시적으로 출력·계측한 상태와 산출물 경계만 관측합니다.", "모든 변수 변화·pandas 내부 함수·임의 파일 접근·전체 OS 시스템 콜은 수집하지 않습니다. 경계 변수 계측은 후속입니다.", null],
    ["수집기 업데이트와 행동 판정", "일부·후속", "수신·재조회 영수증과 대시보드의 건수·시각은 확인할 수 있습니다.", "설정→재전송→검증 작업 전체의 통합 타임라인, Docent 자동 판정·사람 검토는 남아 있습니다. 과거 미수집 정보는 새 저장소로 되살리지 못합니다.", "hal"],
  ];
  const receipts = [
    ["OpenAI Responses · 필수", "10/10 응답 재조회 · 공식 요약 9개", "11.22 두 실행. Baseline 요약 0개는 API 미반환입니다."],
    ["OpenAI Agents SDK · 필수", "2트레이스 전송 수신", "메타데이터 투영. hosted UI 표시는 별도 미확인입니다."],
    ["NVIDIA Relay · Phoenix", "23구간 · 저장 스팬 23/23", "11.22 두 실행의 기존 경계·부모/저장 검증을 유지합니다."],
    ["W&B Weave", "38/38스팬 재조회", "세 저장실행. 루트 3·모델 19·Python 16, 부모·입출력 토큰 대조."],
    ["로컬 Docent", "3실행 · 104메시지 재조회", "정제 본문·event_id·part 일치. 자동 분석·사람 검토는 후속입니다."],
  ];
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const link = (label, href) => { const n = el("a", label); n.href = href; return n; };
  function table(headings, rows) {
    const t = el("table", undefined, "scope-table");
    const head = t.createTHead().insertRow();
    for (const h of headings) { const th = el("th", h); th.scope = "col"; head.append(th); }
    const body = t.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      row.forEach((value, i) => { const td = el(i ? "td" : "th"); if (!i) td.scope = "row"; td.append(typeof value === "string" ? document.createTextNode(value) : value); tr.append(td); });
    }
    return t;
  }
  const stateLabel = {done: "완료", partial: "일부", pending: "후속"};
  const plan = document.getElementById("plan-steps");
  steps.forEach((step, i) => {
    const button = el("button"); button.type = "button"; button.dataset.plan = step.id;
    button.append(el("small", "0" + (i + 1)), el("strong", step.title));
    const state = el("span", stateLabel[step.state], "scope-state"); state.dataset.state = step.state; button.append(state);
    button.addEventListener("click", () => { location.hash = "plan/" + step.id; }); plan.append(button);
  });
  document.getElementById("hal-receipts").append(table(["수집 경로", "실제 확인", "확인 범위"], receipts));
  function showPlan(id) {
    const i = Math.max(0, steps.findIndex(s => s.id === (id || "hal"))); const step = steps[i];
    for (const button of plan.children) button.setAttribute("aria-pressed", String(button.dataset.plan === step.id));
    for (const [field, value] of Object.entries({title: step.title, answer: step.answer, evidence: step.evidence, gate: step.gate, detail: step.detail})) document.getElementById("plan-step-" + field).textContent = value;
    const state = document.getElementById("plan-step-state"); state.textContent = stateLabel[step.state]; state.dataset.state = step.state;
    const proof = document.getElementById("plan-step-link"); proof.textContent = step.link[0]; proof.href = step.link[1];
    const next = document.getElementById("plan-next"); next.textContent = i < steps.length - 1 ? "다음 · " + steps[i + 1].title + " →" : "확보한 로그 전체 보기 →"; next.href = i < steps.length - 1 ? "#plan/" + steps[i + 1].id : "#scope/records";
    document.querySelector(".plan-detail .proof-detail").open = false;
  }
  function showScope(requested, part) {
    const id = ["records", "tools", "overlap", "limits"].includes(requested) ? requested : "records";
    for (const a of document.querySelectorAll("[data-scope]")) { if (a.dataset.scope === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    const content = document.getElementById("scope-content"); content.replaceChildren();
    document.getElementById("scope-join-detail").hidden = id === "tools";
    content.className = "";
    if (id !== "records" && window.traceToolScopeUI) {
      window.traceToolScopeUI.render(content, id, part);
      const routes = {tools: [["확보한 로그 보기", "#scope/records"], ["어떤 원본이 겹치나요? →", "#scope/overlap"]], overlap: [["지원·실제 수집 비교", "#scope/tools"], ["어디에 계측을 더 붙이나요? →", "#scope/limits"]], limits: [["겹치는 원본 보기", "#scope/overlap"], ["실제 수집 검증 보기 →", "#checks/latest"]]};
      ["prev", "next"].forEach((name,i)=>{const a=document.getElementById("scope-"+name);[a.textContent,a.href]=routes[id][i];});
      return;
    }
    let previous = ["도구와 단계 연결도로", "#methods"];
    let next = ["다른 도구와 비교 →", "#scope/tools"];
    if (id === "records") {
      const catalog = window.traceMapCatalog || [];
      const originals = catalog.filter(r => r.state === "saved"); const refs = catalog.filter(r => r.state === "reference");
      const counts = el("div", undefined, "scope-counts"); counts.append(el("strong", "원본 " + originals.length + "종"), el("span", "참조 " + refs.length + "종 · 원본 재사용"), el("span", "19종은 스키마 분류이며 실행마다 전부 발생하지는 않습니다.")); content.append(counts);
      const names = ["① 요청 준비", "② Luna 응답", "③ Python 실행", "④ 피드백 전달", "⑤ 수정·재검증", "⑥ 제출·채점", "전 구간 · 수집 상태"];
      const answers = ["어떤 조건·입력을 실제로 전송했나요?", "무엇이 반환됐고 어느 순서로 도착했나요?", "어떤 코드가 실제 실행됐고 어떻게 끝났나요?", "어떤 결과가 다음 요청에 전달됐나요?", "어떤 상태·코드 버전을 채택했나요?", "무엇을 제출했고 어떤 기준으로 평가했나요?", "저장 실패·미종결·수신·재조회 상태는 어떤가요?"];
      const rows = names.map((name, i) => { const list = el("div", undefined, "scope-catalog"); originals.filter(r => i === 6 ? r.stage === null : r.stage === i).forEach(r => list.append(link(r.label, "#methods/" + r.id))); return [name, list, answers[i]]; });
      content.append(table(["단계", "현재 지도에서 확인한 원본 기록 · 누르면 근거", "이 기록으로 답하는 질문"], rows));
      const note = el("p", "원본 참조: ", "scope-note"); refs.forEach((r, i) => { if (i) note.append(" · "); note.append(link(r.label, "#methods/" + r.id)); }); content.append(note);
    } else if (id === "tools") {
      const second = part === "analysis";
      content.append(el("p", second ? "2 / 2 · 분석 도구와 다른 저장 후보" : "1 / 2 · 모델·실행 기록의 수집·저장 경로", "scope-footnote"));
      const rows = comparisons.slice(second ? 3 : 0, second ? 5 : 3).map(([name, support, ours, gap, sources]) => { const detail = el("div", support); const d = el("span", undefined, "scope-source"); sources.forEach((key, i) => { if (i) d.append(" · "); d.append(link(...docs[key])); }); detail.append(d); return [name, detail, ours, gap]; });
      content.append(table(["도구·방법", "공식 지원 범위", "우리 환경에서 실제 확인", "설정·관측에 따른 경계"], rows));
      content.append(el("p", "지원 기능과 우리 실증 범위를 비교한 표입니다. 도구의 성능·완성도 순위나 다른 제품에는 이 기능이 없다는 주장이 아닙니다.", "scope-footnote"));
      previous = second ? ["이전 · 수집·저장 경로", "#scope/tools"] : ["확보한 로그 전체", "#scope/records"];
      next = second ? ["추적 가능한 범위와 한계 →", "#scope/limits"] : ["다음 · Docent·다른 도구 비교 →", "#scope/tools/analysis"];
    } else {
      const second = part === "more";
      content.append(el("p", second ? "2 / 2 · 피드백·변수·수집기·행동 판정의 경계" : "1 / 2 · API·시간·실제 실행에서 확인하는 범위", "scope-footnote"));
      const rows = limits.slice(second ? 3 : 0, second ? 6 : 3).map(([name, status, observable, gap, source]) => { const n = el("div", gap); if (source) { const d = el("span", undefined, "scope-source"); d.append(link(...docs[source])); n.append(d); } return [name, status, observable, n]; });
      content.append(table(["범위", "현재 상태", "확인 가능한 것", "확인할 수 없는 것·해석 한계"], rows));
      previous = second ? ["이전 · API·시간·실제 실행", "#scope/limits"] : ["다른 도구 비교", "#scope/tools/analysis"];
      next = second ? ["범위를 뒷받침하는 검증 보기 →", "#checks/hal"] : ["다음 · 피드백·변수·분석의 경계 →", "#scope/limits/more"];
    }
    for (const [name, value] of [["prev", previous], ["next", next]]) { const a = document.getElementById("scope-" + name); a.textContent = value[0]; a.href = value[1]; }
  }
  function update() { const [view, id, part] = location.hash.slice(1).split("/"); if (view === "plan") showPlan(id); if (view === "scope") showScope(id, part); }
  window.traceScopePlan = {steps, comparisons, limits, receipts};
  addEventListener("hashchange", update); update();
})();
