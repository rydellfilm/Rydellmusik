import {sungNotes} from './sungnotes.js';
self.onmessage=e=>{const {id,x}=e.data;try{self.postMessage({id,r:sungNotes(x,p=>self.postMessage({id,p}))})}catch(er){self.postMessage({id,err:String(er?.message||er)})}};
