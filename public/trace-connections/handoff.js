(() => {
  const verifiedAssets = ["index.html", "capture.js", "live-verification.js", "matrix-update.js", "matrix-update.css", "research.js", "scope-plan.js", "scope-plan.css", "handoff-data.js", "handoff.js", "handoff.css", "trace-summary.md", "trace-inventory.json", "hal-verification.json", "latest-verification.json", "latest-data.js", "latest-capture.js", "harnesses.js", "harnesses.css", "tool-scope-data.js", "tool-scope.js", "tool-scope.css"];
  const data = window.traceHandoff;
  const catalog = window.traceMapCatalog || [];
  const byId = new Map(catalog.map(item => [item.id, item]));
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
  const link = ([label, href], cls) => { const n = el("a", label, cls); n.href = href; return n; };
  const field = (term, definition) => { const n = el("div"); n.append(el("dt", term), el("dd", definition)); return n; };
  const options = document.getElementById("role-options");
  data.roles.forEach(role => { const a = link([role.label, "#roles/" + role.id]); a.dataset.roleChoice = role.id; options.append(a); });

  function showRole(requested) {
    const role = data.roles.find(r => r.id === requested) || data.roles[0];
    for (const a of options.children) { if (a.dataset.roleChoice === role.id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    const detail = document.getElementById("role-detail");
    const records = el("div", undefined, "handoff-log-links"); records.append(el("span", "사용할 원본"));
    role.records.forEach(id => { const item = byId.get(id); if (item) records.append(link([item.label, "#methods/" + id])); else records.append(el("span", id + " · 목록 미확인", "release-warning")); });
    const facts = el("dl", undefined, "handoff-facts"); facts.append(field("넘길 산출물", role.deliverable), field("이 역할에서 얻는 이익", role.benefit));
    const actions = el("div", undefined, "analysis-actions"); actions.append(link(role.secondary), link(role.primary, "advance"));
    detail.replaceChildren(el("h3", role.question), el("p", role.action, "handoff-action"), records, facts, el("p", role.limit, "handoff-limit"), actions);
  }

  function showIdeas(requested) {
    const next = requested === "next";
    for (const a of document.querySelectorAll("[data-idea]")) { if (a.dataset.idea === (next ? "next" : "current")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }
    const content = document.getElementById("idea-content");
    const grid = el("div", undefined, "idea-grid");
    (next ? data.next : data.current).forEach((item, i) => {
      const article = el("article", undefined, "idea-item");
      const state = el("span", next ? "미구현 · 제안" : item.state, "idea-state"); if (next) state.dataset.state = "pending";
      article.append(state, el("h3", String(i + 1).padStart(2, "0") + " · " + item.title), el("p", item.source, "idea-source"), el("p", item.ours), el("p", item.value, "idea-value"));
      if (next) { const d = el("details", undefined, "proof-detail"); d.append(el("summary", "확보·검증할 조건"), el("p", item.gate)); article.append(d); }
      else article.append(el("p", item.basis, "idea-source"));
      article.append(link(item.link)); grid.append(article);
    });
    const note = el("p", next ? "현재는 기존 수집 기반을 먼저 공유합니다. 후보는 새 원본·파생 주석을 구분하고, 작은 계측 검증을 통과한 뒤 반영합니다." : "우리 구성의 핵심은 원본을 대조하는 연결·검사입니다. 다른 플랫폼에 없는 기능이나 논문적 신규성을 입증했다는 의미는 아닙니다.", "handoff-limit");
    const actions = el("div", undefined, "analysis-actions"); actions.append(link(next ? ["현재 확보 범위로", "#scope/records"] : ["기존 연구의 방법·차이", "#literature"]), link(next ? ["현재 검증부터 확인 →", "#checks/stability"] : ["다음에 확보할 정보 →", "#ideas/next"], "advance"));
    content.replaceChildren(grid, note, actions);
  }

  function showUse() {
    const {recordId, toolId} = window.traceSelection || {};
    const references = {"feedback-reference": "attachment", "follow-up-responses": "model-response", reexecution: "python-execution"};
    const family = data.families.find(f => f.ids.includes(references[recordId] || recordId));
    const roleId = family?.role || (toolId === "next" ? "harness" : "publication");
    document.getElementById("capture-use-text").textContent = family?.use || (toolId === "next" ? "설계: 아직 없는 관측과 분석을 구분하고 검증할 후보를 정합니다." : "운영·공개: 원본과 저장본의 대응·검증 범위를 확인합니다. 저장소별 건수를 호출 수로 더하지 않습니다.");
    const a = document.getElementById("capture-use-link"); a.href = toolId === "next" ? "#ideas/next" : "#roles/" + roleId;
    a.textContent = toolId === "next" ? "확장안·확보 조건 보기 →" : "이 역할의 작업 보기 →";
  }
  function update() { const [view, id] = location.hash.slice(1).split("/"); if (view === "roles") showRole(id); if (view === "ideas") showIdeas(id); showUse(); }
  addEventListener("hashchange", update); addEventListener("trace-selection", showUse); update();

  async function showReceipt() {
    const node = document.getElementById("release-checks");
    try {
      const response = await fetch("./release-verification.json", {cache: "no-store"});
      if (!response.ok) throw new Error("receipt_unavailable");
      const receipt = await response.json();
      if (receipt.version !== data.version || receipt.verified !== true || !Array.isArray(receipt.checks) || !receipt.checks.length || !receipt.checks.every(c => c.passed === true)) throw new Error("receipt_invalid");
      if (receipt.hash_format !== "sha256_utf8_lf" || !receipt.artifact_hashes || Object.keys(receipt.artifact_hashes).length !== verifiedAssets.length) throw new Error("asset_manifest_invalid");
      await Promise.all(verifiedAssets.map(async file => {
        if (!/^[a-f0-9]{64}$/.test(receipt.artifact_hashes[file] || "")) throw new Error("asset_hash_missing");
        const asset = await fetch("./" + file, {cache: "no-store"});
        if (!asset.ok) throw new Error("asset_missing");
        const bytes = new TextEncoder().encode((await asset.text()).replace(/\r\n/g, "\n"));
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        if (actual !== receipt.artifact_hashes[file]) throw new Error("asset_changed");
      }));
      const table = el("table", undefined, "release-table");
      const tr = table.createTHead().insertRow(); ["확인한 것", "결과", "범위"].forEach(s => { const th = el("th", s); th.scope = "col"; tr.append(th); });
      const body = table.createTBody();
      receipt.checks.forEach(c => { const row = body.insertRow(); row.append(el("td", c.name), el("td", "통과"), el("td", c.scope)); });
      node.replaceChildren(el("p", "화면·연결 검증 통과 · " + receipt.checked_on, "release-status"), table, el("p", "서비스 상태·새 실행의 수집 완전성은 이 영수증의 검증 대상이 아닙니다.", "handoff-limit"));
    } catch {
      node.replaceChildren(el("p", "배포 검증 영수증 확인 불가", "release-warning"), el("p", "검증 완료로 표시하지 않습니다. 기록 목록·역할별 안내는 계속 열람할 수 있습니다. 아래 실제 수집 근거에서 마지막 확인 범위를 확인하세요.", "handoff-limit"));
    }
  }
  showReceipt();
})();
