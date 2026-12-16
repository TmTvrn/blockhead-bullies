import test from 'node:test';
import assert from 'node:assert/strict';
import {ArcadeAudio} from './audio.js';

function studio(){
  const audio=new ArcadeAudio();
  audio.ctx={
    currentTime:5,
    createGain:()=>({connect(){},gain:{
      events:[],
      setTargetAtTime(value,t,delay){this.events.push([value,t,delay]);this.value=value}
    }}),
    createBuffer:(channels,length,rate)=>{
      assert.equal(channels,1);
      const data=new Float32Array(length);
      return {length,rate,getChannelData:()=>data};
    },
    createBufferSource:()=>({
      connect(channel){this.channel=channel},
      start(t){this.at=t},
      stop(t){this.off=t}
    })
  };
  audio.backing=audio.ctx.createGain();
  audio.master=audio.ctx.createGain();
  return audio;
}

test('each rescue joins the running score on the original beat in either gate order',()=>{
  const audio=studio();
  audio.singers(0);
  audio.music(true);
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
