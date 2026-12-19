import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {Box,FileCode2,FileText,Folder,LockKeyhole,Maximize2,Terminal,X} from "lucide-react";
import type {Run,TraceEvent} from "./trace-dashboard-data";
import type {AtlasRole} from "./task-map-atlas-data";
import {dockerNames,roomState} from "./task-map-docker";
import {interiorFiles,pathTree,roomsFor,stepContents,type AtlasRoom,type AtlasStep,type InteriorFile} from "./task-map-atlas-contents";
import {fileLights,type PlaybackActivity} from "./task-map-atlas-activity";

export type ZoomTarget={node:string;room?:string;event?:string;file?:string;mode?:"event"|"io"|"agent"|"agent-edit"|"agent-node"|"transfer";side?:"input"|"output";agent?:string;transfer?:import("./task-map-atlas-transfer").TransferSelection};
export type MiniHit={file?:string;event?:string;mode?:"event"};
const mask=(value:string)=>value.replace(/\b(?:sk-(?:proj-)?[\w-]{20,}|gh[pousr]_[\w]{20,})\b/g,"[인증정보 가림]").replace(/(Bearer\s+)[\w.\-]{20,}/g,"$1[가림]");
const roleName=(role:string)=>role==="verifier"?"평가 전용":role==="generated"?"생성 파일":role==="input"?"공개 입력":role==="instruction"?"지시문":role==="submission"?"제출 파일":role==="reference"?"참고 자료":"작업 파일";
function Text({value,empty="본문 미수집"}:{value:string|null|undefined;empty?:string}){return value==null?<p className="atlas-zoom-empty">{empty}</p>:<pre>{value.length?mask(value):"출력 없음 · 0자"}</pre>;}

/** The complete miniature is scaled to the available box; no row is sliced away. */
export function Miniature({label,onOpen,children,width=380,active,defaultHit}:{label:string;onOpen:(hit?:MiniHit)=>void;children:ReactNode;width?:number;active?:string;defaultHit?:MiniHit}){
  const host=useRef<HTMLButtonElement>(null),content=useRef<HTMLDivElement>(null);
  const [scale,setScale]=useState(0.1);
  useEffect(()=>{const h=host.current,c=content.current;if(!h||!c)return;const fit=()=>{const r=h.getBoundingClientRect();if(!r.width||!r.height)return;const hint=h.querySelector<HTMLElement>(".atlas-miniature-hint")?.offsetHeight??0;setScale(Math.min((r.width-8)/Math.max(c.scrollWidth,width),(r.height-8-hint)/Math.max(c.scrollHeight,1),1));};const observer=new ResizeObserver(fit);observer.observe(h);observer.observe(c);fit();return ()=>observer.disconnect();},[width,children]);
  return <button ref={host} className={"atlas-miniature"+(active?" is-lit":"")} data-active-event={active?defaultHit?.event:undefined} aria-label={label+(active?" · "+active+" · 이 시점 입출력":" 확대")} onClick={e=>{const target=(e.target as HTMLElement).closest<HTMLElement>("[data-preview-file],[data-mini-step]");onOpen(target?{file:target.dataset.previewFile,event:target.dataset.activeEvent??target.dataset.miniStep,mode:target.dataset.activeEvent?"event":undefined}:defaultHit);}} title={active?active+" · 클릭하여 이 시점 입출력 보기":label+" · 클릭하여 확대"}>
    <div ref={content} className="atlas-miniature-content" style={{width,transform:`scale(${Math.max(.001,scale)})`}} aria-hidden="true">{children}</div>
    <span className="atlas-miniature-hint"><Maximize2 size={10}/>확대</span>
    {active&&<span className="atlas-miniature-activity">● {active}</span>}
  </button>;
}
function TinyTree({files,columns=false,activity,role,room}:{files:InteriorFile[];columns?:boolean;activity?:PlaybackActivity;role?:AtlasRole;room?:string}){
  const rows=pathTree(files),groups:Array<typeof rows>=[];for(const row of rows){if(!row.depth||!groups.length)groups.push([]);groups.at(-1)!.push(row);}
  return <div className={"atlas-mini-tree"+(columns?" has-columns":"")}>{groups.map((group,i)=><div key={i} className="atlas-mini-tree-group">{group.map(row=>{const light=row.file&&role?fileLights(activity?.files??[],row.file.path,role,room):undefined;return <div key={row.key} className={"atlas-mini-tree-row"+(row.file?.role==="verifier"?" is-private":"")+(light?" is-lit":"")} style={{paddingLeft:row.depth*13}} data-preview-file={row.file?.path} data-active-event={light?.event} title={light?.label}>
    {row.directory?<Folder size={12}/>:row.file?.role==="verifier"?<LockKeyhole size={11}/>:<FileText size={11}/>}<span>{row.label}{row.directory?"/":""}</span>{row.file&&<small>{light?.label??roleName(row.file.role)}</small>}
  </div>;})}</div>)}{!files.length&&<p>파일 기록 없음</p>}</div>;
}
export function FileMiniature({run,role,seen,onOpen,activity}:{run:Run;role:AtlasRole;seen:TraceEvent[];onOpen:(hit?:MiniHit)=>void;activity?:PlaybackActivity}){
  const files=useMemo(()=>interiorFiles(run,role,seen),[run,role,seen]);
  const lit=files.map(f=>fileLights(activity?.files??[],f.path,role)).filter(Boolean),first=lit[0];
  return <Miniature width={role==="task"?610:380} label={role==="task"?`태스크 파일 전체 ${files.length}개`:role==="grade"?"평가 파일·기준 전체":role==="work"?"작업 파일 전체":"제출 파일 전체"} onOpen={onOpen} active={first?`${first.label} · ${lit.length}개`:undefined} defaultHit={first?{file:first.path,event:first.event,mode:"event"}:undefined}>
    <div className="atlas-mini-title">{role==="task"?"태스크 폴더":role==="grade"?"평가 전용 파일":role==="work"?"작업 파일":"제출 파일"} · {files.length}개</div><TinyTree files={files} columns={role==="task"} role={role} activity={activity}/>
    {role==="grade"&&run.taskMap?.evaluation&&<div className="atlas-mini-evaluation"><b>평가 기준</b><p>{run.taskMap.evaluation.criterion}</p>{run.taskMap.evaluation.scores.map(s=><div key={s.label}>{s.label} · {s.value.toFixed(4)}</div>)}</div>}
  </Miniature>;
}
export function RoomMiniatures({run,role,seen,onOpen,activity}:{run:Run;role:AtlasRole;seen:TraceEvent[];onOpen:(room:string,hit?:MiniHit)=>void;activity?:PlaybackActivity}){
  const rooms=roomsFor(run,role),ids=new Set(seen.map(e=>e.id));
  return <div className="atlas-room-miniatures" data-room-count={rooms.length}>{rooms.map((room,i)=>{const lit=activity?.steps.find(s=>s.room===room.container);return <Miniature key={room.container} width={610} label={`${room.purpose??"컨테이너 "+(i+1)} 내부 전체`} onOpen={hit=>onOpen(room.container,hit)} active={lit?`${dockerNames[lit.operation]??lit.operation} · ${lit.state==="running"?"진행 중":lit.state==="transfer"?"결과 전달":"결과 수신"}`:undefined} defaultHit={lit?{event:lit.event,mode:"event"}:undefined}>
    <div className="atlas-mini-title"><Box size={13}/>{room.purpose??"컨테이너 "+(i+1)} · {roomState(room,ids)}</div>
    <div className="atlas-mini-image">{room.image}</div><div className="atlas-mini-room-grid"><TinyTree files={interiorFiles(run,role,seen,room)} role={role} room={room.container} activity={activity}/>
    <div><div className="atlas-mini-title"><Terminal size={12}/>작업 · {room.steps.length}개</div><div className="atlas-mini-operations">{room.steps.map(step=>{const active=activity?.steps.find(s=>s.room===room.container&&s.start===step.start);return <div key={step.start} data-mini-step={step.start} data-active-event={active?.event} className={(ids.has(step.end)?"is-done":"")+(active?" is-lit":"")}><i/>{dockerNames[step.op]??step.op}{step.path&&<code>{step.path}</code>}<small>{active?.state==="running"?"진행 중":ids.has(step.end)?step.status==="ok"?"완료":"오류":ids.has(step.start)?"진행":"다른 시점"}</small></div>;})}</div></div></div>
    <div className="atlas-mini-channels"><span>코드</span><span>stdout</span><span>stderr</span><span>반환 결과</span></div>
  </Miniature>;})}</div>;
}

function FileTree({files,selected,choose,activity,role,room,openEvent}:{files:InteriorFile[];selected?:string;choose:(file:InteriorFile)=>void;activity?:PlaybackActivity;role?:AtlasRole;room?:string;openEvent?:(id:string)=>void}){
  return <div className="atlas-zoom-tree">{pathTree(files).map(row=>{const lit=row.file&&role?fileLights(activity?.files??[],row.file.path,role,room):undefined;return row.file?<button key={row.key} onClick={()=>lit&&openEvent?openEvent(lit.event):choose(row.file!)} aria-pressed={selected===row.path} data-active-event={lit?.event} className={(row.file.role==="verifier"?"is-private":"")+(lit?" is-lit":"")} style={{paddingLeft:12+row.depth*14}} title={row.file.path+(lit?" · "+lit.label:"")}>
    {row.file.role==="verifier"?<LockKeyhole size={14}/>:<FileText size={14}/>}<span>{row.label}</span><small>{lit?.label??roleName(row.file.role)}</small></button>:<div key={row.key} className="atlas-zoom-directory" style={{paddingLeft:12+row.depth*14}}><Folder size={14}/><b>{row.label}/</b></div>;})}{!files.length&&<p className="atlas-zoom-empty">등록된 파일 경로가 없습니다.</p>}</div>;
}
function FileDetail({file,onSeek}:{file?:InteriorFile;onSeek:(event:string)=>void}){
  return file?<><header className="atlas-zoom-item-heading"><FileText size={20}/><div><h3>{file.path}</h3><p>{roleName(file.role)} · {file.observed?"명세·기록 있음":"현재 재생 시점에는 동작 미관측"}</p></div></header>
    <p className="atlas-zoom-source">{file.source}</p>{file.eventId&&<button className="atlas-zoom-seek" onClick={()=>onSeek(file.eventId!)}>이 파일의 기록 시점으로 이동</button>}
    <h4>파일 본문{file.partial?" · 저장된 발췌":""}</h4><Text value={file.body} empty="이 파일의 본문은 수집된 로그에 없습니다. 파일 이름과 위치를 확인할 수 있습니다."/>
  </>:<p className="atlas-zoom-empty">왼쪽에서 파일을 선택해주세요.</p>;
}
export function FilesZoom({run,role,seen,onSeek,extra,file:initialFile,activity,openEvent}:{run:Run;role:AtlasRole;seen:TraceEvent[];onSeek:(event:string)=>void;extra?:ReactNode;file?:string;activity?:PlaybackActivity;openEvent?:(id:string)=>void}){
  const files=useMemo(()=>interiorFiles(run,role,seen),[run,role,seen]),[selected,setSelected]=useState<string|undefined>(initialFile);
  const file=files.find(f=>f.path===selected)??files[0];
  return <div className="atlas-zoom-explorer"><nav aria-label="확대된 파일 트리"><h3>전체 파일 · {files.length}개</h3><FileTree files={files} selected={file?.path} choose={f=>setSelected(f.path)} activity={activity} role={role} openEvent={openEvent}/></nav><section className="atlas-zoom-document"><FileDetail file={file} onSeek={onSeek}/>{extra}</section></div>;
}
function Operation({step,seen}:{step:AtlasStep;seen:TraceEvent[]}){
  const value=stepContents(step,seen);
  return <><header className="atlas-zoom-item-heading"><FileCode2 size={21}/><div><h3>{dockerNames[step.op]??step.op}</h3><p>{step.path??"경로 미기록"} · {value.done?"결과 기록":value.started?"시작 기록":"현재 시점 미관측"}</p></div></header>
    {step.args?.length?<pre className="atlas-zoom-command">{[step.op==="execute_python"?"python":step.op,step.path??"",...step.args].join(" ")}</pre>:null}
    <div className="atlas-zoom-operation-meta"><span>종료 코드 {value.done?step.exitCode??"미기록":"대기"}</span><span>소요시간 {value.done?step.ms.toLocaleString()+" ms":"대기"}</span></div>
    <h4>코드{value.codePartial?" · 저장된 발췌":""}</h4><Text value={value.code}/>
    <h4>stdout{value.stdoutPartial?" · 저장된 발췌":""}</h4><Text value={value.stdout} empty={value.done?"stdout 본문 미수집":"이 시점에는 결과가 없습니다."}/>
    <h4>stderr</h4><Text value={value.stderr} empty={value.done?"stderr 본문 미수집":"이 시점에는 결과가 없습니다."}/>
    <h4>반환 결과</h4><Text value={value.output}/>{value.done&&step.files&&<><h4>기록된 파일 목록</h4><Text value={step.files.join("\n")}/></>}
  </>;
}
export function EnvironmentZoom({run,role,seen,target,onSeek,fallback,extra,activity,openEvent}:{run:Run;role:AtlasRole;seen:TraceEvent[];target:ZoomTarget;onSeek:(event:string)=>void;fallback?:ReactNode;extra?:ReactNode;activity?:PlaybackActivity;openEvent?:(id:string)=>void}){
  const rooms=roomsFor(run,role),ids=new Set(seen.map(e=>e.id));
  const [roomId,setRoomId]=useState(target.room??rooms.find(r=>r.steps.some(s=>s.start===target.event||s.end===target.event))?.container??rooms[0]?.container);
  const room=rooms.find(r=>r.container===roomId)??rooms[0];
  const [choice,setChoice]=useState<{kind:"file"|"step";id:string}|null>(()=>{if(target.file)return {kind:"file",id:target.file};const s=room?.steps.find(s=>s.start===target.event||s.end===target.event);return s?{kind:"step",id:s.start}:null;});
  const files=useMemo(()=>interiorFiles(run,role,seen,room),[run,role,seen,room]);
  const selectedFile=choice?.kind==="file"?files.find(f=>f.path===choice.id):undefined,selectedStep=choice?.kind==="step"?room?.steps.find(s=>s.start===choice.id):undefined;
  return <div className="atlas-zoom-explorer"><nav aria-label="확대된 환경 구성"><h3>컨테이너 · {rooms.length||"명세 없음"}</h3><div className="atlas-zoom-rooms">{rooms.map((r,i)=><button key={r.container} aria-pressed={r===room} onClick={()=>{setRoomId(r.container);setChoice(null);}}><Box size={15}/><span>{r.purpose??"컨테이너 "+(i+1)}<small>{roomState(r,ids)}</small></span></button>)}</div>
    <h3>파일 · {files.length}개</h3><FileTree files={files} selected={selectedFile?.path} choose={f=>setChoice({kind:"file",id:f.path})} activity={activity} role={role} room={room?.container} openEvent={openEvent}/>
    {room&&<><h3>전체 작업 · {room.steps.length}개</h3><ol className="atlas-zoom-steps">{room.steps.map((step,i)=>{const lit=activity?.steps.find(s=>s.room===room.container&&s.start===step.start);return <li key={step.start}><button aria-pressed={selectedStep===step} className={lit?"is-lit":""} data-active-event={lit?.event} onClick={()=>{if(lit&&openEvent){openEvent(lit.event);return;}setChoice({kind:"step",id:step.start});onSeek(step.end||step.start);}}><span>{i+1}</span><div>{dockerNames[step.op]??step.op}<small>{step.path??""}</small></div><em>{lit?.state==="running"?"진행 중":ids.has(step.end)?step.status==="ok"?"완료":"오류":ids.has(step.start)?"진행":"다른 시점"}</em></button></li>;})}</ol></>}
  </nav><section className="atlas-zoom-document">
    {selectedFile?<FileDetail file={selectedFile} onSeek={onSeek}/>:selectedStep?<Operation step={selectedStep} seen={seen}/>:room?<><header className="atlas-zoom-item-heading"><Box size={22}/><div><h3>{room.purpose??"컨테이너"}</h3><p>{roomState(room,ids)} · {room.steps.length}개 작업 기록</p></div></header>
      <dl className="atlas-zoom-settings"><dt>컨테이너</dt><dd>{room.container}</dd><dt>이미지</dt><dd>{room.image}</dd><dt>네트워크</dt><dd>{room.offline?"외부 연결 차단":"차단 미확인"}</dd><dt>루트 읽기 전용</dt><dd>{String(room.rootReadonly)}</dd><dt>입력 읽기 전용</dt><dd>{String(room.inputReadonly)}</dd><dt>임시 작업 공간</dt><dd>{String(room.workTmpfs)}</dd></dl>
      <p className="atlas-zoom-note">왼쪽의 파일 또는 작업을 선택하면 해당 코드·입출력·오류를 볼 수 있습니다. 경로 목록은 수집된 기록의 범위이며, 전체 파일 시스템 목록은 아닙니다.</p>
    </>:fallback??<p className="atlas-zoom-empty">컨테이너 명세가 없는 실행입니다. 수집된 경로와 실행 기록만 표시합니다.</p>}
    {extra}
  </section></div>;
}
export function ZoomDialog({title,subtitle,close,children}:{title:string;subtitle?:string;close:()=>void;children:ReactNode}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=dialog.current!,previous=document.activeElement;el.showModal();return ()=>{el.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};},[]);
  return <dialog ref={dialog} className="atlas-focus" aria-label={title+" 확대 보기"} onCancel={e=>{e.preventDefault();e.stopPropagation();close();}}><header><div><Maximize2 size={19}/><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div></div><button onClick={close} aria-label="확대 닫기"><X size={22}/></button></header><div className="atlas-focus-body">{children}</div></dialog>;
}
