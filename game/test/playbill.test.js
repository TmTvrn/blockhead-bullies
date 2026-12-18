import test from 'node:test';
import assert from 'node:assert/strict';
import {makePlaybill} from '../src/ui/playbill.js';

test('the three missing singers take the Arcade counter’s place on Crash Isles',()=>{
  const el={},bill=makePlaybill(el,null,8500);
  assert.equal(el.hidden,false);
  assert.match(el.innerHTML,/Missing voices/);
  assert.equal(el.innerHTML.match(/<svg /g).length,3);
  assert.doesNotMatch(el.innerHTML,/earned|008500/);
  bill.show('play');
  assert.match(el.innerHTML,/Arcade best<b>008500/);
  bill.show('story');
  assert.equal(el.hidden,true);
  bill.show('alley',15200);
  assert.equal(el.hidden,false);
  assert.match(el.innerHTML,/Missing voices/);
  bill.show('watch');
  assert.match(el.innerHTML,/015200/);
});

test('a win without gold still banks the final boss score exactly once',()=>{
  const el={},bill=makePlaybill(el,null);
  const stored=bill.win(30800,0);
  assert.deepEqual(JSON.parse(stored),{score:30800,golden:0});
  assert.equal(bill.win(30800,0),null);
  assert.match(el.innerHTML,/Boss best<b>030800/);
  assert.match(el.innerHTML,/0 of 3 gold notes/);
  const reload={};
  makePlaybill(reload,stored);
  assert.equal(reload.innerHTML,el.innerHTML);
});

test('score and gold improve independently, never pooling notes across wins',()=>{
  const el={},bill=makePlaybill(el,null);
  bill.win(24000,5);
  assert.equal(bill.win(23000,3),null);
  assert.equal(bill.win(24000,6),null);
  assert.deepEqual(JSON.parse(bill.win(30800,2)),{score:30800,golden:5});
  assert.equal(el.innerHTML.match(/class="earned"/g).length,2);
  assert.deepEqual(JSON.parse(bill.win(21000,7)),{score:30800,golden:7});
  assert.equal(el.innerHTML.match(/class="earned"/g).length,3);
  assert.equal(bill.win(30800,7),null);
});

test('invalid or incomplete records leave a fresh title and cannot replace a win',()=>{
  for(const raw of [null,'','null','[]','{','{}','{"score":100}','{"score":"500","golden":1}',
    '{"score":500,"golden":8}','{"score":1e999,"golden":0}']){
    const el={};
    makePlaybill(el,raw);
    assert.match(el.innerHTML,/Missing voices/);
  }
  const el={},bill=makePlaybill(el,null);
  bill.win(12000,1);
  const first=el.innerHTML;
  for(const score of [0,-1,1.1,1000000,Infinity,NaN,'50000'])assert.equal(bill.win(score,7),null);
  for(const mask of [-1,3.5,8,null,'7'])assert.equal(bill.win(20000,mask),null);
  assert.equal(el.innerHTML,first);
});

test('a tab finishing later keeps the higher score and best single set of notes',()=>{
  const here={},other=makePlaybill({},null),bill=makePlaybill(here,null);
  const high=other.win(31000,5);
  assert.equal(bill.win(28000,3,high),null);
  assert.match(here.innerHTML,/031000/);
  const gold=bill.win(30000,7,high);
  assert.deepEqual(JSON.parse(gold),{score:31000,golden:7});
  assert.deepEqual(JSON.parse(other.win(31500,2,gold)),{score:31500,golden:7});
});
