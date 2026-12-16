import {Timeline,gap,positions} from './Timeline'
import {Splats,type Pose} from './Splats'
import {readRoute} from './route'
import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Layers,Box,Plus,Minus,Play,Pause,Focus,MapPin,Route,Download,PanelLeft,Undo2} from 'lucide-react'
import {create,restore,key,Project,XY} from './model'
import {Scene} from './Scene'
import './style.css'

function App(){
 const [all,save]=useState(restore),[index,select]=useState(0),[cursor,time]=useState(-1),[speed,rate]=useState(1000)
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
 const p=all[index],at=cursor<0?p.visits.length-1:cursor,v=p.visits[at],route=p.routes.at(-1)!
 const points=route.ids.map(id=>p.stations.find(s=>s.id===id)!)
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(all));report('已保存到本机')}catch{report('无法保存，请导出项目')}},[all])
 const [relative,mode]=useState(false),[duration,lengthOf]=useState(30)
 const timed=relative&&p.visits.length>1
 const ticks=positions(p.visits,timed)
 const last=ticks.length-1
 const [three,view]=useState(false)
 const cameras=useRef<Record<number,{current:Pose|null}>>({})
 const pose=cameras.current[index]??={current:null}
 const [loaded,ready]=useState('')
 const frame=[index,at,v?.date,v?.clock,v?.model].join('/')
 function associate(model?:string){
  save(previous=>previous.map((item,i)=>i!==index?item:{...item,visits:item.visits.map(record=>record===v?{...record,model}:record)}))
 }
 const jump=(i:number)=>{play(false);time(i)}
 useEffect(()=>{
  if(!playing||three&&loaded!==frame)return
  if(at>=last){play(false);return}
  const delay=timed?duration*1000*(ticks[at+1]-ticks[at]):speed
  const timer=setTimeout(()=>time(at+1),delay)
  return ()=>clearTimeout(timer)
 },[playing,p,speed,at,timed,duration,last,three,loaded,frame])

 function reset(){scale(1);move([0,0])}
 function open(i:number){select(i);time(-1);play(false);draw(false);reset();set([true,true,true])}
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
 return <>
 <header><Box color="#45e2ca" size={25}/><strong>SpaceTwin</strong><div className="switch"><button className={!three?'active':''} onClick={()=>view(false)}>2D 地图</button><button className={three?'active':''} onClick={()=>{draw(false);if(!three)ready("");view(true)}}>3D 高斯</button></div><button onClick={()=>show(!panel)} title="切换侧栏"><PanelLeft/></button>
 <select aria-label="项目" value={index} onChange={e=>open(+e.target.value)}>{all.map((a,i)=><option key={i} value={i}>{a.name}</option>)}</select>
 <button onClick={()=>dialog.current?.showModal()}><Plus/>新建项目</button><input hidden type="file" ref={input} accept=".kml,.kmz,.wpml" onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)void load(f)}}/>
 <button onClick={()=>input.current?.click()}>导入航线</button><i/><small>{status}</small><button onClick={exportFile}><Download/>导出 JSON</button></header>
 <main>{panel&&<aside><h3><Layers/>空间图层</h3>
 {[p.geo?'参考网格':p.indoor?'户型平面':'光伏方阵','采集路线','固定点位'].map((s,i)=><label key={s} title="二维图层"><input type="checkbox" checked={visible[i]} onChange={()=>{view(false);set(visible.map((b,j)=>j===i?!b:b))}}/>{s}</label>)}
 <h3><Route/>采集顺序 <i/>v{route.version}</h3>
 {points.map((s,i)=><button title={p.geo?.coords[i].join(', ')} className="station"  key={s.id} onClick={()=>{view(false);move([500-s.xy[0],290-s.xy[1]]);scale(1.65)}}><MapPin/>{s.id}<i/><small>{!v?(p.geo?'定位':'待采集'):!(v.planned??p.stations.slice(0,p.indoor?5:6).map(a=>a.id)).includes(s.id)?'待采集':v.ids.includes(s.id)?'已记录':'缺拍'}</small></button>)}
 {!points.length&&<p>选择「添加点位」后，在画布上按顺序点击。</p>}</aside>}
 <section>
 {three?<Splats pose={pose} key={frame} linked={v?.model} canLink={!!v}
 stage={p.demo&&!p.indoor&&v&&!v.clock?Math.min(12,Math.max(0,Number(v.date.slice(-2))-2)):undefined}
 pause={()=>play(false)} done={()=>ready(frame)} associate={associate}/>:<>
 <svg className="map" style={{background:p.geo&&!visible[0]?'#122529':undefined,cursor:edit?'crosshair':'grab'}} viewBox={[(500-offset[0])-500/zoom,(290-offset[1])-290/zoom,1000/zoom,580/zoom].join(' ')}
 onWheel={e=>scale(Math.max(.4,Math.min(6,zoom*Math.exp(-e.deltaY*.001))))}
 onPointerDown={e=>{
 const svg=e.currentTarget,m=svg.getScreenCTM()!
 if(edit){const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());add([Math.round(pt.x),Math.round(pt.y)]);return}
 svg.setPointerCapture(e.pointerId);drag.current=[e.clientX,e.clientY,...offset,m.a]}}
 onPointerMove={e=>{const [x,y,a,b,k]=drag.current;if(k)move([a+(e.clientX-x)/k,b+(e.clientY-y)/k])}}
 onLostPointerCapture={()=>drag.current=[]}>
 {visible[0]&&p.demo&&<Scene indoor={p.indoor} day={Math.max(0,Math.min(13,Math.floor((Date.parse(v?.date||'2026-12-01')-Date.parse('2026-12-01'))/86400000)))}/>}
 {visible[1]&&<polyline points={points.map(s=>s.xy.join(',')).join(' ')} fill="none" stroke="#4ae8ce" strokeWidth="3" strokeDasharray="8 5"/>}
 {visible[2]&&points.map(s=><g key={s.id} transform={'translate('+s.xy.join(' ')+')'}><circle r="20" fill="#0f2532" stroke={v?.ids.includes(s.id)?'#47ecd3':'#e6ab63'} strokeWidth="3"/><text y="5">{s.id}</text></g>)}
 </svg>
 <div className="tools">{p.geo?<span className="info">只读航线　·　水平距离 {(p.geo.distance/1000).toFixed(3)} km　·　北 ↑</span>:<><button className={edit?'active':''} onClick={()=>{draw(!edit);set([visible[0],true,true])}}><MapPin/>{edit?'结束添加':'添加点位'}</button>
 <button disabled={p.routes.length===1||p.visits.some(a=>a.planned?.includes(route.ids.at(-1)!))} onClick={()=>update({...p,routes:p.routes.slice(0,-1),stations:p.stations.slice(0,-1)})}><Undo2/>撤销</button></>}</div>
 <div className="zoom"><button title="放大" onClick={()=>scale(Math.min(6,zoom*1.25))}><Plus/></button><button title="缩小" onClick={()=>scale(Math.max(.4,zoom/1.25))}><Minus/></button><button title="复位" onClick={reset}><Focus/></button></div>
 <small className="tag">{p.geo?'WGS84 · 文件顺序 · 不含飞行动作':(p.demo?'模拟数据 · 非实测':'空白项目')+' / 局部示意坐标'}　·　{points.length} 个点位</small>
 </>}
 </section></main>
 <footer><div className="transport">
 <button title="上一条" disabled={at<=0} onClick={()=>jump(at-1)}>◀</button>
 <button disabled={last<1} onClick={()=>{if(!playing&&at===last)time(0);play(!playing)}}>{playing?<Pause/>:<Play/>}{playing?'暂停':'播放'}</button>
 <button title="下一条" disabled={at>=last} onClick={()=>jump(at+1)}>▶</button>
 <select aria-label="回放模式" value={relative?'time':'step'} onChange={e=>{play(false);mode(e.target.value==='time')}}><option value="step">逐条播放</option><option value="time">按时间比例</option></select>
 {relative?<select aria-label="整段时长" value={duration} onChange={e=>lengthOf(+e.target.value)}>{[10,30,60,120,300].map(n=><option key={n} value={n}>全程 {n} 秒</option>)}</select>:
 <select aria-label="每条停留" value={speed} onChange={e=>rate(+e.target.value)}>{[250,500,1000,2000,5000,10000].map(n=><option key={n} value={n}>每条 {n/1000} 秒</option>)}</select>}
 <b>{v?v.date+(v.clock?' '+v.clock+' UTC+8':''):'暂无采集记录'}</b>
 <small>{gap(p.visits[at-1],v)}</small><i/>{v&&'本次记录 '+v.ids.length+' / '+(v.planned?.length??points.length)+' 个点位'}</div>
 <Timeline ticks={ticks} relative={relative} project={p} at={at} jump={i=>{play(false);time(i)}} append={record=>{
  const stamp=(x:typeof record)=>x.date+(x.clock||'')
  const visits=[...p.visits,record].sort((a,b)=>stamp(a).localeCompare(stamp(b)))
  update({...p,visits});time(visits.indexOf(record))
 }}/></footer>
 <dialog ref={dialog}><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get('name')).trim();if(!name)return;save([...all,create(name,f.get('type')==='in')]);open(all.length);dialog.current?.close();e.currentTarget.reset()}}>
 <h2>新建项目</h2><input name="name" placeholder="项目名称" required maxLength={50}/><select name="type"><option value="out">室外场区</option><option value="in">室内空间</option></select>
 <button className="active">创建空白项目</button><button type="button" onClick={()=>dialog.current?.close()}>取消</button></form></dialog>
 </>
}
createRoot(document.getElementById('root')!).render(<App/>)
