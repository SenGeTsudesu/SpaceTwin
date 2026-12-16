import {useRef} from 'react'
import type {Project} from './model'
type Visit=Project['visits'][number]
export function gap(a?:Visit,b?:Visit){
 if(!a||!b)return ''
 if(!a.clock||!b.clock)return '间隔未知 · 仅有日期'
 const stamp=(v:Visit)=>Date.parse(v.date+'T'+v.clock+'+08:00')
 let seconds=(stamp(b)-stamp(a))/1000
 const parts:string[]=[]
 for(const [size,label] of [[86400,'天'],[3600,'小时'],[60,'分'],[1,'秒']] as const){
  const n=Math.floor(seconds/size)
  if(n)parts.push(n+label)
  seconds%=size
 }
 return '距上次 '+(parts.join(' ')||'0秒')
}
export function positions(records:Visit[],relative:boolean){
 const stamps=records.map(v=>Date.parse(v.date+'T'+(v.clock||'00:00:00')+'+08:00'))
 const span=stamps[stamps.length-1]-stamps[0]
 return stamps.map((t,i)=>relative&&span>0?(t-stamps[0])/span:i/Math.max(1,stamps.length-1))
}
export function Timeline({project,at,jump,append,ticks,relative}:{ticks:number[],relative:boolean,project:Project,at:number,jump:(n:number)=>void,append:(v:Visit)=>void}){
 const dialog=useRef<HTMLDialogElement>(null)
 const records=project.visits
 const pos=ticks[at]||0
 const sameDay=records.length>1&&records.every(a=>a.date===records[0].date&&a.clock)
 function drag(e:React.PointerEvent<HTMLDivElement>){
  const rect=e.currentTarget.getBoundingClientRect()
  scrub((e.clientX-rect.left)/rect.width)
 }
 function scrub(value:number){
  const nearest=ticks.reduce((best,t,i)=>Math.abs(t-value)<Math.abs(ticks[best]-value)?i:best,0)
  jump(nearest)
 }
 return <>
 <div className="track">
 <button disabled={!project.stations.length} title="先添加采集点" onClick={()=>{
   jump(at)
   const form=dialog.current!.querySelector('form')!
   form.reset()
   form.querySelector('input')!.value=new Date(Date.now()+28800000).toISOString().slice(0,19)
   dialog.current!.showModal()
 }}>＋ 记录采集</button>
 {!!records.length&&<div className="ruler" onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))drag(e)}}>
 <div className="rail" style={{background:'linear-gradient(to right,#47dcc6 '+pos*100+'%,#415668 0)'}}/>
 {records.map((a,i)=>{
  const visible=i===0||i===ticks.length-1||(ticks[i]>.08&&ticks[i]<.92&&i%Math.ceil(records.length/7)===0&&(!relative||ticks[i]-ticks[i-1]>.1))
  return <button key={i} aria-label={a.date.slice(5).replace('-','/')+(a.clock?' '+a.clock:'')} className={'tick'+(at===i?' chosen':'')+(a.model?' linked':'')} style={{left:ticks[i]*100+'%'}} onClick={()=>jump(i)} title={a.date+' '+(a.clock||'时刻未知')+(a.model?' · 已关联高斯模型':'')}>{visible&&<span>{sameDay?a.clock:a.date.slice(5).replace('-','/')}</span>}</button>
 })}
 <input type="range" aria-label="时间游标" min="0" max="100000" value={Math.round(pos*100000)} onChange={e=>scrub(+e.target.value/100000)}/>
 </div>}
 <small>{records.length? (at+1)+' / '+records.length:'无记录'}</small>
 </div>
 {relative&&records.some(v=>!v.clock)&&<small>仅有日期的记录按当天起点排列，原始时间保持未知。</small>}
 <dialog ref={dialog}><form onSubmit={e=>{
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  const [date,t]=String(f.get('when')).split('T')
  const clock=t.length===5?t+':00':t
  const ids=f.getAll('point').map(String)
  if(!ids.length)return alert('请至少选择一个实际采集点')
  append({date,clock,ids,planned:project.stations.map(s=>s.id)})
  dialog.current?.close()
 }}>
 <h2>记录采集</h2>采集时间（北京时间）
 <input type="datetime-local" name="when" required step="1"/>
 本次已采集的点位
 <article>{project.stations.map(s=><label key={s.id}><input type="checkbox" name="point" value={s.id} defaultChecked/>{s.id}</label>)}</article>
 <button className="active">保存记录</button><button type="button" onClick={()=>dialog.current?.close()}>取消</button>
 </form></dialog>
 </>
}
