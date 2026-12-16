export type NativeInstallEvent = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{outcome:'accepted'|'dismissed'}>;
};
type PwaWindow = Window & {__nepaliInstallPrompt?: NativeInstallEvent;__nepaliInstalled?: boolean};
type AppleNavigator = Navigator & {standalone?: boolean};
export type InstallState = 'checking'|'installed'|'native'|'ios'|'android'|'mac'|'desktop';
export const PWA_INSTALL_CHANGE = 'nepali-install-change';

// Register before hydration: some Chromium browsers emit this before React mounts.
export const pwaBootstrap = `(()=>{const w=window;w.addEventListener('beforeinstallprompt',e=>{if(typeof e.prompt!=='function')return;e.preventDefault();w.__nepaliInstallPrompt=e;w.dispatchEvent(new Event('nepali-install-change'))});w.addEventListener('appinstalled',()=>{delete w.__nepaliInstallPrompt;w.__nepaliInstalled=true;w.dispatchEvent(new Event('nepali-install-change'))})})()`;

export function installationState():InstallState {
  const w=window as PwaWindow,n=navigator as AppleNavigator,ua=n.userAgent||'';
  if(w.__nepaliInstalled||w.matchMedia('(display-mode: standalone)').matches||n.standalone===true)return 'installed';
  if(w.__nepaliInstallPrompt)return 'native';
  if(/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&n.maxTouchPoints>1))return 'ios';
  if(/Android/i.test(ua))return 'android';
  if(/Macintosh/i.test(ua))return 'mac';
  return 'desktop';
}
export function listenForInstallation(cb:()=>void){
  const mode=window.matchMedia('(display-mode: standalone)');
  window.addEventListener(PWA_INSTALL_CHANGE,cb);
  mode.addEventListener('change',cb);
  return ()=>{window.removeEventListener(PWA_INSTALL_CHANGE,cb);mode.removeEventListener('change',cb)};
}
export async function openNativeInstall():Promise<'accepted'|'dismissed'|'unavailable'> {
  const w=window as PwaWindow,event=w.__nepaliInstallPrompt;
  if(!event)return 'unavailable';
  // Use the stored event once, directly inside the reader's gesture.
  delete w.__nepaliInstallPrompt;
  try{
    await event.prompt();
    const {outcome}=await event.userChoice;
    if(outcome==='accepted')w.__nepaliInstalled=true;
    return outcome;
  }catch{return 'unavailable'}
  finally{w.dispatchEvent(new Event(PWA_INSTALL_CHANGE))}
}
