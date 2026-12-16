import {useEffect,useRef,useState} from 'react'
import {parse} from 'exifr'
import {WebGLRenderer,PerspectiveCamera,Scene,SphereGeometry,MeshBasicMaterial,Mesh,VideoTexture,Texture,SRGBColorSpace} from 'three'
import type {Coord} from './route'
export type Asset={file:File,url:string,time:string,gps?:[number,number],video:boolean}
export async function metadata(file:File):Promise<Asset>{
 const video=file.type.startsWith('video/')
 const tags=video?null:await parse(file,{pick:['DateTimeOriginal','GPSLatitude','GPSLongitude','GPSLatitudeRef','GPSLongitudeRef'],reviveValues:false}).catch(()=>null)
 const gps=Number.isFinite(tags?.longitude)&&Number.isFinite(tags?.latitude)?[tags.longitude,tags.latitude] as [number,number]:undefined
 return {file,url:URL.createObjectURL(file),video,gps,time:String(tags?.DateTimeOriginal||'时间未知').replace(/^(\d+):(\d+):(\d+)/,'$1-$2-$3')}
}
export function nearest(asset:Asset,coords:Coord[]){
 if(!asset.gps)return -1
 const [x,y]=asset.gps
 let best=-1,min=30
 coords.forEach(([lng,lat],i)=>{
  const d=111195*Math.hypot((lng-x)*Math.cos(y*Math.PI/180),lat-y)
  if(d<min){min=d;best=i}
 })
 return best
}
export function Preview({asset,close}:{asset:Asset,close:()=>void}){
 const [pano,enable]=useState(false),[error,fail]=useState('')
 const host=useRef<HTMLDivElement>(null),media=useRef<HTMLVideoElement|HTMLImageElement|null>(null)
 useEffect(()=>{
  const node=host.current,src=media.current
  if(!node||!src||!pano)return
  let renderer:WebGLRenderer
  try{renderer=new WebGLRenderer()}catch{fail('全景需要 WebGL2');enable(false);return}
  const camera=new PerspectiveCamera(75,1,.1,20),scene=new Scene()
  const texture=src instanceof HTMLVideoElement?new VideoTexture(src):new Texture(src)
  texture.colorSpace=SRGBColorSpace
  const geo=new SphereGeometry(10,64,36).scale(-1,1,1),mat=new MeshBasicMaterial({map:texture})
  scene.add(new Mesh(geo,mat))
  const canvas=renderer.domElement
  node.append(canvas)
  let yaw=0,pitch=0
  const draw=()=>{camera.rotation.set(pitch,yaw,0,'YXZ');renderer.render(scene,camera)}
  const resize=new ResizeObserver(()=>{
   renderer.setSize(node.clientWidth,node.clientHeight);camera.aspect=node.clientWidth/node.clientHeight;camera.updateProjectionMatrix();draw()
  })
  resize.observe(node)
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){yaw+=e.movementX*.005;pitch=Math.max(-1.55,Math.min(1.55,pitch+e.movementY*.005));draw()}}
  canvas.onwheel=e=>{camera.fov=Math.max(30,Math.min(105,camera.fov+e.deltaY*.04));camera.updateProjectionMatrix();draw()}
  const load=()=>{texture.needsUpdate=true;draw()}
  if(src instanceof HTMLVideoElement)renderer.setAnimationLoop(draw)
  else if(src.complete)load()
  else src.addEventListener('load',load)
  return ()=>{src.removeEventListener('load',load);renderer.setAnimationLoop(null);resize.disconnect();geo.dispose();texture.dispose();mat.dispose();renderer.dispose();canvas.remove()}
 },[pano,asset])
 return <div className="preview">
 {asset.video?<video ref={e=>{media.current=e}} controls src={asset.url} onError={()=>fail('当前浏览器无法解码该视频')}/>:<img ref={e=>{media.current=e}} src={asset.url} onError={()=>fail('图片读取失败')}/>}
 {pano&&<div className="sphere" ref={host}/>}
 <div className="tools"><button onClick={close}>返回视图</button><button onClick={()=>enable(!pano)}>{pano?'平面浏览':'360° 全景'}</button></div>
 <small className="tag">{error||asset.time}</small></div>
}
