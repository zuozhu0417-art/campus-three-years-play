/* Serialize the prologue's read, compare and write across same-origin tabs. */
window.CampusMorningCheckpoint=(()=>{
  const key='campus-opening-morning-v1';
  const campaignKey=window.CampusSave.KEY;
  const conflict={ok:false,reason:'conflict'};
  const unavailable={ok:false,reason:'storage'};
  const ok={ok:true};

  function completedToken(){
    const raw=localStorage.getItem(campaignKey);
    try{
      const record=JSON.parse(raw)?.prologue;
      return record?.completed||record?.discarded?record.token:null;
    }catch{return null;}
  }

  function snapshot(){
    try{return {raw:localStorage.getItem(key),completed:completedToken()};}
    catch{return {unavailable:true};}
  }

  let database;
  function indexedLock(action){
    database??=new Promise((resolve,reject)=>{
      const request=indexedDB.open('campus-checkpoint-lock',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('checkpoint');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error('Checkpoint database blocked'));
    }).catch(error=>{database=null;throw error;});
    return database.then(db=>new Promise(resolve=>{
      const transaction=db.transaction('checkpoint','readwrite');
      let result=unavailable;
      transaction.objectStore('checkpoint').get(key).onsuccess=()=>{result=action();};
      transaction.oncomplete=()=>resolve(result);
      transaction.onabort=()=>resolve(unavailable);
    }));
  }

  async function exclusive(action){
    const run=()=>{try{return action();}catch{return unavailable;}};
    try{
      if(navigator.locks?.request)return await navigator.locks.request(key,run);
      return await indexedLock(run);
    }catch{return unavailable;}
  }

  function open(draft,base){
    let expected=base;
    const run=(action,initial=false)=>exclusive(()=>{
      const current=snapshot();
      if(current.unavailable)return unavailable;
      // A failed initial read cannot authorize an overwrite after storage becomes available.
      if(expected.unavailable){
        if(!initial||current.raw!==null)return conflict;
        expected=current;
      }
      if(current.raw!==expected.raw||current.completed!==expected.completed||current.completed===draft.token)return conflict;
      return action(current);
    });

    function write(next){
      next.revision=(next.revision??0)+1;
      const raw=JSON.stringify(next);
      localStorage.setItem(key,raw);
      expected={...expected,raw};
      return ok;
    }

    return {
      start:next=>run(current=>{
        try{if(JSON.parse(current.raw)?.token===draft.token)return ok;}catch{}
        return write(next);
      },true),
      put:next=>run(()=>write(next)),
      finish:commit=>run(()=>{
        const result=commit();
        if(!result.ok)return result;
        // The campaign's completed token suppresses the draft even if removal fails.
        try{localStorage.removeItem(key);}catch{}
        return ok;
      }),
    };
  }

  function replace(base,commit){
    return exclusive(()=>{
      const current=snapshot();
      if(current.unavailable)return unavailable;
      if(base.unavailable||current.raw!==base.raw||current.completed!==base.completed)return conflict;
      const result=commit();
      if(!result.ok)return result;
      try{localStorage.removeItem(key);}catch{}
      return ok;
    });
  }

  return {key,campaignKey,snapshot,open,replace};
})();
