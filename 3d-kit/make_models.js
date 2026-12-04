// Original, small low-poly GLB assets. Uses only Node.js built-in modules.
const fs = require('node:fs');
const path = require('node:path');
const OUT = __dirname;
const mats = {
  skin:[[.92,.66,.42,1],0,.8,[0,0,0]], hair:[[.19,.11,.08,1],0,.9,[0,0,0]],
  cloth:[[.13,.49,.67,1],0,.85,[0,0,0]], leather:[[.30,.18,.12,1],0,.9,[0,0,0]],
  dark:[[.11,.16,.20,1],0,.8,[0,0,0]], white:[[.94,.96,.90,1],0,.35,[0,0,0]],
  eye:[[.025,.035,.045,1],0,.3,[0,0,0]], green:[[.22,.78,.30,1],0,.75,[.02,.08,.01]],
  greenDark:[[.10,.43,.19,1],0,.9,[0,0,0]], trunk:[[.36,.22,.12,1],0,1,[0,0,0]],
  stone:[[.42,.49,.53,1],0,1,[0,0,0]], stoneLight:[[.61,.67,.67,1],0,.9,[0,0,0]],
  gold:[[1,.66,.10,1],.55,.32,[.17,.08,.005]], yellow:[[1,.73,.12,1],.05,.5,[.03,.015,0]],
  glass:[[.20,.68,.84,1],.18,.22,[.01,.06,.09]], rubber:[[.075,.09,.11,1],0,.95,[0,0,0]],
  roof:[[.68,.22,.16,1],0,.9,[0,0,0]], wall:[[.91,.73,.49,1],0,1,[0,0,0]],
  wood:[[.47,.27,.12,1],0,.95,[0,0,0]], steel:[[.70,.79,.84,1],.72,.25,[.02,.025,.03]],
  purple:[[.62,.25,.95,1],.1,.35,[.25,.06,.55]], blue:[[.15,.39,.92,1],.1,.32,[.015,.035,.18]],
};
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};

class Model {
  constructor(){this.parts={};}
  tri(a,b,c,mat,center=null,hint=null){
    const ab=sub(b,a),ac=sub(c,a);let n=cross(ab,ac);if(Math.hypot(...n)<1e-8)return;
    if(hint&&dot(n,hint)<0){[b,c]=[c,b];n=n.map(x=>-x);}
    else if(center){const p=a.map((v,i)=>(v+b[i]+c[i])/3);if(dot(n,sub(p,center))<0){[b,c]=[c,b];n=n.map(x=>-x);}}
    const face=norm(n);(this.parts[mat]??=[]).push([a,face],[b,face],[c,face]);
  }
  quad(a,b,c,d,mat){this.tri(a,b,c,mat);this.tri(a,c,d,mat);}
  box(center,size,mat,yaw=0){
    const [cx,cy,cz]=center,[sx,sy,sz]=size.map(v=>v/2),co=Math.cos(yaw),si=Math.sin(yaw);
    const p=(x,y,z)=>[cx+x*co+z*si,cy+y,cz-x*si+z*co];
    const [x0,x1,y0,y1,z0,z1]=[-sx,sx,-sy,sy,-sz,sz];
    const faces=[
      [p(x0,y0,z1),p(x1,y0,z1),p(x1,y1,z1),p(x0,y1,z1)],
      [p(x1,y0,z0),p(x0,y0,z0),p(x0,y1,z0),p(x1,y1,z0)],
      [p(x0,y1,z0),p(x0,y1,z1),p(x1,y1,z1),p(x1,y1,z0)],
      [p(x0,y0,z1),p(x0,y0,z0),p(x1,y0,z0),p(x1,y0,z1)],
      [p(x1,y0,z1),p(x1,y0,z0),p(x1,y1,z0),p(x1,y1,z1)],
      [p(x0,y0,z0),p(x0,y0,z1),p(x0,y1,z1),p(x0,y1,z0)],
    ];
    for(const f of faces)this.quad(...f,mat);
  }
  sphere(center,scale,mat,rings=7,segments=10,wobble=0){
    const [cx,cy,cz]=center,[rx,ry,rz]=scale,rows=[];
    for(let i=0;i<=rings;i++){
      const theta=Math.PI*i/rings,row=[];
      for(let j=0;j<segments;j++){
        const phi=2*Math.PI*j/segments,w=1+wobble*Math.sin(i*7.1+j*4.7);
        row.push([cx+rx*Math.sin(theta)*Math.cos(phi)*w,cy+ry*Math.cos(theta)*w,cz+rz*Math.sin(theta)*Math.sin(phi)*w]);
      }
      rows.push(row);
    }
    for(let i=0;i<rings;i++)for(let j=0;j<segments;j++){
      const a=rows[i][j],b=rows[i+1][j],c=rows[i+1][(j+1)%segments],d=rows[i][(j+1)%segments];
      this.tri(a,b,c,mat,center);this.tri(a,c,d,mat,center);
    }
  }
  cylinder(center,bottomR,topR,height,mat,segments=10,rx=0,rz=0){
    const [cx,cy,cz]=center;
    const rot=p=>{let [x,y,z]=p;[y,z]=[y*Math.cos(rx)-z*Math.sin(rx),y*Math.sin(rx)+z*Math.cos(rx)];[x,y]=[x*Math.cos(rz)-y*Math.sin(rz),x*Math.sin(rz)+y*Math.cos(rz)];return [cx+x,cy+y,cz+z];};
    const lo=[],hi=[];
    for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments;lo.push(rot([bottomR*Math.cos(a),-height/2,bottomR*Math.sin(a)]));hi.push(rot([topR*Math.cos(a),height/2,topR*Math.sin(a)]));}
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments;this.tri(lo[i],hi[i],hi[j],mat,center);this.tri(lo[i],hi[j],lo[j],mat,center);
      const bottomHint=rot([0,-1,0]),topHint=rot([0,1,0]);
      this.tri(rot([0,-height/2,0]),lo[j],lo[i],mat,null,bottomHint);this.tri(rot([0,height/2,0]),hi[i],hi[j],mat,null,topHint);
    }
  }
  cone(center,radius,height,mat,segments=9){
    const [cx,cy,cz]=center,tip=[cx,cy+height/2,cz],baseY=cy-height/2,ring=[];
    for(let i=0;i<segments;i++){const a=2*Math.PI*i/segments;ring.push([cx+radius*Math.cos(a),baseY,cz+radius*Math.sin(a)]);}
    for(let i=0;i<segments;i++){const j=(i+1)%segments;this.tri(ring[i],tip,ring[j],mat,center);this.tri([cx,baseY,cz],ring[j],ring[i],mat,null,[0,-1,0]);}
  }
  portalRing(center,major=.63,tube=.12,rings=20,sides=7,mat='purple'){
    const [cx,cy,cz]=center,grid=[];
    for(let i=0;i<rings;i++){const u=2*Math.PI*i/rings,row=[];for(let j=0;j<sides;j++){const v=2*Math.PI*j/sides,r=major+tube*Math.cos(v);row.push([cx+r*Math.cos(u),cy+r*Math.sin(u),cz+tube*Math.sin(v)]);}grid.push(row);}
    for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
      const ip=(i+1)%rings,jp=(j+1)%sides,hint=[Math.cos(2*Math.PI*j/sides)*Math.cos(2*Math.PI*i/rings),Math.cos(2*Math.PI*j/sides)*Math.sin(2*Math.PI*i/rings),Math.sin(2*Math.PI*j/sides)];
      this.tri(grid[i][j],grid[ip][j],grid[ip][jp],mat,null,hint);this.tri(grid[i][j],grid[ip][jp],grid[i][jp],mat,null,hint);
    }
  }
  pyramid(center,w,d,height,mat){
    const [cx,cy,cz]=center,y=cy-height/2,x=w/2,z=d/2,top=[cx,cy+height/2,cz],c=[ [cx-x,y,cz-z],[cx+x,y,cz-z],[cx+x,y,cz+z],[cx-x,y,cz+z] ];
    for(let i=0;i<4;i++)this.tri(c[i],c[(i+1)%4],top,mat,center);this.quad(c[3],c[2],c[1],c[0],mat);
  }
}

function hero(){const m=new Model();m.box([0,.98,0],[.56,.72,.36],'cloth');m.box([0,.68,.005],[.59,.10,.38],'leather');m.box([-.37,1.02,0],[.19,.56,.22],'skin',-.08);m.box([.37,1.02,0],[.19,.56,.22],'skin',.08);m.box([-.16,.34,0],[.21,.52,.27],'dark');m.box([.16,.34,0],[.21,.52,.27],'dark');m.box([-.16,.10,.035],[.24,.18,.36],'leather');m.box([.16,.10,.035],[.24,.18,.36],'leather');m.sphere([0,1.60,0],[.28,.31,.25],'skin');m.sphere([0,1.78,-.015],[.30,.17,.27],'hair');m.box([0,1.66,.222],[.23,.055,.035],'hair');m.sphere([-.09,1.61,.226],[.027,.035,.025],'eye',5,8);m.sphere([.09,1.61,.226],[.027,.035,.025],'eye',5,8);m.box([0,1.18,.187],[.12,.11,.025],'gold');return m;}
function slime(){const m=new Model();m.sphere([0,.43,0],[.58,.43,.53],'green',7,10,.05);m.sphere([-.16,.56,.43],[.055,.075,.04],'white',5,8);m.sphere([.16,.56,.43],[.055,.075,.04],'white',5,8);m.sphere([-.15,.55,.465],[.025,.04,.02],'eye',5,7);m.sphere([.17,.55,.465],[.025,.04,.02],'eye',5,7);m.sphere([0,.37,.50],[.055,.025,.025],'greenDark',4,7);return m;}
function tree(){const m=new Model();m.cylinder([0,.64,0],.17,.12,1.28,'trunk',8);m.cone([0,1.42,0],.74,1.12,'greenDark',8);m.cone([0,1.78,0],.60,.92,'green',8);m.cone([0,2.08,0],.44,.72,'green',8);return m;}
function rock(){const m=new Model();m.sphere([0,.42,0],[.68,.48,.58],'stone',3,7,.17);m.sphere([-.12,.55,.06],[.35,.28,.31],'stoneLight',2,6,.12);return m;}
function coin(){const m=new Model();m.cylinder([0,.57,0],.43,.43,.13,'gold',12,Math.PI/2);m.sphere([0,.57,.075],[.16,.16,.04],'yellow',5,8);return m;}
function portal(){const m=new Model();m.portalRing([0,1.13,0],.66,.14,22,8,'purple');m.portalRing([0,1.13,-.015],.46,.035,22,6,'blue');m.box([0,.06,0],[1.7,.14,.65],'stone');return m;}
function taxi(){const m=new Model();m.box([0,.57,0],[1.65,.48,.94],'yellow');m.box([-.12,.93,0],[.88,.42,.72],'white');m.box([-.12,.95,.375],[.55,.25,.025],'glass');m.box([-.12,.95,-.375],[.55,.25,.025],'glass');m.box([0,1.19,0],[.34,.09,.25],'white');for(const x of [-.53,.53])for(const z of [-.49,.49]){m.cylinder([x,.29,z],.21,.21,.13,'rubber',9,Math.PI/2);m.cylinder([x,.29,z+(z>0?.01:-.01)],.105,.105,.14,'steel',9,Math.PI/2);}return m;}
function house(){const m=new Model();m.box([0,.60,0],[1.55,1.18,1.25],'wall');m.pyramid([0,1.55,0],1.85,1.55,.86,'roof');m.box([0,.34,.638],[.32,.66,.045],'wood');m.box([-.43,.82,.638],[.33,.30,.045],'glass');m.box([.43,.82,.638],[.33,.30,.045],'glass');return m;}
function chest(){const m=new Model();m.box([0,.39,0],[1.12,.66,.72],'wood');m.box([0,.78,-.01],[1.14,.20,.74],'gold');m.box([0,.56,.38],[.17,.24,.045],'gold');m.box([-.42,.55,.38],[.10,.62,.055],'gold');m.box([.42,.55,.38],[.10,.62,.055],'gold');m.box([0,.55,.414],[.16,.19,.05],'steel');return m;}
function sword(){const m=new Model();m.box([0,.12,0],[.13,.42,.13],'wood');m.box([0,.39,0],[.54,.11,.17],'gold');m.box([0,1.00,0],[.20,1.05,.10],'steel');m.cone([0,1.62,0],.15,.32,'steel',4);return m;}

function writeGLB(name,model){
  const bin=[],views=[],accessors=[],primitives=[],materialList=[];
  const append=buffer=>{while(bin.reduce((n,b)=>n+b.length,0)%4)bin.push(Buffer.alloc(1));const offset=bin.reduce((n,b)=>n+b.length,0);bin.push(buffer);return {offset,length:buffer.length};};
  for(const [mat,vertices] of Object.entries(model.parts)){
    const [color,metallic,roughness,emissive]=mats[mat],material=materialList.length;materialList.push({name:mat,pbrMetallicRoughness:{baseColorFactor:color,metallicFactor:metallic,roughnessFactor:roughness},emissiveFactor:emissive,doubleSided:true});
    const positions=vertices.flatMap(([p])=>p),normals=vertices.flatMap(([,n])=>n);
    for(const [values,isPosition] of [[positions,true],[normals,false]]){
      const chunk=Buffer.alloc(values.length*4);values.forEach((v,i)=>chunk.writeFloatLE(v,i*4));const view=append(chunk),viewId=views.length;views.push({buffer:0,byteOffset:view.offset,byteLength:view.length,target:34962});
      const accessor={bufferView:viewId,byteOffset:0,componentType:5126,count:vertices.length,type:'VEC3'};
      if(isPosition){const points=Array.from({length:vertices.length},(_,i)=>positions.slice(i*3,i*3+3));accessor.min=[0,1,2].map(a=>Math.min(...points.map(p=>p[a])));accessor.max=[0,1,2].map(a=>Math.max(...points.map(p=>p[a])));}
      accessors.push(accessor);
    }
    primitives.push({attributes:{POSITION:accessors.length-2,NORMAL:accessors.length-1},material,mode:4});
  }
  const binary=Buffer.concat(bin),gltf={asset:{version:'2.0',generator:'Original 3D Game Kit'},scene:0,scenes:[{nodes:[0]}],nodes:[{name,mesh:0}],meshes:[{name,primitives}],materials:materialList,bufferViews:views,accessors,buffers:[{byteLength:binary.length}]};
  let json=Buffer.from(JSON.stringify(gltf));while(json.length%4)json=Buffer.concat([json,Buffer.from(' ')]);let body=binary;while(body.length%4)body=Buffer.concat([body,Buffer.alloc(1)]);
  const total=12+8+json.length+8+body.length,header=Buffer.alloc(12);header.write('glTF',0);header.writeUInt32LE(2,4);header.writeUInt32LE(total,8);
  const jh=Buffer.alloc(8);jh.writeUInt32LE(json.length,0);jh.writeUInt32LE(0x4e4f534a,4);
  const bh=Buffer.alloc(8);bh.writeUInt32LE(body.length,0);bh.writeUInt32LE(0x004e4942,4);
  fs.writeFileSync(path.join(OUT,`model-${name}.glb`),Buffer.concat([header,jh,json,bh,body]));
}

const models={hero,slime,tree,rock,coin,portal,taxi,house,chest,sword};
for(const [name,build] of Object.entries(models))writeGLB(name,build());
const total=Object.keys(models).reduce((sum,name)=>sum+fs.statSync(path.join(OUT,`model-${name}.glb`)).size,0);
console.log(`Created ${Object.keys(models).length} models (${total.toLocaleString()} bytes)`);
