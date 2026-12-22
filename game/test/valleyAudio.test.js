import test from 'node:test';
import assert from 'node:assert/strict';
import {ArcadeAudio} from '../src/audio/audio.js';
import {
  BOSS_CHORDS, VALLEY_BARS, VALLEY_BEAT, VALLEY_CHORDS, VALLEY_MELODY, VALLEY_SECONDS, parseBar, valleyScore,
} from '../src/audio/valleyScore.js';
import {VALLEY_EFFECTS, VALLEY_LOUDNESS, VALLEY_VARIANTS, valleyEffect, valleyFamily} from '../src/audio/valleyFx.js';

const EVENTS=('jump handup land skid step ledge hoist punch double mittBack hit clink clap catch bigmitts zip fling tug yank '
  +'slingPull slingGo throw hurt fall respawn dead checkpoint marble bigMarble yarn bounce swap crate crown win '
  +'notice wind lock strike slam wave timberFall thudSlam ah achoo cube sawRev sawGo sawStop edge flap fuse boom '
  +'doorBash doorOff ko bossKO roar bossPhase fistOff fistOut fistBack tugStart snap '
  +'shrug spin topple stun buckle rocket grab drawer wallBreak revive rope crowd').split(' ');

const context={createBuffer(channels,length,rate){
  const data=new Float32Array(length);
  return {length,rate,getChannelData:()=>data};
}};

let composed;
function score(){
  if(!composed){
    const gen=valleyScore(context);
    let step;
    let count=0;
    do{step=gen.next();count++;}while(!step.done);
    composed={tracks:step.value,count};
  }
  return composed;
}

const peak=data=>data.reduce((top,v)=>Math.max(top,Math.abs(v)),0);
const rms=(data,a=0,b=data.length)=>{
  let sum=0;
  for(let i=a;i<b;i++)sum+=data[i]*data[i];
  return Math.sqrt(sum/(b-a));
};
const db=x=>20*Math.log10(x);
const loudest=(data,rate)=>{
  const window=Math.min(data.length,rate/20);
  let sum=0,top=0;
  for(let i=0;i<data.length;i++){
    sum+=data[i]**2;
    if(i>=window)sum-=data[i-window]**2;
    top=Math.max(top,sum);
  }
  return Math.sqrt(top/window);
};

// Share of the energy between two frequencies, from plain windowed FFT frames.
function share(data,rate,from,to){
  const n=4096;
  let inside=0,total=0;
  for(let a=0;a+n<=data.length;a+=n*4){
    const re=new Float64Array(n),im=new Float64Array(n);
    for(let i=0;i<n;i++)re[i]=data[a+i]*(0.5-0.5*Math.cos(2*Math.PI*i/n));
    for(let i=1,j=0;i<n;i++){
      let bit=n>>1;
      for(;j&bit;bit>>=1)j^=bit;
      j^=bit;
      if(i<j)[re[i],re[j]]=[re[j],re[i]];
    }
    for(let len=2;len<=n;len<<=1){
      for(let i=0;i<n;i+=len){
        for(let j=0;j<len/2;j++){
          const angle=-2*Math.PI*j/len,c=Math.cos(angle),s=Math.sin(angle);
          const u=i+j,v=u+len/2,x=re[v]*c-im[v]*s,y=re[v]*s+im[v]*c;
          re[v]=re[u]-x;im[v]=im[u]-y;re[u]+=x;im[u]+=y;
        }
      }
    }
    for(let k=0;k<n/2;k++){
      const f=k*rate/n,energy=re[k]**2+im[k]**2;
      total+=energy;
      if(f>=from&&f<to)inside+=energy;
    }
  }
  return inside/total;
}

test('the tune is 32 singable bars in A A′ B A form that resolve',()=>{
  assert.equal(VALLEY_BEAT,0.5);
  for(const list of [VALLEY_MELODY,VALLEY_CHORDS,BOSS_CHORDS])assert.equal(list.length,VALLEY_BARS);
  const bars=VALLEY_MELODY.map(parseBar);
  for(const bar of bars)assert.equal(bar.reduce((sum,n)=>sum+n.beats,0),4);
  const notes=bars.flat().filter(n=>n.midi!==null).map(n=>n.midi);
  assert.ok(Math.min(...notes)>=67&&Math.max(...notes)<=84,'within a whistler’s range');
  const leaps=notes.slice(1).map((m,i)=>Math.abs(m-notes[i]));
  assert.ok(Math.max(...leaps)<=12,'nothing wider than the octave back to the hook');
  assert.ok(leaps.filter(n=>n<=4).length/leaps.length>0.75,'mostly steps and small skips');
  for(const start of [8,24])assert.deepEqual(VALLEY_MELODY.slice(start,start+6),VALLEY_MELODY.slice(0,6));
  assert.ok(VALLEY_MELODY.slice(16,24).every(bar=>!VALLEY_MELODY.slice(0,8).includes(bar)));
  const last=bar=>bars[bar].findLast(n=>n.midi!==null).midi%12;
  assert.equal(last(7),7,'the first phrase waits on the dominant');
  assert.equal(last(31),0,'the tune ends at home');
  assert.equal(VALLEY_CHORDS[15].split(' ')[0],'C');
});

test('the stems are equal loops at one tempo, composed in small resumable steps',()=>{
  const {tracks,count}=score();
  assert.deepEqual(Object.keys(tracks),['lawn','works','sky','boss']);
  assert.ok(count>VALLEY_BARS*4*2);
  let bytes=0;
  for(const [name,buffer] of Object.entries(tracks)){
    const data=buffer.getChannelData(0);
    bytes+=data.byteLength;
    assert.equal(buffer.length,VALLEY_SECONDS*buffer.rate,name);
    assert.ok(data.every(Number.isFinite),name);
    assert.ok(Math.abs(data[0]-data.at(-1))<0.02,`${name} seam`);
    assert.ok(share(data,buffer.rate,0,30)<0.01,`${name} rumble`);
    assert.ok(rms(data)>0.02,`${name} is audible`);
  }
  assert.ok(bytes<21e6);
});

test('no mix of stems can clip, the middle stays clear and the sections breathe',()=>{
  const {tracks}=score();
  const rate=24000;
  const sum=gains=>{
    const out=new Float32Array(VALLEY_SECONDS*rate);
    for(const [name,gain] of Object.entries(gains)){
      const data=tracks[name].getChannelData(0),step=tracks[name].rate/rate;
      for(let i=0;i<out.length;i++)out[i]+=gain*data[Math.floor(i*step)];
    }
    return out;
  };
  const half=Math.SQRT1_2;
  for(const gains of [{lawn:1,works:1,sky:1},{boss:1,works:1,sky:1},{lawn:half,boss:half,works:1,sky:1}]){
    const mixed=sum(gains);
    assert.ok(peak(mixed)<0.95);
    assert.ok(share(mixed,rate,200,500)<0.25);
    assert.ok(share(mixed,rate,30,200)<0.6);
  }
  const lawn=tracks.lawn.getChannelData(0),bar=4*VALLEY_BEAT*tracks.lawn.rate;
  const section=i=>db(rms(lawn,i*8*bar,(i+1)*8*bar));
  assert.ok(section(0)-section(2)>2,'the bridge sits back');
  assert.ok(section(3)-section(0)>0.8,'the last chorus lifts');
});

test('every event has a finite, level, unclipped effect that speaks at once',()=>{
  for(const name of EVENTS)assert.ok(VALLEY_EFFECTS.includes(name),name);
  const names=VALLEY_EFFECTS.flatMap(type=>[type,...(VALLEY_VARIANTS[type]??[]).map(v=>`${type}:${v}`)]);
  const slow=new Set(['fistBack']);
  for(const name of names){
    const {sound,duration}=valleyEffect(context,name);
    const data=sound.getChannelData(0),family=valleyFamily(name);
    assert.ok(data.every(Number.isFinite),name);
    assert.equal(duration,sound.length/sound.rate);
    assert.ok(duration<(name==='win'?4.3:2.6),name);
    assert.ok(peak(data)<=0.7201,name);
    assert.ok(Math.abs(db(loudest(data,sound.rate)/VALLEY_LOUDNESS[family]))<1,`${name} loudness`);
    assert.ok(Math.abs(data.at(-1))<0.002,`${name} tail`);
    assert.ok(share(new Float32Array([...data,...new Float32Array(4096*4)]),sound.rate,0,30)<0.02,`${name} rumble`);
    const onset=data.findIndex(v=>Math.abs(v)>peak(data)*0.1)/sound.rate;
    if(!slow.has(name))assert.ok(onset<0.01,`${name} onset ${onset}`);
  }
  assert.equal(valleyEffect(context,'nothing'),null);
  assert.equal(valleyEffect(context,'constructor'),null);
  assert.equal(valleyEffect(context,'wind:nobody'),null);
});

function studio(){
  const audio=new ArcadeAudio();
  const param=()=>({
    value:1,events:[],
    setTargetAtTime(value,t,glide){this.events.push([value,t,glide]);this.value=value;},
  });
  audio.ctx={
    ...context,
    currentTime:5,
    createGain:()=>({connect(to){return to;},gain:param()}),
    createStereoPanner:()=>({connect(to){return to;},pan:{value:0}}),
    createBufferSource:()=>({
      playbackRate:{value:1},
      connect(to){this.to=to;return to;},
      start(t){this.at=t;},
      stop(t){this.off=t??true;},
    }),
  };
  audio.backing=audio.ctx.createGain();
  audio.backing.gain.value=0.4;
  audio.master=audio.ctx.createGain();
  const cue=(event,listener={x:0,z:0})=>{
    audio.ctx.currentTime+=0.2;
    const before=new Set(audio.active);
    audio.cue(event,listener);
    return [...audio.active].find(src=>!before.has(src));
  };
  return {audio,cue};
}

function timers(t){
  const pending=[];
  t.mock.method(globalThis,'setTimeout',fn=>pending.push(fn));
  return ()=>{
    for(let i=0;i<5000&&pending.length;i++)pending.shift()();
    assert.equal(pending.length,0);
  };
}

test('the valley scene plays its four stems in step and the arcade score returns after it',t=>{
  const finish=timers(t),{audio}=studio();
  audio.scene('valley');
  audio.mix({works:0.5});
  audio.music(true);
  assert.equal(audio.loop,undefined);
  finish();
  const {sources,layers}=audio.loop;
  assert.equal(sources.length,4);
  assert.ok(sources.every(s=>s.loop&&s.at===sources[0].at));
  const levels=()=>['lawn','works','sky','boss'].map(n=>layers[n].gain.value);
  assert.deepEqual(levels(),[1,0.5,0,0]);
  audio.mix({sky:1,boss:1});
  assert.deepEqual(levels(),[0,0.5,1,1]);
  const events=layers.sky.gain.events.length;
  audio.mix({sky:1,boss:1});
  assert.equal(layers.sky.gain.events.length,events);
  audio.intensity(true);
  audio.intensity(false);
  audio.singers(7);

  audio.scene(null);
  assert.ok(sources.every(s=>s.off));
  finish();
  assert.equal(audio.loop.sources.length,6);
  audio.scene('valley');
  assert.equal(audio.loop.sources.length,4);
  assert.equal(audio.loop.sources[0].buffer,sources[0].buffer);
});

test('cues are panned, attenuated and kept apart from the old effects',()=>{
  const {audio,cue}=studio();
  audio.play('jump');
  const old=[...audio.active][0].buffer;
  const jump=cue({type:'jump',x:7,z:0});
  assert.notEqual(jump.buffer,old);
  assert.equal(jump.to.pan.value,0.5*0.76);
  const far=cue({type:'jump',x:0,z:34});
  assert.ok(far.to.gain.value<0.5&&far.to.gain.value>0.2);
  assert.equal(cue({type:'who'}),undefined);
  assert.equal(cue({type:'wind',kind:'saw'}).buffer,audio.valleyCache.get('wind:saw').sound);
  assert.equal(cue({type:'wind',kind:'stranger'}).buffer,audio.valleyCache.get('wind').sound);
  assert.notEqual(cue({type:'bounce',power:1}).buffer,cue({type:'bounce',power:3}).buffer);
  assert.equal(cue({type:'land',power:12}).buffer,audio.valleyCache.get('land:hard').sound);
  audio.ctx.currentTime+=2;
  audio.play('jump');
  assert.equal([...audio.active].at(-1).buffer,old);
});

test('a streak climbs the scale, crowds are thinned and the stretch gives way to the release',()=>{
  const {audio,cue}=studio();
  const rates=Array.from({length:20},(_,i)=>cue({type:'marble',power:i+1}).playbackRate.value);
  assert.ok(rates.slice(0,10).every((r,i,all)=>!i||r>all[i-1]));
  assert.ok(Math.max(...rates)<4);
  audio.active.clear();
  audio.ctx.currentTime+=1;
  for(const type of ['hit','punch','clink','crate','boom','swap','snap'])audio.cue({type},{x:0,z:0});
  assert.equal(audio.active.size,4);
  audio.cue({type:'catch'},{x:0,z:0});
  assert.equal(audio.active.size,5);
  audio.cue({type:'catch'},{x:0,z:0});
  assert.equal(audio.active.size,5);
  const pull=cue({type:'slingPull',power:0.9});
  const go=cue({type:'slingGo'});
  assert.ok(pull.off&&!audio.active.has(pull)&&audio.active.has(go));
});

test('big moments duck the music and a fanfare keeps its room',t=>{
  const finish=timers(t),{audio,cue}=studio();
  audio.scene('valley');
  audio.music(true);
  finish();
  const g=audio.backing.gain;
  cue({type:'jump'});
  assert.equal(g.events.length,0);
  cue({type:'catch'});
  assert.deepEqual(g.events.map(e=>e[0]),[0.24,0.4]);
  cue({type:'win'});
  cue({type:'catch'});
  assert.deepEqual(g.events.slice(2).map(e=>e[0]),[0.09,0.4]);
  assert.ok(g.events.at(-1)[1]-g.events.at(-2)[1]>3);
});
