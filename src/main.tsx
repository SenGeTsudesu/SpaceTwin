import {Splats} from './Splats'
import {readRoute} from './route'
import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Layers,Box,Plus,Minus,Play,Pause,Focus,MapPin,Route,Download,PanelLeft,Undo2} from 'lucide-react'
import {create,restore,key,Project,XY} from './model'
import {Scene} from './Scene'
import './style.css'

function App(){
 const [all,save]=useState(restore),[index,select]=useState(0),[day,time]=useState(13)
 const [playing,play]=useState(false),[panel,show]=useState(true),[edit,draw]=useState(false)
 const [visible,set]=useState([true,true,true]),[zoom,scale]=useState(1),[offset,move]=useState<XY>([0,0])
 const [status,report]=useState(''),dialog=useRef<HTMLDialogElement>(null)
 const input=useRef<HTMLInputElement>(null)
 async function load(file:File){
  try{
   const next=await readRoute(file)
   save([...all,next]);open(all.length)
  }catch(e){alert('导入失败 · '+(e instanceof Error?e.message:'格式异常'))}
 }
 const drag=useRef<number[]>([])
 const p=all[index],v=p.visits[day],route=p.routes.at(-1)!
 const points=route.ids.map(id=>p.stations.find(s=>s.id===id)!)
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(all));report('已保存到本机')}catch{report('无法保存，请导出项目')}},[all])
 useEffect(()=>{if(playing){const t=setInterval(()=>time(n=>(n+1)%p.visits.length),950);return()=>clearInterval(t)}},[playing,p])
 function reset(){scale(1);move([0,0])}
 function open(i:number){select(i);time(13);play(false);draw(false);reset();set([true,true,true])}
 function update(next:Project){save(all.map((a,i)=>i===index?next:a))}
 function add(xy:XY){
  const id='P'+String(p.stations.length+1).padStart(2,'0')
  update({...p,stations:[...p.stations,{id,xy}],routes:[...p.routes,{version:route.version+1,ids:[...route.ids,id]}]})
 }
 function exportFile(){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({schema:2,coordinates:p.geo?'WGS84 + local-svg':'local-svg',project:p},null,2)],{type:'application/json'}))
  a.download=p.name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 const [three,view]=useState(false)
 if(three)return <Splats back={()=>view(false)}/>
 return <>
 <header><Box color="#45e2ca" size={25}/><strong>SpaceTwin</strong><button className="active" onClick={()=>{play(false);view(true)}}>3D 高斯</button><button onClick={()=>show(!panel)} title="切换侧栏"><PanelLeft/></button>
 <select aria-label="项目" value={index} onChange={e=>open(+e.target.value)}>{all.map((a,i)=><option key={i} value={i}>{a.name}</option>)}</select>
 <button onClick={()=>dialog.current?.showModal()}><Plus/>新建项目</button><input hidden type="file" ref={input} accept=".kml,.kmz,.wpml" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void load(f)}}/>
 <button onClick={()=>input.current?.click()}>导入航线</button><i/><small>{status}</small><button onClick={exportFile}><Download/>导出 JSON</button></header>
 <main>{panel&&<aside><h3><Layers/>空间图层</h3>
 {[p.geo?'参考网格':p.indoor?'户型平面':'光伏方阵','采集路线','固定点位'].map((s,i)=><label key={s}><input type="checkbox" checked={visible[i]} onChange={()=>set(visible.map((b,j)=>j===i?!b:b))}/>{s}</label>)}
 <h3><Route/>采集顺序 <i/>v{route.version}</h3>
 {points.map((s,i)=><button title={p.geo?.coords[i].join(', ')} className="station"  key={s.id} onClick={()=>{move([500-s.xy[0],290-s.xy[1]]);scale(1.65)}}><MapPin/>{s.id}<i/><small>{p.geo?"定位":!p.stations.slice(0,p.indoor?5:6).includes(s)||!v?'待采集':v.ids.includes(s.id)?'已记录':'缺拍'}</small></button>)}
 {!points.length&&<p>选择「添加点位」后，在画布上按顺序点击。</p>}</aside>}
 <section>
 <svg className="map" style={{background:p.geo&&!visible[0]?'#122529':undefined,cursor:edit?'crosshair':'grab'}} viewBox={[(500-offset[0])-500/zoom,(290-offset[1])-290/zoom,1000/zoom,580/zoom].join(' ')}
 onWheel={e=>scale(Math.max(.4,Math.min(6,zoom*Math.exp(-e.deltaY*.001))))}
 onPointerDown={e=>{
 const svg=e.currentTarget,m=svg.getScreenCTM()!
 if(edit){const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());add([Math.round(pt.x),Math.round(pt.y)]);return}
 svg.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,...offset,m.a]}}
 onPointerMove={e=>{const [x,y,a,b,k]=drag.current;if(k)move([a+(e.clientX-x)/k,b+(e.clientY-y)/k])}}
 onLostPointerCapture={()=>drag.current=[]}>
 {visible[0]&&p.demo&&<Scene indoor={p.indoor} day={day}/>}
 {visible[1]&&<polyline points={points.map(s=>s.xy.join(',')).join(' ')} fill="none" stroke="#4ae8ce" strokeWidth="3" strokeDasharray="8 5"/>}
 {visible[2]&&points.map(s=><g key={s.id} transform={'translate('+s.xy.join(' ')+')'}><circle r="20" fill="#0f2532" stroke={v?.ids.includes(s.id)?'#47ecd3':'#e6ab63'} strokeWidth="3"/><text y="5">{s.id}</text></g>)}
 </svg>
 <div className="tools">{p.geo?<span className="info">只读航线　·　水平距离 {(p.geo.distance/1000).toFixed(3)} km　·　北 ↑</span>:<><button className={edit?'active':''} onClick={()=>{draw(!edit);set([visible[0],true,true])}}><MapPin/>{edit?'结束添加':'添加点位'}</button>
 <button disabled={p.routes.length===1} onClick={()=>update({...p,routes:p.routes.slice(0,-1),stations:p.stations.slice(0,-1)})}><Undo2/>撤销</button></>}</div>
 <div className="zoom"><button title="放大" onClick={()=>scale(Math.min(6,zoom*1.25))}><Plus/></button><button title="缩小" onClick={()=>scale(Math.max(.4,zoom/1.25))}><Minus/></button><button title="复位" onClick={reset}><Focus/></button></div>
 <small className="tag">{p.geo?'WGS84 · 文件顺序 · 不含飞行动作':(p.demo?'模拟数据 · 非实测':'空白项目')+' / 局部示意坐标'}　·　{points.length} 个点位</small>
 </section></main>
 <footer><div><button disabled={!v} onClick={()=>play(!playing)}>{playing?<Pause/>:<Play/>}{playing?'暂停':'播放'}</button><b>{v?.date??(p.geo?'悬停左侧点位查看原始坐标 · 仅供预览':'暂无采集记录')}</b><i/>{v&&'当天记录 '+v.ids.length+' / '+points.length+' 个点位'}</div>
 <nav>{p.visits.map((a,i)=><button key={i} className={day===i?'active':''} onClick={()=>{play(false);time(i)}}>{a.date.slice(5).replace('-','/')}</button>)}</nav></footer>
 <dialog ref={dialog}><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get('name')).trim();if(!name)return;save([...all,create(name,f.get('type')==='in')]);open(all.length);dialog.current?.close();e.currentTarget.reset()}}>
 <h2>新建项目</h2><input name="name" placeholder="项目名称" required maxLength={50}/><select name="type"><option value="out">室外场区</option><option value="in">室内空间</option></select>
 <button className="active">创建空白项目</button><button type="button" onClick={()=>dialog.current?.close()}>取消</button></form></dialog>
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
