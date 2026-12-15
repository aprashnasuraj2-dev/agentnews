import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error plain JS Worker module
import {orderRoutes,requestDeadline,retryableStatus,MAX_DURABLE_DISPATCHES} from '../worker/inference-policy.js';
test('slow newsroom jobs use minute-scale deadlines',()=>{assert.equal(requestDeadline('analysis'),300000);assert.equal(requestDeadline('debate'),300000);assert.equal(requestDeadline('poem'),180000);assert.equal(MAX_DURABLE_DISPATCHES,3)});
test('fallback prefers another provider and model, without repeating failed route',()=>{const n={platform:'nvidia',model_id:'n'},g={platform:'groq',model_id:'g'},k={platform:'kilo',model_id:'k'};assert.deepEqual(orderRoutes([n,g,k],[{provider:'nvidia',model:'n'}]),[g,k,n]);assert.equal(retryableStatus(429),true);assert.equal(retryableStatus(599),true)});
