import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error Worker JS module
import {stripHeadlinePublisherCredit} from '../worker/nepali-editorial.js';

test('publisher credit is removed from the headline without changing the event',()=>{
 const event='काठमाडौं महानगरपालिकाले सिंहदरबारका क्यान्टिनहरूको अनुगमन गर्‍यो';
 assert.equal(stripHeadlinePublisherCredit('अनलाइनखबरले रिपोर्ट गरेको अनुसार '+event,['Onlinekhabar']),event);
 assert.equal(stripHeadlinePublisherCredit('ABC News Australia ले रिपोर्ट गरेको अनुसार, '+event,['ABC News Australia']),event);
 assert.equal(stripHeadlinePublisherCredit('अनलाइनखबरका अनुसार, '+event),event);
 assert.equal(stripHeadlinePublisherCredit(event+' (स्रोत: अनलाइनखबर)'),event);
 assert.equal(stripHeadlinePublisherCredit('ए.बी.सी. न्युजका अनुसार, '+event,['ए.बी.सी. न्युज']),event);
});
test('substantive attribution and outlets that are themselves the story stay in the headline',()=>{
 for(const title of ['प्रहरीका अनुसार अर्का व्यक्ति पनि पक्राउ','अध्ययनको रिपोर्ट अनुसार वायु प्रदूषण बढेको देखियो','अनलाइनखबरले नयाँ कार्यालय खोल्यो','अदालतले प्रतिवेदन सार्वजनिक गर्‍यो'])assert.equal(stripHeadlinePublisherCredit(title),title);
});