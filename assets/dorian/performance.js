/* NOK 2027 — adaptive mobile playback. No third-party dependencies. */
export const QUALITY_PRESETS=[
  {scale:1,overlayDpr:2,particles:1},
  {scale:.83,overlayDpr:1.5,particles:.78},
  {scale:.67,overlayDpr:1.15,particles:.55},
  {scale:.50,overlayDpr:.8,particles:.38}
];

/** The clock advances at the authored speed on smooth devices; a stalled frame
 * never jumps across an entire movement. A slow device plays a longer sequence
 * rather than missing the hat-tip, run, page sweep, or end reveal. */
export function createAnimationClock(duration,maxStep=100){
  let last=null,elapsed=0;
  return (now,hidden=false)=>{
    if(last===null){last=now;return 0}
    const dt=Math.max(0,now-last);last=now;
    if(!hidden)elapsed=Math.min(duration,elapsed+Math.min(dt,maxStep));
    return elapsed;
  };
}

/** Adapt to actual frame delivery, not a phone brand or user-agent. Keep geometry,
 * materials, video and tracking resolution intact; only scale drawing buffers
 * and decorative particle counts. Quality recovers slowly when idle. */
export class AdaptiveQuality {
  constructor(renderer,dpr=1){
    this.renderer=renderer;this.baseDpr=Math.min(1.5,Math.max(1,dpr||1));
    this.level=0;this.last=null;this.elapsed=0;this.frames=0;this.fps=0;this.goodWindows=0;
    this.apply();
  }
  apply(){this.renderer.setPixelRatio(this.baseDpr*QUALITY_PRESETS[this.level].scale)}
  get settings(){return QUALITY_PRESETS[this.level]}
  observe(now,busy=false,hidden=false){
    if(hidden){this.last=null;this.elapsed=this.frames=this.goodWindows=0;return}
    if(this.last===null){this.last=now;return}
    const dt=Math.max(0,now-this.last);this.last=now;
    // Do not downgrade due to tab restoration or device sleep.
    if(dt>2000){this.elapsed=this.frames=this.goodWindows=0;return}
    this.elapsed+=dt;this.frames++;
    if(this.elapsed<650||this.frames<4)return;
    const mean=this.elapsed/this.frames;this.fps=1000/mean;
    let level=this.level;
    if(mean>75)level=Math.min(3,level+2);
    else if(mean>38)level=Math.min(3,level+1);
    if(mean>38)this.goodWindows=0;
    else if(mean<25&&!busy){this.goodWindows++;if(this.goodWindows>=5){level=Math.max(0,level-1);this.goodWindows=0}}
    else this.goodWindows=0;
    if(level!==this.level){this.level=level;this.apply()}
    this.elapsed=0;this.frames=0;
  }
}

const twoFrames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));

/** MindAR 1.2.5 emits processDone AFTER disposing the current input tensor and
 * BEFORE awaiting its next frame. Stop only at that boundary, never while a
 * worker match/track request is in flight. Its camera video remains playing.
 * Block anchor updates immediately; hold the last valid pose while animating.
 * Resume only after the old loop has exited so a second loop cannot race it. */
export class TrackingGate {
  constructor(controller,video,nextBoundary=twoFrames){
    this.controller=controller;this.video=video;this.nextBoundary=nextBoundary;
    this.phase='running';this.frozen=false;this.drained=null;this.disposed=false;
    this.original=controller.onUpdate;
    this.wrapper=event=>{
      if(this.disposed)return;
      if(this.frozen){
        if(event.type==='processDone'&&this.phase==='pausing'){
          this.controller.stopProcessVideo();
          this.phase='paused';
          this.drained=this.nextBoundary();
        }
        // Never allow an in-flight result to change the frozen pose.
        return;
      }
      this.original?.call(this.controller,event);
    };
    controller.onUpdate=this.wrapper;
  }
  pause(){
    if(this.disposed||this.frozen)return;
    this.frozen=true;
    if(this.controller.processingVideo)this.phase='pausing';
    else {this.phase='paused';this.drained=this.nextBoundary()}
  }
  async resume(resetAnchors){
    if(this.disposed||!this.frozen)return;
    // If the current processing iteration has not finished, cancel the pending
    // pause instead of starting another loop. It can safely continue.
    if(this.phase==='pausing'){
      resetAnchors?.();this.frozen=false;this.phase='running';return;
    }
    await this.drained;
    if(this.disposed)return;
    resetAnchors?.();this.frozen=false;this.phase='running';this.drained=null;
    if(!this.controller.processingVideo)this.controller.processVideo(this.video);
  }
  dispose(){
    this.disposed=true;
    if(this.controller.onUpdate===this.wrapper)this.controller.onUpdate=this.original;
  }
}
