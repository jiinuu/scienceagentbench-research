/* Latest actual cohort. Older receipts and historical recovery examples stay unchanged. */
(() => {
  const original = window.applyLiveTraceVerification;
  window.applyLiveTraceVerification = (tools, records) => {
    original?.(tools, records);
    const v = window.traceLatest, b = v.runs.baseline, d = v.runs.datawise;
    const sum = key => b[key] + d[key];
    const latest = ["11.28 실제 검증", "#checks/latest"];
    const source = ["최신 실행별 수집 근거", "/trace-dashboard.html?run=luna-live-pair-20261128-datawise&view=sources"];
    const briefs = {
      "trial-config": "각 1회 · Luna low · standard · Level 3 · 기존 출력·호출 상한 유지",
      "request-input": `준비 입력 ${sum("requests")}건과 실제 전송 본문 ${sum("wire_bodies")}건을 대조했습니다.`,
      "queue-events": "새 두 실행의 배정·실행·종료를 별도 스케줄러 기록에 연결했습니다.",
      "transport-attempt": `실제 ${sum("requests")}호출의 전송 본문·요청 ID를 대조했습니다.`,
      "model-response": `저장 응답 ${sum("stored_responses")}/${sum("responses")} 재조회 · 공식 요약 Baseline ${b.summary_fragments}개 / DatawiseAgent ${d.summary_fragments}개`,
      "stream-receipt": `실제 SSE ${sum("sse_receipts").toLocaleString()}건 · 번호 공백·중복·역전 0`,
      "python-execution": `실제 Python ${sum("python_executions")}구간 · Baseline ${b.python_executions} / DatawiseAgent ${d.python_executions}`,
      "execution-result": `코드·stdout·stderr ${sum("python_io_complete")}/${sum("python_executions")}구간 보존 · Python 예외 0건`,
      "worker-lifecycle": "실제 실행 프로세스의 시작·종료와 작업 구간을 연결했습니다.",
      "resource-sample": "실행 프로세스의 CPU·메모리·I/O 표본을 구간에 연결했습니다.",
      "feedback-reference": "이번에는 오류·제어 진단이 발생하지 않았습니다. 이전 오류 복구 사례는 별도 보존합니다.",
      attachment: `출력 결과 첨부 관계 ${sum("attachments_verified")}개를 전송 입력 및 후속 응답과 대조했습니다.`,
      "state-transition": "이번 DatawiseAgent의 상태 진행을 기록했습니다. Python 오류 디버깅 분기는 미발생입니다.",
      "follow-up-responses": "점진 실행 결과를 포함한 후속 응답을 확인했습니다. 오류 수정 응답을 뜻하지 않습니다.",
      checkpoint: "이번 실행의 코드 채택 버전을 연결했습니다. 롤백 동작은 미검증입니다.",
      reexecution: "단계별 후속 코드는 실행됐으며 Python 예외 복구 분기는 미발생입니다.",
      "public-validation": "Baseline·DatawiseAgent 모두 공개 출력 검사를 통과했습니다.",
      submission: "새 두 실행의 유효 제출 2건을 원본 산출물 해시로 식별했습니다.",
      evaluation: `AUC Baseline ${b.scores.macro_roc_auc.toFixed(4)} / DatawiseAgent ${d.scores.macro_roc_auc.toFixed(4)} · 각 1회 결과`,
      termination: "새 두 실행 모두 종료됐습니다. 기존 실험은 보존했습니다.",
      "artifact-lineage": "계측한 산출물 생성·검사 경계를 연결했습니다. 전체 파일 접근 추적은 아닙니다.",
      "collector-health": "저장 실패·열린 구간 0 · 새 실행의 수신·재조회 확인. 현재 시각의 가동 보장은 아닙니다.",
    };
    for (const record of records) {
      record.brief = briefs[record.id];
      record.description = record.brief + " 11.28 두 실제 실행의 기록입니다. 오류가 없었던 분기를 복구 성공으로 세지 않습니다.";
      record.example = "OpenAI 저장 7/7 · Relay 19구간 · Phoenix 19/19 · SDK 2건 ACK · Weave 15/15 · Docent 정제 38메시지 재조회. hosted UI·자동 판정은 별도 미검증입니다.";
      record.docs = [latest, source];
      if (["feedback-reference", "follow-up-responses", "reexecution", "python-execution", "execution-result"].includes(record.id)) record.join = "run_id → call_id → operation_id / event_id → next_call_id";
    }
    const settings = {
      responses: ["OpenAI Responses", "필수 · 7/7 재조회", "7/7 저장 재조회 · 요약 1 / 4개"],
      harness: ["로컬 하네스 · JSONL", "실제 확인", "전송 7건 · 첨부 13관계 대조"],
      worker: ["Python worker", "실제 확인", "실제 입출력 6/6 · 예외 0건"],
      evaluator: ["ClinTox 검사기·평가기", "실제 확인", "유효 제출 2 · 두 실행 별도 채점"],
      "agents-sdk": ["OpenAI Agents SDK", "필수 · 수신 2건", "2트레이스 ACK · hosted UI 미검증"],
      relay: ["NVIDIA NeMo Relay", "실측 투영 · 19구간", "19구간 · 96 ATOF 이벤트 경계·부모 확인"],
      otel: ["OTel → Phoenix", "저장 재조회 · 19/19", "새 두 실행 · 19/19스팬 재조회"],
      weave: ["W&B Weave", "메타 · 15/15", "두 실행 · 15/15스팬 재조회"],
      viewers: ["Docent · HAL 참고", "정제 본문 38", "두 실행 · 38메시지 재조회"],
    };
    for (const tool of tools) {
      if (!settings[tool.id]) continue;
      [tool.label, tool.badge, tool.status] = settings[tool.id]; tool.short = tool.label;
      tool.brief = tool.status;
      tool.description = ["harness", "worker", "evaluator", "responses"].includes(tool.id) ? "이번 두 실제 실행에서 직접 확인한 원본 경계·입출력입니다. 최신 오류 복구 분기는 미발생입니다." : "이번 두 실제 실행에서 생긴 관측의 저장·투영 범위입니다. 플랫폼별 건수를 독립 원본이나 호출 수로 더하지 않습니다.";
      tool.example = "11.28 확인. SDK·Weave hosted UI, Weave 자동 금액, Docent 자동 판정은 미검증입니다.";
      tool.docs = [latest, source];
    }
    const weave = tools.find(t => t.id === "weave");
    const docent = tools.find(t => t.id === "viewers");
    for (const [tool, labels] of [[weave, ["실행 2·부모 연결", "모델 7·토큰", "Python 6구간", null, null, "저장 대조 15/15"]], [docent, ["입력 7·지시 6", "응답 본문 7", "코드·출력 6세트", "후속 입력 참조", "후속 응답 참조", "38메시지 대조"]]]) {
      tool.columns = tool.columns.map((cell, i) => cell && typeof cell === "object" ? {...cell, label: labels[i], brief: tool.status, description: tool.description, example: tool.example, source: tool.source, join: tool.join} : labels[i]);
    }
    document.querySelectorAll(".stage").forEach((node, i) => {
      node.classList.remove("error");
      const labels = [["2 executions", "① 요청 준비", "실제 전송 입력 7건"], ["7 responses", "② 모델 응답", "공식 요약 1 / 4개"], ["6 executions", "③ 코드·도구 실행", "Python 예외 0건"], ["step observations", "④ 결과 전달", "오류 피드백 미발생"], ["incremental steps", "⑤ 상태·재검증", "오류 복구 미발생"], ["2 valid submissions", "⑥ 제출·평가", "두 실행 유효 제출"]][i];
      ["small", "b", "span"].forEach((tag, j) => node.querySelector(tag).textContent = labels[j]);
    });
  };
})();
