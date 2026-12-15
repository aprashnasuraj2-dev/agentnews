'use client';
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){return <div className="resource-state" role="alert"><h2>सामग्री खोल्न सकिएन · Unable to load edition</h2><p>फेरि प्रयास गर्नुहोस्। Please try again.</p><button className="primary" onClick={reset}>फेरि प्रयास · Retry</button></div>}
