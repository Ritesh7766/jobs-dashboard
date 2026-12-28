"use strict";
const $ = id => document.getElementById(id);
let snapshot = null, currentPage = 1, tab = "jobs";
const PAGE_SIZE = 30, HOUR = 3600000;
let tracker = {};
try { const stored=JSON.parse(localStorage.getItem("ji-v2-tracker") || "{}"); if(stored && typeof stored==="object") tracker=stored; } catch {}
function element(tag, text, className){const el=document.createElement(tag);if(text!==undefined)el.textContent=String(text);if(className)el.className=className;return el}
function age(date){const time=Date.parse(date);return Number.isFinite(time)?(Date.now()-time)/HOUR:Infinity}
function dateText(date){const d=new Date(date);return date&&Number.isFinite(d.getTime())?new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(d)+" IST":"Unknown"}
function sourceLabel(s){return {greenhouse:"Greenhouse",lever:"Lever",ashby:"Ashby",himalayas:"Himalayas",hn_yc:"YC startups (HN)",jooble:"Jooble India"}[s]||s}
function updateExternalSearch(){
  const titles={"Data engineering":"data engineer","Backend engineering":"backend engineer","Software engineering":"software engineer","Analytics engineering":"analytics engineer","Data analysis":"data analyst"};
  const q=titles[$("role").value]||"data engineer";
  $("searchNaukri").href="https://www.naukri.com/"+q.replaceAll(" ","-")+"-jobs";
  $("searchLinkedIn").href="https://www.linkedin.com/jobs/search/?"+new URLSearchParams({keywords:q,location:"India",f_TPR:"r86400"});
  $("searchIndeed").href="https://in.indeed.com/jobs?"+new URLSearchParams({q,l:"India",fromage:"1"});
}
function eligible(j){return j.eligibility==="India"||j.eligibility==="Remote India"}
function knownWithin(date,h){let a=age(date);return a>=-0.1&&a<=h}
function freshnessRank(j){if(knownWithin(j.published_at,24))return 0;if(knownWithin(j.published_at,72))return 1;if(knownWithin(j.updated_at,24))return 2;if(!j.baseline&&knownWithin(j.first_seen_at,24))return 3;if(knownWithin(j.published_at,168))return 4;return 5}
function safeLink(url){try{const u=new URL(url);return ["http:","https:"].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}}
function link(url,text,className){const href=safeLink(url);if(!href)return element("span",text,className);let a=element("a",text,className);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a}
function status(j){return ["saved","applied","skipped"].includes(tracker[j.job_id])?tracker[j.job_id]:"new"}
function change(j,state){if(status(j)===state)delete tracker[j.job_id];else tracker[j.job_id]=state;try{localStorage.setItem("ji-v2-tracker",JSON.stringify(tracker))}catch{}render()}
function notice(msg){$("notice").textContent=msg||"";$("notice").hidden=!msg}
function jobCard(j){
  const article=element("article",undefined,"job");
  const top=element("div",undefined,"jobtop"), main=element("div");
  main.append(link(j.url,j.title,"jobtitle"),element("p",j.company+" · "+j.location,"company"));
  const badges=element("div",undefined,"badges");
  badges.append(element("span",j.role,"tag"),element("span",j.eligibility,j.eligibility==="Review"?"tag review":"tag"),element("span",sourceLabel(j.source),"tag"));
  main.append(badges);
  const score=element("div",undefined,"score");score.append(element("strong",j.score),"Match");
  top.append(main,score);article.append(top);
  let dates=[j.published_at?"Last published: "+dateText(j.published_at):"Publication unknown"];
  if(j.updated_at)dates.push("Updated: "+dateText(j.updated_at));
  dates.push((j.baseline?"Initial discovery: ":"Discovered: ")+dateText(j.first_seen_at));
  article.append(element("div",dates.join(" · "),"date"));
  if(j.skills.length)article.append(element("div",j.skills.join(" · "),"date"));
  const actions=element("div",undefined,"actions");actions.append(link(j.url,"View / apply ↗","apply"));
  for(const [s,label] of [["saved","Save"],["applied","Applied"],["skipped","Skip"]]){
    const b=element("button",label,"secondary"+(status(j)===s?" selected":""));b.type="button";b.setAttribute("aria-pressed",String(status(j)===s));b.addEventListener("click",()=>change(j,s));actions.append(b);
  }
  article.append(actions);return article;
}
function filtered(){
  const q=$("q").value.trim().toLowerCase(), role=$("role").value, geo=$("geo").value, fresh=$("fresh").value, source=$("source").value, tracking=$("tracking").value, sort=$("sort").value;
  return snapshot.jobs.filter(j=>{
    if(role&&j.role!==role||source&&j.source!==source)return false;
    if(geo==="eligible"&&!eligible(j)||!["eligible","all"].includes(geo)&&j.eligibility!==geo)return false;
    const st=status(j);if(tracking==="unapplied"&&!["new","saved"].includes(st)||!["unapplied","all"].includes(tracking)&&st!==tracking)return false;
    if(q&& ![j.title,j.company,j.location,j.role,...j.skills].join(" ").toLowerCase().includes(q))return false;
    if(["24","72","168"].includes(fresh)&&!knownWithin(j.published_at,Number(fresh)))return false;
    if(fresh==="discovered"&&(j.baseline||!knownWithin(j.first_seen_at,24)))return false;
    if(fresh==="updated"&&!knownWithin(j.updated_at,24))return false;
    if(fresh==="unknown"&&j.published_at)return false;
    return true;
  }).sort((a,b)=>sort==="score"?b.score-a.score||freshnessRank(a)-freshnessRank(b):sort==="observed"?age(a.last_seen_at)-age(b.last_seen_at)||b.score-a.score:freshnessRank(a)-freshnessRank(b)||b.score-a.score||age(a.last_seen_at)-age(b.last_seen_at));
}
function renderHealth(){
  const wrap=element("div",undefined,"health-wrap"),table=element("table",undefined,"health");
  const head=element("tr");for(const s of ["Source","Successful scopes","Partial","Failed","Rows observed"])head.append(element("th",s));
  const thead=element("thead");thead.append(head);table.append(thead);
  const tbody=element("tbody");for(const row of snapshot.sources){const tr=element("tr");for(const val of [sourceLabel(row.source),row.successful,row.partial,row.failed,row.observed])tr.append(element("td",val));tbody.append(tr)}table.append(tbody);wrap.append(table);$("health").replaceChildren(wrap);
}
function render(){
  if(!snapshot)return;
  const jobs=snapshot.jobs, eligibleJobs=jobs.filter(eligible);
  $("eligible").textContent=eligibleJobs.length.toLocaleString("en-IN");$("dataEng").textContent=eligibleJobs.filter(j=>j.role==="Data engineering").length.toLocaleString("en-IN");$("backend").textContent=eligibleJobs.filter(j=>j.role==="Backend engineering").length.toLocaleString("en-IN");$("recent").textContent=eligibleJobs.filter(j=>knownWithin(j.published_at,24)).length.toLocaleString("en-IN");
  $("viewJobs").classList.toggle("active",tab==="jobs");$("viewHealth").classList.toggle("active",tab==="health");$("list").hidden=tab!=="jobs";$("health").hidden=tab!=="health";
  if(tab==="health"){$("count").textContent="Latest recorded scopes, grouped by provider";$("pagination").hidden=true;renderHealth();return}
  const rows=filtered(), n=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));currentPage=Math.min(currentPage,n);
  $("count").textContent=rows.length.toLocaleString("en-IN")+" matching · "+jobs.length.toLocaleString("en-IN")+" exported"+(snapshot.total>jobs.length?" of "+snapshot.total.toLocaleString("en-IN"):"");
  $("list").replaceChildren(...(rows.length?rows.slice((currentPage-1)*PAGE_SIZE,currentPage*PAGE_SIZE).map(jobCard):[element("p","No listings match these filters.","empty")]));
  $("pagination").hidden=n<=1;$("page").textContent="Page "+currentPage+" of "+n;$("prev").disabled=currentPage<=1;$("next").disabled=currentPage>=n;
}
async function load(){
  $("refresh").disabled=true;$("connection").textContent="Checking for updates…";
  try{
    const response=await fetch("./data/jobs.json",{cache:"no-store"});if(!response.ok)throw Error("Snapshot not published");
    const data=await response.json();
    if(data.version!==1||!Array.isArray(data.jobs)||!Array.isArray(data.sources)||!data.generated_at)throw Error("Snapshot not yet available");
    snapshot=data;
    $("connection").textContent="Updated "+dateText(data.generated_at);
    const warnings=[];
    if(age(data.generated_at)>2)warnings.push("Snapshot is older than two hours. Check the pipeline's latest GitHub Actions run.");
    const bad=data.sources.reduce((n,s)=>n+s.failed+s.partial,0);if(bad)warnings.push(bad+" failed or partial source scopes; some listings may be stale.");
    if(data.total>data.jobs.length)warnings.push("Export capped at "+data.jobs.length+" of "+data.total+" matching active jobs.");
    notice(warnings.join(" "));render();
  }catch(e){
    $("connection").textContent=snapshot?"Refresh failed":"Waiting for first successful pipeline";
    notice(snapshot?"Could not refresh. Showing the last loaded snapshot.":"No live snapshot yet. Run the hourly workflow successfully once; the published dashboard will populate automatically.");
    if(!snapshot)$("list").replaceChildren(element("p","No data published yet.","empty"));
  }finally{$("refresh").disabled=false}
}
for(const id of ["q","role","geo","fresh","source","tracking","sort"])$(id).addEventListener(id==="q"?"input":"change",()=>{currentPage=1;updateExternalSearch();render()});
$("clear").addEventListener("click",()=>{for(const id of ["q","role","fresh","source"])$(id).value="";$("geo").value="eligible";$("tracking").value="unapplied";$("sort").value="recent";currentPage=1;updateExternalSearch();render()});
$("prev").addEventListener("click",()=>{currentPage--;render()});$("next").addEventListener("click",()=>{currentPage++;render()});
$("viewJobs").addEventListener("click",()=>{tab="jobs";render()});$("viewHealth").addEventListener("click",()=>{tab="health";render()});$("refresh").addEventListener("click",load);
load();
