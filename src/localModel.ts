export function localModel(id:string,write?:File|null):Promise<File|undefined>{
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('SpaceTwinModels',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('models')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result
   const tx=db.transaction('models',write===undefined?'readonly':'readwrite')
   const store=tx.objectStore('models')
   const read=write===undefined?store.get(id):undefined
   if(write===null)store.delete(id)
   else if(write)store.put(write,id)
   tx.oncomplete=()=>{db.close();resolve(read?.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
