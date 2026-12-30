import {valid} from './game.js?v=060'
const key='scrap-cats.factory.v1'
export let writable=true
export function save(data){
  try {localStorage.setItem(key,JSON.stringify(data))}
  catch {writable=false}
}

// Godot 4 web exports store user:// in Emscripten IDBFS. Leave it untouched.
function legacy(){
  return new Promise(resolve=>{
    const open=indexedDB.open('/userfs')
    open.onupgradeneeded=()=>open.transaction.abort()
    open.onerror=open.onblocked=()=>resolve(null)
    open.onsuccess=()=>{
      const db=open.result
      if(!db.objectStoreNames.contains('FILE_DATA')){db.close();resolve(null);return}
      const read=db.transaction('FILE_DATA').objectStore('FILE_DATA')
        .get('/userfs/godot/app_userdata/Scrap Cats/factory.json')
      read.onsuccess=()=>resolve(read.result?.contents)
      read.onerror=()=>resolve(null)
      db.close()
    }
  })
}
export async function load(){
  try {
    const current=JSON.parse(localStorage.getItem(key))
    if(valid(current)) return current
  } catch {writable=false}
  try {
    const bytes=await legacy()
    if(bytes){
      const data=JSON.parse(new TextDecoder().decode(bytes))
      if(valid(data)){save(data);return data}
    }
  } catch { /* Browser storage may be disabled. */ }
}
