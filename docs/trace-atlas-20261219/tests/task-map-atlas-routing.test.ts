import {test,expect} from "vitest";
import {atlasRelations,diagramRoute,type NodeBox} from "../src/task-map-atlas-routing";
import type {AtlasNode} from "../src/task-map-atlas-data";

const box=(left:number,top:number,width=150,height=90):NodeBox=>({left,top,width,height});
const nodes:AtlasNode[]=["task","runner","model","work","logs"].map(id=>({id,role:id as AtlasNode["role"],label:id,detail:"",recorded:true,source:"fixture"}));
function crosses(a:number[],b:number[],r:NodeBox){return a[0]===b[0]?a[0]>r.left&&a[0]<r.left+r.width&&Math.max(a[1],b[1])>r.top&&Math.min(a[1],b[1])<r.top+r.height:a[1]>r.top&&a[1]<r.top+r.height&&Math.max(a[0],b[0])>r.left&&Math.min(a[0],b[0])<r.left+r.width;}

test("request and response have separate lanes and finish outside the cards",()=>{
  const boxes={runner:box(40,40,200),model:box(350,40,180)};
  const a=diagramRoute({source:"runner",target:"model",label:"request"},boxes,600,300)!;
  const b=diagramRoute({source:"model",target:"runner",label:"response"},boxes,600,300)!;
  expect(a).not.toBeNull();expect(b).not.toBeNull();
  expect(a.points.at(-1)![0]).toBeLessThan(boxes.model.left);
  expect(b.points.at(-1)![0]).toBeGreaterThan(boxes.runner.left+boxes.runner.width);
  expect(a.points[0][1]).not.toEqual(b.points[0][1]);
});

test("an intervening environment is routed around rather than crossed",()=>{
  const boxes={runner:box(40,40),model:box(500,40),blocker:box(260,10,140,160)};
  const route=diagramRoute({source:"runner",target:"model",label:"payload"},boxes,720,400)!;
  expect(route).not.toBeNull();expect(route.points.length).toBeGreaterThan(2);
  for(let i=1;i<route.points.length;i++)for(const r of Object.values(boxes))expect(crosses(route.points[i-1],route.points[i],r)).toBe(false);
});

test("collection from the evaluator does not pass through the Python cell",()=>{
  const boxes={work:box(40,180,500,230),grade:box(660,320,170,90),logs:box(40,470,500,40)};
  const route=diagramRoute({source:"grade",target:"logs",label:"score"},boxes,900,550)!;
  expect(route).not.toBeNull();
  for(let i=1;i<route.points.length;i++)expect(crosses(route.points[i-1],route.points[i],boxes.work)).toBe(false);
});

test("registered edge labels are retained and absent environments are not invented",()=>{
  expect(atlasRelations(nodes).some(e=>e.target==="grade")).toBe(false);
  expect(atlasRelations(nodes,[{source:"runner",target:"work",label:"Notebook cell"}])).toEqual([{source:"runner",target:"work",label:"Notebook cell",kind:undefined}]);
  expect(diagramRoute({source:"missing",target:"work",label:"x"},{work:box(40,40)},600,400)).toBeNull();
});
