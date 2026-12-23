import assert from 'node:assert/strict';
import {parseVoice, chapterHints, chapterGuides} from '../src/voiceCommands.js';
const cases=[
 ['Start my surprise','start'],['Next','next'],['Go back','back'],['Cut the cake','cake'],
 ['Show my bouquet','go',2],['Show next photo','photo'],['Reveal card one','scratch',0],['Reveal card two','scratch',1],['Reveal card 3','scratch',2],['Reveal memories','scratchAll'],
 ['Rotate left','gallery','left'],['Rotate right','gallery','right'],['Zoom in','gallery','in'],['Zoom out','gallery','out'],['Reset view','gallery','reset'],
 ['Open photo seven','openPhoto',6],['Close photo','closePhoto'],['Open my letter','letter'],['Open my gift','gift'],
 ['Pop the balloon','balloon'],['Pop balloon two','balloon',1],['Pop balloon four','balloon',3],['Start fireworks','fireworks'],
 ['Play music','music',true],['Pause music','music',false],['Mute','mute',true],['Unmute','mute',false],['Start again','replay'],
 ['Stop listening','stop'],['Help','help'],['go to chapter ten','go',9],['Please cut the cake!','cake'],
];
for(const [phrase,type,arg] of cases)assert.deepEqual(parseVoice(phrase),{type,arg},phrase);
for(const phrase of ['random conversation','pop balloon five','reveal card 4','do not cut the cake'])assert.equal(parseVoice(phrase),null,phrase);
assert.equal(chapterHints.length,10);assert.equal(chapterGuides.length,10);
console.log(cases.length+' voice command cases and 4 invalid inputs passed.');
