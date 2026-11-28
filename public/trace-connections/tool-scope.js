(() => {
  const data = window.traceToolScope;
  const el = (tag, text, cls) => {const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n;};
  const link = (text, href) => {const a=el("a",text); a.href=href; return a;};
  const field = (term, value) => {const n=el("div"); n.append(el("dt",term),el("dd",value)); return n;};
  const capability = {native:["●","기본 형식 · 지원 연동 필요"], connect:["△","별도 연결·계측 필요"], none:["—","이 소스의 해당 범위 밖"]};
  const check = () => link("11.28 검증 근거", "#checks/latest");
  function tools(host, requested) {
    const selected=data.tools.find(t=>t.id===requested)||data.tools.find(t=>t.id===(requested==="analysis"?"viewers":"responses"));
    host.append(el("p","외부 Python 함수 기준 · 기호는 지원 방식, 아래 글자는 우리 두 실행의 확인 결과입니다.","ts-intro"));
    const wrap=el("div",undefined,"ts-table-wrap"); wrap.setAttribute("role","region"); wrap.setAttribute("aria-label","지원 범위와 실제 수집 비교"); wrap.tabIndex=0;
    const table=el("table",undefined,"ts-matrix"); const header=table.createTHead().insertRow();
    ["도구 · 실제 연결 방식",...data.phases].forEach(text=>{const th=el("th",text);th.scope="col";header.append(th);});
    const body=table.createTBody();
    data.tools.forEach(tool=>{
      const tr=body.insertRow();tr.dataset.coverageTool=tool.id;tr.dataset.selected=String(tool.id===selected.id);
      const th=el("th");th.scope="row";
      const button=el("button",tool.name);button.type="button";button.dataset.coverageSelect=tool.id;button.setAttribute("aria-label",tool.name+" · "+tool.kind);button.setAttribute("aria-pressed",String(tool.id===selected.id));button.addEventListener("click",()=>location.hash="scope/tools/"+tool.id);
      th.append(button);tr.append(th);
      tool.capability.forEach((cap,i)=>{const td=el("td");td.dataset.observation=tool.state[i];
        const mark=el("span",capability[cap][0],"ts-capability");mark.dataset.capability=cap;mark.setAttribute("aria-hidden","true");
        td.setAttribute("aria-label",data.phases[i]+" · 지원: "+capability[cap][1]+" · 실제: "+tool.observed[i]);
        td.append(mark,el("span",tool.observed[i],"ts-observed"));tr.append(td);
      });
    });
    wrap.append(table);host.append(wrap);
    const legend=el("div",undefined,"ts-legend");
    Object.entries(capability).forEach(([id,[symbol,label]])=>{const n=el("span");const mark=el("b",symbol,"ts-capability");mark.dataset.capability=id;n.append(mark,label);legend.append(n);});host.append(legend);
    const detail=el("article",undefined,"ts-tool-detail");detail.dataset.toolDetail=selected.id;detail.setAttribute("aria-live","polite");
    const heading=el("div",undefined,"ts-detail-heading");heading.append(el("h3",selected.name),el("span",selected.kind),check());detail.append(heading);
    const brief=selected.id==="responses"?"API 요청·응답은 확인했고, Python 실행은 별도 원본에 연결했습니다.":selected.id==="local"?"실제 실행·결과 전달·평가는 확인했고, 최신 오류 복구 분기는 미발생입니다.":selected.actual.split(". ")[0]+".";
    detail.append(el("p",brief,"ts-detail-brief"));
    const meta=el("div",undefined,"ts-detail-meta");meta.append(el("code",selected.key));selected.docs.forEach(([text,href])=>meta.append(link(text,href)));detail.append(meta);
    const disclosure=el("details",undefined,"proof-detail");disclosure.append(el("summary","공식 지원 · 실제 구현 · 남은 확인"));
    const dl=el("dl",undefined,"ts-facts");dl.append(field("공식 지원",selected.support),field("실제 구현",selected.actual),field("다음 확인",selected.next));disclosure.append(dl);detail.append(disclosure);host.append(detail);
    const count=el("p",`실측 분모: ${data.counts.calls}호출 · Python ${data.counts.python}구간 · 공식 요약 ${data.counts.summaries}/${data.counts.calls} · native tool call ${data.counts.nativeToolCalls}건. 스팬·메시지는 원본을 재사용한 표현입니다.`,"ts-note");host.append(count);
  }
  function familyOptions(host, items, selected, section, label) {
    const nav=el("nav",undefined,"ts-options");nav.setAttribute("aria-label",label);
    items.forEach(item=>{const a=link(item.label,"#scope/"+section+"/"+item.id);if(item.id===selected.id)a.setAttribute("aria-current","page");nav.append(a);});host.append(nav);
  }
  function overlap(host, requested) {
    const item=data.families.find(f=>f.id===requested)||data.families[0];
    host.append(el("p","저장소가 늘어도 같은 호출·실행은 한 번만 셉니다.","ts-intro"));
    familyOptions(host,data.families,item,"overlap","겹치는 원본 종류");
    const flow=el("div",undefined,"ts-lineage");flow.dataset.family=item.id;
    const origin=el("div",undefined,"ts-source-node");origin.append(el("small","실제 원본"),el("h3",item.origin),el("strong",item.amount.toLocaleString()+" "+item.unit));
    const arrow=el("span","→","ts-flow-arrow");arrow.setAttribute("aria-hidden","true");
    const copies=el("div",undefined,"ts-copy-nodes");
    copies.append(el("small",item.copies.length?"같은 원본의 저장·조회 경로":"독립 원본을 추가한 저장 경로 없음"));
    item.copies.forEach(id=>{const tool=data.tools.find(t=>t.id===id);const a=link(tool.name,"#scope/tools/"+id);a.append(el("small",tool.kind));copies.append(a);});
    if(!item.copies.length)copies.append(link("대시보드에서 원본 확인",data.dashboard+(item.id==="outcome"?"overview":"coverage")));
    flow.append(origin,arrow,copies);host.append(flow);
    const note=el("article",undefined,"ts-overlap-detail");note.setAttribute("aria-live","polite");note.append(el("h3","집계할 단위 · "+item.amount.toLocaleString()+" "+item.unit),el("p",item.meaning),el("code",item.key),el("p",item.boundary,"ts-note"));
    const sources=el("div",undefined,"ts-detail-meta");item.records.forEach(id=>sources.append(link((window.traceMapCatalog||[]).find(r=>r.id===id)?.label||id,"#methods/"+id)));sources.append(check());note.append(sources);host.append(note);
  }
  function gaps(host, requested) {
    const id=requested==="more"?"causal":requested; const item=data.gaps.find(g=>g.id===id)||data.gaps[0];
    host.append(el("p","미발생·미연동·미검증을 누락과 구분한 뒤 필요한 계측을 선택합니다.","ts-intro"));familyOptions(host,data.gaps,item,"limits","추가 계측과 검증 지점");
    const detail=el("article",undefined,"ts-gap-detail");detail.dataset.gap=item.id;detail.setAttribute("aria-live","polite");
    const heading=el("div",undefined,"ts-detail-heading");heading.append(el("span",item.status,"ts-gap-state"),check());detail.append(heading,el("h3",item.title));
    const dl=el("dl",undefined,"ts-facts");dl.append(field("현재 근거",item.evidence),field("다음 행동",item.action));detail.append(dl);
    const proof=el("details",undefined,"proof-detail");proof.append(el("summary","완료 기준과 해석 경계"),el("p",item.gate));detail.append(proof,link(...item.link));host.append(detail);
    host.append(el("p","내부 CoT 원문·provider 내부 단계별 시간은 이 공개 API의 관측 범위 밖입니다. 다른 저장소로 옮겨도 공개되지 않습니다.","ts-note"));
  }
  window.traceToolScopeUI = {render(host,section,selected) {
    host.className="ts-content"; if(section==="tools")tools(host,selected); else if(section==="overlap")overlap(host,selected); else gaps(host,selected);
  }};
})();
