export type XY=[number,number]
type Station={id:string,xy:XY}
export type Project={geo?:{coords:[number,number,number?][],distance:number,scale:number},name:string, indoor:boolean,demo:boolean,stations:Station[],routes:{version:number,ids:string[]}[],visits:{date:string,model?:string,clock?:string,planned?:string[],ids:string[]}[]}
export const key='spacetwin.projects.v2'
export function create(name:string,indoor:boolean,locations:XY[]=[]):Project{
 const stations=locations.map((xy,i)=>({id:'P'+String(i+1).padStart(2,'0'),xy}))
 const ids=stations.map(p=>p.id)
 return {name,indoor,demo:!!ids.length,stations,routes:[{version:1,ids}],
 visits:ids.length?Array.from({length:14},(_,i)=>({date:'2026-12-'+String(i+1).padStart(2,'0'),ids:ids.filter((_,j)=>(i+j)%7!==2)})):[]}
}
export function restore():Project[]{
 try{const data=localStorage.getItem(key);if(data)return JSON.parse(data)}catch{}
 return [create('178 MW 光伏电站',false,[[213,166],[500,166],[787,166],[787,414],[500,414],[213,414]]),
 create('住宅装修 · 样板间',true,[[210,160],[505,264],[775,170],[775,416],[226,416]])]
}
