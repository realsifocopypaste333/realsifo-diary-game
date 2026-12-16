(() => {
  'use strict';
  const data = window.ZERO_TRACE_SCENE;
  const $ = (id) => document.getElementById(id);
  if (!data || !Array.isArray(data.lines) || data.lines.length !== 9) {
    console.error('The embedded Chapter 01 opening scene is missing or incomplete.');
    return;
  }
  const state = {index:0,inspected:false,ended:false};
  const evidence = $('scene-evidence'), inspect = $('scene-inspect'), next = $('scene-next'), back = $('scene-back');
  function render() {
    const line = data.lines[state.index];
    $('scene-speaker').textContent = line.speaker === 'narrator' ? 'NARRATION' : line.speaker.toUpperCase();
    $('scene-emotion').textContent = line.emotion.toUpperCase();
    $('scene-line').textContent = line.text;
    $('scene-line-id').textContent = line.line_id;
    $('scene-line-number').textContent = 'LINE ' + String(state.index+1).padStart(2,'0') + ' / ' + String(data.lines.length).padStart(2,'0');
    $('scene-progress').textContent = state.ended ? 'SCENE 01 COMPLETE' : 'SCENE 01 · HOME STUDIO';
    back.disabled = state.index === 0;
    evidence.hidden = state.index !== 5 || state.ended;
    inspect.disabled = state.inspected;
    inspect.textContent = state.inspected ? 'TIMES RECORDED' : 'COMPARE THE TIMES';
    $('scene-evidence-result').textContent = state.inspected
      ? 'Recorded: the service display is seven minutes ahead of the device clock. This does not establish when the clip was created.'
      : 'Record the difference without opening or forwarding the clip.';
    next.disabled = state.index === 5 && !state.inspected;
    next.textContent = state.ended ? 'REPLAY SCENE' : state.index === data.lines.length-1 ? 'FINISH SCENE' : 'NEXT LINE';
    $('scene-endcard').hidden = !state.ended;
    window.ZERO_TRACE_SCENE_DEBUG = {ready:true,sceneId:data.scene_id,index:state.index,lineId:line.line_id,lineCount:data.lines.length,timestampInspected:state.inspected,ended:state.ended};
  }
  function advance() {
    if (state.ended) {state.index=0;state.inspected=false;state.ended=false;render();return;}
    if (state.index===5 && !state.inspected) return;
    if (state.index<data.lines.length-1) state.index+=1; else state.ended=true;
    render();
  }
  function previous() {if(state.index>0&&!state.ended){state.index-=1;render();}}
  next.addEventListener('click',advance);
  back.addEventListener('click',previous);
  inspect.addEventListener('click',()=>{state.inspected=true;render();});
  document.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight'||event.key==='Enter'){
      if(event.target.matches('button,input,textarea,select')) return;
      event.preventDefault();advance();
    } else if(event.key==='ArrowLeft'&&!event.target.matches('input,textarea')) previous();
  });
  render();
})();