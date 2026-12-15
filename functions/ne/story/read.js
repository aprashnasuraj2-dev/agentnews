import {renderSharedStory} from '../../../worker/story-share.js';
export const onRequest=({request,env,waitUntil,next})=>renderSharedStory({...env,ASSETS:{fetch:()=>next()}},request,{waitUntil});
