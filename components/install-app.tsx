'use client';
import Link from 'next/link';
import {useState,useSyncExternalStore} from 'react';
import {route} from '@/lib/i18n';
import {installationState,listenForInstallation,openNativeInstall,type InstallState} from '@/lib/pwa-install';
import {useEdition} from './preferences';
import styles from './install-app.module.css';
const serverState=():InstallState=>'checking';
const useInstallState=()=>useSyncExternalStore(listenForInstallation,installationState,serverState);

function InstallIcon(){return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v11m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>}
export function InstallAppLink(){
 const {lang}=useEdition(),state=useInstallState(),ne=lang==='ne',href=route(lang,'install');
 if(state==='installed')return null;
 return <Link className={styles.utility} href={href} prefetch={false} onClick={e=>{
  if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||state!=='native')return;
  e.preventDefault();
  void openNativeInstall().then(result=>{if(result==='unavailable')window.location.assign(href)});
 }}><InstallIcon/>{ne?'एप स्थापना':'Install app'}</Link>;
}
const devices=['ios','android','mac','desktop'] as const;
type Device=typeof devices[number];
const instructions:Record<Device,{title:[string,string];steps:[string[],string[]]}>={
 ios:{title:['iPhone वा iPad','iPhone or iPad'],steps:[
  ['यो पृष्ठ Safari मा खोल्नुहोस्।','Share थिचेर Add to Home Screen रोज्नुहोस्।','Open as Web App देखिएमा त्यसलाई खुला राख्नुहोस्, अनि Add थिच्नुहोस्।'],
  ['Open this page in Safari.','Tap Share, then Add to Home Screen.','If Open as Web App appears, leave it on and tap Add.']]},
 android:{title:['Android','Android'],steps:[
  ['यो पृष्ठ Chrome मा खोल्नुहोस्।','⋮ मेनुबाट Install app वा Add to Home screen रोज्नुहोस्।','Install वा Add थिचेर पुष्टि गर्नुहोस्।'],
  ['Open this page in Chrome.','In the ⋮ menu, choose Install app or Add to Home screen.','Tap Install or Add to confirm.']]},
 mac:{title:['Mac','Mac'],steps:[
  ['Safari मा File → Add to Dock रोज्नुहोस्, यदि विकल्प उपलब्ध छ भने।','Chrome वा Edge मा ठेगाना पट्टीको स्थापना चिह्न वा ब्राउजरको मेनु हेर्नुहोस्।'],
  ['In Safari, choose File → Add to Dock if available.','In Chrome or Edge, look for the install icon in the address bar or the app option in its menu.']]},
 desktop:{title:['Windows वा अन्य डेस्कटप','Windows or other desktop'],steps:[
  ['Chrome वा Edge मा यो पृष्ठ खोल्नुहोस्।','ठेगाना पट्टीको स्थापना चिह्न थिच्नुहोस्, वा ब्राउजरको मेनुमा Install वा Apps हेर्नुहोस्।','स्थापना विकल्प नदेखिए पृष्ठलाई बुकमार्क गरेर प्रयोग गर्न सक्नुहुन्छ।'],
  ['Open this page in Chrome or Edge.','Click the install icon in the address bar, or look for Install or Apps in the browser menu.','If there is no install option, you can still bookmark and use the website.']]},
};
export function InstallGuide(){
 const {lang}=useEdition(),state=useInstallState(),ne=lang==='ne',l=ne?0:1;
 const [message,setMessage]=useState('');
 const device=devices.find(d=>d===state)??'desktop';
 const render=(d:Device)=><ol>{instructions[d].steps[l].map(step=><li key={step}>{step}</li>)}</ol>;
 return <article className={styles.guide}>
  <header className={styles.intro}>
   <InstallIcon/>
   <p>{ne?'गृह स्क्रिनबाट सीधै':'From your Home Screen'}</p>
   <h1>{ne?'NepaliAiAgent स्थापना गर्नुहोस्':'Install NepaliAiAgent'}</h1>
   <p>{ne?'समाचार, विश्लेषण र साहित्य ब्राउजरको ट्याब नखोली पढ्नुहोस्। एप स्टोर वा खाता आवश्यक पर्दैन।':'Open your news, analysis and literature in an app window. No app store or account needed.'}</p>
   {state==='native'&&<button type="button" className={styles.native} onClick={()=>{void openNativeInstall().then(result=>setMessage(result==='dismissed'?(ne?'स्थापना रद्द भयो। पछि मेनुबाट फेरि प्रयास गर्न सक्नुहुन्छ।':'Installation dismissed. You can try again from the browser menu.'):result==='unavailable'?(ne?'अहिले स्थापना खुल्न सकेन। तलका चरण पालना गर्नुहोस्।':'The prompt did not open. Follow the steps below.'):'') )}}><InstallIcon/>{ne?'अहिले स्थापना गर्नुहोस्':'Install now'}</button>}
   {state==='installed'&&<p className={styles.installed} role="status">{ne?'यो एप स्थापना भइसकेको छ।':'The app is already installed.'}</p>}
   {message&&state!=='installed'&&<p role="status">{message}</p>}
  </header>
  {state!=='installed'&&<section className={styles.steps} aria-labelledby="install-steps">
   <h2 id="install-steps">{instructions[device].title[l]}</h2>{render(device)}
   <details><summary>{ne?'अन्य उपकरणका चरणहरू':'Steps for other devices'}</summary>{devices.filter(d=>d!==device).map(d=><section className={styles.other} key={d}><h3>{instructions[d].title[l]}</h3>{render(d)}</section>)}</details>
  </section>}
  <p className={styles.offline}>{ne?'इन्टरनेट नभए पहिले खोलिएको र उपकरणमा सुरक्षित भएको पृष्ठ मात्र उपलब्ध हुन सक्छ। नयाँ समाचारका लागि इन्टरनेट चाहिन्छ।':'Offline access is limited to pages already visited and cached on this device. New stories require an internet connection.'}</p>
 </article>
}
