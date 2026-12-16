import {unzipSync} from 'fflate'
import {create,XY} from './model'

const limit=8*1024*1024
export type Coord=[number,number,number?]
const rad=Math.PI/180
const R=6371008.8
function parsePoint(value:string):Coord{
 const fields=value.split(',')
 const [x,y,z]=fields.map(Number)
 if(fields.length<2||fields.length>3||fields.some(f=>!f.trim()||!Number.isFinite(Number(f)))||Math.abs(x)>180||Math.abs(y)>90)
  throw Error('存在无效经纬度或高度，请检查原始文件')
 return z===undefined?[x,y]:[x,y,z]
}
export function project(coords:Coord[],name:string){
 if(!coords.length||coords.length>2000)throw Error('每条路线需包含 1 至 2000 个点位')
 const [x0,y0]=coords[0]
 let distance=0
 const meters=coords.map(([x,y],i)=>{
  if(Math.abs(x-x0)>180||Math.abs(y)>85)throw Error('暂不支持跨日期变更线或极地路线')
  if(i){
   const [a,b]=coords[i-1]
   const h=Math.sin((y-b)*rad/2)**2+Math.cos(y*rad)*Math.cos(b*rad)*Math.sin((x-a)*rad/2)**2
   distance+=2*R*Math.asin(Math.sqrt(Math.min(h,1)))
  }
  return [(x-x0)*rad*R*Math.cos(y0*rad),(y0-y)*rad*R]
 })
 const xs=meters.map(p=>p[0]),ys=meters.map(p=>p[1])
 const left=Math.min(...xs),top=Math.min(...ys)
 const width=Math.max(...xs)-left,height=Math.max(...ys)-top
 const scale=Math.min(800/Math.max(width,1),400/Math.max(height,1))
 const xy=meters.map(([x,y]):XY=>[500+(x-left-width/2)*scale,290+(y-top-height/2)*scale])
 const ids=xy.map((_,i)=>'P'+String(i+1).padStart(2,'0'))
 return {...create(name,false),geo:{coords,distance,scale},stations:xy.map((p,i)=>({xy:p,id:ids[i]})),routes:[{version:1,ids}]}
}
export async function readRoute(file:File){
 if(file.size>limit)throw Error('文件超过 8 MB')
 let bytes:Uint8Array=new Uint8Array(await file.arrayBuffer())
 if(/\.kmz$/i.test(file.name)){
  let total=0
  const entries=unzipSync(bytes,{filter:f=>{
   if(!/\.(kml|wpml)$/i.test(f.name))return false
   total+=f.originalSize
   if(total>limit)throw Error('解压后的路线数据超过 8 MB')
   return true
  }})
  const keys=Object.keys(entries)
  const key=keys.find(k=>/waylines\.wpml$/i.test(k))??keys.find(k=>/doc\.kml$/i.test(k))??keys[0]
  if(!key)throw Error('压缩包内没有 KML 或 WPML')
  bytes=entries[key]
 }
 const xml=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
 if(/<!DOCTYPE/i.test(xml))throw Error('不支持包含 DTD 的文件')
 const doc=new DOMParser().parseFromString(xml,'application/xml')
 if(doc.querySelector('parsererror'))throw Error('无法解析 XML')
 const find=(tag:string)=>Array.from(doc.getElementsByTagNameNS('*',tag))
 const lines=find('LineString')
 if(lines.length>1||(!lines.length&&find('Folder').filter(f=>f.getElementsByTagNameNS('*','Point').length).length>1))
  throw Error('含多个分段，请先拆分为单条航线')
 const list=lines.length?lines:find('Point')
 const coords=list.flatMap(el=>{
  const raw=el.getElementsByTagNameNS('*','coordinates')[0]?.textContent?.trim()
  if(!raw)throw Error('点位缺少坐标')
  return raw.split(/\s+/).map(parsePoint)
 })
 return project(coords,file.name.replace(/\.[^.]+$/,''))
}
