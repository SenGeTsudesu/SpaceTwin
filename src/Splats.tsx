import {useEffect,useRef,useState} from 'react'
import {Viewer,PlyLoader,SplatLoader,KSplatLoader,RenderMode} from '@mkkellogg/gaussian-splats-3d'
import {localModel} from './localModel'
import {Upload,Focus} from 'lucide-react'

// Binary SPLAT records: position, scale, RGBA, quaternion (wxyz).
export function solar(stage:number){
 const data=new ArrayBuffer(32000*32),f=new Float32Array(data),u=new Uint8Array(data)
 let n=0
 function dot(x:number,y:number,z:number,s:number,c:number[],sy=s){
  f.set([x,y,z,s,sy,s],8*n)
  u.set([...c,255,255,128,128,128],24+32*n++)
 }
 for(let a=-45;a<=45;a++)for(let b=-35;b<=35;b++){
  const k=9*Math.sin(a*.31+b*.15)+6*Math.cos(b*.6)
  dot(a*.135,0,b*.135,.105,[54+k,91+k,74+k],.033)
 }
 for(const x of [-3.4,0,3.4])for(const z of [-3,-1,1,3]){
  if(stage--<=0)continue
  for(let a=0;a<=48;a++)for(let b=0;b<=24;b++){
   const edge=a%12===0||b%12===0
   dot(x+(a-24)*.06,.86-b*.019,z+(b-12)*.057,.043,edge?[159,207,219]:[19+b,57+b,115+b*2],.018)
  }
  for(const side of [-1,1])for(let h=0;h<13;h++)dot(x+side,h*.052,z,.043,[167,179,184])
 }
 return new File([data.slice(0,n*32)],'光伏阵列 · 合成演示.splat')
}
export type Pose={eye:number[],target:number[]}
type Props={pose:{current:Pose|null},linked?:string,stage?:number,canLink:boolean,pause:()=>void,done:()=>void,associate:(id?:string)=>void}
export function Splats({pose,linked,stage,canLink,pause,done,associate}:Props){
 const [file,choose]=useState<File|undefined>(()=>!linked&&stage!==undefined?solar(stage):undefined)
 const [preview,draft]=useState(false)
 const [busy,lock]=useState(false)
 const [missing,warn]=useState('')
 useEffect(()=>{
  let alive=true
  if(linked)localModel(linked).then(f=>{
   if(!alive)return
   if(f)choose(f)
   else{warn('本机找不到关联文件');done()}
  }).catch(()=>{if(alive){warn('无法读取本地模型库');done()}})
  else if(!file)done()
  return ()=>{alive=false}
 },[])
 async function bind(remove=false){
  pause()
  if(remove&&!confirm('解除关联并删除该记录的浏览器缓存？原文件保留。'))return
  if(!remove&&linked&&!confirm('用预览模型替换当前关联？'))return
  lock(true)
  try{
   const id=linked??crypto.randomUUID()
   await localModel(id,remove?null:file)
   associate(remove?undefined:id)
   draft(false)
  }catch{alert('本地保存失败，请检查浏览器存储权限和可用空间')}
  finally{lock(false)}
 }
 const [status,set]=useState(''),[count,show]=useState(0)
 const host=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),reset=useRef(()=>{})
 useEffect(()=>{
  if(!file)return
  const source=file
  let remember=()=>{}
  let viewer:InstanceType<typeof Viewer>,closed=false
  const el=document.createElement('div')
  el.style.cssText='position:absolute;inset:0'
  host.current!.append(el)

  async function start(){
   show(0);set('正在读取高斯模型…')
   try{
    const file=source
    const ext=file.name.split('.').pop()?.toLowerCase()
    if(!file.size||file.size>80*1024*1024)throw Error('请选择 80 MB 以内的非空模型')
    if(ext==='splat'&&file.size%32)throw Error('SPLAT 记录长度异常')
    if(ext==='ply'){
     const head=await file.slice(0,8192).text()
     if(!head.startsWith('ply')||!head.includes('binary_little_endian')||!(/scale_0|packed_scale/.test(head)))throw Error('需要二进制 3DGS PLY，普通点云不适用')
    }
    if(closed)return
    viewer=new Viewer({rootElement:el,sharedMemoryForWorkers:false,gpuAcceleratedSort:false,ignoreDevicePixelRatio:true,
     renderMode:RenderMode.OnChange,initialCameraPosition:[8,8,11],initialCameraLookAt:[0,0,0],cameraUp:[0,1,0]})
    const loader=ext==='ply'?PlyLoader:ext==='ksplat'?KSplatLoader:SplatLoader
    const buffer=await loader.loadFromFileData(await file.arrayBuffer(),1,0,true)
    if(closed)return
    if(!buffer.getSplatCount())throw Error("模型中没有可见高斯")
    await viewer.addSplatBuffers([buffer],[{}],true,false,false)
    if(closed)return
    const mesh=viewer.splatMesh,box=mesh.computeBoundingBox(true)
    const center=box.min.clone().lerp(box.max,.5),d=Math.max(.01,box.min.distanceTo(box.max))
    reset.current=()=>{
     const cam=viewer.camera
     cam.position.set(center.x+.52*d,center.y+.55*d,center.z+.74*d)
     cam.near=d*.0005;cam.far=d*100;cam.updateProjectionMatrix()
     viewer.controls.target.copy(center);viewer.controls.update()
    }
    reset.current()
    const {camera,controls}=viewer
    const saved=pose.current
    if(saved){
     camera.position.fromArray(saved.eye).multiplyScalar(d).add(center)
     controls.target.fromArray(saved.target).multiplyScalar(d).add(center)
     controls.update()
    }
    remember=()=>{
     const relative=(vector:typeof center)=>vector.clone().sub(center).divideScalar(d).toArray()
     pose.current={eye:relative(camera.position),target:relative(controls.target)}
    }
    viewer.start();show(mesh.getSplatCount());set('')
   }catch(e){console.error(e);if(!closed)set(e instanceof Error&&/[一-龥]/.test(e.message)?e.message:'无法加载，请检查 WebGL2 支持及高斯模型格式')}
  }
  void start().finally(()=>{if(!closed)done()})
  return ()=>{closed=true;remember();if(viewer){el.style.display="none";document.body.append(el);void viewer.dispose().finally(()=>el.remove())}else el.remove()}
 },[file])
 return <>
 <div ref={host} style={{position:'absolute',inset:0,background:'#101921'}}/>
 <div className="tools">
 <button disabled={busy||!!linked&&!file&&!missing} className="active" onClick={()=>{pause();input.current?.click()}}><Upload/>打开高斯模型</button>
 {preview&&canLink&&<button disabled={!count||busy} onClick={()=>bind()}>关联本次采集</button>}
 {linked&&<button disabled={busy} onClick={()=>bind(true)}>解除关联</button>}
 <input ref={input} hidden type="file" accept=".ply,.splat,.ksplat" onChange={e=>{const f=e.target.files?.[0];if(f){pause();draft(true);show(0);choose(f)}e.target.value=''}}/></div>
 {!file&&<div className="emptyModel">{missing||(linked?'正在读取本地模型…':canLink?'本次采集暂无高斯模型':'可预览模型，记录采集后可关联')}</div>}
 <div className="zoom"><button disabled={!count} title="适应视图" onClick={()=>reset.current()}><Focus/></button></div>
 <small className="tag" role="status">{file&&(status||<>{file.name}　·　{count.toLocaleString()} 个高斯　·　{preview?'临时预览':linked?'已关联本次采集':'模拟施工阶段'}</>)}</small>
 </>
}
