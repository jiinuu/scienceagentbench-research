import {z} from "zod";
import type {Run} from "./trace-dashboard-data";
import type {AtlasFrame} from "./task-map-atlas-data";

export const agentStructureSchema=z.object({
 version:z.string().max(80),name:z.string().min(1).max(160),origin:z.enum(["recorded","mermaid","static","observed"]),
 nodes:z.array(z.object({id:z.string().regex(/^[A-Za-z_][\w.-]*$/).max(100),label:z.string().min(1).max(180),
  kind:z.enum(["model","context","control","memory","action","observation","function"]),
  eventKinds:z.array(z.string().max(80)).max(40).optional(),
  source:z.object({file:z.string().max(400),line:z.number().int().positive(),symbol:z.string().max(200)}).optional(),
 })).min(1).max(60),
 edges:z.array(z.object({source:z.string(),target:z.string(),label:z.string().max(100).optional(),kind:z.enum(["flow","static"]).optional()})).max(180),
 evidence:z.object({file:z.string(),sha256:z.string(),entry:z.string(),unresolved:z.array(z.string()).optional()}).optional(),
}).superRefine((g,ctx)=>{
 const ids=new Set(g.nodes.map(n=>n.id));
 if(ids.size!==g.nodes.length)ctx.addIssue({code:"custom",message:"노드 ID가 중복되었습니다."});
 if(!g.nodes.some(n=>n.kind==="model"))ctx.addIssue({code:"custom",message:"Model 노드가 필요합니다."});
 for(const e of g.edges)if(!ids.has(e.source)||!ids.has(e.target))ctx.addIssue({code:"custom",message:"연결에 없는 노드 ID가 있습니다."});
});
export type AgentStructure=z.infer<typeof agentStructureSchema>;
export type AgentNode=AgentStructure["nodes"][number];
export type AgentEdge=AgentStructure["edges"][number];

/** No evaluation or HTML rendering: accept a documented flowchart subset. */
export function parseAgentMermaid(text:string,name="사용자 하네스"):AgentStructure{
 if(text.length>24000)throw Error("구조 입력은 24,000자 이내로 작성해주세요.");
 const lines=text.trim().replace(/^```mermaid\s*\n/,"").replace(/\n```$/,"").split(/\r?\n/);
 if(!/^\s*(flowchart|graph)\s+(LR|RL|TD|TB|BT)\s*;?\s*$/.test(lines.shift()??""))throw Error("flowchart LR 또는 flowchart TD로 시작해주세요.");
 const nodes=new Map<string,AgentNode>(),edges:AgentEdge[]=[];
 const node=(token:string)=>{
  const m=token.trim().match(/^([A-Za-z_][\w.-]*)(?:\["?([^\[\]"<>]+)"?\])?$/);
  if(!m)throw Error("노드는 A[이름], 연결은 A --> B 또는 A -->|설명| B 형식으로 작성해주세요.");
  const label=(m[2]??nodes.get(m[1])?.label??m[1]).trim(),key=(m[1]+" "+label).toLowerCase();
  const kind:AgentNode["kind"]=/\b(model|llm|luna)\b/.test(key)?"model":/memory|기억|메모리/.test(key)?"memory":/observation|feedback|관측|피드백/.test(key)?"observation":/input|context|입력|맥락/.test(key)?"context":/action|code|행동|코드|응답 해석/.test(key)?"action":"control";
  nodes.set(m[1],{id:m[1],label,kind});return m[1];
 };
 let depth=0;
 for(const line of lines){
  const s=line.trim().replace(/;$/,"");if(!s||s.startsWith("%%")&&!s.startsWith("%%{"))continue;
  if(/^subgraph\s+[A-Za-z_][\w.-]*(?:\[[^<>]+\])?$/.test(s)){depth++;continue;}
  if(s==="end"){if(--depth<0)throw Error("subgraph의 end가 맞지 않습니다.");continue;}
  if(/^direction\s+(LR|RL|TD|TB|BT)$/.test(s))continue;
  if(/[<>{}`]/.test(s.replaceAll("-->",""))||/^(click|style|class|linkStyle|accTitle|accDescr)\b/.test(s))throw Error("구조만 입력해주세요. HTML·클릭 명령·스타일 지시문은 지원하지 않습니다.");
  const pieces=s.split(/\s*-->\s*(?:\|([^|]+)\|\s*)?/);
  let previous=node(pieces[0]);
  for(let i=1;i<pieces.length;i+=2){const label=pieces[i]?.trim(),target=node(pieces[i+1]??"");edges.push({source:previous,target,...(label?{label}:{}),kind:"flow"});previous=target;}
 }
 if(depth!==0)throw Error("subgraph의 end가 맞지 않습니다.");
 return agentStructureSchema.parse({version:"1",name,origin:"mermaid",nodes:[...nodes.values()],edges});
}

export function observedAgentStructure(run:Run):AgentStructure{
 const memory=run.events.some(e=>/memory|embedding/.test(e.kind));
 const nodes:AgentNode[]=[
  {id:"context",label:"입력·맥락 구성",kind:"context",eventKinds:["request_input","request_composition","instruction_delivery"]},
  {id:"model",label:"Model",kind:"model",eventKinds:["model_response","model_error","response_received"]},
  {id:"action",label:"응답 해석·행동 선택",kind:"action",eventKinds:["model_action","react_thought"]},
  {id:"observation",label:"실행 결과 반영",kind:"observation",eventKinds:["attachment","execution_result","tool_observation"]},
  ...(memory?[{id:"memory",label:"기억 조회·갱신",kind:"memory",eventKinds:[...new Set(run.events.filter(e=>/memory|embedding/.test(e.kind)).map(e=>e.kind))]} as AgentNode]:[]),
 ];
 const edges:AgentEdge[]=[{source:"context",target:"model",label:"요청"},{source:"model",target:"action",label:"응답"},{source:"observation",target:"context",label:"다음 맥락"},...(memory?[{source:"memory",target:"context",label:"기억"}]:[])];
 return {version:"1",name:run.condition.harness??"에이전트 하네스",origin:"observed",nodes,edges};
}
export function structureFor(run:Run,override?:AgentStructure|null){return override??run.taskMap?.agentStructure??observedAgentStructure(run);}
export function nodeKinds(node:AgentNode):string[]{
 return node.eventKinds??({model:["model_response","model_error"],context:["request_input","request_composition","instruction_delivery"],action:["model_action","react_thought"],observation:["attachment","execution_result","tool_observation"],memory:["memory_read","memory_write","memory_retrieval","embedding_call"],control:[],function:[]}[node.kind]);
}
export function nodeEvent(node:AgentNode,seen:AtlasFrame[]):AtlasFrame|undefined{
 const kinds=nodeKinds(node);
 return [...seen].reverse().find(f=>kinds.includes(f.event.kind)||node.source&&f.event.details.code_symbol===node.source.symbol&&f.event.details.code_file===node.source.file);
}
export function agentEdgeEvent(graph:AgentStructure,edge:AgentEdge,seen:AtlasFrame[]):AtlasFrame|undefined{
 const from=graph.nodes.find(n=>n.id===edge.source)!,to=graph.nodes.find(n=>n.id===edge.target)!;
 const kinds=from.kind==="context"&&to.kind==="model"?["request_input"]:from.kind==="model"&&to.kind==="action"?["model_response"]:from.kind==="observation"&&to.kind==="context"?["attachment"]:[];
 if(kinds.length&&graph.origin==="observed")return [...seen].reverse().find(f=>kinds.includes(f.event.kind));
 const source=nodeEvent(from,seen),target=nodeEvent(to,seen);
 return source&&target&&target.event.links.includes(source.event.id)?target:undefined;
}
export function structureSource(graph:AgentStructure){return {observed:"관측 흐름 · 내부 코드 구조 미등록",recorded:"실행에 저장된 구조",mermaid:"Mermaid 구조 · 실행 증거와 별도",static:"코드 정적 호출 관계 · 실행 순서와 별도"}[graph.origin];}
export const mermaidTemplate="flowchart LR\n  context[입력 맥락] --> model[Model]\n  model --> action[응답 해석]\n  feedback[실행 결과 반영] --> context\n";
