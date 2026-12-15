import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTimeline,packetScene,stageAt,stateAt,duration,particlesAt} from '../engine/arena/timeline';
import {PlaybackClock} from '../engine/arena/clock';
import {stories} from '../lib/data/stories';
test('timeline is deterministic and ordered',()=>{const a=makeTimeline(stories[0]),b=makeTimeline(stories[0]);assert.deepEqual(a,b);assert.equal(a.length,9);assert.equal(stageAt(duration,a),a.length);assert.equal(stageAt(0,a),0);assert.equal(stateAt('sankalak',1000,a),'working');assert.deepEqual(packetScene(2000),packetScene(2000));assert.equal(particlesAt(0).length,0)});
test('seek and replay clock clamp and reset',()=>{const c=new PlaybackClock();c.seek(999999);assert.equal(c.time,duration);c.seek(-1);assert.equal(c.time,0);c.tick(0,1,false);c.tick(100,1,false);assert.ok(c.time>0&&c.time<=100);c.pause();const p=c.time;c.tick(100000,1,false);assert.equal(c.time,p)});
