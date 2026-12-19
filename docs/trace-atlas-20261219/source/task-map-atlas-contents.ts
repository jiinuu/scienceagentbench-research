import type {Run,TraceEvent} from "./trace-dashboard-data";
import {roomRole,roleFor,type AtlasRole} from "./task-map-atlas-data";
export type AtlasRoom=NonNullable<NonNullable<Run["taskMap"]>["dockerRooms"]>[number];
export type AtlasStep=AtlasRoom["steps"][number];
export type InteriorFile={path:string;role:string;source:string;observed:boolean;body?:string;partial?:boolean;eventId?:string};
export type TreeRow={key:string;path:string;label:string;depth:number;directory:boolean;file?:InteriorFile};
export const normalizePath=(path:string)=>path.replace(/\\/g,"/").replace(/\/+/g,"/").replace(/\/$/,"");
export function roomsFor(run:Run,role:AtlasRole){return (run.taskMap?.dockerRooms??[]).filter(room=>roomRole(room)===role);}

/** Only names and paths present in declarations or records; never invent mount paths. */
export function interiorFiles(run:Run,role:AtlasRole,seen:TraceEvent[],room?:AtlasRoom):InteriorFile[]{
  const files=new Map<string,InteriorFile>(),ids=new Set(seen.map(e=>e.id));
  const put=(path:string,item:Omit<InteriorFile,"path">)=>{if(!path)return;path=normalizePath(path);const old=files.get(path);files.set(path,{...old,...item,path,role:old?.role==="generated"?"generated":item.role,observed:!!old?.observed||item.observed,...(old?.body!==undefined&&item.body===undefined?{body:old.body,partial:old.partial,eventId:old.eventId,source:old.source}:{})});};
  if(role==="task"||role==="grade")for(const file of run.taskMap?.files??[]){
    if(role==="grade"&&file.role!=="verifier")continue;
    put(file.path,{role:file.role,source:"태스크 파일 명세",observed:true});
  }
  if(role==="work"||role==="grade"||role==="replay"){
    const stage=role==="work"?"work":role==="grade"?"grade":null;
    for(const route of run.taskMap?.fileRoutes??[])for(const point of route.points)if(point.stage===stage)put(point.path,{role:role==="grade"?"verifier":"workspace",source:point.detail||point.use,observed:false});
    for(const r of room?[room]:roomsFor(run,role))for(const step of r.steps){
      const started=ids.has(step.start),done=ids.has(step.end),event=seen.find(e=>e.id===step.end)??seen.find(e=>e.id===step.start);
      if(step.path&&step.op!=="list_files"){
        const part=step.op==="write_file"?event?.body?.parts.code:step.op==="read_file"?event?.body?.parts.stdout??event?.body?.parts.output:undefined;
        const fallback=(started||done)&&step.op==="write_file"&&step.code.length?step.code.join("\n"):done&&step.op==="read_file"&&step.preview?.length?step.preview.join("\n"):undefined;
        put(step.path,{role:step.op==="write_file"?"generated":"workspace",source:`${r.purpose??"컨테이너"} · ${step.op}`,observed:started||done,body:part?.text??fallback,partial:part?part.omittedAt!=null:!!fallback,eventId:event?.id});
      }
      for(const path of step.files??[])put(path,{role:"generated",source:"스냅샷 파일명 · 상위 경로는 미기록",observed:done,eventId:done?step.end:undefined});
    }
  }
  if(role==="submission")for(const path of run.taskMap?.artifacts??[])put(path,{role:"submission",source:"제출 파일 명세",observed:seen.some(e=>roleFor(e)==="submission")});
  // Exact aliases come only from the recorded file-route mapping, not basename guesses.
  const aliases=(path:string)=>new Set([normalizePath(path),...(run.taskMap?.fileRoutes??[]).filter(r=>r.points.some(p=>normalizePath(p.path)===normalizePath(path))).flatMap(r=>r.points.map(p=>normalizePath(p.path)))]);
  const roomEvents=room?new Set(room.steps.flatMap(s=>[s.start,s.end])):null;
  for(const file of files.values()){
    const paths=aliases(file.path);
    const matches=seen.filter(e=>(!roomEvents||roomEvents.has(e.id))&&typeof e.details.path==="string"&&paths.has(normalizePath(e.details.path)));
    for(const event of matches){
      const op=String(event.details.operation??event.details.tool_name??"");
      const part=op==="read_file"?event.body?.parts.stdout??event.body?.parts.output:op==="write_file"?event.body?.parts.code:undefined;
      if(part){file.body=part.text;file.partial=part.omittedAt!=null;file.observed=true;file.eventId=event.id;file.source=`${event.source} · L${event.line}`;}
    }
  }
  return [...files.values()].sort((a,b)=>a.path.localeCompare(b.path));
}
export function pathTree(files:InteriorFile[]):TreeRow[]{
  type Branch={label:string;path:string;file?:InteriorFile;children:Map<string,Branch>};
  const root:Branch={label:"",path:"",children:new Map()};
  for(const file of files){let current=root;const path=normalizePath(file.path),parts=path.split("/").filter(Boolean);parts.forEach((label,i)=>{const prefix=(path.startsWith("/")?"/":"")+parts.slice(0,i+1).join("/");let child=current.children.get(label);if(!child){child={label,path:prefix,children:new Map()};current.children.set(label,child);}if(i===parts.length-1)child.file=file;current=child;});}
  const rows:TreeRow[]=[];const visit=(branch:Branch,depth:number)=>{for(const child of [...branch.children.values()].sort((a,b)=>Number(!!a.file)-Number(!!b.file)||a.label.localeCompare(b.label))){rows.push({key:child.path,path:child.path,label:child.label,depth,directory:!!child.children.size,file:child.file});visit(child,depth+1);}};visit(root,0);return rows;
}
export function stepContents(step:AtlasStep,seen:TraceEvent[]){
  const start=seen.find(e=>e.id===step.start),end=seen.find(e=>e.id===step.end),parts=end?.body?.parts??{},initial=start?.body?.parts??{};
  return {started:!!start||!!end,done:!!end,code:parts.code?.text??initial.code?.text??(start||end?step.code.join("\n"):null),
    codePartial:!parts.code&&!initial.code||parts.code?.omittedAt!=null||initial.code?.omittedAt!=null,
    stdout:end?(parts.stdout?.text??(step.stdoutChars===0?"":step.preview?.join("\n")??null)):null,
    stdoutPartial:!parts.stdout&&!!step.preview?.length||parts.stdout?.omittedAt!=null,
    stderr:end?(parts.stderr?.text??(step.stderrChars===0?"":step.error??null)):null,
    output:end?parts.output?.text??null:null};
}
