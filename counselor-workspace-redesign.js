(function(){
 "use strict";
 const byId=id=>document.getElementById(id);
 function sync(){
  const view=byId("view-clinician"), auth=byId("clinician-auth-box"), panel=byId("clinician-report-panel"), nav=byId("counselor-bottom-nav");
  const active=!!(view&&auth&&panel&&!view.classList.contains("hidden")&&auth.classList.contains("hidden")&&!panel.classList.contains("hidden"));
  document.body.classList.toggle("counselor-dashboard-active",active);
  if(!active||!nav)return;
  nav.setAttribute("aria-label","Navigasi utama konselor");
  nav.querySelectorAll(".dashboard-section-tab").forEach(tab=>{
   const label=tab.querySelector(".dashboard-nav-label");
   if(label) label.style.display="block";
  });
 }
 function start(){
  sync();
  const observer=new MutationObserver(sync);
  [byId("view-clinician"),byId("clinician-auth-box"),byId("clinician-report-panel")].filter(Boolean).forEach(el=>observer.observe(el,{attributes:true,attributeFilter:["class"]}));
  const navObserver=new MutationObserver(sync);
  const panel=byId("clinician-report-panel"); if(panel)navObserver.observe(panel,{childList:true,subtree:true});
  window.addEventListener("resize",sync,{passive:true});
  window.addEventListener("pageshow",sync);
  window.CounselorWorkspaceRedesign={sync};
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();