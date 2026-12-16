// Browser-only, sandboxed visual; source based on the supplied Nepali-Agentic-Newsroom-live.html.
export const agentArenaDocument = String.raw`<!DOCTYPE html>
<html lang="ne">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<!-- Standalone network guard. When integrating into an existing site, retain its own CSP and do not paste this tag into the host document. -->
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; img-src data:; font-src data:;">
<meta name="description" content="Browser-only interactive Nepali AI newsroom visual prototype. No requests or inference.">
<title>एजेन्ट एरिना — Nepali Agentic Newsroom</title>
<style>
/* ==============================================================
   NEPALI AGENTIC NEWSROOM | self-contained UI prototype
   Design: Himalayan observatory + editorial operations floor.
   No remote fonts, images, frameworks, timers that fetch, or APIs.
   ============================================================== */
:root{
 --ink:#e7edf0; --muted:#8fa6ad; --dim:#66828a; --gold:#e4c28c; --aqua:#65e8cf;
 --panel:#102328; --line:#2c4348; --deep:#081719; --serif:"Noto Serif Devanagari","Mangal",serif;
 --sans:"Noto Sans Devanagari","Nirmala UI","Mangal",system-ui,sans-serif;
 --mono:"Cascadia Code","SFMono-Regular",Consolas,monospace;
}
*{box-sizing:border-box}
body{margin:0;background:#081517;color:var(--ink);font-family:var(--sans);font-size:14px}
button,select{font:inherit}
button{cursor:pointer}
button:focus-visible,select:focus-visible{outline:2px solid var(--aqua);outline-offset:4px}
.shell{max-width:1630px;margin:auto;padding:24px clamp(12px,3vw,44px) 28px}
.masthead{display:flex;align-items:center;justify-content:space-between;gap:22px;margin-bottom:16px}
.brand{display:flex;gap:13px;align-items:center}
.brandmark{width:48px;height:48px;position:relative;background:linear-gradient(150deg,#bb925c,#e4c28c);border-radius:12px;color:#15282b;display:grid;place-items:center;box-shadow:0 0 35px #caa46720;flex:none}
.brandmark:before{content:"";position:absolute;border:1px solid #233c39;inset:5px;border-radius:8px;opacity:.65}
.brandmark:after{content:"";position:absolute;width:17px;height:17px;border:1.5px solid #233c39;transform:rotate(45deg);border-radius:3px}
.brandmark b{font-family:var(--mono);font-size:12px;z-index:1}
h1{font-family:var(--serif);font-size:clamp(25px,3vw,37px);letter-spacing:-.045em;margin:0;line-height:1.22;color:#f5eddb}
.eyebrow{font:600 10px/1.4 var(--mono);text-transform:uppercase;letter-spacing:.14em;color:var(--gold)}
.head-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.pill{border:1px solid #3c5653;border-radius:999px;padding:8px 11px;font-family:var(--mono);font-size:10px;color:#b9e8d9;white-space:nowrap;background:#16312e;display:flex;gap:7px;align-items:center}
.dot{height:7px;width:7px;border-radius:100%;background:var(--aqua);box-shadow:0 0 12px var(--aqua);display:inline-block}
.control{
 display:inline-flex;align-items:center;justify-content:center;gap:7px;border:1px solid #334b50;border-radius:9px;
 padding:9px 13px;color:#dfe9e7;background:#14292d;min-height:38px;font-size:12px;font-weight:600;
 transition:background .2s,border-color .2s
}
.control:hover{background:#233b3c;border-color:#69827d}
.control[aria-pressed="true"]{border-color:#c9aa78;color:var(--gold);background:#3d3425}
.control i{font-style:normal;font-family:var(--mono)}
.tabs{display:flex;gap:6px;border-top:1px solid #253c40;border-bottom:1px solid #253c40;padding:7px 0;margin-bottom:14px}
.tab{background:none;color:#9eb3b7;border:1px solid transparent;border-radius:8px;padding:10px 16px;min-height:44px;display:flex;align-items:center;gap:10px;font-weight:600;flex:1;justify-content:center}
.tab .tab-symbol{font:16px var(--mono);color:#789b99}
.tab[aria-selected=true]{background:linear-gradient(100deg,#30372b,#242f2b);border-color:#987c51;color:#f0dcb4}
.tab[aria-selected=true] .tab-symbol{color:#e6c38c}
.tab:hover:not([aria-selected=true]){background:#16292c}
.workspace{display:grid;grid-template-columns:minmax(0,1fr) 286px;gap:13px}
.arena{border:1px solid #395459;border-radius:15px;overflow:hidden;background:#0b2226;box-shadow:0 16px 55px #0006;position:relative;min-width:0}
.stagebar{display:flex;align-items:center;justify-content:space-between;padding:11px 14px;background:#132c30;border-bottom:1px solid #3b5355;gap:8px;flex-wrap:wrap}
.stagebar strong{font-size:12px;letter-spacing:.025em}
.stagebar small{font:10px var(--mono);color:#9cc3bb}
.stage-status{display:flex;align-items:center;gap:8px;color:#b4c7c7;font-size:11px}
.stage-status .dot{width:6px;height:6px}
.visual{position:relative;line-height:0;background:#11272c;overflow:hidden;isolation:isolate}
canvas{display:block;width:100%;height:auto;aspect-ratio:1120/690}
#backdrop{position:absolute;inset:0;width:100%;height:100%}
#arenaCanvas{position:relative;z-index:1}
.hotspots{position:absolute;inset:0;z-index:2;pointer-events:none}
.hotspot{position:absolute;background:transparent;border:1px solid transparent;border-radius:12px;pointer-events:auto;color:transparent;transform:translate(-50%,-50%);width:23%;height:26%;transition:border-color .15s}
.hotspot:hover{border-color:#65e8cf44;background:#65e8cf08}
.hotspot:focus-visible{outline:2px solid #65e8cf}
.hotspot[aria-pressed=true]{border:1px solid #e3bf8766;background:#c7a66c07}
.footerbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:10px 13px;background:#11272a;border-top:1px solid #375055}
.legend{display:flex;gap:14px;flex-wrap:wrap;color:#a3b6b8;font-size:10px}
.legend span{display:flex;gap:5px;align-items:center}
.swatch{width:14px;height:3px;border-radius:2px;background:#68e3ce;box-shadow:0 0 8px #68e3ce77}
.swatch.gold{background:#e2b977;box-shadow:0 0 8px #e2b97777}
.swatch.purple{background:#c6a4fa;box-shadow:0 0 8px #c6a4fa77}
.mini-meta{font:10px var(--mono);color:#89a6a8}
.sidebar{background:linear-gradient(165deg,#172c2e,#0e2125);border:1px solid #385052;border-radius:15px;padding:15px;display:flex;flex-direction:column;gap:14px;min-width:0}
.section-label{font:600 10px var(--mono);letter-spacing:.12em;color:#a3b9b8;text-transform:uppercase}
.inspector-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.stage-chip{color:var(--gold);font:10px var(--mono);border:1px solid #62543c;padding:4px 7px;border-radius:5px;background:#3d3221}
.taskcard{border:1px solid #3c5353;border-radius:11px;padding:12px;background:linear-gradient(150deg,#233a39,#152b2e)}
.task-title{font-family:var(--serif);font-size:21px;line-height:1.4;margin:7px 0 0;color:#f2e6cd}
.task-model{color:#accac5;font:11px var(--mono);margin:4px 0 11px}
.role-text{color:#b5c8c6;font-size:12px;line-height:1.7;margin:0 0 10px}
.progress{height:4px;border-radius:20px;overflow:hidden;background:#304441}
.progress>div{height:100%;background:linear-gradient(90deg,#54958d,#e4c28c);width:0;transition:width .25s linear}
.progress-caption{display:flex;align-items:center;justify-content:space-between;color:#91aaa6;font:10px var(--mono);margin-top:7px}
.transfer{padding:11px 0 0;border-top:1px solid #35494b}
.transfer-names{display:flex;align-items:center;gap:8px;margin-top:8px;color:#e4ebdc;font:600 11px var(--mono)}
.transfer-names{flex-wrap:wrap;overflow-wrap:anywhere;font-size:10px}.task-model{overflow-wrap:anywhere}.stage-item span:last-child{font-family:var(--mono);font-size:9px;text-align:right;max-width:46%;overflow-wrap:anywhere}.transfer-names .arrow{color:#69e8ce;font-size:16px}
.packet{margin-top:9px;border:1px solid #39635e;background:#102725;color:#86e9ca;border-radius:8px;padding:9px;font:11px/1.6 var(--mono);overflow:hidden;word-break:break-all}
.packet small{display:block;color:#94aea7;font-size:9px;word-break:normal;margin-bottom:2px}
.nextstep{font-size:11px;line-height:1.6;color:#9eb4b2;margin:8px 0 0}
.stage-list{display:flex;flex-direction:column;gap:4px}
.stage-item{width:100%;display:flex;align-items:center;justify-content:space-between;gap:7px;background:none;border:1px solid transparent;text-align:left;padding:6px 8px;color:#9ab0ad;border-radius:7px;font-size:11px}
.stage-item strong{font-weight:600;font-size:12px;color:#cecdbe}
.stage-item .indicator{flex-shrink:0;width:7px;height:7px;border-radius:50%;background:#435956}
.stage-item.active{background:#25382f;border-color:#6a6445;color:#e2c797}
.stage-item.active .indicator{background:#e2c797;box-shadow:0 0 9px #e2c797}
.stage-item.completed .indicator{background:#6fe0bf}
.stage-item[aria-pressed=true]{border-color:#527e78}
.stage-item:hover{background:#233a3a}
.footnote{margin-top:auto;border-top:1px solid #344b4d;padding-top:10px;color:#98ada8;font-size:11px;line-height:1.65}
.footnote strong{color:#dfd7bd}
.below{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:13px;color:#8da5a7;font-size:11px;line-height:1.6}
.below p{margin:0}
.mode-notice{color:#d5c6a8}
.mode-notice b{color:#e3c897}
@media (min-width:1500px){.workspace{grid-template-columns:minmax(0,1fr) 315px}.sidebar{padding:18px}.stage-item{padding:8px}.task-title{font-size:24px}}
@media (max-width:1050px){.workspace{grid-template-columns:minmax(0,1fr) 245px}.sidebar{padding:11px;gap:11px}.head-controls .pill{display:none}.legend{gap:8px}.stage-item{padding:4px 5px}}
@media (max-width:800px){.shell{padding:13px 10px 22px}.masthead{flex-wrap:wrap;gap:12px}.head-controls{justify-content:flex-start}.workspace{grid-template-columns:1fr}.sidebar{display:grid;grid-template-columns:1fr 1fr;align-items:start}.inspector-top,.footnote{grid-column:1/-1}.stage-list{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.stage-item{padding:7px}.stage-item strong{font-size:11px}.stage-item span:last-child{display:inline}.tab{padding:8px 5px;font-size:12px;gap:5px}.stagebar{padding:9px 10px}.footerbar{padding:9px}.control{padding:8px 10px}.legend{font-size:9px}}
@media (max-width:430px){.sidebar{grid-template-columns:1fr}.stage-list{grid-template-columns:repeat(2,minmax(0,1fr))}.taskcard,.transfer{grid-column:1/-1}.tab-symbol{display:none}.brandmark{width:40px;height:40px}.stagebar small{display:none}.mini-meta{display:none}}
@media (prefers-reduced-motion:reduce){*,*:before,*:after{transition:none!important;scroll-behavior:auto!important}}
.arena{box-shadow:0 0 0 1px #65e8cf33,0 0 60px #34d8b926,0 20px 60px #0008}
.ops{padding:9px 13px;border-top:1px solid #375055;background:#050f11;font:11px/1.75 var(--mono);color:#8fe8cf}
.ops-head{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;color:var(--gold)}
.ops-log{height:116px;overflow:hidden;white-space:nowrap}.ops-log div{overflow:hidden;text-overflow:ellipsis}
.ops-log div:first-child{color:#eafff8;background:#65e8cf14}.ops-hex{color:#3f8f80;white-space:nowrap;overflow:hidden}
/* Embedded adaptation only: no new visible copy or network assets. */
html{overflow:hidden}
.shell{padding-inline:clamp(10px,2vw,26px)}
@media(max-width:800px){.head-controls .pill{display:flex}.head-controls{margin-left:auto}.masthead{gap:8px}}
@media(max-width:430px){.head-controls{margin-left:0}.head-controls .pill{padding:5px 8px}}
</style>
</head>
<body>
<main class="shell" id="newsroom">
  <header class="masthead">
    <div class="brand">
      <div class="brandmark" aria-hidden="true"><b>AI</b></div>
      <div><div class="eyebrow">NEPALI AI NEWSROOM</div><h1>एजेन्ट एरिना</h1></div>
    </div>
    <div class="head-controls">
      <div class="pill" id="modePill"><span class="dot"></span><span id="modeText">LOCAL SIMULATION</span></div>
    </div>
  </header>
  <nav class="tabs" role="tablist" aria-label="कक्ष चयन">
    <button class="tab" id="tab-news" role="tab" aria-controls="arena" aria-selected="true" data-mode="news"><span class="tab-symbol">▤</span> समाचारकक्ष</button>
    <button class="tab" id="tab-literature" role="tab" aria-controls="arena" aria-selected="false" data-mode="literature"><span class="tab-symbol">✦</span> साहित्य र सिर्जना</button>
    <button class="tab" id="tab-debate" role="tab" aria-controls="arena" aria-selected="false" data-mode="debate"><span class="tab-symbol">⇄</span> बहस कक्ष</button>
  </nav>
  <div class="workspace">
    <section id="arena" class="arena" role="tabpanel" aria-labelledby="tab-news">
      <div class="stagebar">
        <div class="stage-status"><span class="dot"></span><strong id="roomTitle">समाचारकक्ष · सम्पादकीय प्रवाह</strong></div>
        <small id="engineStatus">HTML5 CANVAS · OFFLINE RENDER</small>
      </div>
      <div class="visual">
        <canvas id="backdrop" width="1120" height="690" aria-hidden="true"></canvas>
        <canvas id="arenaCanvas" width="1120" height="690" aria-label="छवटा एजेन्टहरू काम गर्ने र सूचना आदानप्रदान गर्ने चित्रात्मक समाचारकक्ष"></canvas>
        <div id="hotspots" class="hotspots" aria-label="एजेन्टहरू"></div>
      </div>
      <div class="footerbar">
        <div class="legend"><span><i class="swatch"></i> स्रोत / तथ्य</span><span><i class="swatch gold"></i> सम्पादकीय हस्तान्तरण</span><span><i class="swatch purple"></i> आलोचना / पुनःजाँच</span></div>
        <div class="mini-meta">0 EXTRA REQUESTS · 0 AI CALLS</div>
      </div>
      <div class="ops"><div class="ops-head"><span id="opsTitle"></span><span id="opsStats"></span></div><div id="opsLog" class="ops-log"></div><div id="opsHex" class="ops-hex" aria-hidden="true"></div></div>
    </section>
    <aside class="sidebar" aria-label="सम्पादकीय चरण">
      <div class="inspector-top"><span class="section-label">EDITORIAL FLOW</span><span id="stageChip" class="stage-chip">01 / 06</span></div>
      <div class="taskcard">
        <div class="section-label" id="inspectorLabel">हालको चरण</div>
        <h2 class="task-title" id="roleTitle">स्रोत सङ्कलक</h2>
        <div class="task-model" id="roleModel">Gemini 2.5 Flash · Illustrative persona</div>
        <p class="role-text" id="roleDesc"></p>
        <div class="progress" role="progressbar" id="progressTrack" aria-labelledby="progressLabel" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div id="progressBar"></div></div>
        <div class="progress-caption"><span id="progressLabel">दृश्य प्रगति</span><span id="percent">0%</span></div>
      </div>
      <div class="transfer">
        <div class="section-label">DATA HANDOFF</div>
        <div class="transfer-names"><span id="fromModel">Gemini 2.5 Flash</span><span class="arrow">→</span><span id="toModel">DeepSeek-R1</span></div>
        <div class="packet"><small id="packetLabel">ILLUSTRATIVE PACKET · SOURCE</small><span id="packetBits">01101100 01010100 01101010</span></div>
        <p class="nextstep" id="handoffDesc"></p>
      </div>
      <div class="stage-list" id="stageList" aria-label="एजेन्टको क्रम"></div>
      <div class="footnote" id="modeNote"><strong>दृश्य सिमुलेशन</strong> — यो वास्तविक एजेन्ट चलिरहेको प्रमाण होइन। नाम, चाल र डेटा प्रवाह उदाहरणात्मक हुन्; ब्राउजरमै तयार हुन्छन्।</div>
    </aside>
  </div>
  <footer class="below">
    <p class="mode-notice"><b>स्थानीय दृश्य</b> · कुनै API अनुरोध, AI inference वा background polling छैन।</p>
    <p>एजेन्टमा क्लिक गरेर उसको भूमिका हेर्नुहोस्।</p>
  </footer>
</main>
<script>
/* ==========================================================================
   ARCHITECTURE
   1. A static backdrop (one paint on init/resize).
   2. A bounded dynamic canvas, shared animation clock; no CSS asset loads.
   3. DEMO mode (synthetic only) or EVENT mode (host supplies existing facts).
   4. Host adapter: window.NepaliArena.setSnapshot(snapshot); no fetch inside.
   5. Load no external resources. No service worker, network, analytics, AI.
   ========================================================================= */
(() => {
'use strict';
const W=1120,H=690;
const $=id=>document.getElementById(id);
const canvas=$('arenaCanvas'), backdrop=$('backdrop');
const ctx=canvas.getContext('2d'), bg=backdrop.getContext('2d',{alpha:false});
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{ t=clamp(t,0,1);return t*t*(3-2*t); };
const colors={source:'#62e3cb',edit:'#e6bc80',review:'#c8a2f5'};
const font='"Noto Sans Devanagari","Nirmala UI","Mangal",sans-serif';
const mono='"Cascadia Code",Consolas,monospace';
const pos=[
 {x:206,y:320},{x:560,y:320},{x:914,y:320},
 {x:914,y:555},{x:560,y:555},{x:206,y:555}
];
const PERSONAS=[
 {model:'Gemini 2.5 Flash',color:'#79bbef',skin:'#ca926d',hat:'dhaka',symbol:'✦'},
 {model:'DeepSeek-R1',color:'#72d9e6',skin:'#b47c59',hat:'sherpa',symbol:'≈'},
 {model:'GPT-4o',color:'#70e1b4',skin:'#cf9a71',hat:'tamang',symbol:'◎'},
 {model:'Claude 3.7 Sonnet',color:'#e9a975',skin:'#d5a284',hat:'tharu',symbol:'✳'},
 {model:'Llama 3.3 70B',color:'#b9acf3',skin:'#b78969',hat:'dhaka',symbol:'∞'},
 {model:'Grok-3',color:'#d5d9dc',skin:'#bd895e',hat:'black',symbol:'×'}
];
const ROOMS={
 news:{title:'समाचारकक्ष · सम्पादकीय प्रवाह',roles:[
  ['स्रोत सङ्कलक','सार्वजनिक स्रोतबाट समाचार सङ्कलन, मूल स्रोतको पहिचान र दोहोरिएको समाचार छुट्याउने।','स्रोत लिङ्क र मेटाडाटा','SOURCE'],
  ['तथ्य जाँचकर्ता','दाबीलाई प्राथमिक स्रोत र स्वतन्त्र प्रमाणसँग तुलना गर्ने; अपुष्ट तथ्य स्पष्ट छुट्याउने।','सत्यापन गरिएका दाबी','VERIFY'],
  ['विश्लेषक','समाचारको कारण, परिणाम, सन्दर्भ र दीर्घकालीन प्रभाव छुट्टाछुट्टै विश्लेषण गर्ने।','सन्दर्भ र विश्लेषण','ANALYZE'],
  ['लेखक','प्रमाण र विश्लेषणको आधारमा स्पष्ट, सम्मानजनक नेपालीमा विस्तृत समाचार तयार गर्ने।','मस्यौदा र प्रमाण','DRAFT'],
  ['आलोचक','अपूर्णता, सम्भावित पूर्वाग्रह, विरोधाभास र गलत निष्कर्षको पुनःजाँच गर्ने।','सुधार र आपत्ति','REVIEW'],
  ['सम्पादक','स्रोत, तथ्य, भाषा र सम्पादकीय मापदण्ड मिलेको छ कि छैन अन्तिम समीक्षा गर्ने।','प्रकाशनका लागि स्वीकृत सामग्री','PUBLISH']]},
 literature:{title:'साहित्य र सिर्जना · सर्जनात्मक प्रवाह',roles:[
  ['प्रेरणा सङ्कलक','प्रकृति, समाज र संस्कृतिबाट सिर्जनाका विषय सङ्कलन गर्ने।','विषय र प्रेरणा','INSPIRE'],
  ['सन्दर्भ अध्ययन','ऐतिहासिक र सांस्कृतिक सन्दर्भको शुद्धता तथा संवेदनशीलता जाँच्ने।','सन्दर्भ नोट','RESEARCH'],
  ['कल्पनाकार','बिम्ब, शैली र भावनात्मक संरचना अन्वेषण गर्ने।','सिर्जनात्मक रूपरेखा','CONCEPT'],
  ['कवि','मौलिक नेपाली कविता वा साहित्यिक मस्यौदा रचना गर्ने।','साहित्यिक मस्यौदा','COMPOSE'],
  ['समालोचक','लय, बिम्ब, मौलिकता र अर्थको समीक्षा गर्ने।','समालोचना','CRITIQUE'],
  ['साहित्य सम्पादक','भाषा र संरचना परिष्कृत गरी प्रकाशनयोग्य बनाउने।','अन्तिम सिर्जना','CURATE']]},
 debate:{title:'बहस कक्ष · प्रमाणमा आधारित संवाद',roles:[
  ['विषय संयोजक','सार्वजनिक चासोको प्रश्न र स्पष्ट बहस सीमा तय गर्ने।','मुख्य प्रश्न','QUESTION'],
  ['प्रमाण खोजकर्ता','दाबी समर्थन र खण्डन गर्न सक्ने प्रमाण छुट्याउने।','प्रमाण सङ्ग्रह','EVIDENCE'],
  ['पक्ष प्रस्तुतकर्ता','प्रमाणमा आधारित सबैभन्दा बलियो तर्क प्रस्तुत गर्ने।','पक्षको तर्क','ARGUE'],
  ['प्रतिपक्ष','तर्कको मान्यता, विरोधाभास र वैकल्पिक दृष्टिकोण जाँच्ने।','प्रतितर्क','REBUT'],
  ['आलोचक','दुवै पक्षको प्रमाण, निष्पक्षता र तर्कको समीक्षा गर्ने।','मूल्याङ्कन','EVALUATE'],
  ['निष्कर्ष संयोजक','सहमति, मतभेद र बाँकी प्रश्न स्पष्ट राखेर निष्कर्ष तयार गर्ने।','सन्तुलित निष्कर्ष','SYNTHESIZE']]}
};
const STAGE_MS=7400;
let mode='news', stage=0, selected=-1, elapsed=0, visualTime=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches, lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches, eventMode=false, eventSnapshot=null;
let last=performance.now(), raf=0, lastPaint=-1, lastDOM=-1, visible=!document.hidden, onScreen=true, hostVisible=window.parent===window;
let pixelRatio=1, revision=0;
// Bounded particles generated deterministically; no ever-growing queue.
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
let rand=rng(414); const stars=Array.from({length:80},()=>[rand()*W,rand()*175,rand()*1.4+.25,rand()]);
let randRain=rng(109); const dataStreams=Array.from({length:24},(_,i)=>({x:30+randRain()*1060,y:192+randRain()*470,phase:randRain(),speed:.07+randRain()*.11,seq:Array.from({length:9},()=>randRain()>.5?'1':'0').join('')}));
function round(c,x,y,w,h,r=8){c.beginPath();c.roundRect(x,y,w,h,r);}
function poly(c,p,fill,stroke,lw=1){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}}
function line(c,x1,y1,x2,y2,col,w=1){c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function ellipse(c,x,y,rx,ry,col){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fillStyle=col;c.fill()}
function rect(c,x,y,w,h,r,fill,stroke){round(c,x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}}
function txt(c,t,x,y,size,color,align='center',weight=500,face=font,maxWidth=null){c.fillStyle=color;c.font=weight+' '+size+'px '+face;c.textAlign=align;c.textBaseline='middle';if(maxWidth===null)c.fillText(t,x,y);else c.fillText(t,x,y,maxWidth)}
function grad(c,x1,y1,x2,y2,stops){const g=c.createLinearGradient(x1,y1,x2,y2);stops.forEach(([p,v])=>g.addColorStop(p,v));return g}
function glow(c,x,y,r,col,alpha=.2){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.save();c.globalAlpha=alpha;ellipse(c,x,y,r,r,g);c.restore()}
function mountain(c,base,peak,shape,fill){poly(c,[[0,base],...shape,[W,base]],fill)}
function temple(c,x,y,s=1){
 c.save();c.translate(x,y);c.scale(s,s);
 // Bhimeshwar-inspired pagoda silhouette: stylized, not a documentary model.
 ellipse(c,0,5,97,12,'#071b20aa');
 for(let j=0;j<3;j++){rect(c,-91+j*6,-j*6,182-j*12,7,1,['#a79578','#86735a','#baae91'][j]);line(c,-89+j*6,-j*6,89-j*6,-j*6,'#d5c29b',.9)}
 rect(c,-63,-80,126,67,2,'#72513c','#a3825d');
 for(let j=0;j<7;j++){line(c,-62,-77+j*8,62,-77+j*8,'#ad85604a'); for(let k=0;k<7;k++){let xx=-62+k*20+(j%2)*10;if(xx<62)line(c,xx,-77+j*8,xx,-69+j*8,'#ad85604a')}}
 for(let a of [-49,-24,24,49]){rect(c,a-3,-75,6,65,0,'#2c2b29','#bb9867');}
 rect(c,-17,-65,34,51,2,'#192626','#d9a35e');rect(c,-11,-60,22,43,1,'#b46f45');line(c,0,-60,0,-17,'#ead0a2',1)
 poly(c,[[-91,-79],[-59,-101],[0,-118],[59,-101],[91,-79],[76,-72],[-76,-72]],'#312f2a','#b89258',1.4);
 for(let i=-8;i<=8;i++){line(c,0,-116,i*10,-79,'#ad8853aa',.8)}
 rect(c,-42,-132,84,16,2,'#855c43');
 poly(c,[[-58,-133],[-36,-149],[0,-160],[36,-149],[58,-133],[48,-126],[-48,-126]],'#38342b','#bc9358',1.3);
 for(let i=-5;i<=5;i++)line(c,0,-159,i*10,-133,'#b68c51aa',.8);
 line(c,0,-160,0,-177,'#d9ae68',2);ellipse(c,0,-177,3,3,'#e7c27e');
 c.restore()
}
function drawBackdrop(){
 bg.setTransform(pixelRatio,0,0,pixelRatio,0,0);
 const c=bg;
 c.fillStyle=grad(c,0,0,0,H,[[0,'#26434d'],[.25,'#233940'],[.42,'#132c33'],[1,'#0c2025']]);c.fillRect(0,0,W,H)
 // Panoramic Charikot-inspired skyline; dawn light, snow peaks and terraced hills.
 c.save();c.beginPath();c.rect(12,12,W-24,184);c.clip();
 c.fillStyle=grad(c,0,0,0,200,[[0,'#113745'],[.6,'#769397'],[1,'#c5a77c']]);c.fillRect(0,0,W,200);
 stars.forEach(([x,y,s,o])=>{if(y<110)ellipse(c,x,y,s,s,'rgba(226,236,213,'+(o*.4)+')')});
 glow(c,920,63,150,'#f8cc86',.4);ellipse(c,947,63,25,25,'#ead1a0');
 mountain(c,188,0,[[0,147],[90,112],[158,130],[253,67],[302,91],[341,44],[396,114],[435,95],[500,133],[567,83],[639,150],[750,107],[820,129],[940,100],[1120,142]],'#4b727b');
 mountain(c,186,0,[[0,178],[48,156],[115,171],[207,122],[274,78],[320,32],[365,80],[400,62],[453,10],[500,64],[530,99],[590,132],[670,162],[745,158],[828,180]],'#bacacf');
 poly(c,[[207,122],[274,78],[320,32],[365,80],[400,62],[453,10],[500,64],[530,99],[580,132],[499,108],[468,80],[456,45],[438,86],[412,97],[399,75],[369,107],[347,91],[319,44],[313,81],[285,108],[264,107]],'#edf1e5');
 poly(c,[[320,32],[365,80],[400,62],[376,107],[348,121],[322,80]],'#809da9');
 poly(c,[[453,10],[500,64],[530,99],[580,132],[518,118],[479,85],[453,45]],'#7a9aa8');
 for(let [a,b,d,e] of [[303,70,289,111],[450,49,430,90],[502,83,539,112],[369,84,379,100]])line(c,a,b,d,e,'#fff9e8b0',1.8)
 mountain(c,195,0,[[0,144],[84,137],[155,156],[245,139],[336,171],[456,133],[530,160],[619,151],[701,128],[790,150],[886,139],[965,160],[1038,127],[1120,143]],'#355c5e');
 mountain(c,198,0,[[0,168],[95,156],[164,169],[237,155],[339,176],[451,167],[559,181],[647,151],[759,169],[851,157],[927,175],[1032,151],[1120,176]],'#25494b');
 for(let x=25;x<1000;x+=32){let y=179+Math.sin(x*.017)*9;line(c,x,y,x+20,y-5,'#c3a76b22',1)}
 // Subtle prayer flags across the temple side.
 c.beginPath();c.moveTo(746,55);c.quadraticCurveTo(885,92,1094,41);c.strokeStyle='#c4b184';c.lineWidth=1;c.stroke();
 for(let i=0;i<13;i++){let t=i/12;let x=lerp(746,1094,t),y=(1-t)*(1-t)*55+2*(1-t)*t*92+t*t*41;poly(c,[[x,y],[x+13,y+1],[x+7,y+12]],['#e5ad66','#c9756a','#719a96','#dfd6ba'][i%4])}
 temple(c,916,192,.95);
 // Interior window lower sill and structural mullions.
 c.restore();
 rect(c,10,10,W-20,187,4,null,'#ac8b5c');
 for(let x of [13,205,570,727,1107]){rect(c,x-3,12,7,181,0,'#203538','#9b7e59');line(c,x,15,x,189,'#d6bf8540',1.5)}
 rect(c,15,191,W-30,10,2,'#604b36','#b69769');
 rect(c,14,201,W-28,6,2,'#263638');
 // Architectural floor with vanishing grid, edge light and inlaid rug.
 c.fillStyle=grad(c,0,206,0,H,[[0,'#30464b'],[.3,'#20383d'],[1,'#10272b']]);c.fillRect(0,207,W,H-207);
 const vanX=W/2, vanY=177;
 for(let i=-11;i<=11;i++){let floorX=vanX+i*126;line(c, vanX+(floorX-vanX)*.13,207,floorX,H,'#67888b22',1)}
 for(let i=0;i<=15;i++){let t=i/15;let y=207+Math.pow(t,1.75)*(H-207);line(c,0,y,W,y,'#76939723',1)}
 poly(c,[[518,209],[602,209],[679,H],[441,H]],'#553d36','#a98961',1.4);
 poly(c,[[530,209],[590,209],[663,H],[457,H]],'#76503f','#ceaa6f45',1);
 for(let i=0;i<8;i++){let t=(i+.7)/8;let yy=209+t*(H-209);let width=20+t*30;let hh=8+t*5;poly(c,[[560-width,yy],[560,yy-hh],[560+width,yy],[560,yy+hh]],'#c7a57488','#d3b27b95',1);poly(c,[[560-width*.45,yy],[560,yy-hh*.45],[560+width*.45,yy],[560,yy+hh*.45]],'#243d40')}
 // Brass edge details and stone columns.
 for(let x of [15,W-15]){
  rect(c,x-6,209,12,135,2,'#273b3b','#9f805b');rect(c,x-9,207,18,9,1,'#c0a16e');rect(c,x-10,335,20,9,1,'#745f40');
 }
 // Soft ambient pools and visual vignette.
 glow(c,170,350,220,'#7bb8b7',.09);glow(c,940,340,220,'#75b5b6',.08);
 const v=c.createRadialGradient(560,380,220,560,380,690);v.addColorStop(0,'transparent');v.addColorStop(1,'#06171e99');c.fillStyle=v;c.fillRect(0,205,W,H-205);
 // Quiet lower safety strip.
 rect(c,0,H-8,W,8,0,'#091b20');line(c,0,H-8,W,H-8,'#9d82545c',1);
}
/* Data paths are logical, not a visualization of real bandwidth. */
const routes=pos.map((p,i)=>{
 const n=pos[(i+1)%6];
 if(p.y===n.y){
  let dir=Math.sign(n.x-p.x);
  return {a:[p.x+dir*114,p.y+1],b:[n.x-dir*114,n.y+1],q:[(p.x+n.x)/2,p.y-53],color:i===4?'review':i===0||i===1?'source':'edit'};
 }
 if(i===2)return {a:[p.x+101,p.y+48],b:[n.x+101,n.y-52],q:[p.x+157,(p.y+n.y)/2],color:'edit'};
 return {a:[p.x-101,p.y-52],b:[n.x-101,n.y+50],q:[p.x-157,(p.y+n.y)/2],color:'source'};
});
function curve(r,t){const a=1-t;return [a*a*r.a[0]+2*a*t*r.q[0]+t*t*r.b[0],a*a*r.a[1]+2*a*t*r.q[1]+t*t*r.b[1]]}
function drawRoute(c,r,active,t,type){
 const color=colors[type||r.color];
 c.save();
 c.beginPath();c.moveTo(...r.a);c.quadraticCurveTo(...r.q,...r.b);
 c.strokeStyle=active?color:'#83b5b42e';c.lineWidth=active?1.7:1;
 if(active){c.shadowColor=color;c.shadowBlur=9;c.globalAlpha=.75}else c.setLineDash([4,7]);
 c.stroke();c.shadowBlur=0;c.setLineDash([]);c.globalAlpha=1;
 // Direction chevrons and luminous packet bodies.
 for(let k=0;k<3;k++){let p=.25+k*.23;let [x,y]=curve(r,p),[xx,yy]=curve(r,p+.012);let ang=Math.atan2(yy-y,xx-x);
  c.save();c.translate(x,y);c.rotate(ang);
  c.globalAlpha=active?.8:.18;line(c,-5,-4,0,0,color,1.3);line(c,0,0,-5,4,color,1.3);c.restore();
 }
 if(!active&&!eventMode&&!lowMotion){
  // Ambient simulated exchanges: dimmer than the primary editorial handoff.
  for(let k=0;k<2;k++){let p=(t*.19+k*.5+.11)%1,[x,y]=curve(r,p);c.globalAlpha=.32;ellipse(c,x,y,2,2,color);c.globalAlpha=.15;txt(c,k?'101':'010',x,y-8,7,color,'center',500,mono);c.globalAlpha=1}
 }
 if(active){
  const count=lowMotion?1:5;
  for(let k=0;k<count;k++){
   const f=lowMotion?.5:(t*.43+k/count)%1;
   let [x,y]=curve(r,f), [xx,yy]=curve(r,Math.min(.999,f+.02));
   glow(c,x,y,14,color,.34);
   ellipse(c,x,y,3.2,3.2,color);
   if(k%2===0){let s=['01001','10110','11010','00101','10101'][k];
    rect(c,x-19,y-22,38,10,3,'#092125d9','#4d7c76');
    txt(c,s,x,y-16,8,color,'center',600,mono);
   }
   // Packet trail tapers with distance.
   for(let q=1;q<=3;q++){let f2=f-q*.017;if(f2>0){let [a,b]=curve(r,f2);c.globalAlpha=.36-q*.07;ellipse(c,a,b,2-q*.2,2-q*.2,color);c.globalAlpha=1}}
  }
 }
 c.restore();
}
function screen(c,x,y,w,h,color,t,index,active){
 // Bezel, stand, glass and stylized live terminal.
 rect(c,x-4,y-4,w+8,h+8,5,'#132328','#667f7d');
 rect(c,x,y,w,h,2,'#0b2025');
 c.save();c.beginPath();c.rect(x+3,y+3,w-6,h-6);c.clip();
 c.fillStyle=grad(c,x,y,x+w,y+h,[[0,'#203c42'],[1,'#081b21']]);c.fillRect(x,y,w,h);
 if(index===0||index===5){
  for(let k=0;k<4;k++){let len=(w-15)*(.4+.6*((k*7+index*3)%11)/10);line(c,x+7,y+7+6*k,x+7+len,y+7+6*k,k===((t*2)|0)%4&&active?color:'#5b8d8e',1.5)}
 }else if(index===1){
  for(let j=0;j<3;j++){let yy=y+8+j*8;line(c,x+6,yy,x+9,yy+3,color,1);line(c,x+9,yy+3,x+14,yy-3,color,1);line(c,x+19,yy,x+w-7,yy,'#86aca6',1)}
 }else if(index===2){
  const nums=[.28,.7,.45,.81,.6,.91];for(let j=0;j<6;j++){let v=nums[j]*(active?.88+.12*Math.sin(t*2+j):1);rect(c,x+6+j*8,y+h-5-v*(h-10),5,v*(h-10),1,j%2?color:'#537e81')}
 }else if(index===3){for(let j=0;j<5;j++){line(c,x+5,y+5+j*5,x+w-5-(j%3)*7,y+5+j*5,'#b9c4b0',.9)}}
 else{for(let j=0;j<3;j++){ellipse(c,x+9,y+8+j*8,2.5,2.5,j===1?'#e4a88c':color);line(c,x+15,y+8+j*8,x+w-5,y+8+j*8,'#8ca4a1',1)}}
 if(active){c.fillStyle=color;c.globalAlpha=.1;c.fillRect(x,y+(t*15%(h+5)),w,5);c.globalAlpha=1}
 c.restore();
 rect(c,x+w*.43,y+h+5,w*.14,8,1,'#637670');
 rect(c,x+w*.29,y+h+13,w*.42,3,1,'#81908a');
 ellipse(c,x+w-2,y+h+2,1.4,1.4,color);
}
function paper(c,x,y,angle){
 c.save();c.translate(x,y);c.rotate(angle);
 rect(c,-11,-9,22,18,1,'#d4c5a0','#e9dab6');
 for(let j=0;j<4;j++)line(c,-8,-5+j*4,7-(j%2)*3,-5+j*4,'#796b52',.75);
 c.restore();
}
function terminal(c,x,y,angle,color){
 c.save();c.translate(x,y);c.rotate(angle);
 rect(c,-14,-9,28,18,3,'#263e42','#7f9690');
 for(let j=0;j<3;j++)for(let k=0;k<6;k++)rect(c,-10+k*4,-6+j*4,2.7,2.3,.5,k===5?color:'#8daba8');
 c.restore()
}
function modelName(i){return i==null?'—':(eventMode&&eventSnapshot?.models?.[i]?eventSnapshot.models[i]:PERSONAS[i].model)}
function desk(c,p,i,focus,active,complete,t){
 const data=PERSONAS[i],color=data.color,role=ROOMS[mode].roles[i][0];
 c.save();c.translate(p.x,p.y);
 // Grid socket and below-desk shadow.
 ellipse(c,0,55,116,25,'#05191e94');
 if(active){glow(c,0,11,132,color,.12);glow(c,0,41,90,color,.1)}
 rect(c,-119,-78,238,158,13,focus?'#a9874c12':'#152d321c',focus?'#e7c085b0':active?'#82e2cb77':'#6c918e46');
 // Bracket corners; progress line is tied to local illustration, not backend telemetry.
 if(active||focus){const a=focus?'#e7c085':'#79dfc9';for(let [xx,yy,dx,dy] of [[-115,-73,1,1],[115,-73,-1,1],[-115,75,1,-1],[115,75,-1,-1]]){line(c,xx,yy,xx+dx*15,yy,a,1.5);line(c,xx,yy,xx,yy+dy*12,a,1.5)}}
 // Desk leg panels and ornamental inlay, polished wood.
 poly(c,[[-91,19],[-79,19],[-79,57],[-92,62]],'#775741','#c29261');
 poly(c,[[78,19],[91,19],[91,62],[78,57]],'#624b38','#b58c5d');
 poly(c,[[-110,5],[-94,-20],[93,-20],[110,5],[110,36],[-110,36]],grad(c,0,-20,0,36,[[0,'#bd966e'],[.42,'#876749'],[1,'#513f32']]),'#d4b17c',1);
 poly(c,[[-110,5],[-94,-20],[93,-20],[110,5]],'#9e7b55','#d2ac75',1.1);
 rect(c,-107,8,214,28,2,'#624b38','#bc9564');
 rect(c,-96,13,192,18,3,'#172d30','#bc996a');
 line(c,-102,10,102,10,'#e1c0918c',1);
 for(let sx of [-101,101]){ellipse(c,sx,17,2,2,'#dfbb7d');ellipse(c,sx,29,2,2,'#dfbb7d')}
 txt(c,role,0,22,14,'#f0e6d1','center',700);
 // Paper, compact programmable terminal, copper mug, changing console surface.
 paper(c,-23,-4,-.17);terminal(c,7,-4,-.05,color);
 rect(c,87,-12,9,11,2,'#876441','#deb676');ellipse(c,91.5,-12,4.5,1.7,'#291f1a');c.beginPath();c.arc(97,-7,4,-Math.PI/2,Math.PI/2);c.strokeStyle='#dfba83';c.lineWidth=1.6;c.stroke();
 screen(c,29,-59,58,38,color,t,i,active);
 // Short model label, status pip, and local animated progress.
 rect(c,-102,46,204,25,7,'#10282ddd','#486666');
 ellipse(c,-88,58,3.5,3.5,active?color:complete?'#64bb97':'#536d6c');
 txt(c,modelName(i),-78,58,11,'#e0eae3','left',600,mono,115);
 const status=eventMode?(i===stage?eventSnapshot.state.toUpperCase():'UNSEEN'):(active?'WORKFLOW':complete?'✓':'STANDBY');
 txt(c,status,92,58,9,active?color:'#78928e','right',500,mono);
 if(active){let progress=eventMode?1:clamp(elapsed/STAGE_MS,0,1);rect(c,-101,70,202,2,1,'#27494a');rect(c,-101,70,202*progress,2,1,color);}
 c.restore();
}
function agentHat(c,kind,skin,variant){
 // Stylized culturally inspired headwear, not official model logos nor exact ceremonial dress.
 if(kind==='dhaka'){
  poly(c,[[-15,-79],[-13,-94],[12,-94],[16,-79]],variant===0?'#ad5962':'#8e5d77','#dab58b');
  for(let j=0;j<3;j++)for(let k=0;k<4;k++){let x=-11+k*7,y=-91+j*5;poly(c,[[x-3,y],[x,y-1.8],[x+3,y],[x,y+1.8]],(j+k)%2?'#e8cba1':'#e8a36e')}
 }else if(kind==='sherpa'){
  rect(c,-15,-94,30,17,7,'#604b6e','#d1bfa5');rect(c,-16,-82,32,5,1,'#d2bd9c');rect(c,-17,-83,6,13,3,'#a58c7c');rect(c,11,-83,6,13,3,'#a58c7c');line(c,-11,-91,10,-91,'#bba3af',2);
 }else if(kind==='tamang'){
  poly(c,[[-17,-80],[-13,-91],[-2,-97],[13,-92],[17,-80]],'#d2ab77','#ebc39a');for(let j=0;j<4;j++)line(c,-12,-88+j*2,14,-88+j*2,['#8f504c','#af6e5a','#557e7c','#ede0b2'][j],1.6);
 }else if(kind==='tharu'){
  poly(c,[[-28,-79],[-10,-94],[0,-99],[10,-94],[28,-79],[18,-76],[-18,-76]],'#d7b77a','#f1daaa');for(let j=-4;j<=4;j++)line(c,0,-98,j*6,-79,'#9f8051',.9);line(c,-27,-79,28,-79,'#f1d49b',1.3);
 }else{rect(c,-14,-94,28,16,3,'#2e343d','#697679');line(c,-12,-79,12,-79,'#bbb6a3',1)}
}
function drawAgent(c,i,x,y,t,moving,active){
 const data=PERSONAS[i], col=data.color, cycle=t*9+i*1.37, sway=lowMotion?0:Math.sin(cycle*.5)*1.2;
 c.save();c.translate(x,y+sway);
 // Floor contact and a small model-colored pool.
 ellipse(c,0,4,24,7,'#06151b9c');if(active)glow(c,0,-16,48,col,.17);
 // Animated walking legs; limbs and garments are canvas geometry.
 const step=moving&&!lowMotion?Math.sin(cycle)*6:0;
 line(c,-8,-21,-9+step,0,'#26333a',8);line(c,8,-21,9-step,0,'#26333a',8);
 rect(c,-15+step,-3,13,6,2,'#111c24','#728082');rect(c,3-step,-3,13,6,2,'#111c24','#728082');
 // body, vest with patterned textile trim; sculpted silhouette.
 poly(c,[[-15,-60],[15,-60],[23,-22],[-23,-22]],grad(c,-20,-60,20,-20,[[0,'#263e49'],[.5,col+'b0'],[1,'#203238']]),'#ccd3bc77',1);
 poly(c,[[-14,-62],[0,-44],[14,-62],[9,-21],[-9,-21]],'#263b40','#9aada1');
 poly(c,[[-5,-59],[0,-46],[5,-59]],'#eee1cb');
 for(let j=0;j<5;j++){ellipse(c,0,-43+j*4,1.1,1.1,'#e9c28e');line(c,-13,-53+j*5,-10,-51+j*5,'#d5ba86',1)}
 // Two arms swing while walking; otherwise hands tap the workstation.
 let arm=moving&&!lowMotion?Math.sin(cycle)*7:!lowMotion?Math.sin(cycle*(active?2.6:1.3))*(active?3.5:1.5):0;
 c.lineCap='round';
 line(c,-17,-54,-23,-38+arm,'#283b45',9);line(c,-23,-38+arm,-16,-32+arm,data.skin,6);
 line(c,17,-54,23,-39-arm,'#334b50',9);line(c,23,-39-arm,16,-30-arm,data.skin,6);
 // Neck, ear shading and facial geometry.
 rect(c,-6,-68,12,10,3,data.skin);
 ellipse(c,0,-74,14.5,18,'#2a2425');ellipse(c,0,-73,13,16,data.skin);
 ellipse(c,-13,-72,2.5,4,data.skin);ellipse(c,13,-72,2.5,4,data.skin);
 ellipse(c,-5,-75,1.6,1.6,'#243235');ellipse(c,5,-75,1.6,1.6,'#243235');
 if(i===1||i===4){rect(c,-9,-78,8,5,1,null,'#39424a');rect(c,1,-78,8,5,1,null,'#39424a');line(c,-1,-76,1,-76,'#39424a')}
 line(c,0,-73,-1,-69,'#906a4d',.8);line(c,-3,-65,3,-65,'#673f36',1);
 agentHat(c,data.hat,data.skin,i);
 // Badge and halo identify the illustrative model persona.
 rect(c,10,-46,10,10,2,'#12302f',col);txt(c,data.symbol,15,-41,8,col,'center',700,mono);
 c.restore();
}
function outgoing(i){
 if(eventMode&&eventSnapshot){return Number.isInteger(eventSnapshot.to)&&eventSnapshot.to>=0&&eventSnapshot.to<6?eventSnapshot.to:null}
 return (i+1)%6;
}
function activeIndex(){
 if(!eventMode)return stage;
 return eventSnapshot&&['working','handoff'].includes(eventSnapshot.state)?stage:-1;
}
function routeFor(from,to){
 if(to===(from+1)%6)return routes[from];
 let a=pos[from],b=pos[to];let dx=b.x-a.x,dy=b.y-a.y;
 let mag=Math.hypot(dx,dy)||1;return {a:[a.x+dx/mag*110,a.y+dy/mag*75],b:[b.x-dx/mag*110,b.y-dy/mag*75],q:[(a.x+b.x)/2,(a.y+b.y)/2-40],color:'review'};
}
function meetingPositions(i,t,stageNow){
 const p=pos[i];let hx=p.x-70,hy=p.y-12;
 let target=outgoing(stageNow);
 if(target==null||target===stageNow||lowMotion)return [hx,hy,false];
 let progress=eventMode?(eventSnapshot.state==='handoff'?.78:0):elapsed/STAGE_MS;
 if(progress<.55||progress>.98||stageNow<0)return [hx,hy,false];
 let a=pos[stageNow],b=pos[target],r=routeFor(stageNow,target);
 let isSender=i===stageNow,isReceiver=i===target;
 if(!isSender&&!isReceiver)return [hx,hy,false];
 let meet=curve(r,isSender?.40:.6);
 // Move into aisle, face each other, then return to assigned desks.
 const blend=progress<.74?smooth((progress-.55)/.19):progress<.85?1:1-smooth((progress-.85)/.13);
 return [lerp(hx,meet[0],blend),lerp(hy,meet[1]-7,blend),blend>0.02&&blend<.98]
}
function drawDynamic(){
 const c=ctx,t=visualTime/1000,active=activeIndex(),to=active<0?null:outgoing(active);
 c.setTransform(pixelRatio,0,0,pixelRatio,0,0);c.clearRect(0,0,W,H);fxUnder(c,t,active);
 // Ambient low-opacity binary data in the aisles; never an actual payload.
 if(!lowMotion){
  for(const d of dataStreams){let phase=(t*d.speed+d.phase)%1;let y=d.y+phase*26;let a=.08+.14*Math.sin(phase*Math.PI);c.globalAlpha=a;
   txt(c,d.seq,d.x,y,8,'#75d9cb','center',500,mono);
  }c.globalAlpha=1;
 }
 // An interconnected workflow spine, with only valid active transfers illuminated.
 for(let i=0;i<6;i++){let live=active===i&&to===(i+1)%6&&(!eventMode||eventSnapshot.state==='handoff');drawRoute(c,routes[i],live,t,undefined)}
 if(active>=0&&to!=null&&to!==(active+1)%6&&(!eventMode||eventSnapshot.state==='handoff'))drawRoute(c,routeFor(active,to),true,t,'review');
 // Paint rear row, then foreground row so humans are naturally occluded by desks.
 // Avatar in motion is rendered last, to remain recognizable in the aisle.
 let walkers=[];
 for(let i=0;i<6;i++){
  let p=pos[i],a=active===i,focus=selected===i,done=!eventMode&&i<stage;
  let [x,y,moving]=active>=0?meetingPositions(i,t,active):[p.x-70,p.y-12,false];
  // Draw stationary agents behind desk, walking agents above floor.
  let away=Math.hypot(x-(p.x-70),y-(p.y-12))>9;
  if(!away)drawAgent(c,i,x,y,t,moving,a);
  desk(c,p,i,focus,a,done,t);
  if(away)walkers.push([i,x,y,moving,a]);
 }
 for(let [i,x,y,moving,a] of walkers){drawAgent(c,i,x,y,t,moving,a);rect(c,x-66,y-110,132,17,4,'#142e32e8','#5d827c');txt(c,modelName(i),x,y-101.5,10,PERSONAS[i].color,'center',600,mono,122)}
 // Label the current handoff right on the floor during the transfer.
 if(active>=0&&to!=null&&(!eventMode?elapsed/STAGE_MS>.60:eventSnapshot.state==='handoff')){
  let r=routeFor(active,to),[x,y]=curve(r,.5);const color=colors[r.color];
  glow(c,x,y+15,28,color,.2);rect(c,x-46,y+18,92,17,5,'#0e252aee','#5a8176');txt(c,'HANDOFF',x,y+27,9,color,'center',700,mono);
 }
 // Very subtle perspective foreground highlights.
 line(c,22,681,W-22,681,'#c5a46b33',1);fxOver(c,t,active,to);
}
/* DOM synchronization: updates at low frequency, independent of rendering. */
const roleTitle=$('roleTitle'), roleModel=$('roleModel'), roleDesc=$('roleDesc');
function stageName(i){return ROOMS[mode].roles[i][0]}
function paintInspector(force=false){
 const i=selected<0?stage:selected;
 const [role,desc,payload,kind]=ROOMS[mode].roles[i];
 const from=stage,to=outgoing(stage);
 roleTitle.textContent=role;
 roleModel.textContent=(eventMode&&eventSnapshot.models&&eventSnapshot.models[i]?eventSnapshot.models[i]:PERSONAS[i].model+' · illustrative persona');
 roleDesc.textContent=desc;
 $('inspectorLabel').textContent=selected<0?'हालको चरण':'एजेन्टको भूमिका';
 $('stageChip').textContent=String(stage+1).padStart(2,'0')+' / 06';
 const percent=eventMode?null:Math.round(clamp(elapsed/STAGE_MS,0,1)*100);
 const active=activeIndex();
 $('progressTrack').hidden=eventMode;
 $('progressBar').style.width=(percent??0)+'%';$('progressTrack').setAttribute('aria-valuenow',String(percent??0));$('percent').textContent=eventMode?'':percent+'%';
 $('progressLabel').textContent=eventMode?'प्राप्त अवस्था: '+(eventSnapshot?.state||'idle'):'दृश्य प्रगति';
 const m=modelName;
 $('fromModel').textContent=m(from);$('toModel').textContent=m(to);
 const illustrative=!eventMode||eventSnapshot?.state==='handoff';
 $('packetLabel').textContent=illustrative?'ILLUSTRATIVE PACKET · '+ROOMS[mode].roles[stage][3]:'NO ACTIVE HANDOFF';
 $('packetBits').textContent=illustrative?['01101100 01010100 01101010','10010110 00110101 01001010','01000001 11010100 00110010','10110010 01101001 10011101'][(stage+Math.floor(visualTime/700))%4]:'—';
 $('handoffDesc').textContent=to==null?'अर्को चरणको पुष्टि भएको छैन।':ROOMS[mode].roles[from][2]+' → '+stageName(to);
 if(force){
  $('stageList').replaceChildren();
  $('hotspots').replaceChildren();
  pos.forEach((p,j)=>{
   const item=document.createElement('button');item.type='button';item.className='stage-item';item.dataset.agent=j;item.setAttribute('aria-pressed',String(selected===j));
   const indicator=document.createElement('span');indicator.className='indicator';const label=document.createElement('strong');label.textContent=stageName(j);
   const model=document.createElement('span');model.textContent=m(j);item.append(indicator,label,model);item.addEventListener('click',()=>pick(j));$('stageList').append(item);
   const hit=document.createElement('button');hit.type='button';hit.className='hotspot';hit.setAttribute('aria-label',stageName(j)+' — '+m(j));hit.style.left=(p.x/W*100)+'%';hit.style.top=((p.y-1)/H*100)+'%';hit.dataset.agent=j;hit.addEventListener('click',()=>pick(j));$('hotspots').append(hit);
  })
 }
 document.querySelectorAll('[data-agent]').forEach(el=>{
  const j=Number(el.dataset.agent);el.setAttribute('aria-pressed',String(selected===j));el.classList.toggle('active',j===active);el.classList.toggle('completed',!eventMode&&j<stage)
 });
}
function pick(i){selected=selected===i?-1:i;paintInspector();drawDynamic()}
function updateControls(){}
function setRoom(next){
 if(!Object.hasOwn(ROOMS,next))return;
 mode=next;stage=0;selected=-1;elapsed=0;eventMode=false;eventSnapshot=null;
 syncRoom();updateControls();paintInspector(true);drawDynamic();
}
function syncRoom(){
 document.querySelectorAll('.tab').forEach(el=>{const active=el.dataset.mode===mode;el.setAttribute('aria-selected',String(active));el.tabIndex=active?0:-1});
 $('arena').setAttribute('aria-labelledby','tab-'+mode);
 $('roomTitle').textContent=ROOMS[mode].title;
 $('modeText').textContent=eventMode?'EXISTING EVENT REPLAY':'LOCAL SIMULATION';
 $('modeNote').innerHTML=eventMode?'<strong>प्राप्त घटना दृश्य</strong> — उपलब्ध घटना मात्र देखाइन्छ। डेटा कण र अवतार प्रतीकात्मक हुन्; कुनै वास्तविक bandwidth वा inference मापन होइन।':'<strong>दृश्य सिमुलेशन</strong> — यो वास्तविक एजेन्ट चलिरहेको प्रमाण होइन। नाम, चाल र डेटा प्रवाह उदाहरणात्मक हुन्; ब्राउजरमै तयार हुन्छन्।';
}
function advance(){if(eventMode)return;stage=(stage+1)%6;elapsed=0;selected=-1;paintInspector();drawDynamic()}
function resize(){
 // Limit DPR to 1.7 and max 1920px canvas to bound memory and GPU load.
 const width=canvas.getBoundingClientRect().width||W;
 pixelRatio=Math.max(.6,Math.min(1.7,devicePixelRatio||1,width/W*1.6,1920/W));
 const ww=Math.round(W*pixelRatio),hh=Math.round(H*pixelRatio);
 if(canvas.width!==ww||canvas.height!==hh){canvas.width=backdrop.width=ww;canvas.height=backdrop.height=hh}
 drawBackdrop();drawDynamic();
}
function frame(now){
 raf=0;const dt=clamp(now-last,0,100);last=now;
 if(!visible||!onScreen||!playing||!hostVisible||lowMotion)return;
 // 30 fps normal, 10 fps low-motion, and no background/offscreen rendering.
 if(!lowMotion)visualTime+=dt;
 if(!eventMode){elapsed+=dt;while(elapsed>=STAGE_MS){elapsed-=STAGE_MS;stage=(stage+1)%6;selected=-1;paintInspector()}}
 let interval=lowMotion?100:1000/30;
 if(now-lastPaint>=interval){lastPaint=now;drawDynamic()}
 if(now-lastDOM>=250){lastDOM=now;paintInspector()}
 raf=requestAnimationFrame(frame)
}
function reconcile(){
 const should=playing&&visible&&onScreen&&hostVisible&&!lowMotion;
 $('newsroom').dataset.motion=should?'moving':'paused';
 if(!should&&raf){cancelAnimationFrame(raf);raf=0}
 if(should&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}
}
document.querySelectorAll('.tab').forEach(el=>el.addEventListener('click',()=>setRoom(el.dataset.mode)));
$('newsroom').querySelector('.tabs').addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
 const order=['news','literature','debate'];let i=order.indexOf(mode);
 i=e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3;
 setRoom(order[i]);$('tab-'+order[i]).focus();
});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;reconcile()});
if('IntersectionObserver'in window){new IntersectionObserver(entries=>{onScreen=entries[0].isIntersecting;reconcile()},{rootMargin:'80px'}).observe($('arena'))}
if('ResizeObserver'in window){new ResizeObserver(resize).observe(canvas.parentElement)}else window.addEventListener('resize',resize,{passive:true});
const mq=matchMedia('(prefers-reduced-motion: reduce)');mq.addEventListener?.('change',e=>{lowMotion=e.matches;playing=!lowMotion;reconcile();drawDynamic()});
/* ================================================================
   Host bridge (optional, no networking):
   Call ONLY from already-available page data, never fetch just
   for this component. For confirmed current events:
     window.NepaliArena.setSnapshot({
       room:"news", stage:1, state:"handoff", to:2,
       models:["Gemini 2.5 Flash","DeepSeek-R1","GPT-4o","Claude 3.7 Sonnet","Llama 3.3 70B","Grok-3"]
     })
   - room: news | literature | debate
   - stage: confirmed agent index (0..5)
   - state: idle | working | handoff | completed | failed
   - to: only for a confirmed handoff; null if unknown.
   - models: optional real configured model labels; untrusted text is
     sanitized and inserted with textContent, not HTML.
   Snapshot event mode never auto-advances an agent/stage or invents
   real progress, jobs, completion, token counts or request counts.
   Only the symbolic packet/character animation continues.
   Host may call demo() if no existing snapshot is available.
   ================================================================= */
window.NepaliArena=Object.freeze({
 setSnapshot(snapshot){
  if(!snapshot||typeof snapshot!=='object'||!Object.hasOwn(ROOMS,snapshot.room)||!Number.isInteger(snapshot.stage)||snapshot.stage<0||snapshot.stage>5||!['idle','working','handoff','completed','failed'].includes(snapshot.state))return false;
  let to=Number.isInteger(snapshot.to)&&snapshot.to>=0&&snapshot.to<6&&snapshot.to!==snapshot.stage?snapshot.to:null;
  if(snapshot.state!=='handoff')to=null;
  const models=Array.isArray(snapshot.models)?snapshot.models.slice(0,6).map(v=>typeof v==='string'?v.trim().slice(0,32):''):[];
  mode=snapshot.room;stage=snapshot.stage;selected=-1;elapsed=0;eventMode=true;eventSnapshot={state:snapshot.state,to,models};
  syncRoom();updateControls();paintInspector(true);drawDynamic();return true;
 },
 demo(room='news'){setRoom(room);return true},
 pause(){playing=false;updateControls();reconcile();return true},
 resume(){playing=true;updateControls();reconcile();return true},
 getState(){return {mode,stage,selected,playing,lowMotion,eventMode,eventState:eventSnapshot?.state??null}}
});
/* FX layer: decorative simulation only. Invented activity is hidden in event mode. */
const HOME=pos.map(p=>[p.x-70,p.y-12]), RACKS=[[24,232],[24,462],[1040,232],[1040,462]];
const RAIN=Array.from({length:42},(_,i)=>({x:22+i*26.2,s:.1+(i*37%11)/45,o:(i*53%29)/29}));
const CABLES=pos.map(p=>{const top=p.y<437,y=top?424:450,e=top?p.y+80:p.y-80;return p.x===560?[[560,e],[560,top?415:459]]:[[p.x,e],[p.x,y],[p.x<560?480:640,y]]});
const OPS={news:'rss.fetch,dedupe,tag.source|claim.check,cite.match,flag.unverified|context.map,impact.score,trend.scan|draft.write,quote.bind,style.np|bias.scan,logic.test,revise.ask|final.review,headline.set,approve',literature:'theme.scan,seed.pick,mood.tag|context.read,era.check,note.add|image.map,form.pick,outline|verse.draft,line.tune,rhythm.try|rhythm.test,image.critique,revise.ask|polish,title.set,curate',debate:'frame.question,scope.set,rule.add|evidence.find,source.rank,cite.match|argue.build,claim.link,point.add|rebut.build,gap.find,alt.view|fairness.check,logic.test,score|common.find,open.list,synthesize'};
const op=(i,k)=>{const a=OPS[mode].split('|')[i].split(',');return a[k%a.length]};
const bit=(i,k)=>(i*7+k*13+(visualTime/170|0))%5<2?'1':'0';
function along(p,f){const L=p.slice(1).map((b,i)=>Math.hypot(b[0]-p[i][0],b[1]-p[i][1]));let d=f*L.reduce((a,b)=>a+b,0),i=0;while(i<L.length-1&&d>L[i])d-=L[i++];const u=L[i]?d/L[i]:0;return [lerp(p[i][0],p[i+1][0],u),lerp(p[i][1],p[i+1][1],u)]}

const baseBackdrop=drawBackdrop;
drawBackdrop=function(){
 baseBackdrop();const c=bg;
 for(const x of [206,560,914]){
  poly(c,[[x-14,34],[x+14,34],[x+150,420],[x-150,420]],grad(c,0,34,0,420,[[0,'#ffe2a630'],[1,'#ffe2a600']]));
  line(c,x,0,x,22,'#101c1e',2);poly(c,[[x-22,36],[x-9,21],[x+9,21],[x+22,36]],'#1c2b2c','#c9a56c');ellipse(c,x,36,13,3,'#ffe6ad');
 }
 pos.forEach((p,i)=>{const [x,y]=HOME[i];glow(c,p.x,p.y+45,150,'#ffd99a',.1);rect(c,x-29,y-68,58,62,14,'#1b2a30','#718a8e');rect(c,x-21,y-60,42,46,9,'#2b424a')});
 for(const [x,y] of RACKS){ellipse(c,x+28,y+178,40,7,'#03101499');rect(c,x,y,56,176,5,'#0a181c','#607c80');for(let k=0;k<10;k++)rect(c,x+5,y+7+k*16.5,46,13,2,'#14272c','#2b444a')}
 for(const x of [383,737]){for(let k=-3;k<=3;k++){c.save();c.translate(x,234);c.rotate(k*.36);ellipse(c,0,-17,4.5,18,k%2?'#3f7a5c':'#5a9670');c.restore()}rect(c,x-11,232,22,22,4,'#8a5a40','#c49368')}
};

function fxUnder(c,t,active){
 const m=lowMotion?0:t;
 c.save();c.textAlign='center';c.textBaseline='middle';
 // binary rain on the window glass
 c.font='600 10px '+mono;c.fillStyle='#8dffe4';
 RAIN.forEach((d,i)=>{const head=(m*d.s+d.o)%1*200;for(let k=0;k<6;k++){const y=head-k*11;if(y>16&&y<172){c.globalAlpha=.42-k*.065;c.fillText(bit(i,k),d.x,y)}}});
 c.globalAlpha=1;
 // holographic pipeline board
 rect(c,232,44,200,108,8,'#04181ee6','#65e8cf88');
 for(let j=0;j<6;j++){const y=56+j*17,v=eventMode?(j===stage?1:0):j<stage?1:j===stage?elapsed/STAGE_MS:0;
  txt(c,stageName(j),240,y,10,j===stage?'#ffe1a8':'#a8cbc6','left',600,font,86);rect(c,332,y-3,90,6,3,'#173a3f');if(v>0)rect(c,332,y-3,90*clamp(v,0,1),6,3,j===stage?'#e8c689':'#5fd9bd')}
 // wireframe globe
 rect(c,588,44,126,108,8,'#04181ecc','#65e8cf88');c.strokeStyle='#65e8cf88';c.lineWidth=1;
 for(let j=0;j<4;j++){c.beginPath();c.ellipse(651,98,Math.abs(Math.cos(m*.7+j*.8))*40+1,40,0,0,TAU);c.stroke()}
 for(const [dy,rx] of [[-22,33],[0,40],[22,33]]){c.beginPath();c.ellipse(651,98+dy,rx,7,0,0,TAU);c.stroke()}
 for(let k=0;k<3;k++){const q=m*1.3+k*2.1;ellipse(c,651+Math.cos(q)*52,98+Math.sin(q)*20,2.5,2.5,'#ffe1a8')}
 // rack lights
 RACKS.forEach(([x,y],r)=>{for(let k=0;k<10;k++)for(let j=0;j<5;j++){c.fillStyle=Math.sin(m*(3+(k+j)%4)+k*j+r)>0?(j===4?'#ffc36b':'#5fffd0'):'#21434a';c.fillRect(x+10+j*8,y+12+k*16.5,4,3)}});
 // floor data cables
 CABLES.forEach((p,i)=>{const hot=i===active;c.beginPath();p.forEach((q,k)=>k?c.lineTo(...q):c.moveTo(...q));c.strokeStyle=hot?'#e8c689':'#3f8f8499';c.lineWidth=hot?3:2;c.stroke();
  c.font='700 '+(hot?11:9)+'px '+mono;c.fillStyle=hot?'#fff0c8':'#73f5d5';
  for(let k=0;k<6;k++){let f=(m*(hot?.55:.22)+k/6)%1;if(i%2&&!hot)f=1-f;const [x,y]=along(p,f);c.fillText(bit(i,k),x,y)}});
 // data core
 glow(c,560,437,135,'#5fffe0',.24);
 for(let r=0;r<3;r++){c.beginPath();c.ellipse(560,437,44+r*19,12+r*6,0,0,TAU);c.setLineDash([12-r*3,5+r*2]);c.lineDashOffset=(r%2?1:-1)*m*24;c.strokeStyle=r===1?'#e8c689':'#6fead0';c.lineWidth=1.4;c.stroke()}
 c.setLineDash([]);c.font='700 9px '+mono;c.fillStyle='#b9fff0';
 for(let k=0;k<30;k++){const q=m*(.5+k%3*.3)+k*.9,r=24+k%4*17;c.fillText(bit(k,2),560+Math.cos(q)*r,437+Math.sin(q)*r*.3-(k%5)*5)}
 const up=Math.sin(m*2)*4;poly(c,[[560,394+up],[575,416+up],[560,432+up],[545,416+up]],'#5fe8cc99','#e6fff8',1.2);
 txt(c,'DATA CORE',560,447,10,'#f1ffe9','center',700,mono);
 c.restore();
}

function fxOver(c,t,active,to){
 const m=lowMotion?0:t;c.save();
 if(active>=0&&to!=null&&(!eventMode||eventSnapshot.state==='handoff')){
  const r=routeFor(active,to);for(let k=0;k<18;k++){const f=(m*.4+k/18)%1,[x,y]=curve(r,f);txt(c,bit(k,1),x,y+Math.sin(f*22+m*6)*9,11,k%3?'#8dffe4':'#ffe1a8','center',700,mono)}
 }
 if(!eventMode){
  pos.forEach((p,i)=>{
   if(active>=0){const [x,y]=meetingPositions(i,t,active);if(Math.hypot(x-HOME[i][0],y-HOME[i][1])>9)return}
   if(i!==active&&((m/3+i*.7)|0)%3===0)return;
   const y=p.y-88;rect(c,p.x-8,y-10,124,20,6,'#031418ee',i===active?'#e8c689':'#4f9d90');
   txt(c,'› '+op(i,(m/2.4|0)+i)+'.'.repeat((m*3|0)%4),p.x-1,y,10,i===active?'#ffe9bd':'#9af5de','left',600,mono,110);
  });
  if(!lowMotion)for(let d=0;d<3;d++){
   const u=t/3.4+d/3,k=u|0,f=smooth(u%1),a=(k*5+d*2)%6,b=(a+1+(k+d)%5)%6;
   const x=lerp(pos[a].x,pos[b].x,f),y=lerp(pos[a].y,pos[b].y,f)-66-Math.sin(f*Math.PI)*46,w=8+Math.abs(Math.sin(t*30))*7;
   glow(c,x,y+14,26,'#65e8cf',.3);line(c,x-14,y-5,x+14,y-5,'#b9d6d2',2);
   for(const q of [-14,14])line(c,x+q-w,y-8,x+q+w,y-8,'#d9fff6aa',1.5);
   ellipse(c,x,y,11,6,'#dce8e4');ellipse(c,x,y,3,3,'#ff9d6b');rect(c,x-11,y+9,22,13,3,'#0b3b38','#65e8cf');txt(c,bit(d,0)+bit(d,1)+bit(d,2),x,y+16,8,'#baffee','center',700,mono);
  }
 }
 // ticker and Nepal time
 rect(c,15,174,1090,19,2,'#06161bee','#9b7e59');c.save();c.beginPath();c.rect(18,174,1084,19);c.clip();
 const line1=(eventMode?'प्राप्त घटना':'सिमुलेसन')+'  •  '+ROOMS[mode].roles.map(r=>r[0]).join('  ▸  ')+'  •  ';
 c.font='600 11px '+font;const tw=Math.max(200,c.measureText(line1).width);
 for(let x=18-(m*55)%tw;x<1100;x+=tw)txt(c,line1,x,184,11,'#f3dfb4','left',600);c.restore();
 rect(c,768,16,112,22,5,'#06161bee','#c9a56c');txt(c,'NPT '+new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kathmandu'}),824,27,11,'#8dffe4','center',700,mono);
 c.restore();
}

// Idle colleagues walk to the data core and back.
const baseMeet=meetingPositions;
meetingPositions=function(i,t,s){
 const r=baseMeet(i,t,s);if(eventMode||lowMotion||i===s||i===outgoing(s))return r;
 const u=(t+i*4.3)%15;if(u>6)return r;
 const k=u<2?smooth(u/2):u<4?1:1-smooth((u-4)/2),h=HOME[i];
 return [lerp(h[0],[400,470,720,720,650,400][i],k),lerp(h[1],pos[i].y<437?432:466,k),u<2||u>4];
};

let logAt=0,logN=0;
const basePaint=paintInspector;
paintInspector=function(force=false){
 basePaint(force);const log=$('opsLog');
 const add=text=>{const d=document.createElement('div');d.textContent=text;log.prepend(d);while(log.children.length>6)log.lastChild.remove()};
 $('opsTitle').textContent=eventMode?'प्राप्त घटना लग':'सिमुलेटेड गतिविधि लग';
 if(force){log.replaceChildren();logAt=-1e9}
 if(eventMode){$('opsStats').textContent=$('opsHex').textContent='';if(force)add(eventSnapshot.state+' · '+modelName(stage)+' · '+stageName(stage));return}
 if(!force&&visualTime-logAt<700)return;logAt=visualTime;logN++;
 const j=logN%3?stage:(stage+1+logN%5)%6;
 add(new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Kathmandu'})+'  '+modelName(j)+'  ▸ '+op(j,logN)+'()  · '+stageName(j));
 $('opsStats').textContent='सिमुलेटेड प्याकेट '+(logN*17);
 $('opsHex').textContent=Array.from({length:60},()=>(Math.random()*256|0).toString(16).padStart(2,'0')).join(' ');
};
// Sandbox-safe embed: parent visibility and content height are local messages only.
if(window.parent!==window){
 let lastHeight=0;
 const reportSize=(force=false)=>{
  const height=Math.ceil($('newsroom').getBoundingClientRect().height);
  if(height>0&&(force||height!==lastHeight)){lastHeight=height;window.parent.postMessage({type:'nepali-arena-height',height},'*')}
 };
 window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.data?.type!=='nepali-arena-visibility'||typeof event.data.visible!=='boolean')return;
  hostVisible=event.data.visible;reconcile();reportSize(true);
 });
 if('ResizeObserver'in window)new ResizeObserver(()=>reportSize()).observe($('newsroom'));
 else window.addEventListener('resize',()=>reportSize(),{passive:true});
 window.addEventListener('load',()=>reportSize(true),{once:true});
 requestAnimationFrame(()=>reportSize());
}
// Initializing does not issue any network requests.
syncRoom();updateControls();paintInspector(true);resize();reconcile();
})();
</script>
</body>
</html>
`;
