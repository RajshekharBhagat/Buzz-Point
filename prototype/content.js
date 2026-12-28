// Sample content and pixel art. All people, posts and hives are made up.
const PEOPLE = {
  maya:['Maya','#d81e4a'], kofi:['Kofi','#2563d9'], aya:['Aya','#0d8f7a'], dario:['Dario','#7a3bd1'],
  ceren:['Ceren','#e2560b'], tomas:['Tomas','#2f7d1f'], ines:['Ines','#c0268f'], jun:['Jun','#0b7fb0'],
  priya:['Priya','#a83232'], leo:['Leo','#5b5bd6'], noor:['Noor','#b0670a'], sam:['Sam','#3a6b6b'], you:['You','#ffffff'],
};
// [hours ago, author, title, art, body, replies]
const POSTS = [
 [92,'maya','Start here: say hello','','New to the hive? Tell us what you draw and which tool you use.',['Aseprite, mostly tiny animals.','Graph paper first, then the screen.']],
 [81,'kofi','Ridge at dusk, 11 colours','ridge','Built back to front: sky bands first, then each ridge a step darker.',['The far ridge is so soft.','Saved for my reference folder.']],
 [74,'aya','Dither or band?','','Every sky I dither looks noisy at small sizes. Where do you draw the line?',['Band under 64 pixels, dither above.','Dither only where two bands meet.']],
 [66,'dario','Mushroom, 12 × 12','mushroom','Half the sprite, mirrored. Good warm-up.',['The highlight sells it.']],
 [59,'ceren','Palettes that never fail','','Drop the palette you go back to every time.',['Anything with a warm shadow.','Four greys and one red.']],
 [52,'jun','Night shift','city','Each lit window is one pixel. I gave three of them a story.',['Someone on floor nine never sleeps.','I want to live here.']],
 [47,'ines','How big is your canvas?','','I start at 32 and always regret it by the time I reach the hands.',['48. Hands need the room.','16, and no hands.']],
 [43,'tomas','Harbour moon','sea','The reflection is just the moon, broken up row by row.',['Breaking it by row is clever.']],
 [38,'priya','First walk cycle','','Six frames. The feet slide a little and I can’t see why.',['Your contact frame is one pixel short.','Lock the planted foot, move the body.']],
 [33,'leo','Small ghost','ghost','He is not scary and he knows it.',['Protect him.','Give him a tiny hat.']],
 [29,'noor','Outlines: yes or no','','I’ve stopped outlining everything and my sprites finally breathe.',['Outline the player, not the world.','Coloured outlines are the middle way.']],
 [26,'sam','Red canyon','canyon','Practised value first, then swapped the greys for reds.',['Value first, always.']],
 [22,'aya','Potion shelf, part one','potion','One down, eleven to go.',['Part two needs a purple one.','The glass edge is lovely.']],
 [20,'kofi','Six colour challenge','','One picture, six colours, any size. Post yours by tonight.',['In. Already regretting it.','Does transparent count?','It does not count.','Six is plenty if two are close.']],
 [17.5,'ceren','Cat, unimpressed','cat','Portrait of my supervisor.',['She has seen my code.','Those eyes.','Six colours? This counts!']],
 [14,'jun','Is anti-aliasing cheating?','','Asking for a friend who has been arguing about it for two hours.',['Only if you let a tool do it.','By hand, it’s a craft.','Your friend needs a walk.']],
 [11.5,'dario','Low tide','tide','My six: two blues, two sands, one white, one mistake I kept.',['The mistake is the best part.','That horizon line!','Instant favourite.']],
 [9,'maya','Tiles that don’t look tiled','','Break the edge, not the middle. Your eye finds seams before it finds repeats.',['This fixed my grass.','Can you show the edge up close?']],
 [6.5,'ines','Last light','dusk','Six colours, forty minutes, one cold cup of tea.',['The tea was worth it.','How is that only six?','The purple is doing everything.']],
 [4,'priya','Walk cycle, fixed','','Locked the planted foot, like you said. It walks!',['It walks!','So much weight now.','Post it next to the first one.']],
 [2.2,'leo','Ghost got a hat','ghosthat','You asked. He is unbearable now.',['He earned it.','Perfect. No notes.','Now a scarf.','This made my evening.']],
 [.8,'tomas','Vote: next week’s theme','','Rain, kitchens or tiny vehicles?',['Tiny vehicles.','Rain, please.','Kitchens. Think of the steam.','Tiny vehicles in the rain.']],
];
const CHAT = [
 [5.2,'kofi','How do you make rain read at this size?'],[5.15,'jun','Fewer drops than you think.'],
 [5.1,'maya','And never straight down. One pixel across for every three down.'],[5.05,'jun','Then put the splash in the ground, not in the air.'],
 [5,'kofi','Oh, that’s so much better.'],[3.1,'ines','Who’s still on the six colour one?'],[3,'sam','Me. I’m on colour seven.'],
 [1.4,'ceren','The hat. Leo, the hat.'],[1.35,'leo','He picked it himself.'],[.6,'aya','Rain has to win this vote.'],
 [.3,'dario','Tiny vehicles, Aya. Be serious.'],[.12,'noor','What do you do when a piece is nearly done but feels flat?'],
 [.1,'priya','Turn it grey. If it dies, it’s the values.'],[.07,'maya','Flip it too. You’ll see the lean straight away.'],[.04,'noor','It was leaning. It was leaning the whole time.'],
];
const LATER = [['kofi','It’s always leaning.'],['jun','Flipping is free and I still forget.'],['aya','Rain theme people, I need your votes.'],['sam','I’m down to six colours!'],
 ['ines','Proof or it didn’t happen.'],['sam','Posting it tomorrow. It needs sleep.'],['leo','The ghost is asking for a scarf.'],['ceren','Give the ghost a scarf.'],['tomas','Rain is catching up.'],['dario','I demand a recount.']];
const COL={o:'#2b1205',r:'#d81e4a',w:'#ffffff',c:'#ffe2bd',b:'#59606e',g:'#bfe9ee',L:'#17a58b',p:'#ff8fa3',y:'#ffd84d',h:'#5b3bd1'};
const SPR={
 mushroom:['#8fd3c4','....oo|..oorr|.orrww|.orrww|orwrrr|orwwrr|oorrrr|.ooooo|...occ|...occ|...occ|....oo'],
 potion:['#f7a6b4','....oo|....oc|....oc|...ogg|..oggg|.ogggg|oggggg|oLLLLL|oLLwLL|oLLLLL|.oLLLL|..oooo'],
 ghost:['#4b3a8c','...ooo|..owww|.owwww|owwwww|owwoww|owwoww|owwwww|owpwwo|owwwww|owwwww|owowwo|.o.oo.'],
 ghosthat:['#ef6a3a','...hhh|...hhh|...yyy|.hhhhh|.owwww|owwoww|owwoww|owwwww|owpwwo|owwwww|owowwo|.o.oo.'],
 cat:['#ffd9c2','oo....|obo...|obboo.|obbbbb|obbbbb|obyobb|obyobb|obbbbp|obbbob|.obbbo|..obbb|...ooo'],
};
const SCN={ // sky bands, sun colour, ridge colours
 ridge:[['#4a2b5e','#8a3f66','#c95a5f','#f0885a','#fbb765'],'#ffe3a0',['#7a3a63','#4b2654','#23143a']],
 canyon:[['#ffd9a8','#ffc08a','#ffa574'],'#fff4d6',['#e8784f','#b8432f','#6e1f22']],
 dusk:[['#2a2a6b','#5a3a94','#a04a9c','#e8709a'],'#ffd0c2',['#5b2f7d','#2a1a4a']],
 sea:[['#0f2350','#1b3a72','#2f5c98'],'#fff3cf',['#0c2f57']],
 tide:[['#bfe8f2','#dff4f2','#fff6e0'],'#ffffff',['#3f9fc0']],
};
const rng=s=>()=>((s=Math.imul(s^s>>>15,s|1))^(s+=Math.imul(s^s>>>7,s|61)),((s^s>>>14)>>>0)/4294967296);
const BEE=['..ww.ww....','..wwwww....','...www.....','..kkokkoo..','.kkokkooeo.','okkokkoooo.','.kkokkooo..','..kkokko...'];
const BEE2=['...........','...........','wwwwww.....','..kkokkoo..','.kkokkooeo.','okkokkoooo.','.kkokkooo..','..kkokko...'];

// Each hive has five things people post about.
const TOPICS=Object.fromEntries(`pixelart:clouds,water tiles,walk cycles,tiny castles,night skies
sourdough:rye starters,crusts,slow proofs,cold dough,scoring
houseplants:ferns,tired monsteras,cuttings,root rot,window light
cycling:hill repeats,night rides,squeaky brakes,long routes,rain gear
film:slow openings,old thrillers,long takes,bad endings,cinema snacks
synths:warm pads,cheap drum machines,patch cables,bass lines,tape noise
birding:owls,early walks,garden finches,blurry photos,nest boxes
chess:endgames,blunders,quiet moves,rook sacrifices,park games
astronomy:Saturn’s rings,city skies,star trails,cheap telescopes,meteor nights
coffee:light roasts,moka pots,bitter shots,cold brew,hand grinders
woodwork:dovetails,wobbly stools,scrap oak,sharp chisels,oil finishes
typography:tight kerning,old signs,odd ampersands,serifs,variable fonts
gardening:tomatoes,slugs,late frost,compost,raised beds
running:first races,sore knees,sunrise miles,new shoes,rest days
retrogames:cartridge labels,final bosses,CRT screens,speedruns,lost saves
photography:window light,film rolls,street corners,long exposures,soft focus
baking:burnt edges,lemon tarts,flat sponges,pie lids,birthday cakes
hiking:wet boots,ridge walks,bad maps,mountain huts,trail snacks
ceramics:cracked glazes,wonky mugs,kiln days,slip,tiny bowls
keyboards:heavy springs,quiet switches,old keycaps,split boards,desk mats
aquariums:shrimp tanks,green water,driftwood,shy fish,moss
knitting:dropped stitches,cable sleeves,sock heels,soft wool,crooked scarves
maps:island borders,metro lines,folded atlases,contour lines,old globes
robotics:line followers,burnt motors,cheap sensors,small arms,cable mess
poetry:last lines,short forms,rhymes,unfinished drafts,rainy verses
cooking:dal,knife skills,leftovers,burnt garlic,Sunday stews
origami:paper cranes,wet folding,tiny boxes,torn corners,beetles
climbing:slopers,chalk,sore fingers,first leads,quiet feet
languages:false friends,verb tables,accents,flash cards,slow podcasts
trains:night sleepers,station clocks,model tracks,window seats,branch lines`.split('\n').map(l=>{const [k,v]=l.split(':');return[k,v.split(',')]}));
const SUFFIX='beginners daily help showcase weekend nights minimal vintage diy budget stories archive over40 students swap indoors outdoors slow tiny weird pros repair gifts books history kids solo teams challenge failures delhi mumbai pune kolkata jaipur kochi tokyo osaka seoul hanoi manila jakarta lagos nairobi accra cairo lisbon porto madrid berlin vienna oslo warsaw prague athens london leeds dublin paris lyon toronto austin chicago lima bogota quito sydney perth auckland'.split(' ');
const TITLES=['{A}, first try','How do you start with {a}?','My {a}, one month in','{A} or {b}?','Stuck on {a}','What nobody says about {a}','A small win with {a}','{A} on a Sunday','Show me your {a}','Rethinking {a}','{A}, attempt {n}','{A}, day {n}','Help with {a}','{A} in {n} minutes','I was wrong about {a}','In praise of {a}','{A} before {b}'];
const BODIES=['Been at this for a week. What would you change?','Short version: slower is better.','Asking before I ruin another one.','I went in with low hopes and came out converted.','Took your advice from last time. It helped.','No question, I’m just pleased with it.','Tell me I’m not the only one.','Everything I know about it fits on one page. Here’s the page.'];
const REPLIES=['This is the one.','Took me a year to learn that.','Following this.','Try it slower next time.','Honestly, great work.','Same thing happened to me.','Can you share more detail?','I disagree, but I like it.','Saving this for later.','That second one especially.','Start smaller.','You’re closer than you think.','Do it twice, keep the second.','I needed to read this today.','It gets easier around week three.','Who taught you that?','Trying this tonight.','Counterpoint: don’t.','Every time I see this I learn something.','More of this, please.'];
const CHATTER=['Anyone else up?','Morning, everyone.','Just posted mine. Be kind.','Which one are you all looking at?','The top post is wild today.','I came here for five minutes, an hour ago.','That reply made my day.','Okay, trying again.','What’s the simplest way to begin?','Begin badly, then fix it.','That should be a poster.','Agreed.','Not agreed, but go on.','Someone write that down.','Back in ten.','It worked!'];
const FIRST='Arjun Meera Ravi Anika Dev Tara Omar Lina Hugo Elsa Mateo Rosa Kenji Yuki Min Hana Chidi Ama Kwame Zola Nils Freya Ivan Mila Petra Otto Clara Paulo Bea Luca Gia Finn Niamh Theo Ada Ravi Isha Farah Karim Zara'.split(' ');
