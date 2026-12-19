import {useEffect,useRef} from "react";
import * as THREE from "three";

/** Geometry follows the accessible HTML nodes. No geometry encodes a metric. */
export function AtlasPlinths({root,revision}:{root:React.RefObject<HTMLDivElement|null>;revision:string}){
  const canvas=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const host=canvas.current,board=root.current;if(!host||!board)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});}catch{return;}
    host.appendChild(renderer.domElement);
    renderer.setClearColor(0xffffff,0);
    const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-5,5,5,-5,.1,3000);
    camera.position.z=1000;
    scene.add(new THREE.HemisphereLight(0xffffff,0xb6c6e5,2.6));
    const light=new THREE.DirectionalLight(0xffffff,3.4);light.position.set(-5,10,12);scene.add(light);
    const geometry=new THREE.BoxGeometry(1,1,1),materials:THREE.MeshStandardMaterial[]=[],groups:THREE.Group[]=[];
    const elements=[...board.querySelectorAll<HTMLElement>("[data-atlas-node]")];
    elements.forEach((el)=>{
      const group=new THREE.Group();
      const material=new THREE.MeshStandardMaterial({color:el.dataset.atlasNode==="model"?0xdbe8ff:0xecf1fc,roughness:.65,metalness:.03});materials.push(material);
      const base=new THREE.Mesh(geometry,material);base.name="base";group.add(base);
      const rim=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7}));materials.push(rim.material);rim.name="rim";group.add(rim);
      scene.add(group);groups.push(group);
    });
    function draw(){
      const rect=board!.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(w,h);
      camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();
      elements.forEach((el,i)=>{
        const r=el.getBoundingClientRect(),g=groups[i];
        g.position.set(r.left-rect.left+r.width/2-w/2,h/2-(r.top-rect.top+r.height/2)-9,0);
        const base=g.children[0],rim=g.children[1];
        base.scale.set(r.width+10,r.height+7,19);base.rotation.x=.19;base.rotation.y=-.07;
        rim.scale.set(r.width+5,r.height+1,3);rim.position.set(-2,8,12);rim.rotation.x=.1;
      });
      renderer.render(scene,camera);
    }
    const resize=new ResizeObserver(draw);resize.observe(board);elements.forEach(el=>resize.observe(el));draw();
    return ()=>{resize.disconnect();geometry.dispose();materials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
  },[root,revision]);
  return <div className="atlas-three" ref={canvas} aria-hidden="true"/>;
}
