import React,{useState,useRef,useEffect} from 'react';
import {chapterGuides,chapterHints} from './voiceCommands.js';
import {createCommandGate,pickVoice,sortVoices,isIndianEnglish,spokenResponse} from './voicePolicy.js';

export function useVoiceAction(register,name,handler){
 const latest=useRef(handler);latest.current=handler;
 useEffect(()=>register?.(name,(arg)=>latest.current(arg)),[register,name]);
}
function MicIcon(){return <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2.5" width="6" height="13" rx="3"/><path d="M5.5 11v1.5a6.5 6.5 0 0 0 13 0V11M12 19v3M8.5 22h7"/></svg>}
const greeting='Happy birthday, Dharani! Just say start to begin your special surprise.';
const IDLE=180000;
export default function VoiceControl({ready,active,onCommand,onEnabled,onAudioConsent,stopRef,muted}){
 const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
 const supported=Boolean(Recognizer),canSpeak=Boolean(window.speechSynthesis&&window.SpeechSynthesisUtterance);
 const [invite,Invite]=useState(true),[waiting,Waiting]=useState(false),[open,Open]=useState(false),[enabled,Enabled]=useState(false),[status,Status]=useState(''),[heard,Heard]=useState(''),[response,Response]=useState(''),[toast,Toast]=useState(''),[listening,Listening]=useState(false),[speaking,Speaking]=useState(false),[voices,Voices]=useState([]),[voiceURI,VoiceURI]=useState('');
 const introDialog=useRef(null);
 const runtime=useRef({enabled:false,recognition:null,gate:null,retry:0,idle:0,speechTimer:0,toastTimer:0,intro:false,generation:0,speechId:0,speaking:false,failures:0,voiceURI:''});
 const latest=useRef({active,onCommand,onEnabled,onAudioConsent,muted});latest.current={active,onCommand,onEnabled,onAudioConsent,muted};
 const r=runtime.current;
 useEffect(()=>{const d=introDialog.current;if(!d)return;if(ready&&invite&&!d.open)d.showModal();else if((!ready||!invite)&&d.open)d.close()},[ready,invite]);
 useEffect(()=>{
  if(!canSpeak)return;
  const update=()=>Voices(sortVoices(window.speechSynthesis.getVoices()));
  update();window.speechSynthesis.addEventListener?.('voiceschanged',update);
  return()=>window.speechSynthesis.removeEventListener?.('voiceschanged',update);
 },[canSpeak]);
 function closeInvitation(){Invite(false);Waiting(false)}
 function showToast(message){Toast(message);clearTimeout(r.toastTimer);r.toastTimer=setTimeout(()=>Toast(''),3500)}
 function detachRecognition(){
  const rec=r.recognition;r.recognition=null;r.gate?.reset();r.gate=null;
  try{rec?.abort()}catch{};Listening(false)
 }
 function clearNarration(){
  r.speechId++;clearTimeout(r.speechTimer);
  if(r.speaking)window.speechSynthesis?.cancel();
  r.speaking=false;Speaking(false)
 }
 function stop(message='Voice is off. All manual controls still work.'){
  r.enabled=false;r.generation++;r.intro=false;clearTimeout(r.retry);clearTimeout(r.idle);clearTimeout(r.toastTimer);Toast('');Heard('');Response('');Waiting(false);
  detachRecognition();clearNarration();
  Enabled(false);Status(message);latest.current.onEnabled?.(false);
 }
 stopRef.current=stop;
 function resetIdle(){clearTimeout(r.idle);r.idle=setTimeout(()=>{stop('Voice paused after 3 minutes of inactivity.');Open(true)},IDLE)}
 function schedule(delay=45){clearTimeout(r.retry);if(r.enabled)r.retry=setTimeout(startRecognition,delay)}
 function speak(message,preview=false){
  if(!r.enabled&&!preview)return;
  if(!canSpeak||latest.current.muted||!message){if(r.enabled&&!r.recognition)schedule();return}
  clearTimeout(r.retry);detachRecognition();clearNarration();
  const generation=r.generation,speechId=++r.speechId;
  r.speaking=true;Speaking(true);
  const u=new SpeechSynthesisUtterance(message);u.lang='en-IN';u.rate=.97;u.pitch=1.13;u.volume=.98;
  const voice=pickVoice(window.speechSynthesis.getVoices(),r.voiceURI);
  if(voice){u.voice=voice;u.lang=voice.lang}
  let settled=false;
  const finish=()=>{if(settled||generation!==r.generation||speechId!==r.speechId)return;settled=true;clearTimeout(r.speechTimer);r.speaking=false;Speaking(false);if(r.enabled)schedule()};
  u.onend=finish;u.onerror=finish;
  r.speechTimer=setTimeout(()=>{if(speechId!==r.speechId||generation!==r.generation)return;window.speechSynthesis.cancel();finish()},Math.max(4200,message.length*100+1500));
  try{window.speechSynthesis.speak(u)}catch{finish()}
 }
 function interrupt(){
  if(!r.speaking)return;clearNarration();if(r.enabled){resetIdle();Status('Ready to listen…');schedule(15)}
 }
 function granted(){
  Enabled(true);Waiting(false);latest.current.onEnabled?.(true);closeInvitation();Open(false);resetIdle();
  const msg=latest.current.active===0?greeting:chapterGuides[latest.current.active];
  Status('Voice is ready.');showToast(latest.current.active===0?'Happy birthday, Dharani! Say “Start”.':'Try “'+chapterHints[latest.current.active]+'”.');speak(msg);
 }
 function startRecognition(){
  if(!r.enabled||r.recognition||r.speaking)return;
  if(document.hidden){stop('Voice paused because the page is hidden.');return}
  let rec;
  try{rec=new Recognizer()}catch{stop('Voice recognition is unavailable in this browser.');Open(true);return}
  r.recognition=rec;rec.lang='en-IN';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;
  let restartDelay=45,startedAt=performance.now();
  const gate=createCommandGate({execute:(phrase,cmd)=>{
   if(r.recognition!==rec||!r.enabled||r.speaking)return;
   Heard(phrase);r.failures=0;resetIdle();
   if(cmd?.type==='stop'){stop();return}
   if(!cmd){Status('Listening… try a short command.');return}
   let answer,spoken;
   if(cmd.type==='help'){Open(true);answer={message:'Try the command for this chapter or say next chapter.'};spoken=chapterGuides[latest.current.active]}
   else{try{answer=latest.current.onCommand(cmd);spoken=spokenResponse(cmd,answer,chapterGuides[latest.current.active])}catch{answer={message:'That action could not be completed. Try again.'}}}
   const message=answer?.message||'Done.';
   Response(message);showToast(message);Status('Listening…');
   // Keep the same mic session for repeated photo, zoom, scratch and balloon
   // commands. Only the short chapter narration temporarily pauses capture.
   if(spoken&&!latest.current.muted)speak(spoken);
  }});
  r.gate=gate;
  rec.onstart=()=>{
   if(r.recognition!==rec)return;
   startedAt=performance.now();Listening(true);Status('Listening… say a command.');
   if(r.intro){r.intro=false;granted()}
  };
  rec.onresult=e=>{
   if(r.recognition!==rec||!r.enabled||r.speaking)return;
   for(let i=e.resultIndex;i<e.results.length;i++){
    if(r.recognition!==rec)break;
    const result=e.results[i],phrase=result?.[0]?.transcript?.trim()||'';
    if(phrase)gate.update(i,phrase,result.isFinal);
   }
  };
  rec.onerror=e=>{
   if(r.recognition!==rec)return;
   if(e.error==='aborted')return;
   if(e.error==='no-speech'){Status('Listening again…');return}
   if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error)){stop('Microphone access is unavailable. Check browser permissions, or continue manually.');Open(true);return}
   if(++r.failures>=3){stop('Voice recognition could not connect. Try again in Chrome or Edge, or use manual controls.');Open(true)}
   else{restartDelay=150*r.failures;Status('Reconnecting microphone…')}
  };
  rec.onend=()=>{
   if(r.recognition!==rec)return;gate.reset();r.gate=null;r.recognition=null;Listening(false);
   if(r.enabled&&!r.speaking)schedule(performance.now()-startedAt<300?Math.max(150,restartDelay):restartDelay);
  };
  try{rec.start()}catch{gate.reset();r.gate=null;r.recognition=null;if(++r.failures>=3){stop('Unable to start the microphone. Try a supported browser.');Open(true)}else schedule(180)}
 }
 async function start(){
  if(!supported){Status('Voice recognition is unavailable in this browser. Continue without voice.');return}
  if(r.enabled||waiting)return;
  r.enabled=true;r.intro=false;r.generation++;r.failures=0;const generation=r.generation;
  Response('');Heard('');Waiting(true);Status('Waiting for your browser’s microphone permission…');latest.current.onAudioConsent?.(true);
  if(!navigator.mediaDevices?.getUserMedia){r.intro=true;startRecognition();return}
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
   stream.getTracks().forEach(track=>track.stop());
   if(generation!==r.generation||!r.enabled)return;
   granted();
  }catch(error){if(generation!==r.generation)return;stop(error?.name==='NotAllowedError'?'Microphone permission was not granted. You can try again or continue without voice.':'The microphone is unavailable. Check your device or continue without voice.');}
 }
 function manual(){if(r.enabled)stop();closeInvitation();Open(false);latest.current.onAudioConsent?.(false)}
 useEffect(()=>{if(muted&&r.speaking){clearNarration();schedule(15)}},[muted]);
 useEffect(()=>{
  const visibility=()=>{if(document.hidden&&(r.enabled||r.speaking))stop('Voice paused because you left this page.')};
  const pagehide=()=>stop();
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pagehide',pagehide);
  return()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',pagehide);r.enabled=false;r.generation++;r.speechId++;clearTimeout(r.retry);clearTimeout(r.idle);clearTimeout(r.speechTimer);clearTimeout(r.toastTimer);r.gate?.reset();try{r.recognition?.abort()}catch{};if(r.speaking)window.speechSynthesis?.cancel()};
 },[]);
 const selected=pickVoice(voices,voiceURI);
 return <>
  <dialog ref={introDialog} className="voice-invitation" aria-labelledby="voice-invite-title" onCancel={e=>{e.preventDefault();manual()}}>
   <div className="voice-invite-content">
    <div className="voice-invite-icon"><MicIcon/></div>
    <div className="voice-invite-copy"><h2 id="voice-invite-title">A little surprise, just for you.</h2><p>{supported?'Allow your microphone and let the birthday experience guide you with your voice.':'This browser does not support voice recognition. You can still enjoy the entire surprise.'}</p>
    {status&&invite&&<p className="voice-invite-status" role="status">{status}</p>}</div>
    <div className="voice-invite-actions"><button className="voice-start" onClick={start} disabled={!supported||waiting}>{waiting?'Waiting for permission…':'Allow microphone'}</button><button className="voice-skip" onClick={manual}>Continue without voice</button></div>
    <p className="voice-privacy">Your browser may process speech online. This site does not save recordings or transcripts.</p>
   </div>
  </dialog>
  <aside className="voice-widget" aria-label="Voice controls">
   {open&&<div className="voice-panel">
    <div className="voice-panel-head"><div><h3>Voice companion</h3></div><button className="voice-close" aria-label="Close voice help" onClick={()=>Open(false)}>×</button></div>
    <p className="voice-status" role="status">{speaking?'Speaking… tap the microphone to interrupt.':status||'Use your voice to explore the surprise.'}</p>
    {heard&&<p className="voice-heard">Heard: “{heard}”</p>}{response&&<p className="voice-response">{response}</p>}
    <div className="voice-command"><span>Try in this chapter</span><strong>“{chapterHints[active]}”</strong></div>
    <p className="voice-common">Anywhere: “Next chapter”, “Go back”, “Mute”, “Stop listening”, “Start again”.</p>
    {canSpeak&&<div className="voice-choice"><label htmlFor="narrator-voice">Narrator voice</label><select id="narrator-voice" value={voiceURI} onChange={e=>{r.voiceURI=e.target.value;VoiceURI(e.target.value)}}><option value="">Auto · Indian-English preferred</option>{voices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>)}</select><div className="voice-choice-meta"><span>{selected?(isIndianEnglish(selected)?'Indian English':'English fallback'): 'Device default voice'}</span><button disabled={muted||speaking} onClick={()=>speak('Happy birthday, Dharani. This little surprise is just for you.',true)}>Preview voice</button></div></div>}
    <button className="voice-start" disabled={!supported||waiting} onClick={enabled?()=>stop():start}>{enabled?'Stop listening':waiting?'Waiting for permission…':supported?'Enable microphone':'Voice unavailable'}</button>
    <p className="voice-privacy">Voice pauses after three minutes of inactivity or when you leave the page. Narrator voices depend on your browser.</p>
   </div>}
   {enabled&&!open&&toast&&<div className="voice-toast" role="status">{toast}</div>}
   <div className="voice-pill-row">{enabled&&<span className="voice-indicator" aria-live="polite">{speaking?'Speaking':listening?'Listening':'Connecting'}</span>}
    <button className={'voice-mic '+(enabled?'voice-enabled ':'')+(listening?'voice-listening':'')} aria-label={speaking?'Interrupt narration and listen':enabled?'Voice controls, microphone enabled':'Open voice controls'} aria-expanded={open} onClick={()=>r.speaking?interrupt():Open(x=>!x)}><MicIcon/>{enabled&&<i/>}</button>
    {enabled&&!open&&<button className="voice-stop-mini" onClick={()=>stop()} aria-label="Stop listening">■</button>}
   </div>
  </aside>
 </>
}
