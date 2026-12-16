import {useEffect,useRef,useState} from 'react'
import maplibre from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type {Coord} from './route'
export type Sheet={url:string,corners:[number,number][],opacity:number}
type Props={globe:boolean,coords:Coord[],change:(points:Coord[])=>void,edit:boolean,sheet?:Sheet,focus?:[number,number]}
export function Geo({globe,coords,change,edit,sheet,focus}:Props){
 const host=useRef<HTMLDivElement>(null),map=useRef<maplibre.Map|null>(null)
 const [loading,wait]=useState(true)
 const [ready,set]=useState(false),[error,report]=useState(''),[position,locate]=useState('')
 useEffect(()=>{
  let m:maplibre.Map
  try{
   m=new maplibre.Map({container:host.current!,center:[104,34],zoom:2,style:'https://tiles.openfreemap.org/styles/positron'})
  }catch{report('无法启动 WebGL2 地图');return}
  map.current=m
  m.addControl(new maplibre.NavigationControl(),'bottom-right')
  m.once('idle',()=>wait(false))
  m.on('error',()=>report('部分地图资源不可用 · 检查网络'))
  m.on('mousemove',e=>locate(e.lngLat.toArray().map(n=>n.toFixed(6)).join(' , ')))
  m.on('style.load',()=>{
   m.addSource('path',{type:'geojson',data:{type:'FeatureCollection',features:[]}})
   m.addLayer({id:'route',type:'line',source:'path',paint:{'line-color':'#056cff','line-width':4}})
   set(true)
  })
  return ()=>{m.remove();map.current=null}
 },[])
 useEffect(()=>{
  const m=map.current
  if(!ready||!m)return
  m.setProjection({type:globe?'globe':'mercator'})
  if(globe)m.jumpTo({zoom:1.5})
  else if(coords.length){
   const bounds=new maplibre.LngLatBounds()
   coords.forEach(([x,y])=>bounds.extend([x,y]))
   m.fitBounds(bounds,{padding:70,maxZoom:17,duration:0})
  }
 },[ready,globe])
 useEffect(()=>{if(ready&&focus)map.current?.jumpTo({center:focus,zoom:16})},[ready,focus])
 useEffect(()=>{
  const m=map.current
  if(!m||!ready)return
  const source=m.getSource('path') as maplibre.GeoJSONSource
  source.setData({type:'FeatureCollection',features:coords.length<2?[]:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:coords.map(([x,y])=>[x,y])}}]})
  const pins=coords.map(([x,y,z],i)=>{
   const el=document.createElement('div');el.className='pin';el.textContent=String(i+1)
   const pin=new maplibre.Marker({element:el,draggable:edit}).setLngLat([x,y]).addTo(m)
   pin.on('dragend',()=>{const {lng,lat}=pin.getLngLat().wrap();change(coords.map((c,n)=>n!==i?c:z===undefined?[lng,lat]:[lng,lat,z]))})
   return pin
  })
  const click=(e:maplibre.MapMouseEvent)=>{
   if(!edit||(e.originalEvent.target as HTMLElement).closest('.pin'))return
   const {lng,lat}=e.lngLat.wrap();change([...coords,[lng,lat]])
  }
  m.on('click',click)
  return ()=>{pins.forEach(pin=>pin.remove());m.off('click',click)}
 },[ready,coords,edit])
 useEffect(()=>{
  const m=map.current
  if(!m||!ready||!sheet)return
  m.addSource('sheet',{type:'image',url:sheet.url,coordinates:sheet.corners as [[number,number],[number,number],[number,number],[number,number]]})
  m.addLayer({id:'sheet',type:'raster',source:'sheet',paint:{'raster-opacity':sheet.opacity}},'route')
  return ()=>{m.removeLayer('sheet');m.removeSource('sheet')}
 },[ready,sheet])
 return <><div className="geo" ref={host}/><small className="tag">{error||(loading?'正在加载在线底图…':'')||('WGS84　'+position)}　·　{coords.length} 点</small></>
}
