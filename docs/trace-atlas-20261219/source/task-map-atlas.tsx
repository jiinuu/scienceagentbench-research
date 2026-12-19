import {useEffect,useId,useMemo,useRef,useState,type ReactNode} from "react";
import {ArrowLeft,ArrowRight,Box,BrainCircuit,Check,ChevronDown,Cloud,Database,ExternalLink,FileCode2,FileText,FolderTree,GitBranch,Layers,LockKeyhole,Maximize2,Pause,Play,RotateCcw,Search,Server,Terminal,TriangleAlert,X} from "lucide-react";
import {elapsed,type Run,type TraceEvent} from "./trace-dashboard-data";
import {usageFor,usageOf} from "./trace-run-metrics";
import {costFor,costText} from "./trace-cost-data";
import {AtlasPlinths} from "./task-map-atlas-scene";
import {atlasNodes,atlasTimeline,cellFor,frameTime,harnessName,reasoningFor,type AtlasCell,type AtlasFrame,type AtlasNode,type AtlasRole} from "./task-map-atlas-data";
import {atlasRelations,diagramRoute,type NodeBox,type DiagramRoute} from "./task-map-atlas-routing";
import {roomsFor} from "./task-map-atlas-contents";
import {EnvironmentZoom,FileMiniature,FilesZoom,RoomMiniatures,ZoomDialog,type ZoomTarget} from "./task-map-atlas-interiors";
import {cellLight,isActivityFrame,playbackActivity,type PlaybackActivity} from "./task-map-atlas-activity";
import {EventZoom} from "./task-map-atlas-event";
import {callIO} from "./task-map-atlas-io";
import {IOBar,IOBlocks,IOZoom} from "./task-map-atlas-io-view";
import {AgentEditor,AgentMap} from "./task-map-atlas-agent";
import {agentStructureSchema,structureFor,type AgentStructure} from "./task-map-atlas-structure";
import {transferFrame,type TransferSelection} from "./task-map-atlas-transfer";
import {Journey,TransferView} from "./task-map-atlas-transfer-view";
import "./task-map-atlas.css";

const icons:Record<AtlasRole,typeof Box>={task:FolderTree,runner:GitBranch,model:Cloud,work:Box,grade:LockKeyhole,submission:FileText,replay:RotateCcw,memory:BrainCircuit,logs:Database};
const names:Record<AtlasRole,string>={task:"태스크",runner:"Runner",model:"모델 API",work:"작업 환경",submission:"제출물",replay:"Replay",grade:"평가 환경",memory:"기억·검색",logs:"수집 로그"};
const safe=(s:string)=>s.replace(/\b(?:sk-(?:proj-)?[\w-]{20,}|gh[pousr]_[\w]{20,})\b/g,"[인증정보 가림]").replace(/(Bearer\s+)[\w.\-]{20,}/g,"$1[가림]");
type Panel="reason"|"input"|"code"|"files"|"logs"|"structure"|"evaluation"|null;
const n=(value:number|null|undefined)=>value==null?"미기록":value.toLocaleString("ko-KR");
const major=(e:TraceEvent)=>e.primary||e.status==="fail"||["request_input","model_response","python_start","python_execution","submission","evaluation","instruction_delivery","attachment"].includes(e.kind)||["workspace_start","workspace_exit"].includes(String(e.details.operation));
const majorFrame=(frame:AtlasFrame)=>major(frame.event)||isActivityFrame(frame);
function Snippet({value,empty="본문 미기록"}:{value:string|null|undefined;empty?:string}){return value===null||value===undefined?<p className="atlas-empty">{empty}</p>:<pre>{value.length?safe(value):"출력 없음 · 0자"}</pre>;}
function PythonLine({text}:{text:string}){const pattern=/(#[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b(?:from|import|as|def|class|if|elif|else|for|while|in|return|try|except|finally|with|lambda|yield|raise|True|False|None|and|or|not|assert|pass|break|continue)\b|\b\d+(?:\.\d+)?\b)/g;const parts:ReactNode[]=[];let offset=0;for(const match of text.matchAll(pattern)){parts.push(text.slice(offset,match.index));const token=match[0],kind=token.startsWith("#")?"comment":token.startsWith("'")||token.startsWith('"')?"string":/^\d/.test(token)?"number":"keyword";parts.push(<span key={match.index} className={"atlas-syntax-"+kind}>{token}</span>);offset=match.index!+token.length;}parts.push(text.slice(offset));return <>{parts}</>;}
function CodeLines({code}:{code:string}){return code?<pre className="atlas-code-lines"><code>{safe(code).split("\n").map((line,i)=><span key={i}><i aria-hidden="true">{i+1}</i><span><PythonLine text={line||" "}/></span></span>)}</code></pre>:<p className="atlas-empty">이 실행의 코드 본문이 연결되지 않았습니다.</p>;}
function Cell({cell,open,activity}:{cell:AtlasCell|null;open:()=>void;activity:PlaybackActivity}){
  const [channel,setChannel]=useState("stdout");
  const lit=cellLight(activity,cell);
  useEffect(()=>setChannel(cell?.stderr?"stderr":"stdout"),[cell?.event.id,cell?.stderr]);
  return <div className={"atlas-cell"+(lit?" is-lit":"")} data-active-event={lit?.event} data-activity={lit?.state} data-running={cell?!cell.done:false} aria-label="작업 환경의 Python 코드 셀">
    <div className="atlas-cell-toolbar"><span className="atlas-terminal-dots" aria-hidden="true"><i/><i/><i/></span><Terminal size={14}/><strong>{cell?.command??"Python 코드 셀"}</strong>
      <span>{lit?lit.state==="running"?"● 실행 중":lit.state==="transfer"?"● 결과 전달":"● 결과 수신":cell?(cell.done?"결과 기록":"실행 시작 기록"):"실행 대기"}</span><button onClick={open} aria-label="실행 코드 전체 펼치기"><Maximize2 size={14}/></button></div>
    {cell&&<small className="atlas-cell-origin">{cell.partial?"보존된 코드 발췌":"실제 실행 코드"} · {cell.code.split("\n").length}줄</small>}
    <div className="atlas-cell-code" role="button" tabIndex={cell?0:-1} aria-label="코드 셀의 이 시점 입출력" onClick={()=>{if(cell)open();}} onKeyDown={e=>{if(cell&&(e.key==="Enter"||e.key===" ")){e.preventDefault();open();}}}><CodeLines code={cell?.code??""}/></div>
    <div className="atlas-output-tabs" role="tablist" aria-label="실행 결과 종류">{["stdout","stderr","output"].map(key=><button key={key} role="tab" aria-selected={channel===key} onClick={()=>setChannel(key)}>{key==="output"?"반환 결과":key}{key==="stderr"&&cell?.stderr?<TriangleAlert size={11}/>:null}</button>)}<span>{cell?.done?`종료 코드 ${cell.exitCode??"미기록"}`:"결과 수신 대기"}</span></div>
    <div className="atlas-cell-result" role="tabpanel" onDoubleClick={open}><Snippet value={cell?.done?cell[channel as "stdout"|"stderr"|"output"]:null} empty={cell?"이 시점에는 결과 기록이 없습니다.":"실제 실행 사건을 선택하면 표시됩니다."}/></div>
  </div>;
}
function Connections({board,frame,nodes,selection,edges,open}:{board:React.RefObject<HTMLDivElement|null>;frame:AtlasFrame|undefined;nodes:AtlasNode[];selection:string;edges?:{source:string;target:string;label?:string}[];open:(edge:TransferSelection)=>void}){
  const [layout,setLayout]=useState<{boxes:Record<string,NodeBox>;width:number;height:number}>({boxes:{},width:0,height:0});
  const [moving,setMoving]=useState(false);
  const key=frame?.event.id,marker=useId().replace(/:/g,"");
  useEffect(()=>{
    const root=board.current;if(!root)return;
    const locate=()=>{
      const r=root.getBoundingClientRect(),boxes:Record<string,NodeBox>={};
      root.querySelectorAll<HTMLElement>("[data-atlas-node],[data-atlas-child]").forEach(el=>{const t=el.getBoundingClientRect();boxes[el.dataset.atlasNode??el.dataset.atlasChild!]={left:t.left-r.left,top:t.top-r.top,width:t.width,height:t.height};});
      setLayout({boxes,width:r.width,height:r.height});
    };
    const observer=new ResizeObserver(locate);observer.observe(root);root.querySelectorAll<HTMLElement>("[data-atlas-node]").forEach(el=>observer.observe(el));locate();return ()=>observer.disconnect();
  },[board,selection,nodes.map(x=>x.id).join("|")]);
  useEffect(()=>{
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){setMoving(false);return;}
    setMoving(true);const timer=setTimeout(()=>setMoving(false),1250);return ()=>clearTimeout(timer);
  },[key]);
  const routes=useMemo(()=>{const placed:DiagramRoute[]=[];for(const edge of atlasRelations(nodes,edges)){const route=diagramRoute(edge,layout.boxes,layout.width,layout.height,placed.map(r=>r.labelBox));if(route)placed.push(route);}return placed;},[nodes,edges,layout]);
  const active=useMemo(()=>frame&&frame.from!==frame.to?(routes.find(r=>r.source===frame.from&&r.target===frame.to)??diagramRoute({source:frame.from,target:frame.to,label:frame.label},layout.boxes,layout.width,layout.height)):null,[frame,routes,layout]);
  const actor=frame?.from==="model"?"Model":frame?.from==="work"?frame.dock?.span.op==="execute_python"||frame.event.kind==="python_execution"?"Python":"작업 Docker":frame?.from==="grade"?"평가기":frame?.from==="replay"?"Replay":"Runner";
  if(!layout.width)return null;
  return <><svg className="atlas-connections" viewBox={`0 0 ${layout.width} ${layout.height}`} role="group" aria-label="전달 화살표 · 클릭하여 실제 입출력 확인">
    <defs>{["base","active"].map(name=><marker key={name} id={marker+name} markerWidth="8" markerHeight="8" refX="7" refY="4" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1 L7 4 L1 7" fill="none" stroke={name==="active"?"#3562e7":"#8193ad"} strokeWidth="1.5" strokeLinejoin="round"/></marker>)}</defs>
    {routes.map(route=>{const selected=active?.source===route.source&&active.target===route.target,uncertain=nodes.some(n=>(n.id===route.source||n.id===route.target)&&!n.recorded),click=()=>open(route);return <g key={route.source+":"+route.target} role="button" tabIndex={0} aria-label={`전달 입출력 · ${route.label} · ${nodes.find(n=>n.id===route.source)?.label} → ${nodes.find(n=>n.id===route.target)?.label}`} onClick={click} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();click();}}} className={"atlas-relation"+(selected?" is-active":"")} data-source={route.source} data-target={route.target} data-uncertain={uncertain}>
      <title>{`${nodes.find(n=>n.id===route.source)?.label} → ${nodes.find(n=>n.id===route.target)?.label} · ${route.label}${uncertain?" · 동작 확인 필요":""}`}</title>
      <path d={route.path} className="atlas-edge-hit"/><path d={route.path} className={"atlas-structure-link"+(route.kind==="record"?" is-record":"")} markerEnd={`url(#${marker}${selected?"active":"base"})`}/>
      <text className={"atlas-edge-label"+(route.vertical?" is-vertical":"")} x={route.labelAt[0]} y={route.labelAt[1]} textAnchor={route.labelAnchor} dominantBaseline="central">{route.label}</text>
    </g>;})}
    {active&&!routes.includes(active)&&<path d={active.path} className="atlas-observed-link" markerEnd={`url(#${marker}active)`}/>}
    {moving&&active&&<path key={key} d={active.path} className="atlas-active-route"/>}
    </svg>
    {moving&&active&&<svg className="atlas-avatar-layer" viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true" data-actor={actor}><g key={key}>
      <animateMotion dur="1.15s" path={active.path} calcMode="spline" keyTimes="0;1" keyPoints="0;1" keySplines=".35 0 .2 1" fill="freeze"/>
      <ellipse cy="7.5" rx="5" ry="1.4" fill="#224c8e26"/><circle cy="-5" r="2.7" fill="#3562e7" stroke="white" strokeWidth="1"/><rect x="-3" y="-1.5" width="6" height="7" rx="2" fill="#3562e7"/>
      <path d="M-1.7 4.5l-1 3M1.7 4.5l1 3" stroke="#284c96" strokeWidth="1.3"/>
      <rect x="4" y="-2.5" width="6" height="8" rx="1" fill="white" stroke="#3562e7"/><path d="M5.5 0h3M5.5 2h2" stroke="#8ea9dc"/>
      <text x="0" y="-13" textAnchor="middle" className="atlas-actor-label">{actor}</text>
    </g></svg>}</>;
}
function Node({node,selected,current,onClick,children}:{node:AtlasNode;selected:boolean;current:boolean;onClick:()=>void;children?:ReactNode}){
  const Icon=icons[node.role];
  return <section className={`atlas-node atlas-node-${node.role}${selected?" is-selected":""}${current?" is-current":""}`} data-atlas-node={node.id} data-recorded={node.recorded}>
    <button className="atlas-node-head" onClick={onClick} aria-label={node.label+" 내부 확대"} aria-expanded={selected}><Icon size={19}/><span><strong>{node.label}</strong><small>{node.detail}</small></span><Maximize2 size={13}/></button>{children}</section>;
}
function ModelReason({run,event}:{run:Run;event:TraceEvent|undefined}){
  const reason=reasoningFor(run,event);
  const response=run.events.filter(e=>e.kind==="model_response"&&!!event?.call&&e.call===event.call&&((e.offsetMs!==null&&event.offsetMs!==null)?e.offsetMs<=event.offsetMs:run.events.indexOf(e)<=run.events.indexOf(event))).sort((a,b)=>Number(!!b.cost)-Number(!!a.cost)||Object.keys(b.details).length-Object.keys(a.details).length)[0];
  const usage=response?usageOf(response):null;
  return <><dl className="atlas-model-detail"><div><dt>사용한 모델</dt><dd>{run.condition.model??"미기록"}</dd></div><div><dt>추론 설정</dt><dd>{run.condition.effort??"미기록"} · {run.condition.reasoning_mode??"모드 미기록"}</dd></div></dl><div className="atlas-detail-heading"><BrainCircuit size={18}/><div><h3>Reasoning · 공식 추론 요약</h3><p>Responses API의 reasoning.summary</p></div></div>
    {reason.official.length?reason.official.map((s,i)=><article key={i} className="atlas-reason-fragment"><small>요약 {i+1}</small><p>{safe(s)}</p></article>):<p className="atlas-empty">{reason.status==="not_returned"?"API가 요약 본문을 반환하지 않았습니다.":reason.status==="count_only"?"요약 개수는 있으나 본문이 이 기록에 연결되지 않았습니다.":"이 시점에 확인할 수 있는 공식 요약이 없습니다."}</p>}
    <p className="atlas-detail-note">출력 중 추론 토큰 {n(reason.tokens)} · 내부 CoT 원문은 API 공개 범위가 아닙니다.</p>
    {usage&&<dl className="atlas-call-metrics"><div><dt>입력</dt><dd>{n(usage.input)}</dd></div><div><dt>입력 중 캐시</dt><dd>{n(usage.cached)}</dd></div><div><dt>출력</dt><dd>{n(usage.output)}</dd></div><div><dt>출력 중 추론</dt><dd>{n(usage.reasoning)}</dd></div><div><dt>호출 소요</dt><dd>{elapsed(response?.durationMs??null)}</dd></div><div><dt>호출 비용</dt><dd>{costText(costFor([run],response?.call))}</dd></div></dl>}
    {!!reason.agent.length&&<section className="atlas-agent-reason"><h3>에이전트 행동 설명</h3><p className="atlas-detail-note">ReAct Thought / 응답 reason · 모델이 출력한 설명</p>{reason.agent.map((s,i)=><p key={i}>{safe(s)}</p>)}</section>}
    {reason.source&&<small className="atlas-source">{reason.source}</small>}</>;
}
function Request({run,event}:{run:Run;event:TraceEvent|undefined}){
  const turn=event?.call?run.taskMap?.selfDebugTurns?.find(t=>t.call===event.call):null;
  const react=event?.call&&run.events.filter(e=>e.kind==="request_input"&&e.call===event.call).length===1?run.reactTrace?.steps.find(s=>s.callId===event.call):undefined;
  const direct=event?.body?.parts.input?.text??event?.body?.parts.instructions?.text;
  const inputPart=event?.body?.parts.input??event?.body?.parts.instructions;
  const partial=inputPart?.omittedAt!=null;
  const raw=direct??(turn?JSON.stringify(turn.request):undefined)??react?.request;
  let messages:Array<{role?:string;content?:unknown;type?:string;output?:unknown}>|null=null;
  if(raw)try{const p=JSON.parse(raw);messages=Array.isArray(p)?p:Array.isArray(p.input)?p.input:Array.isArray(p.messages)?p.messages:null;}catch{/* original text */}
  const content=(m:NonNullable<typeof messages>[number])=>typeof m.content==="string"?m.content:Array.isArray(m.content)?m.content.map(p=>typeof p?.text==="string"?p.text:JSON.stringify(p)).join("\n"):typeof m.output==="string"?m.output:JSON.stringify(m.content??m,null,2);
  const label=(m:NonNullable<typeof messages>[number])=>m.role==="system"||m.role==="developer"?"기본 지시":m.role==="user"?"지시·코드·피드백":m.role==="assistant"?"이전 모델 응답":m.type==="function_call_output"?"도구 실행 결과":m.type==="function_call"?"도구 호출":m.role??m.type??"입력";
  return <><h3>이 호출에 저장된 입력</h3>{partial&&<p className="atlas-detail-note">입력 발췌 · 원문 {n(inputPart?.chars)}자 중 일부만 보존됐습니다.</p>}{!direct&&turn&&<p className="atlas-detail-note">보존된 요청 메시지 배열입니다. API 전송 전체 설정과는 구분합니다.</p>}{messages?<div className="atlas-messages">{messages.map((m,i)=><details key={i} open={i===0}><summary>{i+1} · {label(m)}</summary><Snippet value={content(m)}/></details>)}</div>:<Snippet value={raw} empty="이 호출의 요청 본문은 이 시점에 연결되지 않았습니다."/>}<details><summary>{partial?"보존된 입력 발췌":direct?"전송한 메시지 전체 · 원본 JSON":"보존된 메시지 배열 · JSON"}</summary><Snippet value={raw}/></details></>;
}
function CellDetails({cell}:{cell:AtlasCell|null}){
  return cell?<><div className="atlas-detail-meta"><code>{cell.event.call}</code><span>{cell.done?"실행 결과 기록":"실행 시작 기록"}</span></div><h3>코드 {cell.partial?"· 발췌":"· 원문"}</h3><CodeLines code={cell.code}/><h3>stdout</h3><Snippet value={cell.stdout}/><h3>stderr</h3><Snippet value={cell.stderr}/><h3>반환 결과</h3><Snippet value={cell.output}/><small className="atlas-source">{cell.source}</small>{cell.room&&<dl className="atlas-facts"><dt>컨테이너</dt><dd>{cell.room.container}</dd><dt>이미지</dt><dd>{cell.room.image}</dd><dt>네트워크</dt><dd>{cell.room.offline?"차단":"차단 미확인"}</dd><dt>입력</dt><dd>{cell.room.inputReadonly?"읽기 전용":"읽기 전용 미확인"}</dd></dl>}</>:<p className="atlas-empty">이 시점의 Python 실행 본문이 없습니다.</p>;
}
function EvaluationDetails({run}:{run:Run}){
  const evaluation=run.taskMap?.evaluation;
  return <><h3>평가 기준·결과</h3><p>{evaluation?.criterion??"평가 기준 본문이 연결되지 않았습니다."}</p><p>{evaluation?.decision}</p><p>{evaluation?.replay}</p>{evaluation?.scores?.length?<table><thead><tr><th>지표·그룹</th><th>제출 점수</th><th>기준선</th></tr></thead><tbody>{evaluation.scores.map(s=><tr key={s.label}><td>{s.label}</td><td>{s.value.toFixed(4)}</td><td>{s.reference.toFixed(4)}</td></tr>)}</tbody></table>:null}<p className="atlas-detail-note">시각이 없는 최종 결과는 실행 시점과 구분합니다.</p></>;
}
export function TaskMapDialog({run,runs,selectRun,close}:{run:Run;runs?:Run[];selectRun?:(r:Run)=>void;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),board=useRef<HTMLDivElement>(null);
  const frames=useMemo(()=>atlasTimeline(run),[run]),nodes=useMemo(()=>atlasNodes(run),[run]);
  const [cursor,setCursor]=useState(()=>{const target=new URL(location.href).searchParams.get("mapEvent"),explicit=target?frames.findIndex(f=>f.event.id===target):-1;return explicit>=0?explicit:Math.max(0,frames.findIndex(f=>f.event.kind==="request_input"));});
  const [playing,setPlaying]=useState(false),[delay,setDelay]=useState(1400),[panel,setPanel]=useState<Panel>(null),[selected,setSelected]=useState(""),[follow,setFollow]=useState(false),[all,setAll]=useState(false);
  const [zoom,setZoom]=useState<ZoomTarget|null>(null);
  const count=frames.length,last=Math.max(0,count-1),index=Math.min(cursor,last),frame=frames[index];
  const activity=useMemo(()=>playbackActivity(run,frames,index),[run,frames,index]);
  const io=useMemo(()=>callIO(run,frames,index),[run,frames,index]);
  const graphKey="sal.agent.structure.v1:"+run.id;
  const [graphOverride,setGraphOverride]=useState<AgentStructure|null>(()=>{try{const value=localStorage.getItem(graphKey);return value?agentStructureSchema.parse(JSON.parse(value)):null;}catch{return null;}});
  const graph=useMemo(()=>structureFor(run,graphOverride),[run,graphOverride]);
  const cell=useMemo(()=>{const work=frames.slice(0,index+1).filter(f=>f.role==="work");return cellFor(run,work,work.length-1);},[run,frames,index]);
  const seen=frames.slice(0,index+1),completed=new Set(seen.map(f=>f.role));
  const reasonEvent=frame?.event.call?frame.event:[...seen].reverse().find(f=>f.event.kind==="model_response")?.event;
  const cost=costFor([{...run,events:seen.map(f=>f.event),calls:new Set(seen.filter(f=>f.event.kind==="request_input").map(f=>f.event.call)).size}]);
  const usage=usageFor({...run,events:seen.map(f=>f.event),calls:Math.max(0,new Set(seen.filter(f=>f.event.kind==="model_response").map(f=>f.event.call)).size)});
  useEffect(()=>{
    const el=dialog.current!,previous=document.activeElement;el.showModal();const saved=document.body.style.overflow;document.body.style.overflow="hidden";
    return ()=>{el.close();document.body.style.overflow=saved;if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};
  },[]);
  useEffect(()=>{if(follow)setCursor(last);},[follow,last]);
  useEffect(()=>{if(!playing)return;if(index>=last){setPlaying(false);return;}const next=frames.findIndex((f,i)=>i>index&&(all||majorFrame(f)));const id=setTimeout(()=>setCursor(next>=0?next:last),delay);return ()=>clearTimeout(id);},[playing,index,last,delay,all]);
  const move=(value:number)=>{setPlaying(false);setFollow(false);setCursor(Math.max(0,Math.min(last,value)));};
  const pick=(id:string,next:Panel)=>{setSelected(id);setPanel(old=>selected===id&&old===next?null:next);};
  const enlarge=(target:ZoomTarget)=>{setPlaying(false);setFollow(false);setZoom(target);};
  const openTransfer=(selection:TransferSelection)=>{const event=selection.event??(!selection.internal?transferFrame(frames,index,selection.source,selection.target)?.event.id:undefined);enlarge({node:"model",mode:"transfer",transfer:{...selection,event}});};
  const graphMap=(large=false)=><AgentMap graph={graph} frames={frames} cursor={index} large={large} expand={large?undefined:()=>enlarge({node:"model",mode:"agent"})} edit={()=>enlarge({node:"model",mode:"agent-edit"})} openNode={(node,event)=>enlarge({node:"model",mode:"agent-node",agent:node.id,event})} openEdge={(edge,event)=>openTransfer({...edge,label:edge.label??"하네스 내부 연결",event,internal:true})} model={large?<button className="atlas-large-model" onClick={()=>enlarge({node:"model"})}>Model<small>{run.condition.model??"모델명 미기록"}</small></button>:<Node node={nodes.find(n=>n.id==="model")!} selected={zoom?.node==="model"} current={frame?.role==="model"} onClick={()=>enlarge({node:"model"})}><div className="atlas-model-links"><button className="atlas-node-link" onClick={()=>enlarge({node:"model",mode:"io",side:"output"})}><FileCode2 size={12}/>생성물</button><button className="atlas-node-link" onClick={()=>pick("model","reason")} aria-label="모델·추론 요약"><BrainCircuit size={12}/>추론 요약</button></div></Node>}/>;
  const seekEvent=(id:string)=>{const at=frames.findIndex(f=>f.event.id===id);if(at>=0)move(at);};
  const jump=(kind:"error"|"request")=>{const next=frames.findIndex((f,i)=>i>index&&(kind==="error"?f.event.status==="fail":f.event.kind==="request_input"));if(next>=0)move(next);};
  const label=frame?`${names[frame.from]}${frame.from!==frame.to?" → "+names[frame.to]:""}`:"기록 준비";
  const executionEvents=seen.filter(f=>f.event.kind==="python_execution");
  const seenEvents=useMemo(()=>seen.map(f=>f.event),[frames,index]);
  const zoomNode=nodes.find(node=>node.id===zoom?.node);
  const zoomCell=useMemo(()=>{const relevant=frames.slice(0,index+1).filter(f=>f.role===zoomNode?.role);return cellFor(run,relevant,relevant.length-1);},[run,frames,index,zoomNode?.role]);
  const showSource=()=>{const p=new URL(location.href);p.searchParams.set("event",frame?.event.id??"");p.searchParams.set("map","1");p.searchParams.set("mapEvent",frame?.event.id??"");history.replaceState(null,"",p);navigator.clipboard?.writeText(p.href).catch(()=>{});};
  return <dialog ref={dialog} className="atlas-dialog" onCancel={close} aria-label="실험 3D 실행 지도" data-atlas-version="6">
    <header className="atlas-top"><div className="atlas-brand"><Layers size={21}/><strong>실행 지도</strong><span>기록 재생</span></div>
      <div className="atlas-run-select"><label htmlFor="atlas-run">실험</label><select id="atlas-run" value={run.id} onChange={e=>{const next=runs?.find(r=>r.id===e.target.value);if(next)selectRun?.(next);}}>{(runs?.length?runs:[run]).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
      <span className="atlas-runtime">{run.taskMap?.workspace??"환경 미기록"} · {harnessName(run)}</span>
      <button className="atlas-close" onClick={close} aria-label="3D 지도 닫기"><X size={21}/></button></header>
    <IOBar io={io} open={side=>enlarge({node:side==="input"?"runner":"model",mode:"io",side})}/>
    <Journey run={run} frames={frames} cursor={index} open={openTransfer}/>
    <div className="atlas-context"><div><span className={"atlas-state "+(frame?.event.status==="fail"?"error":"")}>{frame?.event.status==="fail"?<TriangleAlert size={13}/>:<span className="atlas-live-dot"/>}{frame?.event.status==="fail"?"오류 기록":frame?.event.body?.origin==="reconstructed"?"재구성 기록":"저장 기록"}</span><h2>{activity.verb||"실행 기록을 불러옵니다"}</h2><p><b>{activity.actor}{activity.target&&activity.actor!==activity.target?" → "+activity.target:""}</b><span>{frameTime(frame)}</span><span title={activity.files.map(f=>f.path).join("\n")}>{activity.files[0]?.path??activity.operation??label}</span></p></div>
      <div className="atlas-context-controls"><button className="atlas-current-io" disabled={!frame} onClick={()=>frame&&enlarge({node:nodes.some(n=>n.id===frame.role)?frame.role:"runner",event:frame.event.id,mode:"event"})}><FileText size={14}/>이 시점 입출력</button><button onClick={()=>pick("structure","structure")}><Layers size={14}/>구조·근거</button><button onClick={()=>jump("error")}><TriangleAlert size={14}/>다음 오류</button>{run.live?.state==="running"&&<button aria-pressed={follow} onClick={()=>{setFollow(v=>!v);setPlaying(false);}}>최신 기록 따라가기</button>}</div></div>
    <div className={"atlas-main"+(panel?" has-panel":"")}>
      <div ref={board} className="atlas-board" data-harness={harnessName(run)}>
        <div className="atlas-host-boundary"><span><Server size={12}/>입력 · 실행 · 기록</span></div>
        <AtlasPlinths root={board} revision={nodes.map(x=>x.id+":"+x.label).join("|")+(panel??"")}/>
        <Connections board={board} frame={frame} nodes={nodes} selection={(panel??"")+JSON.stringify(graph)} edges={run.taskMap?.architecture?.edges} open={openTransfer}/>
        <div className="atlas-grid">
          {graphMap()}
          {nodes.filter(node=>node.id===node.role&&!['model','memory'].includes(node.role)).map(node=><Node key={node.id} node={node} selected={zoom?.node===node.id||selected===node.id&&!!panel} current={frame?.role===node.role} onClick={()=>enlarge({node:node.id})}>
            {node.role==="task"&&<FileMiniature run={run} role="task" seen={seenEvents} activity={activity} onOpen={hit=>enlarge({node:node.id,...hit})}/>}
            {node.role==="runner"&&<div className="atlas-runner-tasks"><span>지시·입력 준비</span><span>코드 → 작업 Docker</span><span>실행 결과 → 다음 요청</span><button onClick={()=>enlarge({node:node.id,mode:"io",side:"input"})}>구성한 입력 보기 <ArrowRight size={11}/></button></div>}
            {node.role==="model"&&<><div className="atlas-model-links"><button className="atlas-node-link" onClick={()=>enlarge({node:node.id,mode:"io",side:"output"})}><FileCode2 size={13}/>생성물·응답</button><button className="atlas-node-link" onClick={()=>pick(node.id,"reason")} aria-label="모델·추론 요약"><BrainCircuit size={13}/>모델·추론 요약</button></div><small className="atlas-node-foot">{io.output.state==="recorded"?`${io.output.blocks.filter(b=>["code","file","action"].includes(b.kind)).length}개 생성 항목`:io.output.state==="waiting"?"응답 수신 전":"응답 본문 미수집"}</small></>}
            {node.role==="work"&&<div className="atlas-work-contents"><div className="atlas-work-inventory">{roomsFor(run,"work").length?<RoomMiniatures run={run} role="work" seen={seenEvents} activity={activity} onOpen={(room,hit)=>enlarge({node:node.id,room,...hit})}/>:<FileMiniature run={run} role="work" seen={seenEvents} activity={activity} onOpen={hit=>enlarge({node:node.id,...hit})}/>}</div><Cell cell={cell} activity={activity} open={()=>{const lit=cellLight(activity,cell);enlarge({node:node.id,event:lit?.event??cell?.event.id,room:cell?.room?.container,mode:cell?"event":undefined});}}/></div>}
            {node.role==="submission"&&<FileMiniature run={run} role="submission" seen={seenEvents} activity={activity} onOpen={hit=>enlarge({node:node.id,...hit})}/>}
            {node.role==="grade"&&<div className="atlas-grade-contents"><FileMiniature run={run} role="grade" seen={seenEvents} activity={activity} onOpen={hit=>enlarge({node:node.id,...hit})}/>{!!roomsFor(run,"grade").length&&<RoomMiniatures run={run} role="grade" seen={seenEvents} activity={activity} onOpen={(room,hit)=>enlarge({node:node.id,room,...hit})}/>}</div>}
            {node.role==="replay"&&(roomsFor(run,"replay").length?<RoomMiniatures run={run} role="replay" seen={seenEvents} activity={activity} onOpen={(room,hit)=>enlarge({node:node.id,room,...hit})}/>:<small className="atlas-node-foot">{completed.has("replay")?"재실행 기록 확인":"시각·사건 연결 여부 확인"}</small>)}
            {node.role==="memory"&&<small className="atlas-node-foot">기록된 조회·갱신만 표시</small>}
            {node.role==="logs"&&<div className="atlas-log-sink"><span>{index+1} / {count}개 사건</span><small>원본 로그 → 조회 화면</small><button className="atlas-node-link" onClick={()=>pick(node.id,"logs")}>사건·출처 보기</button></div>}
            {nodes.some(x=>x.id!==x.role&&(x.parent===node.id||x.role===node.role))&&<div className="atlas-child-nodes">{nodes.filter(x=>x.id!==x.role&&(x.parent===node.id||x.role===node.role)).map(x=><button key={x.id} data-atlas-child={x.id} onClick={()=>enlarge({node:x.id})} title={x.detail}>{x.label}</button>)}</div>}
          </Node>)}
        </div>
        <div className="atlas-legend"><span><i/>현재 전달</span><span>화살표 · 전달 방향</span><span>작은 인물 · 전달 중인 주체</span><span>점선 · 기록 수집·미확인 관계</span><button onClick={()=>pick("structure","structure")}>{run.taskMap?.architecture?"등록된 구조 명세":"로그·메타데이터 기반 구조"}</button></div>
      </div>
      {panel&&<aside className="atlas-inspector" aria-label="선택한 구성요소 상세"><header><b>{panel==="reason"?"모델의 공개 추론 기록":panel==="code"?"실행 코드·입출력":panel==="files"?"태스크 파일":panel==="logs"?"실제 사건":panel==="evaluation"?"평가 환경":"입력·구조 근거"}</b><button onClick={()=>setPanel(null)} aria-label="상세 접기"><X size={17}/></button></header><div className="atlas-inspector-body">
        {panel==="reason"&&<ModelReason run={run} event={reasonEvent}/>}
        {panel==="code"&&<>{cell?<><div className="atlas-detail-meta"><code>{cell.event.call}</code><span>{cell.done?"실행 결과 기록":"실행 시작 기록"}</span></div><h3>코드 {cell.partial?"· 발췌":"· 원문"}</h3><CodeLines code={cell.code}/><h3>stdout</h3><Snippet value={cell.stdout}/><h3>stderr</h3><Snippet value={cell.stderr}/><details><summary>반환 결과</summary><Snippet value={cell.output}/></details><small className="atlas-source">{cell.source}</small>{cell.room&&<dl className="atlas-facts"><dt>컨테이너</dt><dd>{cell.room.container}</dd><dt>이미지</dt><dd>{cell.room.image}</dd><dt>네트워크</dt><dd>{cell.room.offline?"차단":"차단 미확인"}</dd><dt>입력</dt><dd>{cell.room.inputReadonly?"읽기 전용":"읽기 전용 미확인"}</dd></dl>}</>:<p className="atlas-empty">아직 Python 실행 기록이 없습니다.</p>}</>}
        {panel==="input"&&<><Request run={run} event={frame?.event.kind==="request_input"?frame.event:[...seen].reverse().find(f=>f.event.kind==="request_input"&&(!frame?.event.call||f.event.call===frame.event.call))?.event}/><h3>후속 요청으로 전달된 기록</h3>{run.feedback.filter(f=>seen.some(s=>s.event.id===f.attachment)).slice(-10).map((f,i)=><p key={i} className="atlas-feedback"><code>{f.origin??"원본 ID 미확인"}</code><ArrowRight size={12}/><code>{f.attachment}</code><small>{f.status}</small></p>)}</>}
        {panel==="files"&&<><h3>{run.taskMap?.name??run.task??"태스크"}</h3><p className="atlas-detail-note">파일 목록의 공개 입력·평가 전용 역할을 구분합니다. 실제 읽기·마운트는 해당 사건에서 확인합니다.</p>{run.taskMap?.files.map(f=><div key={f.path} className="atlas-file-row"><FileText size={14}/><code>{f.path}</code><small>{f.role==="verifier"?"평가 전용":f.role}</small></div>)}{!run.taskMap?.files.length&&<p>이 실행에는 태스크 폴더 명세가 없습니다.</p>}</>}
        {panel==="evaluation"&&<><h3>{nodes.find(x=>x.role==="grade")?.label}</h3><p>{run.taskMap?.evaluation?.criterion??"평가 기준 본문이 연결되지 않았습니다."}</p><p>{run.taskMap?.evaluation?.decision}</p><p>{run.taskMap?.evaluation?.replay}</p>{run.taskMap?.evaluation?.scores?.length?<table><thead><tr><th>지표·그룹</th><th>제출 점수</th><th>기준선</th></tr></thead><tbody>{run.taskMap.evaluation.scores.map(s=><tr key={s.label}><td>{s.label}</td><td>{s.value.toFixed(4)}</td><td>{s.reference.toFixed(4)}</td></tr>)}</tbody></table>:null}<p className="atlas-detail-note">위 표는 이 실행에 저장된 최종 결과입니다. 시각이 없는 결과를 시간순 실행 장면으로 만들지 않습니다.</p></>}
        {panel==="structure"&&<><h3>이 실행의 구성</h3><p className="atlas-detail-note">{run.taskMap?.architecture?`구조 명세 ${run.taskMap.architecture.version}`:"구조 명세 미등록 · 실행 로그와 태스크 메타데이터로 구성했습니다."}</p><dl className="atlas-facts">{nodes.map(x=><div key={x.id}><dt>{x.label}</dt><dd>{x.detail}<small>{x.recorded?"관련 기록·명세 있음":"실제 동작 미확인"} · {x.source}</small></dd></div>)}</dl><h3>관측 범위</h3><p>공식 추론 요약과 에이전트가 출력한 설명을 구분합니다. 코드 셀은 실제 저장된 실행 기록을 재생합니다.</p><p>파일 복사·마운트·컨테이너 생성·종료·평가의 사건이 없으면 그 시각을 만들어 넣지 않습니다.</p>{run.taskMap?.lifecycle?.gaps?.length?<ul>{run.taskMap.lifecycle.gaps.map(g=><li key={g}>{g}</li>)}</ul>:null}</>}
        {panel==="logs"&&<><div className="atlas-logs-filter"><span>{count.toLocaleString()}개 전체 사건</span><button aria-pressed={all} onClick={()=>setAll(v=>!v)}>{all?"주요 사건만":"모든 사건"}</button></div><ol className="atlas-event-list">{frames.flatMap((f,i)=>all||majorFrame(f)?[{f,i}]:[]).map(({f,i})=><li key={f.event.id+":"+i}><button data-event-id={f.event.id} aria-current={i===index?"step":undefined} onClick={()=>move(i)}><small>{frameTime(f)}</small><span>{f.label}</span>{f.event.status==="fail"&&<TriangleAlert size={12}/>}</button></li>)}</ol></>}
        {frame&&<details className="atlas-raw"><summary>선택 사건 · 원본 필드</summary><p className="atlas-source">{frame.event.source} · L{frame.event.line}</p><Snippet value={JSON.stringify(frame.event,null,2)}/></details>}
      </div></aside>}
    </div>
    <footer className="atlas-playback"><div className="atlas-play-buttons"><button onClick={()=>move(0)} aria-label="첫 사건"><RotateCcw size={16}/></button><button onClick={()=>move(index-1)} disabled={index===0} aria-label="이전 사건"><ArrowLeft size={16}/></button><button className="atlas-play" onClick={()=>{if(index===last)setCursor(0);setPlaying(v=>!v);setFollow(false);}} aria-label={playing?"재생 일시정지":"실행 기록 재생"}>{playing?<Pause size={19}/>:<Play size={19}/>}</button><button onClick={()=>move(index+1)} disabled={index===last} aria-label="다음 사건"><ArrowRight size={16}/></button></div><div className="atlas-scrubber"><input type="range" min={0} max={last} value={index} onChange={e=>move(Number(e.target.value))} aria-label="실행 기록 시간 이동"/><div><span>{frameTime(frame)} · {index+1}/{count}</span><button onClick={()=>pick("logs","logs")}>사건 선택</button><select aria-label="장면 재생 간격" value={delay} onChange={e=>setDelay(Number(e.target.value))}><option value={700}>장면당 0.7초</option><option value={1400}>장면당 1.4초</option><option value={3000}>장면당 3초</option></select><button onClick={()=>jump("request")}>다음 요청 →</button></div></div><div className="atlas-usage"><strong>토큰 {n(usage.total)}</strong><span title="사용량 기반 비용 기록 · 미확인 호출은 별도 표시">총 비용 {costText(cost)}</span><small>Python 결과 {executionEvents.length}건</small></div><button className="atlas-share" onClick={showSource} aria-label="현재 사건 재생 링크 복사"><ExternalLink size={16}/></button></footer>
    {zoom&&zoomNode&&<ZoomDialog title={zoom.mode==="transfer"?"화살표의 실제 전달 입출력":zoom.mode?.startsWith("agent")?"에이전트 하네스 구조":zoom.mode==="event"?"선택한 시점의 실제 입출력":zoom.mode==="io"?"Runner 입력 → Model 출력":zoomNode.label} subtitle={`${frameTime(zoom.mode==="transfer"?frames.find(f=>f.event.id===zoom.transfer?.event):zoom.mode==="event"?frames.find(f=>f.event.id===zoom.event):frame)} · ${zoom.mode==="transfer"?"선택한 화살표의 전달 기록":zoom.mode?.startsWith("agent")?"구조 관계와 관측 기록을 구분합니다":zoom.mode==="event"?"선택한 기록을 확인합니다":zoom.mode==="io"?"같은 호출의 보존 본문":"수집된 내부 항목 전체"}`} close={()=>setZoom(null)}>
      {zoom.mode==="transfer"&&zoom.transfer?<TransferView run={run} frames={frames} cursor={index} selection={zoom.transfer} openEvent={event=>setZoom({node:"model",event,mode:"event"})}/>:zoom.mode==="agent-edit"?<AgentEditor graph={graph} onApply={next=>{setGraphOverride(next);try{localStorage.setItem(graphKey,JSON.stringify(next));}catch{}setZoom(null);}} onReset={()=>{setGraphOverride(null);try{localStorage.removeItem(graphKey);}catch{}setZoom(null);}}/>:zoom.mode==="agent"?<div className="atlas-agent-expanded">{graphOverride&&<p className="atlas-zoom-note">이 브라우저에 등록한 보기용 구조입니다. 실행 당시 코드 버전과의 일치는 별도 확인이 필요합니다.</p>}{graphMap(true)}<div className="atlas-zoom-readable"><h3>하네스 구현 정보</h3><p>{run.harnessVersion??"버전 미기록"}</p>{run.harnessDetails?.map((section,i)=><details key={i}><summary>{section.label}</summary><dl className="atlas-facts">{section.rows.map((row,j)=><div key={j}><dt>{row.label}</dt><dd>{safe(row.value)}</dd></div>)}</dl></details>)}</div></div>:zoom.mode==="agent-node"?<div className="atlas-zoom-readable"><h3>{graph.nodes.find(n=>n.id===zoom.agent)?.label}</h3>{graph.nodes.find(n=>n.id===zoom.agent)?.source&&<p className="atlas-agent-code-source">{graph.nodes.find(n=>n.id===zoom.agent)?.source?.file}:{graph.nodes.find(n=>n.id===zoom.agent)?.source?.line} · {graph.nodes.find(n=>n.id===zoom.agent)?.source?.symbol}</p>}{zoom.event?<EventZoom run={run} frames={frames} cursor={index} id={zoom.event} openEvent={event=>setZoom({...zoom,event,mode:"event"})}/>:<p>이 구성요소에 연결된 실제 사건·입출력은 현재 시점에 미확인입니다.</p>}<details><summary>구조·코드 연결 정보</summary><Snippet value={JSON.stringify(graph.nodes.find(n=>n.id===zoom.agent),null,2)}/></details></div>:zoom.mode==="io"?<IOZoom io={io} focus={zoom.side} openEvent={event=>setZoom({...zoom,event,mode:"event"})}/>:zoom.mode==="event"&&zoom.event?<EventZoom run={run} frames={frames} cursor={index} id={zoom.event} requestView={request=><Request run={run} event={request.event}/>} openEvent={id=>setZoom({...zoom,event:id})}/>:zoomNode.role==="task"||zoomNode.role==="submission"?<FilesZoom run={run} role={zoomNode.role} seen={seenEvents} onSeek={seekEvent} file={zoom.file} activity={activity} openEvent={id=>setZoom({...zoom,event:id,mode:"event"})}/>:zoomNode.role==="work"||zoomNode.role==="replay"||zoomNode.role==="grade"?<EnvironmentZoom run={run} role={zoomNode.role} seen={seenEvents} target={zoom} onSeek={seekEvent} activity={activity} openEvent={id=>setZoom({...zoom,event:id,mode:"event"})} fallback={<div className="atlas-zoom-readable"><CellDetails cell={zoomCell}/></div>} extra={zoomNode.role==="grade"?<div className="atlas-zoom-readable"><EvaluationDetails run={run}/></div>:undefined}/>:<div className="atlas-zoom-readable">
        {zoomNode.role==="model"?<><h3>Model이 생성한 내용</h3><IOBlocks side={io.output} output/><ModelReason run={run} event={reasonEvent}/></>:zoomNode.role==="runner"?<><h3>Runner의 입력 준비와 결과 전달</h3><p>지시·자료 준비 → 코드 전달·도구 실행 → 실행 결과를 다음 요청에 연결</p><Request run={run} event={io.input.event}/></>:zoomNode.role==="logs"?<ol className="atlas-event-list">{frames.map((f,i)=><li key={f.event.id+":"+i}><button data-event-id={f.event.id} onClick={()=>move(i)} aria-current={i===index?"step":undefined}><small>{frameTime(f)}</small><span>{f.label}</span></button></li>)}</ol>:<><h3>{zoomNode.label}</h3><p>{zoomNode.detail}</p>{seen.filter(f=>f.role===zoomNode.role).map(f=><details key={f.event.id}><summary>{frameTime(f)} · {f.label}</summary><Snippet value={JSON.stringify(f.event,null,2)}/></details>)}</>}
      </div>}
    </ZoomDialog>}
  </dialog>;
}
