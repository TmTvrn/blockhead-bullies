import test from 'node:test';
import assert from 'node:assert/strict';
import {ArcadeAudio} from '../src/audio/audio.js';

function studio(audio=new ArcadeAudio()){
  audio.ctx={
    currentTime:5,
    createGain:()=>({connect(){},gain:{
      events:[],
      setTargetAtTime(value,t,delay){this.events.push([value,t,delay]);this.value=value;}
    }}),
    createBuffer:(channels,length,rate)=>{
      assert.equal(channels,1);
      const data=new Float32Array(length);
      return {length,rate,getChannelData:()=>data};
    },
    createBufferSource:()=>({
      playbackRate:{value:1},
      connect(channel){this.channel=channel;},
      start(t){this.at=t;},
      stop(t){this.off=t;}
    })
  };
  audio.backing=audio.ctx.createGain();
  audio.master=audio.ctx.createGain();
  return audio;
}

function title(t){
  const pending=[],buffers=[];
  const {AudioBuffer,requestIdleCallback}=globalThis;
  t.after(()=>{
    if(AudioBuffer!==undefined)globalThis.AudioBuffer=AudioBuffer;
    else delete globalThis.AudioBuffer;
    if(requestIdleCallback!==undefined)globalThis.requestIdleCallback=requestIdleCallback;
    else delete globalThis.requestIdleCallback;
  });
  globalThis.requestIdleCallback=fn=>pending.push(fn);
  globalThis.AudioBuffer=class {
    constructor({numberOfChannels,length,sampleRate}){
      this.channels=numberOfChannels;
      this.rate=sampleRate;
      this.data=new Float32Array(length);
      buffers.push(this);
    }
    getChannelData(){return this.data;}
  };
  const step=(phrases=Infinity)=>pending.shift()({timeRemaining:()=>phrases-- > 0 ? 8 : 0});
  return {step,pending,buffers};
}

function musicTimers(t){
  const pending=[];
  t.mock.method(globalThis,'setTimeout',fn=>pending.push(fn));
  const step=()=>pending.shift()();
  const finish=()=>{
    for(let i=0;i<500&&pending.length;i++)step();
    assert.equal(pending.length,0);
  };
  return {pending,step,finish};
}

test('idle title prepares the exact score silently, once, in resumable slices',t=>{
  const {step,pending,buffers}=title(t);
  const audio=new ArcadeAudio();
  audio.warmup();
  audio.warmup();
  assert.equal(pending.length,1);
  step(0);
  assert.equal(buffers.length,0);
  step(1);
  assert.equal(buffers.length,3);
  assert.ok(buffers[0].data.some(Boolean));
  audio.enable(false);
  step();
  assert.equal(pending.length,0);
  audio.enable(true);
  audio.warmup();
  for(let i=0;i<500&&pending.length;i++)step();
  assert.equal(pending.length,0);
  assert.equal(buffers.length,6);
  assert.ok(buffers.every(b=>b.channels===1&&b.rate===24000));
  assert.equal(audio.ctx,undefined);
  assert.equal(audio.loop,undefined);

  const timers=musicTimers(t),cold=studio();
  for(const player of [cold,studio(audio)]){
    player.singers(0);
    player.music(true);
  }
  assert.ok(audio.loop);
  assert.equal(cold.loop,undefined);
  timers.finish();
  audio.loop.sources.forEach(({buffer,at},i)=>{
    assert.equal(buffer,buffers[i]);
    assert.equal(at,audio.loop.sources[0].at);
    assert.deepEqual(buffer.getChannelData(0),cold.loop.sources[i].buffer.getChannelData(0));
  });
});

test('starting during warmup reuses partial buffers and retires the queued idle callback',t=>{
  const {step,pending,buffers}=title(t);
  const timers=musicTimers(t);
  const audio=new ArcadeAudio();
  audio.warmup();
  step(1);
  assert.equal(buffers.length,3);
  studio(audio);
  audio.singers(3);
  audio.music(true);
  assert.equal(audio.loop,undefined);
  step();
  assert.equal(pending.length,0);
  timers.finish();
  const {sources}=audio.loop;
  assert.equal(sources.length,6);
  buffers.forEach((buffer,i)=>assert.equal(sources[i].buffer,buffer));
  assert.ok(sources.every(s=>s.buffer.getChannelData(0).some(Boolean)));
  assert.deepEqual(audio.loop.islandParts.map(p=>p.gain.value),[1,1,0]);
});

test('a browser requiring a context can still synthesize the music at start',t=>{
  const {step,pending}=title(t);
  const timers=musicTimers(t);
  globalThis.AudioBuffer=class {constructor(){throw new TypeError('Illegal constructor');}};
  const audio=new ArcadeAudio();
  audio.warmup();
  step();
  assert.equal(pending.length,0);
  assert.equal(audio.ctx,undefined);
  studio(audio);
  audio.music(true);
  timers.finish();
  assert.equal(audio.loop.sources.length,3);
  assert.ok(audio.loop.sources.every(s=>s.buffer.getChannelData(0).some(Boolean)));
});

test('cold play yields between phrases and observes mute, pause and late rescues',t=>{
  const timers=musicTimers(t),audio=studio();
  // Charge each phrase the full time budget to force one per task.
  let now=0;
  t.mock.method(performance,'now',()=>now+=4);
  audio.singers(0);
  audio.music(true);
  audio.music(true);
  assert.equal(timers.pending.length,1);
  assert.equal(audio.score,undefined);
  audio.play('shoot');
  assert.equal(audio.active.size,1);
  timers.step();
  const partial=audio.score;
  assert.ok(partial);
  assert.equal(audio.track,undefined);
  assert.equal(timers.pending.length,1);
  audio.enable(false);
  timers.finish();
  assert.equal(audio.loop,undefined);
  audio.enable(true);
  timers.step();
  audio.music(false);
  timers.finish();
  assert.equal(audio.loop,undefined);
  audio.music(true);
  timers.step();
  assert.equal(audio.score,partial);
  audio.singers(5);
  audio.intensity(true);
  audio.ctx.currentTime=8;
  timers.finish();
  assert.equal(audio.loop.sources.length,6);
  assert.ok(audio.loop.sources.every(s=>s.at===8.012));
  assert.deepEqual(audio.loop.islandParts.map(p=>p.gain.value),[1,0,1]);
  assert.equal(audio.loop.boss.gain.value,1);
  assert.equal(audio.loop.lead.gain.value,0);
});

test('switching modes during startup plays only the requested arrangement',t=>{
  const timers=musicTimers(t),audio=studio();
  audio.singers(1);
  audio.music(true);
  audio.music(false);
  audio.voices=0;
  audio.music(true);
  assert.equal(timers.pending.length,1);
  timers.finish();
  const arcade=audio.loop.sources;
  assert.equal(arcade.length,3);
  assert.equal(audio.parts,undefined);
  audio.music(false);
  audio.singers(2);
  audio.music(true);
  timers.finish();
  assert.equal(audio.loop.sources.length,6);
  assert.ok(arcade.every((s,i)=>s.off&&audio.loop.sources[i].buffer===s.buffer));
  assert.deepEqual(audio.loop.islandParts.map(p=>p.gain.value),[0,1,0]);
});

test('each rescue joins the running score on the original beat in either gate order',t=>{
  const timers=musicTimers(t);
  const audio=studio();
  audio.singers(0);
  audio.music(true);
  timers.finish();
  const {islandParts:parts,sources}=audio.loop;
  assert.equal(sources.length,6);
  assert.ok(sources.every(s=>s.at===sources[0].at&&s.loop));
  const levels=()=>audio.loop.islandParts.map(p=>p.gain.value);
  assert.deepEqual(levels(),[0,0,0]);
  const stamps=parts.map((p,i)=>{
    const source=sources[3+i];
    assert.equal(source.channel,p);
    assert.equal(source.buffer.length,sources[0].buffer.length);
    const data=source.buffer.getChannelData(0);
    assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
    return data.findIndex(v=>Math.abs(v)>.01);
  });
  assert.ok(stamps.every(n=>n>0));
  assert.equal(new Set(stamps).size,3);
  for(const second of [2,1]){
    audio.singers(1);
    assert.deepEqual(levels(),[1,0,0]);
    audio.ctx.currentTime+=11;
    audio.singers(1|(1<<second));
    assert.equal(audio.voices,2);
    assert.deepEqual(levels(),second===2?[1,0,1]:[1,1,0]);
    audio.singers(7);
    audio.singers(7);
    assert.equal(audio.voices,3);
    assert.deepEqual(levels(),[1,1,1]);
    assert.equal(audio.loop.sources,sources);
    assert.ok(sources.every(s=>!s.off));
  }
  assert.equal(parts[0].gain.events.length,1);
  audio.enable(false);
  assert.ok(sources.every(s=>s.off>audio.ctx.currentTime));
  audio.enable(true);
  assert.deepEqual(levels(),[1,1,1]);
  assert.ok(audio.loop.sources.every((s,i)=>s.buffer===sources[i].buffer));
  audio.music(false);
  audio.voices=12;
  audio.music(true);
  assert.equal(audio.loop.sources.length,4);
  assert.equal(audio.loop.islandParts,undefined);
});

test('gold bells keep their place in the count and add a harmonic to their own note',()=>{
  const a=studio();
  const play=(name,power)=>{
    a.ctx.currentTime+=2;
    a.play(name,0,power);
    return Array.from(a.active).at(-1);
  };
  const plain=play('echoBell',2);
  const ordinary=play('win');
  a.golden=1;
  const otto=play('echoBell',1),kit=play('echoBell',2),nell=play('echoBell',3);
  assert.equal(otto.buffer,plain.buffer);
  assert.equal(nell.buffer,plain.buffer);
  assert.equal(kit.playbackRate.value,plain.playbackRate.value);
  assert.equal(play('goldNote',1).playbackRate.value,kit.playbackRate.value);
  assert.ok(otto.playbackRate.value<kit.playbackRate.value&&kit.playbackRate.value<nell.playbackRate.value);
  const pcm=source=>source.buffer.getChannelData(0);
  assert.equal(pcm(kit).length,pcm(plain).length);
  assert.ok(pcm(kit).some((v,i)=>v!==pcm(plain)[i]));
  assert.equal(kit.buffer,play('echoBell',2).buffer);
  assert.equal(ordinary.buffer,play('win').buffer);
  a.golden=7;
  assert.notEqual(ordinary.buffer,play('win').buffer);
  const chord=pcm(play('harmony',7));
  const single=[1,2,4].map(i=>pcm(play('harmony',i)));
  assert.ok(single.every(s=>s.some(Boolean)));
  assert.ok(chord.every((v,i)=>Math.abs(v-single[0][i]-single[1][i]-single[2][i])<1e-6));
});

test('the Bruiser’s triangle has an audible, unclipped strike and a decaying metal tail',()=>{
  const a=studio();
  a.play('triangle');
  const {buffer}=Array.from(a.active)[0],data=buffer.getChannelData(0);
  assert.ok(data.every(n=>Number.isFinite(n)&&Math.abs(n)<1));
  const energy=time=>{
    const start=Math.floor(buffer.rate*time);
    return data.slice(start,start+1200).reduce((sum,n)=>sum+n*n,0);
  };
  assert.ok(energy(0)>energy(.38)&&energy(.38)>energy(1.1)&&energy(1.1)>.025);
  assert.equal(energy(1.55),0);
});

test('the piano lift, sweep and reversal have distinct unclipped cues',()=>{
  const a=studio();
  const notes=['keyLift','keyRush','keyReturn'].map(name=>{
    a.play(name);
    a.ctx.currentTime+=2;
    const pcm=Array.from(a.active).at(-1).buffer.getChannelData(0);
    assert.ok(pcm.every(n=>Number.isFinite(n)&&Math.abs(n)<1),name);
    assert.ok(pcm.some(n=>Math.abs(n)>.05),name);
    return pcm;
  });
  for(const [i,pcm] of notes.entries())assert.notDeepEqual(pcm,notes[(i+1)%3]);
});

test('the closing triangle hits on the Bruiser smile, with an immediate version for reduced motion',()=>{
  const a=studio();
  for(const name of ['triangle','curtain']){
    a.play(name);
    const {sound}=a.cache.get(name);
    const samples=sound.getChannelData(0);
    const hit=samples.findIndex(x=>Math.abs(x)>.01)/sound.rate;
    assert.ok(Math.abs(hit-(name==='triangle'?0:.54))<.004);
    assert.ok(samples.every(Number.isFinite));
    assert.ok(Math.abs(samples.at(-1))<.001);
  }
});
