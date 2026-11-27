/* Presentation-only feedback. Saved values are always committed by the game first. */
window.CampusUI=(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const numbers=new WeakMap();
  const enabled=()=>!reduced.matches&&window.CampusExperience.motionEnabled;
  function number(element,value,suffix=''){
    const previous=Number(element.dataset.value);
    element.textContent=value+suffix;
    element.dataset.value=value;
    if(!Number.isFinite(previous)||previous===value||!enabled())return;
    numbers.get(element)?.cancel();
    element.dataset.unit=suffix;
    element.classList.add('ui-counting');
    const motion=element.animate({'--campus-count':[String(Math.round(previous)),String(Math.round(value))]},{
      duration:360,easing:'cubic-bezier(.2,.65,.3,1)'
    });
    numbers.set(element,motion);
    const reset=()=>{
      if(numbers.get(element)!==motion)return;
      element.classList.remove('ui-counting');
      numbers.delete(element);
    };
    motion.onfinish=reset;
    motion.oncancel=reset;
  }
  function complete(row){
    if(!row||!enabled())return;
    row.animate([{backgroundColor:'#b77a5534'},{backgroundColor:'transparent'}],{
      duration:700,easing:'ease-out'
    });
  }
  function sceneTransition(world){
    if(!enabled())return null;
    const previous=getComputedStyle(world);
    const {backgroundImage,backgroundSize,backgroundPosition}=previous;
    if(backgroundImage==='none')return null;
    return ()=>{
      world.querySelector('.scene-fade')?.remove();
      const fade=document.createElement('div');
      fade.className='scene-fade';
      fade.setAttribute('aria-hidden','true');
      Object.assign(fade.style,{backgroundImage,backgroundSize,backgroundPosition});
      world.append(fade);
      const motion=fade.animate([{opacity:.85},{opacity:0}],{duration:410,easing:'ease-out'});
      motion.onfinish=()=>fade.remove();
    };
  }
  return {number,complete,sceneTransition};
})();
