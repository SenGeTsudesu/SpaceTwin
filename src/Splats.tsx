import {useEffect,useRef,useState} from 'react'
import {Viewer,PlyLoader,SplatLoader,KSplatLoader,RenderMode} from '@mkkellogg/gaussian-splats-3d'
import {Box,Upload,Focus,ArrowLeft} from 'lucide-react'

// Binary SPLAT records: position, scale, RGBA, quaternion (wxyz).
function solar(){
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
  for(let a=0;a<=48;a++)for(let b=0;b<=24;b++){
   const edge=a%12===0||b%12===0
   dot(x+(a-24)*.06,.86-b*.019,z+(b-12)*.057,.043,edge?[159,207,219]:[19+b,57+b,115+b*2],.018)
  }
  for(const side of [-1,1])for(let h=0;h<13;h++)dot(x+side,h*.052,z,.043,[167,179,184])
 }
 return new File([data.slice(0,n*32)],'光伏阵列 · 合成演示.splat')
}
export function Splats({back}:{back:()=>void}){
 const [file,choose]=useState(solar),[status,set]=useState(''),[count,show]=useState(0)
 const host=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null),reset=useRef(()=>{})
 useEffect(()=>{
  let viewer:InstanceType<typeof Viewer>,closed=false
  const el=document.createElement('div')
  el.style.cssText='position:absolute;inset:0'
  host.current!.append(el)

  async function start(){
   show(0);set('正在读取高斯模型…')
   try{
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
    reset.current();viewer.start();show(mesh.getSplatCount());set('')
   }catch(e){console.error(e);if(!closed)set(e instanceof Error&&/[一-龥]/.test(e.message)?e.message:'无法加载，请检查 WebGL2 支持及高斯模型格式')}
  }
  void start()
  return ()=>{closed=true;if(viewer){el.style.display="none";document.body.append(el);void viewer.dispose().finally(()=>el.remove())}else el.remove()}
 },[file])
 return <>
 <header><Box color="#45e2ca"/><strong>SpaceTwin</strong><button onClick={back}><ArrowLeft/>二维工作台</button><i/>
 <button onClick={()=>choose(solar())}>光伏示例</button>
 <button className="active" onClick={()=>input.current?.click()}><Upload/>打开高斯模型</button>
 <input ref={input} hidden type="file" accept=".ply,.splat,.ksplat" onChange={e=>{const f=e.target.files?.[0];if(f)choose(f);e.target.value=''}}/></header>
 <main><section ref={host} style={{background:'#101921'}}/>
 <aside><h3>3DGS　/　模型浏览</h3><p style={{overflowWrap:'anywhere'}}>{file.name}</p>
 <h2>{count.toLocaleString()} <small>个高斯</small></h2><p role="status">{status||'本地渲染 · 按需刷新'}</p>
 <button disabled={!count} onClick={()=>reset.current()}><Focus/>适应视图</button>
 <h3>视角控制</h3><p>左键旋转　右键平移</p><p>滚轮缩放</p>
 <h3>支持格式</h3><p>二进制 3DGS PLY<br/>SPLAT / KSPLAT</p><p>单文件上限 80 MB</p>
 <p>仅在本机预览，退出后释放模型。照片需先经外部训练。</p></aside></main></>
}
