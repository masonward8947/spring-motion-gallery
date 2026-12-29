import test from 'node:test';
import assert from 'node:assert/strict';
import {integrate} from '../03_solution/spring.js';

test('underdamped, critical and overdamped springs converge',()=>{
 for(const damping of [12,20,40]){
   const cfg={mass:1,stiffness:100,damping};
   const s={x:0,v:0};
   integrate(s,1,5,cfg);
   assert.ok(Math.abs(s.x-1)<1e-5);
   assert.ok(Math.abs(s.v)<1e-4);
 }
});
test('integration is independent of frame partitioning',()=>{
 for(const damping of [12,20,40]){
  const cfg={mass:1,stiffness:100,damping};
  const a={x:.2,v:1.5},b={...a};
  integrate(a,1,.8,cfg);
  for(let i=0;i<80;i++)integrate(b,1,.01,cfg);
  assert.ok(Math.abs(a.x-b.x)<1e-9);
  assert.ok(Math.abs(a.v-b.v)<1e-9);
 }
});
test('invalid parameters are rejected',()=>{
 assert.throws(()=>integrate({x:0,v:0},1,.1,{mass:0,stiffness:100,damping:10}));
});
