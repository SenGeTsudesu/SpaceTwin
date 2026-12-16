import {useRef,useEffect} from 'react'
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
export function Timeline({project,at,jump,append}:{project:Project,at:number,jump:(n:number)=>void,append:(v:Visit)=>void}){
 const dialog=useRef<HTMLDialogElement>(null),nav=useRef<HTMLElement>(null)
 const records=project.visits
 useEffect(()=>void nav.current?.querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'}),[at,project])
 return <>
 <div className="track">
 <button disabled={!project.stations.length} title="先添加采集点" onClick={()=>{
   jump(at)
   const form=dialog.current!.querySelector('form')!
   form.reset()
   form.querySelector('input')!.value=new Date(Date.now()+28800000).toISOString().slice(0,19)
   dialog.current!.showModal()
 }}>＋ 记录采集</button>
 <nav ref={nav}>{records.map((a,i)=><button key={i} className={at===i?'active':''} onClick={()=>jump(i)} title={a.date+' '+(a.clock||'时刻未知')}>{a.date.slice(5).replace('-','/')}{a.clock&&<span>{a.clock}</span>}</button>)}</nav>
 </div>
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
