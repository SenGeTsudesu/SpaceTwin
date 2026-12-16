import {Layers,Route,Images,Map as Plan,Boxes,ChartSpline,FolderKanban,Share2} from 'lucide-react'
import {useEffect,useState} from 'react'
import type {Sheet} from './Geo'
export const groups=['图层','航线','素材','图纸','重建','分析','工程','发布']
const icons=[Layers,Route,Images,Plan,Boxes,ChartSpline,FolderKanban,Share2]
export function Rail({tab,pick}:{tab:number,pick:(n:number)=>void}){
 return <div className="railbar">{groups.map((name,i)=>{
  const Icon=icons[i]
  return <button key={name} className={tab===i?'selected':''} onClick={()=>pick(i)}><Icon/>{name}</button>
 })}</div>
}
export function Theme(){
 const [theme,set]=useState(()=>localStorage.getItem('st.theme')||'night')
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('st.theme',theme)}catch{}},[theme])
 return <select title="界面主题" aria-label="界面主题" value={theme} onChange={e=>set(e.target.value)}><option value="night">深海</option><option value="paper">晴昼</option><option value="ink">石墨</option><option value="forest">松林</option></select>
}
const plans=[
 [],['区域网格与倾斜航线','设备动作与航线版本'],['影像持久化与自动归档','跨期图像配准'],['DWG / DXF 矢量图层','多控制点校正'],
 ['航拍照片集 → 正射影像','全景照片 → 空间重建','视频与全景视频 → 关键帧','多视角影像 → 3DGS 训练','大场景分块与 LOD','本机与远程计算队列'],
 ['双期卷帘与同步对比','变化检测与热力图','覆盖率与影像质量','延时摄影与视频导出'],
 ['施工工序与进度流水图','方阵、楼层与房间','设备台账与巡检记录','日报与工程统计'],
 ['局域网只读展示','离线成果包','云端分享与权限']
]
export function Roadmap({tab}:{tab:number}){
 return <><h3>规划中</h3>{plans[tab].map(name=><p className="planned" key={name}>{name}</p>)}</>
}
export function Drawing({sheet,apply}:{sheet?:Sheet,apply:(s?:Sheet)=>void}){
 return <>
 <p>导入北向平面图，填写 WGS84 图框边界。</p>
 <form className="bounds" onSubmit={e=>{
  e.preventDefault()
  const f=new FormData(e.currentTarget),file=f.get('image') as File
  const [w,s,east,n]=['西','南','东','北'].map(k=>Number(f.get(k)))
  if(!(w<east&&s<n&&w>=-180&&east<=180&&s>=-85&&n<=85))return alert('请检查边界顺序与经纬度范围')
  apply({url:URL.createObjectURL(file),corners:[[w,n],[east,n],[east,s],[w,s]],opacity:.65})
 }}>
 <input type="file" required name="image" accept="image/png,image/jpeg,image/webp"/>
 {['西','南','东','北'].map(k=><label key={k}>{k}<input type="number" step="any" name={k} required/></label>)}
 <button className="active">叠加图纸</button></form>
 {sheet&&<><label>透明度<input type="range" value={Math.round(100-sheet.opacity*100)} onChange={e=>apply({...sheet,opacity:1-Number(e.target.value)/100})}/></label><button onClick={()=>apply()}>移除图纸</button></>}
 </>
}
