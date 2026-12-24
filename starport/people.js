// Everyone on the radio, what they say, and the first adventure.
// Every line has a recorded voice in voice/, named by key(who,text). Change a line and it needs a new recording.
// A line is [who, words] or [who, words, family-friendly words].
export const PEOPLE = {
  odile:  { name:'Odile Marsh', ship:'Halloway control', look:{skin:'#b98363',hair:'#d9d4cc',style:'bun',top:'#33565a'} },
  teo:    { name:'Teo Vance', ship:'Second Helping', look:{skin:'#c98f66',hair:'#2a1d18',style:'beard',top:'#a5502c'} },
  ines:   { name:'Ines Varga', ship:'Paper Lantern', look:{skin:'#e6b591',hair:'#7a2f1d',style:'long',top:'#28506b'} },
  bram:   { name:'Bram Okafor', ship:'Dependable', look:{skin:'#5d3b29',hair:'#cfcac2',style:'beard',top:'#c39a3b'} },
  juno:   { name:'Juno Pell', ship:'Quick Apology', look:{skin:'#d9a27a',hair:'#1d2433',style:'short',top:'#b33a4a'} },
  hesper: { name:'Hesper Lund', ship:'Long Patience', look:{skin:'#f0c9ab',hair:'#e9dfc4',style:'long',top:'#4c4a63'} },
  wick:   { name:'Wick', ship:'Finders Keepers', look:{skin:'#a8734f',hair:'#4a3a2a',style:'cap',top:'#5a5f3a'} },
  otis:   { name:'Otis Crane', ship:'Slow Regret', look:{skin:'#e0b08a',hair:'#8d8377',style:'beard',top:'#46603f'} },
  marge:  { name:'Marge Doyle', ship:'Second Wind', look:{skin:'#e8bfa0',hair:'#a8623a',style:'bun',top:'#6b4c7a'} },
  ferris: { name:'Ferris', ship:'the docks', look:{skin:'#8a5a3e',hair:'#2a2018',style:'cap',top:'#c2622f'} },
  calla:  { name:'Sister Calla', ship:'the Lamplighters', look:{skin:'#c79a78',hair:'#e8e2d2',style:'long',top:'#e0b04a'} },
  vera:   { name:'Vera Quill', ship:'Argent', look:{skin:'#c99d80',hair:'#efece4',style:'bun',top:'#8c3b2e'} },
  tomas:  { name:'Brother Tomas', ship:'light nine', look:{skin:'#7d553d',hair:'#3a322c',style:'beard',top:'#c9a24a'} },
  ansel:  { name:'Ansel Roe', ship:'Viridian', look:{skin:'#8a5c42',hair:'#d8d2c6',style:'beard',top:'#3d5a48'} },
  you:    { name:'', ship:'' },
  nell:   { name:'Nell Abara', ship:'mail skiff', look:{skin:'#6f4630',hair:'#201512',style:'short',top:'#5b8f9c'} },
};
export const key=(who,text)=>{let h=5381;for(const c of who+'|'+text)h=(h*33^c.codePointAt(0))>>>0;return who+'-'+h.toString(36)};

// Where you are decides who you can hear. port: dock business. open: long-haul pilots with too much time.
// rocks: people who came out here to be alone. freight: the Long Patience and her crew.
export const CHATTER = {
port:[
  [['ferris',"They cut the night crew again, Odile. Six people."],['odile',"I saw the list."],['ferris',"Rosa's been on that dock nineteen years. They told her by message."],['odile',"Was it Corrigan, or was it the port?"],['ferris',"Is there a difference anymore?"],['odile',"On paper."],['ferris',"On paper. Right. I've got to go and tell her she can keep the boots."]],
  [['teo',"Control, I'm asking for the early slot, and I know everybody's asking."],['odile',"Go ahead and tell me why, Teo."],['teo',"I get her every other weekend. Every hour I sit in line comes out of that."],['odile',"Dock two. You're behind Paper Lantern."],['teo',"I owe you."],['odile',"You owe her. Go."]],
  [['ferris',"Paper Lantern, your manifest says eleven passengers. I count fourteen."],['ines',"Then count again."],['ferris',"Ines."],['ines',"Three of them are children, Ferris. From Tessaly. You know what's happening there."],['ferris',"I know there's an inspector standing forty feet from me."],['ines',"So what do you count?"],['ferris',"Eleven. I count eleven. Bring them in slow."]],
  [['bram',"You ever think about leaving, Odile?"],['odile',"Every morning, about ten past six."],['bram',"What stops you?"],['odile',"Somebody says, good morning, control. And I say it back."],['bram',"That's not a reason to stay somewhere twenty-two years."],['odile',"It's the only one I've ever had, for anything."]],
],
open:[
  [['marge',"I ran the numbers again. If nothing breaks, I own this ship in nine years."],['otis',"What's going to break?"],['marge',"The left pump. Me."],['otis',"My father paid on a farm for thirty years. Died owing eleven hundred."],['marge',"Is that supposed to help?"],['otis',"No. I just think about that eleven hundred. Hell of a small number to beat a man.","No. I just think about that eleven hundred. Awful small number to beat a man."]],
  [['otis',"I've still got her voice on the machine. Four messages. One of them's just her looking for her keys."],['bram',"How long has it been?"],['otis',"Five years, in March."],['bram',"You still listen?"],['otis',"Only to the keys one. In the others, she knew she was talking to me."],['bram',"Did she find them?"],['otis',"They were in her hand, Bram."]],
  [['marge',"My daughter turned sixteen yesterday. I sent a message. It takes nine hours to get there."],['bram',"Did she write back?"],['marge',"She said, thanks, Marge."],['bram',"Marge."],['marge',"Yeah. Not mom. Marge."],['bram',"Keep sending them. I was thirty before I read my mother's."],['marge',"What did they say?"],['bram',"Mostly the weather. I'd give a year of my life for one more about the weather."]],
  [['juno',"Do you ever pray out here, Otis?"],['otis',"I talk. I don't know who to."],['juno',"I grew up with the Lamplighters. We prayed for every light, by name. Every night."],['otis',"And you quit."],['juno',"My brother went out to fix number four, and he didn't come back. And they told me it was a privilege."],['otis',"Damn. I'm sorry, kid.","I'm sorry, kid."],['juno',"The strange part is, I still say the names."],['otis',"Say them now, if you want. I'm not going anywhere."]],
  [['teo',"The Compact's voting on the lane tax again."],['bram',"They'll pass it."],['teo',"You served, Bram. Do you still believe in them?"],['bram',"I believe in the kids who sign up. I've met the people who send them."],['marge',"So that's a no."],['bram',"It's a complicated yes. Somebody has to answer when you call for help. I was somebody, for a while."]],
  [['bram',"Did you ever do a thing you were ordered to do, and do it well, and wish you'd been worse at your job?"],['otis',"That's not a hypothetical, is it."],['bram',"We turned back a ship at Tessaly. Proper form. Proper warning. By the book."],['otis',"What happened to it?"],['bram',"I never looked it up. Twenty-six years. I know exactly which drawer I'd find it in."],['marge',"You want company, when you open it?"],['bram',"Maybe. Ask me again, Marge."]],
  [['juno',"How do you stand the quiet?"],['marge',"First year, I talked to the ship. Second year, I got mad at the ship. Third year, the ship and I came to an understanding."],['juno',"And now?"],['marge',"Now I'm a little scared of dinner parties."]],
  [['otis',"Nine hundred and two days, for anybody counting."],['teo',"Proud of you, Otis."],['otis',"Don't be proud. There's nowhere to buy a drink between here and Corrigan."],['teo',"There's Wick."],['otis',"Well. I drove past Wick."],['teo',"Then I'm proud of you, you stubborn son of a bitch.","Then I'm proud of you, you stubborn old man."]],
  [['teo',"She played last night. I listened over the link, eleven seconds behind everybody else."],['odile',"How was it?"],['teo',"They'd already stopped clapping when I started."],['odile',"Oh, Teo."],['teo',"No, it was good. I got to be the last one."]],
],
rocks:[
  [['wick',"People think salvage is stealing. Mostly it's reading. Names on cups. Kids' heights on a door frame."],['marge',"Doesn't that get to you?"],['wick',"The first few years, I kept a list of the names. Then I thought, who's the list for?"],['marge',"And?"],['wick',"I still keep the damn list.","I still keep the list."]],
  [['otis',"Anybody awake?"],['bram',"I'm awake."],['otis',"I don't need anything. I just wanted to check."],['bram',"I know. Me too."],['otis',"Good night, Bram."],['bram',"Good night, Otis."]],
  [['wick',"Hesper. That container you lost in the spring. What was in it?"],['hesper',"Mail. Three years of it."],['wick',"Mail. That's all?"],['hesper',"Wick, if you know where it is, I've got thirty people here who'd forgive you almost anything."],['wick',"I was only asking."]],
  [['juno',"Is it true you used to work for Corrigan?"],['wick',"Survey. Eleven years. I drew the maps they use to decide which towns get a light."],['juno',"How do they decide?"],['wick',"Same way you'd choose which plants to water, if you only liked money."]],
],
freight:[
  [['hesper',"I've got thirty crew who haven't been paid since the autumn, and a company that says the payment is processing."],['odile',"What do you tell them?"],['hesper',"The truth. Then I cook. You'd be amazed what people forgive with garlic in it."],['odile',"And if it doesn't come?"],['hesper',"Then we own a freighter, I suppose. Let them come out here and process that."]],
  [['marge',"How's your crew holding up, Hesper?"],['hesper',"Two of them are in love, and one of them is in love with both. We're managing."],['marge',"I miss having a crew."],['hesper',"Come for supper. I mean it. Dock alongside, and just sit with us."],['marge',"I might cry in the soup."],['hesper',"Everyone cries in the soup. That's why it's salty."]],
],
};
// The bigger story, overheard. Each plays once, in order, when its time and conditions come.
// after = seconds flown · z = where it can be heard first · need = what the player has done · since = seconds after that choice
export const NEWS = [
  {after:55,z:'open',l:[['marge',"Corrigan nine is dark again. I'm flying blind for forty minutes out there."],['otis',"Could be a fault."],['marge',"Three faults in a month, Otis. All of them on the road the independents use."],['odile',"File it, please, and keep the channel clear."],['marge',"I filed it. Twice. Somebody keeps unfiling it, Odile."]]},
  {after:150,z:'port',l:[['ferris',"There's a Compact inspector on dock one, asking who's been landing at night."],['teo',"What are people telling him?"],['ferris',"That they sleep very well."],['teo',"And what's he writing down?"],['ferris',"Names, Teo. He's writing down names."]]},
  {after:190,z:'rocks',l:[['calla',"This is the Lamplighters, for anyone travelling in the dark. Tonight, seven, eight, eleven and twelve are burning."],['wick',"You're missing a few, Sister."],['calla',"Nine and ten are out. Brother Tomas went to see about them on Sunday."],['wick',"It's Thursday."],['calla',"Yes. It is."]]},
  {after:260,z:'open',l:[['teo',"Corrigan's offering triple to run past the markers. No questions asked."],['bram',"When a man says no questions, that's the answer to one."],['teo',"I'm four months behind, Bram."],['bram',"I know you are. I've got some put away. Ask me before you ask them."],['teo',"I can't do that."],['bram',"Then I'm asking you."]]},
  {after:330,z:'freight',l:[['hesper',"Odile, a Compact cruiser just passed us with its lights off. No call sign. No answer."],['odile',"I have nothing on the board."],['hesper',"I know what I saw. So did thirty people."],['odile',"Hesper. Listen to me. I have nothing on the board."],['hesper',"Understood, control."]]},
  {after:380,z:'rocks',l:[['marge',"If those lights go out for good, what happens to the towns past ten?"],['wick',"Same as happens to any town, when the road closes."],['marge',"People live there, Wick."],['wick',"I know they do. I drew them on the map."]]},
  {need:'junoTook',since:60,z:'open',l:[['juno',"Otis. I wasn't asleep."],['otis',"I know, kid."],['juno',"What do you mean, you know?"],['otis',"You told it different every time. People who were asleep only have the one story."],['juno',"Why didn't you say something?"],['otis',"I was waiting for you to be done carrying it."]]},
  {need:'junoKept',since:60,z:'open',l:[['otis',"You're quiet tonight, Juno."],['juno',"Just tired."],['otis',"You said that yesterday."],['juno',"I was tired yesterday."]]},
  {need:'nineLit',since:70,z:'open',l:[['ferris',"The Compact's sending two ships out toward nine. They're calling it an inspection."],['odile',"And what are we calling it?"],['ferris',"I'm calling it a light somebody finally saw."]]},
  {need:'nineDark',since:70,z:'open',l:[['marge',"We lost a hauler on the nine road last night. It never saw the rocks."],['otis',"Who was it?"],['marge',"I don't know yet, Otis. Nobody does. That's what I hate about it."]]},
  {need:'hesperFriend',since:40,z:'open',l:[['hesper',"We found something under the letters, Odile. An old lamp. Nobody packed it, and it won't go out."],['odile',"Hesper, stop talking. Right now."],['hesper',"Switching channel."]]},
  {need:'hesperFriend',since:110,z:'open',l:[['calla',"Long Patience, this is Sister Calla. The lamp you're carrying belongs to light ten. Please keep it lit until somebody can come."],['hesper',"Who's coming?"],['calla',"I'd hoped you might be."]]},
  {need:'wickFriend',since:40,z:'open',l:[['ferris',"Corrigan bought a box off somebody in the rocks last night. One small box. They sent six armed men to sign for it."],['teo',"What was in it?"],['ferris',"Whatever it was, the captain carried it himself. Like it was hot."]]},
  {need:'wickFriend',since:105,z:'open',fx:'dark',l:[['marge',"Light eleven's gone. I was looking straight at it."],['otis',"Say again, Marge?"],['marge',"It didn't fade. Somebody turned it off."],['otis',"There are four ships on that road tonight."],['odile',"All stations, this is control. If you're past Corrigan eight, talk to me. Anybody. Talk to me."]]},
];
export const HELLO = {
  teo:"Morning, Wren. Give me a little room. I'm heavy, and I'm late.",
  ines:"Hello, Wren. I have a little girl at my window who hasn't smiled in two days. She's smiling at your ship.",
  bram:"That's a fine ship. Whoever had her before you took care of her. You can tell.",
  juno:"Hey, Wren. Sorry, I'm drifting a little. I'm still learning to trust the thing.",
  hesper:"Small ship off my side, good morning. It's good to see a light out here.",
  wick:"You didn't see me, and I didn't see you. That's not unfriendly. That's manners.",
  otis:"Evening, Wren. Or morning. After a while, you stop asking.",
  marge:"Hello there. Stay a minute, if you like. I don't get many neighbors.",
  nell:"Wren. I told my mother about you. She wants you fed.",
};
export const AGAIN = {
  teo:"Round again, Wren? I envy you. I only fly when somebody's paying.",
  ines:"She asked me your ship's name. Wren, I said. Like the bird. She's never seen a bird.",
  bram:"You again. Good. I sleep better when I know who's out here.",
  juno:"Hey, it's you. I flew that whole last stretch without looking at my hands.",
  hesper:"You keep coming back. My cook's started setting a place.",
  wick:"Twice is a habit, Wren. Careful. That's how I ended up out here.",
  otis:"Still out here, huh. Me too. I don't know which of us should worry.",
  marge:"There you are. I caught myself looking for you. Don't let it go to your head.",
  nell:"Every time I see your lights, I check mine. Still on. Thank you.",
};
// What they say later depends on what you did.
export const AFTER = {
  hesperFriend:"Wren. They've been reading letters for hours. Some of these people have children they'd never seen a picture of.",
  hesperKept:"No word on that mail of ours, Wren. My youngest asked me again today. If you hear anything.",
  wickFriend:"There's my friend. You kept quiet when it cost you nothing. We'll see about when it costs you something.",
  wickCrossed:"You did the decent thing. I'm not angry. I'm just out a month's money.",
};
export const BUZZED = {
  teo:"Hey! Easy! I can't stop this thing on a thumbnail, Wren.",
  ines:"That's too close. I've got children aboard.",
  bram:"Nice flying. Don't ever do it to me again.",
  juno:"Whoa! Okay. Okay. My heart.",
  hesper:"Mind my paint, small ship. It's the only thing we've got that's paid for.",
  wick:"Back off. I've got things in here that don't like surprises.",
  otis:["Damn, Wren! Well. I'm awake now.","Good grief, Wren! Well. I'm awake now."],
  marge:"You want to get that close, buy me dinner.",
};
export const EVENTS = {
  ready:[['odile',"Good morning, Wren. This is Halloway control. You're clear to go whenever you're ready. Take your time."]],
  out:[['odile',"There it is. Twenty-two years, and I still look up for that one. Fly safe, Wren."]],
  home:[['odile',"Welcome home, Wren. I'll leave the light on."]],
  tunnelFast:[['odile',"Wren, this is control. People live in there. Slow it down."],['bram',"She's right, you know. It was pretty, though."]],
  tunnelFast2:[['odile',"That's twice, Wren. I don't want to have to write your name down. Not this week."]],
  tunnelSlow:[['odile',"Thank you for coming through easy, Wren. It's noticed."]],
  bump:[['bram',"You all right, Wren? Check your seals. Then check your hands. Shaking's normal."]],
  bump2:[['juno',"I did that my first week. Nobody says it, but everybody has."]],
  roll:[['bram',"Ha. I haven't done that in thirty years. Do it once more, for me."]],
  idle:[['ines',"Wren, are you in trouble?"],['bram',"Let her be. Sometimes you just stop and look."]],
  far:[['odile',"Wren, there's nothing past there but dark, and I can't help you in it. Come on back."]],
  lap:[['odile',"Once around, Wren. There's a berth here if you want it."]],
};

// Invitations. ask = what you hear. Each choice is what you say back and the scene it leads to.
// A scene can: say lines, mark a place (go) with something to do there (act), wait for you, ask again,
// and set things people remember.
export const SCENES = {
  roll:{ask:[['ines',"Wren, this is Ines. The little girl at my window just asked me if your ship can dance. I said I'd ask."]],choices:[['Tell her to watch','rollYes'],['Not today','rollNo']]},
  rollYes:{say:[['ines',"She's watching. Whenever you're ready."]],hint:'Two thumbs on the screen, then twist',until:'roll',within:45,then:'rollDone',else:'rollMiss'},
  rollDone:{say:[['ines',"She laughed. I haven't heard that since we left Tessaly. Thank you."]]},
  rollMiss:{say:[['ines',"She fell asleep against the glass. It's all right. She needed it."]]},
  rollNo:{say:[['ines',"I understand. I'll tell her another day."]]},

  tunnel:{ask:[['juno',"Wren? I've got to take her through the station, and last time I froze. Would you go ahead of me? I just need somebody to follow."]],choices:[['Follow me in','tunnelYes'],['You can do this','tunnelNo']]},
  tunnelYes:{say:[['juno',"Thank you. I'm right behind you. Don't go too fast."]],until:'tunnel',within:260,then:'tunnelDone'},
  tunnelDone:{say:[['juno',"We're out. Okay. I didn't close my eyes. My brother used to fly in front of me like that."],['odile',"Well flown, Juno. Both of you."]]},
  tunnelNo:{say:[['juno',"Yeah. Okay. I'm going to say that out loud until it's true."]]},

  nell:{ask:[['nell',"Is anybody there? Please. This is Nell Abara. I've lost power, and I'm drifting. It's getting cold in here."]],choices:[['I hear you. Where are you?','nellGo'],['Leave it to control','nellNo']],missed:'nell2'},
  nellNo:{say:[['odile',"Vessel in distress, this is control. I have you. Stay with me."],['nell',"I've been with you for two hours, control. Nobody's coming."]],later:['nell2',80]},
  nell2:{ask:[['nell',"Small ship. I can see your lights every time you pass. Please."]],choices:[["I'm coming",'nellGo'],["I can't",'nellOff']]},
  nellOff:{say:[['nell',"All right. All right. I'll keep the radio on."],['bram',"Nell, this is Bram Okafor. I've got a tow line and nowhere to be. Keep talking to me."]]},
  nellGo:{say:[['nell',"You can hear me. Oh, thank you. I'm behind the rocks, off the lane. I'll send you a mark."]],go:'skiff',label:'Distress call',act:'Share power',then:'nellMeet'},
  nellMeet:{ask:[['nell',"That's warm air. I can feel it. I'm Nell. I carry the mail out past the markers. I did, anyway."],['nell',"Somebody cut my power on purpose. I saw something I wasn't meant to."]],choices:[['What did you see?','nellSaw'],["Let's get you home",'nellHome']],stay:'nellHome'},
  nellSaw:{say:[['nell',"A container, hidden in the rocks, lights off. It had Long Patience painted on it. And a man standing guard over it, who looked ashamed."],['nell',"I'm going to sit here and shake for a minute. Go carefully, Wren."]],set:'nellSafe',go:'box',label:'Hidden container',act:'Scan it',then:'boxFound'},
  nellHome:{say:[['nell',"That's kind. I don't know that I can leave it alone, though."],['nell',"I'm going to sit here and shake for a minute. Go carefully, Wren."]],set:'nellSafe',later:['nellBack',70]},
  nellBack:{ask:[['nell',"Wren, it's Nell. I can't stop thinking about it. There's a container out there, hidden. I left you a mark, if you want it."]],choices:[['Show me','boxGo'],['Let it lie','boxNo']]},
  boxGo:{say:[['nell',"Thank you. I didn't want to be the only one who knew."]],go:'box',label:'Hidden container',act:'Scan it',then:'boxFound'},
  boxNo:{say:[['nell',"No. You're probably right. I'll try."]]},
  // Argent, the silver moon. You can land there any time; this is the reason to.
  nine:{ask:[['calla',"Small ship near Halloway, this is Sister Calla, of the Lamplighters. One of ours went down to Argent to mend light nine. That was Sunday."]],choices:[["I'll go and look",'nineGo'],["I'm not your ship",'nineNo']],missed:'nine2'},
  nine2:{ask:[['calla',"I know you can hear me, small ship. I'm not asking you to believe what I believe. I'm asking you to look for a man."]],choices:[["I'll go and look",'nineGo'],["I can't",'nineNo']]},
  nineNo:{say:[['calla',"No. Nobody is. That's rather the trouble."]]},
  nineGo:{say:[['calla',"Follow the bright one. It looks like a drop of water. Find Brother Tomas, if you can."]],go:'argent',label:'Argent',act:'Land on Argent'},
  argentLand:{say:[['odile',"Wren, this is control. I'm about to lose you behind the ridge. Nobody's answered from down there since Sunday. Be polite. Be careful."]]},
  vera:{quiet:1,ask:[['vera',"Don't be frightened. We turned the lights off so we'd look like nobody."],['vera',"There were two hundred of us here. Corrigan closed the road, and people left, a house at a time. You stop hearing one door, and then another."]],choices:[['Why did you stay?','veraStay'],['Who are you hiding from?','veraHide']]},
  veraStay:{set:'metVera',say:[['vera',"My husband's out there. The tide goes up here, you see. It doesn't go out. We give our dead to the water, and they rise."],['vera',"Somebody has to be here to look up."],['vera',"Tomas is in the tower. He hasn't come down since Sunday. Go and sit with him, would you? He's a good man, and he's alone with it."]]},
  veraHide:{set:'metVera',say:[['vera',"A ship came, with no name on it. They didn't hurt anyone. They just wrote down who still had a light on."],['vera',"Tomas is in the tower. He hasn't come down since Sunday. Go and sit with him, would you? He's a good man, and he's alone with it."]]},
  tomas:{quiet:1,ask:[['tomas',"You're not Corrigan. They'd have sent more people."],['tomas',"The lamp isn't broken. I put it out. Every night it burned, it told them somebody was still living here."]],choices:[['Pilots are flying blind without it','tomasLight'],['Then keep it dark','tomasDark']]},
  tomasLight:{set:'nineLit',fx:'lamp',say:[['tomas',"I know they are. I count the ships. I've been counting since Sunday."],['tomas',"All right. Stand back from the glass. If they come, let them find us with the light on."],['marge',"Is that light nine? I can see the markers. I can see the whole road."],['calla',"Light nine is burning. Thank you. Whoever you are, thank you."]]},
  tomasDark:{set:'nineDark',say:[['tomas',"Thank you. I've wanted somebody to tell me that, and I'm ashamed of how much."],['tomas',"Tell Sister Calla I'm not lost. Tell her I'm hiding. She'll know the difference."],['calla',"He's alive. Then that's enough for tonight."]]},
  veraLit:{say:[['vera',"I'd forgotten what color the houses were."]]},
  veraDark:{say:[['vera',"A quiet night. Thank you for that. They're harder to come by than you'd think."]]},
  // Viridian, the glass forest. People tell it what they can't tell anyone.
  juno:{ask:[['juno',"Hey, small ship. It's Juno. Can I ask you something I don't want Otis to hear?"],['juno',"There's a forest on Viridian that keeps what you tell it. Eleven years ago, I told it something. I'd like to know if it's still there."]],choices:[["I'll go and see",'junoGo'],['Ask somebody else','junoNo']]},
  junoNo:{say:[['juno',"Yeah. No, that's fair. Forget I said it. Please."]]},
  junoGo:{say:[['juno',"It's the green one. It looks like somebody rolled a church into a ball. Find the glazier. And don't listen to mine. Or do. I don't know."]],go:'viridian',label:'Viridian',act:'Land on Viridian'},
  viridianLand:{say:[['odile',"Wren, I'm losing you under the trees. Walk softly down there. People say the forest listens. I say it's wind, and I still mind my language."]]},
  ansel:{quiet:1,ask:[['ansel',"Mind the leaves. They ring when you step on them, and then everybody knows where you are."],['ansel',"People come here and tell a tree the thing they can't tell anyone. By morning, it's grown a new pane. I only do the leading."]],choices:[["I'm here about Juno's",'anselJuno'],['Do you listen to them?','anselListen']]},
  anselJuno:{set:'metAnsel',say:[['ansel',"Past the pool, on the old tree. It's cracked. A thing you never tell anybody goes brittle, after a while. I've been putting off what to do about it."]]},
  anselListen:{set:'metAnsel',say:[['ansel',"I used to. Then I'd see the person buying bread, and I'd know. It's a heavy way to know somebody."],['ansel',"There's one on the old tree, past the pool. It's cracked. A thing you never tell anybody goes brittle, after a while. I've been putting off what to do about it."]]},
  paneJuno:{quiet:1,ask:[['juno',"My brother called me, the night he went out to number four. I let it ring. I was awake."],['juno',"I've told everybody I was asleep. I've told it so many times, I can see the room."],['ansel',"So. You heard. I can lead that back together, and it'll hold another eleven years. Or you can carry it up to her."]],choices:[['Take it to her','paneTake'],['Mend it, and leave it','paneMend']]},
  paneTake:{set:'junoTook',fx:'take',say:[['ansel',"Careful. It's lighter than you'd think. They always are, once they're out."],['ansel',"Take one out down here, and one comes down up there. Don't be sorry. The young trees only come up under the gaps."],['juno',"You've got it, haven't you. You've gone very quiet. All right. Bring it up. I think I'd like Otis to hear it."]]},
  paneMend:{set:'junoKept',fx:'mend',say:[['ansel',"That's kind. I'm not sure it's the same as good. But it's kind."],['ansel',"Would you look at that. Twenty years, and I've never seen the whole roof go gold."],['juno',"Is it still there? Good. No, don't tell me what it looked like. Thank you."]]},
  anselTook:{say:[['ansel',"There's a seedling under that gap already. Mind your feet."]]},
  anselKept:{say:[['ansel',"It'll hold. That's what I'm good at. I do wonder, sometimes, if it's what I should be good at."]]},
  paneBram:{say:[['bram',"I did look it up. The ship at Tessaly. It was in the drawer, right where I said. Forty-one people. I tell everyone I never looked."]]},
  paneTeo:{say:[['teo',"I took the Corrigan run. I told Bram I couldn't do it, and he was so proud of me. I paid off the four months. She has new shoes."]]},
  paneCalla:{say:[['calla',"Some nights, I don't believe any of it. I light the lamps anyway. Nobody has ever asked me, and I'm so grateful."]]},
  boxFound:{ask:[['wick',"Don't touch that, please. I've had a long night."],['wick',"It's Hesper's. I know it's Hesper's. But there's a buyer, and I owe the kind of people you don't owe."]],choices:[['It belongs to Hesper','toHesper'],['I never saw it','toWick']],stay:'toWick'},
  toHesper:{set:'hesperFriend',say:[['hesper',"You found it? That's three years of letters. There are people on this ship who've had children born in those letters."],['hesper',"I don't know how to thank you. Come and eat with us. Any night. I mean that."],['wick',"All right. All right. I think I wanted somebody to stop me."]]},
  toWick:{set:'wickFriend',say:[['wick',"That's decent of you. Or it isn't. I can never tell the difference anymore."],['wick',"I'll owe you, Wren. And I do pay. Ask anybody who's still speaking to me."],['nell',"I heard that, Wren. I thought you were different."]]},
};
// When invitations come, in seconds of flying.
export const CALENDAR = [['roll',38],['nine',80],['juno',150],['nell',230],['tunnel',420]];
// What you notice on foot. Read, not spoken.
export const NOTICED = {
  pool:"The pool holds the whole roof. You could fall up into it.",
  ladder:"A ladder, a pot of lead, and lunch for two. Nobody has sat in the other place for a while.",
  sapling:"A tree no taller than your hand. One leaf, and it's perfectly clear.",
  door:"Pencil marks on a door frame. Ana, four. Ana, five. Ana, six. Nothing after that.",
  table:"Three cups on the table. One of them is still warm.",
  boots:"Eleven pairs of boots, in a row, smallest to largest. Nobody took the smallest pair.",
  shore:"The sea lets go of itself, a drop at a time, and goes up.",
  view:"From here you can see how small it is. From here you can see why they stayed.",
};

export function allLines(){const o=[];const add=l=>l&&l.forEach(([w,...t])=>t.forEach(x=>o.push([w,x])));Object.values(CHATTER).flat().forEach(add);NEWS.forEach(n=>add(n.l));[HELLO,AGAIN,BUZZED].forEach(m=>Object.entries(m).forEach(([w,t])=>add([[w,...[t].flat()]])));
  for(const k in AFTER)o.push([k.startsWith('h')?'hesper':'wick',AFTER[k]]);Object.values(EVENTS).forEach(add);Object.values(SCENES).forEach(s=>{add(s.ask);add(s.say)});return o}
