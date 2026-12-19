import {useId,useMemo,useState,type ReactNode} from "react";
import {Download,GitBranch,Maximize2,Settings2} from "lucide-react";
import {agentEdgeEvent,agentStructureSchema,mermaidTemplate,nodeEvent,nodeKinds,parseAgentMermaid,structureSource,type AgentEdge,type AgentNode,type AgentStructure} from "./task-map-atlas-structure";
import type {AtlasFrame} from "./task-map-atlas-data";
import {diagramRoute,type NodeBox} from "./task-map-atlas-routing";

export function agentLayout(graph:AgentStructure){
 const model=graph.nodes.find(n=>n.kind==="model")!,rest=graph.nodes.filter(n=>n!==model),cols=Math.min(4,Math.max(2,Math.ceil(Math.sqrt(rest.length)))),rows=Math.max(2,Math.ceil(rest.length/cols));
 const width=225+cols*185,height=rows*100+30,boxes:Record<string,NodeBox>={[model.id]:{left:12,top:height/2-60,width:148,height:120}};
 rest.forEach((node,i)=>boxes[node.id]={left:215+i%cols*185,top:25+Math.floor(i/cols)*100,width:145,height:48});
 return {model,width,height,boxes};
}
export function AgentMap({graph,frames,cursor,model,openNode,openEdge,expand,edit,large=false}:{graph:AgentStructure;frames:AtlasFrame[];cursor:number;model:ReactNode;openNode:(node:AgentNode,event?:string)=>void;openEdge:(edge:AgentEdge,event?:string)=>void;expand?:()=>void;edit?:()=>void;large?:boolean}){
 const layout=useMemo(()=>agentLayout(graph),[graph]),seen=frames.slice(0,cursor+1),current=frames[cursor]?.event,marker=useId().replace(/:/g,"");
 const paths=useMemo(()=>graph.edges.map(edge=>diagramRoute({source:edge.source,target:edge.target,label:edge.label??""},layout.boxes,layout.width,layout.height)),[graph,layout]);
 const position=(id:string)=>{const b=layout.boxes[id];return {left:b.left/layout.width*100+"%",top:b.top/layout.height*100+"%",width:b.width/layout.width*100+"%",height:b.height/layout.height*100+"%"};};
 return <section className={"atlas-agent-harness"+(large?" is-large":"")} style={{"--agent-model-height":layout.boxes[layout.model.id].height/layout.height*100+"%"} as React.CSSProperties} aria-label="에이전트 하네스 · Model 포함" data-structure-origin={graph.origin}>
  <header><GitBranch size={13}/><strong>Agent harness <span>· {graph.name}</span></strong>{edit&&<button onClick={edit} aria-label="하네스 구조 등록"><Settings2 size={13}/></button>}{expand&&<button onClick={expand} aria-label="에이전트 구조 확대"><Maximize2 size={13}/></button>}</header>
  <div className="atlas-agent-canvas">
   <svg className="atlas-agent-edges" viewBox={`0 0 ${layout.width} ${layout.height}`} aria-label="하네스 내부 연결">
    <defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M1 1 L7 4 L1 7" fill="none" stroke="#6c86b1" strokeWidth="1.5"/></marker></defs>
    {graph.edges.map((edge,i)=>{const r=paths[i],event=agentEdgeEvent(graph,edge,seen);if(!r)return null;const active=event?.event.id===current?.id;const click=()=>openEdge(edge,event?.event.id);return <g key={i} role="button" tabIndex={0} aria-label={`하네스 연결 · ${graph.nodes.find(n=>n.id===edge.source)?.label} → ${graph.nodes.find(n=>n.id===edge.target)?.label}`} data-agent-edge={edge.source+":"+edge.target} data-evidence-event={event?.event.id} className={"atlas-agent-edge"+(active?" active":"")+(graph.origin==="static"?" static":"")} onClick={click} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();click();}}}>
     <title>{edge.label??"구조 연결"} · {event?"보존된 전달 기록":"구조 관계 · 전달 사건 미확인"}</title><path className="atlas-agent-edge-hit" d={r.path}/><path className="atlas-agent-edge-line" d={r.path} markerEnd={`url(#${marker})`}/>{edge.label&&<text x={r.labelAt[0]} y={r.labelAt[1]} textAnchor={r.labelAnchor} dominantBaseline="central">{edge.label}</text>}
    </g>;})}
   </svg>
   <div className="atlas-agent-model" style={position(layout.model.id)}>{model}</div>
   {graph.nodes.filter(n=>n!==layout.model).map(node=>{const event=nodeEvent(node,seen),active=!!current&&(nodeKinds(node).includes(current.kind)||!!node.source&&node.source.symbol===current.details.code_symbol&&node.source.file===current.details.code_file);return <button key={node.id} className={"atlas-agent-step"+(active?" active":"")+(event?" observed":"")} data-atlas-node={!large&&node.kind==="memory"?"memory":undefined} data-atlas-child={large?undefined:"agent:"+node.id} style={position(node.id)} onClick={()=>openNode(node,event?.event.id)} aria-label={"하네스 내부 · "+node.label} title={node.source?`${node.source.file}:${node.source.line} · ${node.source.symbol}`:node.label}><span>{node.label}</span><small>{event?"관측 기록":"구조"}</small></button>;})}
  </div><small className="atlas-agent-source">{structureSource(graph)}</small>
 </section>;
}
export function AgentEditor({graph,onApply,onReset}:{graph:AgentStructure;onApply:(g:AgentStructure)=>void;onReset:()=>void}){
 const [text,setText]=useState(mermaidTemplate),[error,setError]=useState("");
 const parse=()=>{try{const g=text.trim().startsWith("{")?agentStructureSchema.parse(JSON.parse(text)):parseAgentMermaid(text,graph.name);onApply(g);setError("");}catch(e){setError(e instanceof Error?e.message:"구조를 읽을 수 없습니다.");}};
 const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(graph,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="agent-structure.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <div className="atlas-agent-editor"><h3>실험별 에이전트 구조</h3><p>Runner·Docker와 분리된 에이전트 내부 구조입니다. Model은 이 안에 포함됩니다.</p><p>현재 실행의 저장 구조를 자동으로 읽습니다. 아래 설정은 이 브라우저의 현재 실험 보기에 저장됩니다.</p>
  <label>Mermaid 또는 구조 JSON<textarea aria-label="에이전트 Mermaid 또는 구조 JSON" value={text} onChange={e=>setText(e.target.value)} spellCheck={false}/></label>
  <p className="atlas-zoom-note">지원: flowchart LR/TD, A[이름], A --&gt; B, A --&gt;|설명| B, subgraph. Model 이름의 노드가 필요합니다.</p>
  {error&&<p role="alert" className="atlas-structure-error">{error}</p>}<div className="atlas-agent-editor-actions"><button onClick={parse}>현재 실험에 적용</button><label>구조 파일 열기<input type="file" accept=".json,.mmd,.md,.txt" onChange={async e=>{const f=e.target.files?.[0];if(f){if(f.size>24000){setError("24 KB 이내 파일을 사용해주세요.");return;}setText(await f.text());}}}/></label><button onClick={onReset}>저장된 실행 구조로 되돌리기</button><button onClick={download}><Download size={13}/>현재 구조 JSON</button></div>
  <details><summary>코드에서 결정론적으로 구조 만들기</summary><p>Python 코드를 실행하지 않고 AST로 함수 호출 관계를 추출합니다. 동적 호출·분기 순서·실제 실행 여부는 별도 로그가 필요합니다.</p><pre>python export_agent_structure.py --source harness.py --entry run --model-call on_model --output agent-structure.json</pre><a href="/agent-structure/export_agent_structure.py" download>추출기 다운로드</a><p>실행 자료의 taskMap.agentStructure에 이 JSON을 함께 저장하면 다음 조회부터 자동으로 적용됩니다.</p></details>
 </div>;
}
