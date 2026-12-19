import type {AtlasNode} from "./task-map-atlas-data";

export type NodeBox={left:number;top:number;width:number;height:number};
export type Point=[number,number];
export type AtlasRelation={source:string;target:string;label:string;kind?:"record"|"memory"};
export type DiagramRoute=AtlasRelation&{points:Point[];path:string;labelAt:Point;labelAnchor:"start"|"middle"|"end";labelBox:NodeBox;vertical:boolean};
const labels:Record<string,string>={"task:runner":"지시·파일","runner:model":"요청 입력","model:runner":"코드·응답","runner:work":"코드 실행","work:runner":"결과·오류","work:submission":"결과물","submission:replay":"제출 파일","replay:grade":"재실행 결과","submission:grade":"평가 입력","work:logs":"실행 기록","grade:logs":"평가 기록","runner:memory":"기억 조회","memory:runner":"조회 결과"};
export function atlasRelations(nodes:AtlasNode[],declared?:{source:string;target:string;label?:string}[]):AtlasRelation[]{
  const known=new Set(nodes.map(n=>n.id));
  const defaults=["task:runner","runner:model","model:runner","runner:work","work:runner","work:submission","submission:replay",known.has("replay")?"replay:grade":"submission:grade","work:logs","grade:logs","runner:memory","memory:runner"].map(pair=>{const [source,target]=pair.split(":");return {source,target,label:labels[pair]};});
  return (declared??defaults).filter(e=>e.source!==e.target&&known.has(e.source)&&known.has(e.target)).map(e=>({...e,label:e.label??labels[e.source+":"+e.target]??"구성 연결",kind:e.target==="logs"?"record":e.source==="memory"||e.target==="memory"?"memory":undefined}));
}
const right=(r:NodeBox)=>r.left+r.width,bottom=(r:NodeBox)=>r.top+r.height;
function inside(p:Point,r:NodeBox,pad=6){return p[0]>r.left-pad&&p[0]<right(r)+pad&&p[1]>r.top-pad&&p[1]<bottom(r)+pad;}
function blocked(a:Point,b:Point,boxes:NodeBox[]){
  return boxes.some(r=>a[0]===b[0]?a[0]>r.left-6&&a[0]<right(r)+6&&Math.max(a[1],b[1])>r.top-6&&Math.min(a[1],b[1])<bottom(r)+6:a[1]>r.top-6&&a[1]<bottom(r)+6&&Math.max(a[0],b[0])>r.left-6&&Math.min(a[0],b[0])<right(r)+6);
}
function simplify(points:Point[]){return points.filter((p,i)=>i===0||i===points.length-1||!((points[i-1][0]===p[0]&&p[0]===points[i+1][0])||(points[i-1][1]===p[1]&&p[1]===points[i+1][1])));}
function rounded(points:Point[]){
  if(!points.length)return "";
  let d=`M${points[0].join(",")}`;
  for(let i=1;i<points.length-1;i++){
    const [a,b,c]=[points[i-1],points[i],points[i+1]],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(7,ab/2,bc/2);
    d+=` L${b[0]+(a[0]-b[0])*r/ab},${b[1]+(a[1]-b[1])*r/ab} Q${b.join(",")} ${b[0]+(c[0]-b[0])*r/bc},${b[1]+(c[1]-b[1])*r/bc}`;
  }
  return d+` L${points.at(-1)!.join(",")}`;
}
/** Route in the empty corridors, ending at node borders instead of under cards. */
export function diagramRoute(edge:AtlasRelation,boxes:Record<string,NodeBox>,width:number,height:number,labelObstacles:NodeBox[]=[]):DiagramRoute|null{
  const a=boxes[edge.source],b=boxes[edge.target];if(!a||!b)return null;
  const fraction=(edge.source==="model"||edge.source==="work"&&edge.target==="runner")?0.72:0.32;
  let start:Point,end:Point,out:Point,into:Point;
  const horizontal=right(a)+12<b.left||right(b)+12<a.left;
  if(horizontal&&Math.max(a.top,b.top)<Math.min(bottom(a),bottom(b))){
    const y=Math.max(a.top,b.top)+(Math.min(bottom(a),bottom(b))-Math.max(a.top,b.top))*fraction,dir=a.left<b.left?1:-1;
    const distance=Math.min(12,Math.max(5,((dir>0?b.left-right(a):a.left-right(b))-14)/2));
    start=[dir>0?right(a)+2:a.left-2,y];end=[dir>0?b.left-3:right(b)+3,y];out=[start[0]+dir*distance,y];into=[end[0]-dir*distance,y];
  }else{
    const overlapStart=Math.max(a.left,b.left),overlapEnd=Math.min(right(a),right(b)),dir=a.top<b.top?1:-1;
    const x=overlapEnd>overlapStart?overlapStart+(overlapEnd-overlapStart)*fraction:null;
    const distance=Math.min(12,Math.max(5,((dir>0?b.top-bottom(a):a.top-bottom(b))-14)/2));
    start=[x??a.left+a.width/2,dir>0?bottom(a)+2:a.top-2];end=[x??b.left+b.width/2,dir>0?b.top-3:bottom(b)+3];out=[start[0],start[1]+dir*distance];into=[end[0],end[1]-dir*distance];
  }
  // A registered child may sit inside its parent; its parent is not an obstacle.
  const obstacles=Object.entries(boxes).filter(([id,r])=>id===edge.source||id===edge.target||!inside(start,r,0)&&!inside(end,r,0)).map(([,r])=>r);
  const xs=[...new Set([out[0],into[0],12,width-12,...obstacles.flatMap(r=>[r.left-12,right(r)+12])])].filter(x=>x>=4&&x<=width-4).sort((x,y)=>x-y);
  const ys=[...new Set([out[1],into[1],12,height-22,...obstacles.flatMap(r=>[r.top-12,bottom(r)+12])])].filter(y=>y>=4&&y<=height-4).sort((x,y)=>x-y);
  const key=(p:Point)=>`${p[0]},${p[1]}`,valid=new Map<string,Point>();
  for(const x of xs)for(const y of ys){const p:Point=[x,y];if(!obstacles.some(r=>inside(p,r)))valid.set(key(p),p);}
  valid.set(key(out),out);valid.set(key(into),into);
  type Search={p:Point;cost:number;dir:number;prev?:Search};
  const heuristic=(p:Point)=>Math.abs(p[0]-into[0])+Math.abs(p[1]-into[1]);
  const queue:Search[]=[{p:out,cost:0,dir:0}],costs=new Map<string,number>();let found:Search|undefined;
  while(queue.length){
    let best=0;for(let i=1;i<queue.length;i++)if(queue[i].cost+heuristic(queue[i].p)<queue[best].cost+heuristic(queue[best].p))best=i;
    const current=queue.splice(best,1)[0],state=key(current.p)+":"+current.dir;
    if((costs.get(state)??Infinity)<current.cost)continue;
    if(key(current.p)===key(into)){found=current;break;}
    const xi=xs.indexOf(current.p[0]),yi=ys.indexOf(current.p[1]);
    for(const [nx,ny,dir] of [[xi-1,yi,1],[xi+1,yi,1],[xi,yi-1,2],[xi,yi+1,2]]){
      if(nx<0||ny<0||nx>=xs.length||ny>=ys.length)continue;
      const p:Point=[xs[nx],ys[ny]],id=key(p)+":"+dir;
      if(!valid.has(key(p))||blocked(current.p,p,obstacles))continue;
      const cost=current.cost+Math.abs(p[0]-current.p[0])+Math.abs(p[1]-current.p[1])+(current.dir&&current.dir!==dir?22:0);
      if(cost>=(costs.get(id)??Infinity))continue;costs.set(id,cost);queue.push({p,cost,dir,prev:current});
    }
  }
  if(!found)return null; // Do not draw an invented line through another component.
  const middle:Point[]=[];for(let cur:Search|undefined=found;cur;cur=cur.prev)middle.unshift(cur.p);
  const points=simplify([start,...middle,end]);
  const segments=points.slice(1).map((p,i)=>({a:points[i],b:p,length:Math.hypot(p[0]-points[i][0],p[1]-points[i][1])})).sort((x,y)=>y.length-x.length);
  const textWidth=[...edge.label].reduce((sum,c)=>sum+(c.charCodeAt(0)>255?11:6),0)+6;
  for(const segment of segments)for(const fraction of [.5,.35,.65])for(const side of [1,-1]){
    const vertical=segment.a[0]===segment.b[0],x=segment.a[0]+(segment.b[0]-segment.a[0])*fraction,y=segment.a[1]+(segment.b[1]-segment.a[1])*fraction;
    const labelAt:Point=vertical?[x+side*10,y]:[x,y-side*10],labelAnchor=vertical?(side>0?"start":"end"):"middle";
    const left=labelAt[0]-(labelAnchor==="middle"?textWidth/2:labelAnchor==="end"?textWidth:0),top=labelAt[1]-7;
    if(left<5||left+textWidth>width-5||top<5||top+14>height-10)continue;
    if([...Object.values(boxes),...labelObstacles].some(r=>left<right(r)+3&&left+textWidth>r.left-3&&top<bottom(r)+3&&top+14>r.top-3))continue;
    return {...edge,points,path:rounded(points),vertical,labelAt,labelAnchor,labelBox:{left,top,width:textWidth,height:14}};
  }
  const segment=segments[0],vertical=segment.a[0]===segment.b[0];
  const labelAt:Point=[(segment.a[0]+segment.b[0])/2+10,(segment.a[1]+segment.b[1])/2-10];
  return {...edge,points,path:rounded(points),vertical,labelAt,labelAnchor:"start",labelBox:{left:labelAt[0],top:labelAt[1]-7,width:textWidth,height:14}};
}
