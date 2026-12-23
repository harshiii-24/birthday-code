// Local phrase matching. No account, transcript storage, or external app endpoint.
export const chapterGuides=[
 'Happy birthday, Dharani. Say start.',
 'Make a wish. Say cut the cake.',
 'These flowers are just for you.',
 'Say next photo.',
 'Say reveal card one, two, or three.',
 'Say rotate left, or zoom in.',
 'Say open my letter.',
 'Say open my gift.',
 'Say pop the balloon.',
 'Say start fireworks, or start again.'
];
export const chapterHints=[
 'Start my surprise','Cut the cake','Next','Next photo','Reveal card one · Reveal card two · Reveal card three',
 'Rotate left · Zoom in · Reset view','Open my letter','Open my gift','Pop the balloon · Pop balloon two','Start fireworks · Start again'
];
const number=s=>({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10}[s]??Number(s));
export function parseVoice(input){
 const t=input.toLowerCase().replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim().replace(/^(hey (?:dharani|rose)|please)\s+/,'').replace(/\s+please$/,'');
 const a=(type,arg)=>({type,arg});
 if(/^(stop listening|turn off voice|disable voice|voice off|stop voice|stop)$/.test(t))return a('stop');
 if(/^(help|commands|what can i say|show commands)$/.test(t))return a('help');
 if(/^(start my surprise|start the surprise|start surprise|start|begin|let s begin|begin my surprise)$/.test(t))return a('start');
 if(/^(replay|start again|restart|replay our journey|start over)$/.test(t))return a('replay');
 if(/^(next photo|show (?:me )?(?:the )?next photo|next memory|another photo|another memory)$/.test(t))return a('photo');
 if(/^(next|next chapter|next page|next slide|go next|move next|go to the next page|go to next page|go forward|scroll down|continue)$/.test(t))return a('next');
 if(/^(back|go back|previous|previous chapter|previous page|previous slide|go to previous page|go to the previous page|scroll up)$/.test(t))return a('back');
 if(/^(cut (?:my |the )?cake|cut (?:my |the )?tiramisu|slice (?:my |the )?cake)$/.test(t))return a('cake');
 if(/^(show (?:me )?(?:my |the )?bouquet|show (?:my |the )?flowers|flowers|bouquet)$/.test(t))return a('go',2);
 if(/^(show (?:me )?(?:my |the )?photos|photo gallery|photographs|show memories)$/.test(t))return a('go',3);
 if(/^(scratch cards|show (?:my |the )?scratch cards|golden memories)$/.test(t))return a('go',4);
 if(/^(reveal (?:all (?:the )?)?(?:cards|memories)|reveal all)$/.test(t))return a('scratchAll');
 let m=t.match(/^(?:reveal|scratch|open) (?:the )?card (?:number )?(one|two|three|[1-3])$/);if(m)return a('scratch',number(m[1])-1);
 if(/^(memory gallery|3d gallery|three d gallery|open (?:the )?gallery|show (?:my |the )?gallery)$/.test(t))return a('go',5);
 if(/^(rotate|turn) (?:the gallery )?left$/.test(t))return a('gallery','left');
 if(/^(rotate|turn) (?:the gallery )?right$/.test(t))return a('gallery','right');
 if(/^(zoom in|zoom closer|closer)$/.test(t))return a('gallery','in');
 if(/^(zoom out|zoom back)$/.test(t))return a('gallery','out');
 if(/^(reset view|reset gallery|reset the view)$/.test(t))return a('gallery','reset');
 if(/^(close photo|close the photo|close picture)$/.test(t))return a('closePhoto');
 m=t.match(/^(?:open|show|enlarge) (?:the )?photo (?:number )?(one|two|three|four|five|six|seven|[1-7])$/);if(m)return a('openPhoto',number(m[1])-1);
 if(/^(open (?:my |the |your )?letter|read (?:my |the )?letter|break the seal)$/.test(t))return a('letter');
 if(/^(open (?:my |the |your )?gift(?: box)?|unwrap (?:my |the )?gift)$/.test(t))return a('gift');
 if(/^(pop (?:the |a |next )?balloon|burst (?:the |a |next )?balloon)$/.test(t))return a('balloon');
 m=t.match(/^(?:pop|burst) (?:the )?balloon (?:number )?(one|two|three|four|[1-4])$/);if(m)return a('balloon',number(m[1])-1);
 if(/^(show (?:the )?balloons|balloons)$/.test(t))return a('go',8);
 if(/^(start (?:the )?fireworks|fireworks|launch fireworks|celebrate)$/.test(t))return a('fireworks');
 if(/^(play music|start music|resume music)$/.test(t))return a('music',true);
 if(/^(pause music|stop music)$/.test(t))return a('music',false);
 if(/^(mute|mute sound|sound off)$/.test(t))return a('mute',true);
 if(/^(unmute|unmute sound|sound on)$/.test(t))return a('mute',false);
 m=t.match(/^(?:go to|show) chapter (one|two|three|four|five|six|seven|eight|nine|ten|10|[1-9])$/);if(m)return a('go',number(m[1])-1);
 if(/^(go to (?:the )?welcome|welcome|home)$/.test(t))return a('go',0);
 if(/^(go to (?:the )?finale|finale|final surprise)$/.test(t))return a('go',9);
 return null;
}
