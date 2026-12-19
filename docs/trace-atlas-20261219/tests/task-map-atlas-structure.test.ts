import {test,expect} from "vitest";
import type {Run,TraceEvent} from "../src/trace-dashboard-data";
import {atlasNodes,atlasTimeline} from "../src/task-map-atlas-data";
import {agentEdgeEvent,agentStructureSchema,observedAgentStructure,parseAgentMermaid,structureFor} from "../src/task-map-atlas-structure";
const event=(id:string,kind:string,time:number,links:string[]=[]):TraceEvent=>({id,kind,offsetMs:time,at:null,line:1,source:"fixture",call:"call-a",stage:null,recordedStatus:null,status:"observed",durationMs:null,details:{},primary:true,links});
const run=(events:TraceEvent[]):Run=>({events,feedback:[],condition:{harness:"test"},taskMap:{name:"fixture",files:[]}} as unknown as Run);

test("Mermaid can change the harness graph without placing Model in Runner",()=>{
 const graph=parseAgentMermaid('flowchart LR\nsubgraph agent[Agent harness]\n C[입력 맥락] -->|요청| M[Model] --> A[행동]\n Q[메모리] --> C\nend');
 expect(graph.nodes.map(n=>n.kind)).toEqual(["context","model","action","memory"]);expect(graph.edges).toHaveLength(3);
 expect(graph.nodes.some(n=>n.id==="runner")).toBe(false);
 expect(graph.edges[0].label).toBe("요청");
});
test("unsupported executable Mermaid commands and HTML are rejected, not rendered",()=>{
 for(const text of ['flowchart LR\n M[Model]\n click M "javascript:alert(1)"','flowchart LR\nM[<img src=x>]','flowchart LR\n%%{init: {securityLevel: loose}}%%\nM[Model]'])expect(()=>parseAgentMermaid(text)).toThrow();
});
test("invalid or dangling graph structure is rejected",()=>{
 expect(()=>parseAgentMermaid('flowchart LR\n A[준비] --> B[행동]')).toThrow();
 const graph=parseAgentMermaid('flowchart LR\nM[Model] --> A[행동]');
 expect(agentStructureSchema.safeParse({...graph,edges:[{source:"M",target:"unknown"}]}).success).toBe(false);
 expect(agentStructureSchema.safeParse({...graph,nodes:[...graph.nodes,graph.nodes[0]]}).success).toBe(false);
});
test("per-run recorded structure takes precedence and observed fallback does not invent memory",()=>{
 const r=run([]),graph=parseAgentMermaid('flowchart LR\nM[Model] --> A[정리]');r.taskMap!.agentStructure=graph;
 expect(structureFor(r)).toBe(graph);expect(observedAgentStructure(r).nodes.some(n=>n.kind==="memory")).toBe(false);
 expect(atlasNodes(r).find(n=>n.id==="model")?.parent).toBe("agent-harness");
});
test("static or manually declared edges do not become observed transfers from node proximity",()=>{
 const graph=parseAgentMermaid('flowchart LR\nM[Model] --> A[행동]'),r=run([event("response","model_response",1),event("action","model_action",2)]),frames=atlasTimeline(r);
 expect(agentEdgeEvent(graph,graph.edges[0],frames)).toBeUndefined();
 frames[1].event.links=["response"];
 expect(agentEdgeEvent(graph,graph.edges[0],frames)?.event.id).toBe("action");
});
test("observed graph edge selection respects the replay cursor",()=>{
 const r=run([event("request","request_input",0),event("response","model_response",1)]),graph=observedAgentStructure(r),frames=atlasTimeline(r),edge=graph.edges.find(e=>e.source==="model")!;
 expect(agentEdgeEvent(graph,edge,frames.slice(0,1))).toBeUndefined();expect(agentEdgeEvent(graph,edge,frames)?.event.id).toBe("response");
});
