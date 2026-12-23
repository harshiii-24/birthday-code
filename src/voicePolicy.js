import {parseVoice} from './voiceCommands.js';

// Prefer named female Indian English voices over any generic/default voice.
// SpeechSynthesis does not expose gender metadata, so known names are ranked
// and the visitor may select any available English voice from the companion.
const female=/neerja|ananya|aarti|aditi|kavya|shruti|priya|shalini|swara|isha|raveena|heera|sangeeta|aria|jenny|samantha|zira|female|serena|karen|sonia|natasha|ava|moira|libby|emma|woman|susan|veena/i;
const male=/\bmale\b|prabhat|ravi|david|daniel|george|mark|guy|ryan|arjun|madhur|rishi|ajay|amit/i;
export const isIndianEnglish=voice=>/^en[-_]in$/i.test(voice?.lang||'') || /english.{0,5}\(?india\)?|indian english/i.test(voice?.name||'');
export function sortVoices(voices){
 const score=v=>{
  const isFemale=female.test(v.name),isMale=!isFemale&&male.test(v.name),indian=isIndianEnglish(v);
  let n=indian?(isFemale?150:isMale?20:100):isFemale?75:isMale?-30:0;
  if(/natural|neural|enhanced|premium/i.test(v.name))n+=18;
  if(/google|online/i.test(v.name))n+=5;
  if(v.localService)n+=2;
  if(v.default)n+=1;
  return n;
 };
 return [...voices].filter(v=>/^en(?:[-_]|$)/i.test(v.lang||'')).sort((a,b)=>score(b)-score(a));
}
export function pickVoice(voices,selected=''){
 const available=sortVoices(voices);
 return available.find(v=>v.voiceURI===selected)||available[0];
}

// Early execution is only for complete, unambiguous commands. In particular,
// "next", "stop", "pop balloon" and "reveal card" can be prefixes of longer
// commands, so those wait for the final transcript instead.
export function interimCommand(phrase){
 const cmd=parseVoice(phrase);
 if(!cmd)return null;
 const words=phrase.trim().toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
 if(words.split(' ').length<2)return null;
 if((cmd.type==='balloon'&&cmd.arg===undefined)||/^(?:please )?(?:stop|start|next|back|open photo|reveal card|show chapter)$/.test(words))return null;
 if(['next','back','start','replay','cake','photo','scratch','scratchAll','gallery','letter','gift','balloon','fireworks','go','openPhoto','closePhoto','mute','music','stop'].includes(cmd.type))return cmd;
 return null;
}

// Continuous result indices identify utterances. Once a stable interim command
// executes, its later final result is ignored. Repeated words in NEW slots
// remain valid (e.g. "next photo", "next photo").
export function createCommandGate({execute,setTimer=setTimeout,clearTimer=clearTimeout,delay=180}){
 const seen=new Set(), pending=new Map();
 function cancel(i){const entry=pending.get(i);if(entry){clearTimer(entry.timer);pending.delete(i)}}
 function finish(i,phrase,cmd){if(seen.has(i))return;seen.add(i);cancel(i);execute(phrase,cmd)}
 return {
  update(i,phrase,isFinal){
   if(seen.has(i))return;
   if(isFinal){cancel(i);finish(i,phrase,parseVoice(phrase));return}
   const cmd=interimCommand(phrase);
   if(!cmd){cancel(i);return}
   const existing=pending.get(i);
   if(existing?.phrase===phrase)return;
   cancel(i);
   const timer=setTimer(()=>finish(i,phrase,cmd),delay);
   pending.set(i,{phrase,timer});
  },
  reset(){for(const i of pending.keys())cancel(i);seen.clear()}
 };
}
export function spokenResponse(cmd,answer,chapterHint){
 if(cmd.type==='help')return chapterHint;
 if(['next','back','start','replay','go'].includes(cmd.type))return answer?.spoken||'';
 // Repetitive and manipulation commands get immediate visual feedback, never
 // a spoken confirmation that blocks the microphone.
 switch(cmd.type){
  case 'cake':return 'Make a beautiful wish.';
  case 'letter':return 'A little letter, with all my love.';
  case 'gift':return 'A special gift, just for you.';
  case 'fireworks':return 'Happy birthday, Dharani!';
  default:return '';
 }
}
