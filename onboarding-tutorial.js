// The tutorial uses original fictional artwork, never a recognition target,
// actual quest model, book cover, or full animation from the game.
const LABELS=['Namiřte telefon na místo','Chyťte postavu','Najděte správnou knihu','Namiřte na obálku knihy','Vraťte postavu do knihy'];
const TIMELINE=[
 {start:0,frame:'marker',step:0,scan:true},
 {start:2000,frame:'dragon',step:1,button:'Chytit',tap:true},
 {start:3450,frame:'dragon',step:1,magic:true},
 {start:4150,frame:'book',step:2,button:'Chyceno!',success:true},
 {start:6250,frame:'book',step:3,scan:true},
 {start:8200,frame:'book',step:4,button:'Vrátit',tap:true},
 {start:9500,frame:'open',step:4,magic:true},
 {start:10700,frame:'book',step:4,button:'Vráceno!',success:true}
];
const DURATION=12700;
let timer=null;
export const tutorialRunning=()=>timer!==null;
export function stopTutorial(){if(timer!==null){clearInterval(timer);timer=null}}
export function startTutorial(root){
 stopTutorial();
 const display=root.querySelector('.tutorial-visual'),frames=[...root.querySelectorAll('.tutorial-frame')],label=root.querySelector('.step-label'),action=root.querySelector('.sample-action'),progress=[...root.querySelectorAll('.step-progress span')];
 const epoch=performance.now();let current=-1;
 function paint(){
  if(document.hidden)return;
  const t=(performance.now()-epoch)%DURATION;let idx=0;
  for(let i=1;i<TIMELINE.length;i++){if(t>=TIMELINE[i].start)idx=i;else break}
  if(idx===current)return;current=idx;const s=TIMELINE[idx];root.dataset.step=String(s.step);
  frames.forEach(el=>el.classList.toggle('active',el.dataset.frame===s.frame));
  display.classList.toggle('scanning',Boolean(s.scan));display.classList.toggle('magical',Boolean(s.magic));
  action.hidden=!s.button;action.textContent=s.button||'';action.classList.toggle('tap',Boolean(s.tap));
  label.textContent=LABELS[s.step];progress.forEach((el,i)=>el.classList.toggle('active',i<=s.step));
 }
 paint();timer=setInterval(paint,100);
}
