import { useState, useRef, useEffect } from "react";

// ── Storage helpers ───────────────────────────────────────────────────────────
function load(key, fallback) {
  try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch(e) { return fallback; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch(e) {}
}

// ── Claude API ────────────────────────────────────────────────────────────────
async function askClaude(apiKey, sys, msg) {
  if (!apiKey) return "No API key set. Go to Settings to add your Anthropic API key.";
  try {
    var res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: "claude-sonnet-4-20250514", max_tokens: 1000, system: sys, messages: [{ role: "user", content: msg }] }),
    });
    var d = await res.json();
    if (d.error) return "API error: " + d.error.message;
    return d.content ? d.content.map(function(b){ return b.text || ""; }).join("") : "No response.";
  } catch(e) { return "Request failed: " + e.message; }
}

function buildSys(org, docs, extra) {
  var t = org.type === "nonprofit" ? "nonprofit newsroom" : "commercial news publisher";
  var ctx = docs.map(function(d){ return "[" + d.title + "]: " + d.description; }).join("\n");
  return "You are a revenue strategist for a " + t + ". Be specific and data-driven.\nOrg: " + JSON.stringify(org) + "\nDocuments:\n" + ctx + (extra ? "\n" + extra : "");
}

// ── CSS ───────────────────────────────────────────────────────────────────────
var css = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --navy:#0f1d2e; --navy-mid:#162436; --navy-light:#1e3148;
    --amber:#e8a020; --amber-dim:#c4841a;
    --blue:#2563d4;
    --cream:#f5f0e8; --slate:#8fa3b8; --slate-light:#b8cad8;
    --red:#c94040; --green:#2e8b57; --green-light:#3aaf6f;
    --text:#f0ece4; --border:rgba(143,163,184,0.18);
    --border-amber:rgba(232,160,32,0.3); --border-blue:rgba(37,99,212,0.3);
    --r:8px;
  }
  body { background:var(--navy); color:var(--text); font-family:'DM Sans',sans-serif; min-height:100vh; }
  h1,h2,h3 { font-family:'Playfair Display',serif; }
  ::-webkit-scrollbar { width:5px; } ::-webkit-scrollbar-track { background:var(--navy-mid); } ::-webkit-scrollbar-thumb { background:var(--navy-light); border-radius:3px; }
  .app { display:flex; min-height:100vh; }
  .sidebar { width:240px; min-height:100vh; background:var(--navy-mid); border-right:1px solid var(--border); display:flex; flex-direction:column; position:fixed; top:0; left:0; z-index:100; }
  .sidebar-logo { padding:20px 18px 12px; border-bottom:1px solid var(--border); }
  .sidebar-logo h1 { font-size:1.1rem; color:var(--amber); line-height:1.2; }
  .np-pill { display:inline-block; background:rgba(232,160,32,0.15); color:var(--amber); font-size:0.62rem; font-weight:600; padding:2px 8px; border-radius:3px; margin-top:5px; letter-spacing:0.06em; text-transform:uppercase; }
  .cm-pill { display:inline-block; background:rgba(37,99,212,0.2); color:#6fa8f5; font-size:0.62rem; font-weight:600; padding:2px 8px; border-radius:3px; margin-top:5px; letter-spacing:0.06em; text-transform:uppercase; }
  .sidebar-nav { padding:8px 0; flex:1; overflow-y:auto; }
  .nav-sec { padding:10px 18px 3px; font-size:0.62rem; color:var(--slate); letter-spacing:0.1em; text-transform:uppercase; }
  .nav-item { display:flex; align-items:center; gap:9px; padding:8px 18px; cursor:pointer; font-size:0.81rem; color:var(--slate-light); transition:all 0.12s; border-left:2px solid transparent; user-select:none; }
  .nav-item:hover { color:var(--text); background:rgba(255,255,255,0.04); }
  .nav-item.active { color:var(--amber); border-left-color:var(--amber); background:rgba(232,160,32,0.08); font-weight:500; }
  .nav-item.cm-item.active { color:#6fa8f5; border-left-color:#6fa8f5; background:rgba(37,99,212,0.08); }
  .nav-item .dh { opacity:0; font-size:0.7rem; color:var(--slate); margin-left:auto; cursor:grab; }
  .nav-item:hover .dh { opacity:0.5; }
  .nav-item .cm-dot { width:5px; height:5px; border-radius:50%; background:#6fa8f5; flex-shrink:0; }
  .main { margin-left:240px; flex:1; padding:28px 32px; max-width:calc(100vw - 240px); }
  .card { background:var(--navy-mid); border:1px solid var(--border); border-radius:var(--r); padding:20px; }
  .card-amber { border-color:var(--border-amber); }
  .card-blue { border-color:var(--border-blue); background:rgba(37,99,212,0.06); }
  .g2 { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  .g3 { display:grid; grid-template-columns:1fr 1fr 1fr; gap:16px; }
  .g4 { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; }
  .ph { margin-bottom:24px; }
  .ph h2 { font-size:1.5rem; color:var(--cream); }
  .ph p { color:var(--slate); font-size:0.82rem; margin-top:3px; }
  .badge { display:inline-block; font-size:0.62rem; font-weight:600; padding:1px 7px; border-radius:3px; letter-spacing:0.06em; text-transform:uppercase; margin-left:8px; vertical-align:middle; font-family:'DM Sans'; }
  .badge.np { background:rgba(232,160,32,0.15); color:var(--amber); }
  .badge.cm { background:rgba(37,99,212,0.2); color:#6fa8f5; }
  .st { padding:16px; }
  .sl { font-size:0.68rem; color:var(--slate); text-transform:uppercase; letter-spacing:0.08em; margin-bottom:6px; }
  .sv { font-size:1.7rem; font-family:'Playfair Display',serif; color:var(--cream); }
  .ss { font-size:0.72rem; color:var(--slate); margin-top:3px; }
  .good { color:var(--green-light); } .warn { color:var(--amber); } .bad { color:var(--red); } .blue { color:#6fa8f5; }
  .pb { height:5px; background:var(--navy-light); border-radius:3px; overflow:hidden; }
  .pf { height:100%; border-radius:3px; transition:width 0.5s; }
  .pl { display:flex; justify-content:space-between; font-size:0.72rem; color:var(--slate-light); margin-bottom:4px; }
  .btn { display:inline-flex; align-items:center; gap:6px; padding:7px 14px; border-radius:6px; font-size:0.8rem; font-family:'DM Sans'; cursor:pointer; font-weight:500; border:none; transition:all 0.12s; }
  .btn-amber { background:var(--amber); color:var(--navy); } .btn-amber:hover { background:var(--amber-dim); }
  .btn-blue { background:var(--blue); color:#fff; }
  .btn-out { background:transparent; color:var(--slate-light); border:1px solid var(--border); } .btn-out:hover { color:var(--text); border-color:var(--slate); }
  .btn-ghost { background:transparent; color:var(--amber); border:1px solid var(--border-amber); } .btn-ghost:hover { background:rgba(232,160,32,0.08); }
  .btn-ghost-b { background:transparent; color:#6fa8f5; border:1px solid var(--border-blue); } .btn-ghost-b:hover { background:rgba(37,99,212,0.1); }
  .btn-sm { padding:4px 10px; font-size:0.74rem; }
  .btn-red { background:var(--red); color:#fff; }
  .btn-red:hover { background:#a03030; }
  .wf { width:100%; }
  .fg { margin-bottom:12px; }
  .fl { display:block; font-size:0.74rem; color:var(--slate-light); margin-bottom:4px; font-weight:500; }
  .fi,.fsel,.fta { width:100%; background:var(--navy-light); border:1px solid var(--border); color:var(--text); border-radius:6px; padding:8px 11px; font-family:'DM Sans'; font-size:0.82rem; }
  .fi:focus,.fsel:focus,.fta:focus { outline:none; border-color:var(--amber); }
  .fta { resize:vertical; min-height:72px; }
  .fsel option { background:var(--navy-mid); }
  .tag { display:inline-block; padding:2px 8px; border-radius:3px; font-size:0.68rem; font-weight:500; }
  .tg { background:rgba(46,139,87,0.2); color:var(--green-light); }
  .tr { background:rgba(201,64,64,0.2); color:#e07070; }
  .ts { background:rgba(143,163,184,0.15); color:var(--slate-light); }
  .tb { background:rgba(37,99,212,0.15); color:#6fa8f5; }
  .ta { background:rgba(232,160,32,0.15); color:var(--amber); }
  .alert { padding:10px 14px; border-radius:6px; font-size:0.8rem; margin-bottom:12px; }
  .alert-w { background:rgba(232,160,32,0.1); border:1px solid rgba(232,160,32,0.25); color:#d4a030; }
  .alert-i { background:rgba(37,99,212,0.08); border:1px solid rgba(37,99,212,0.2); color:#6fa8f5; }
  .alert-r { background:rgba(201,64,64,0.1); border:1px solid rgba(201,64,64,0.25); color:#e07070; }
  .alert-g { background:rgba(46,139,87,0.1); border:1px solid rgba(46,139,87,0.25); color:var(--green-light); }
  .tbl { width:100%; border-collapse:collapse; font-size:0.8rem; }
  .tbl th { text-align:left; padding:8px 10px; font-size:0.65rem; color:var(--slate); text-transform:uppercase; letter-spacing:0.08em; border-bottom:1px solid var(--border); font-weight:600; }
  .tbl td { padding:9px 10px; border-bottom:1px solid rgba(143,163,184,0.06); color:var(--slate-light); vertical-align:middle; }
  .tbl tr:last-child td { border-bottom:none; }
  .tbl tr:hover td { background:rgba(255,255,255,0.02); color:var(--text); }
  .ai-box { background:linear-gradient(135deg,var(--navy-mid) 0%,#0f2030 100%); border:1px solid var(--border-amber); border-radius:var(--r); padding:16px; margin-top:16px; }
  .ai-box.b { border-color:var(--border-blue); }
  .ai-lbl { font-size:0.65rem; color:var(--amber); letter-spacing:0.1em; text-transform:uppercase; margin-bottom:8px; font-weight:600; }
  .ai-lbl.b { color:#6fa8f5; }
  .ai-txt { font-size:0.82rem; line-height:1.75; color:var(--cream); white-space:pre-wrap; }
  .chat-wrap { display:flex; flex-direction:column; gap:10px; max-height:300px; overflow-y:auto; }
  .cb { padding:10px 13px; border-radius:7px; font-size:0.81rem; line-height:1.65; max-width:92%; }
  .cb-u { background:var(--navy-light); color:var(--text); align-self:flex-end; }
  .cb-a { background:rgba(232,160,32,0.08); border:1px solid var(--border-amber); color:var(--cream); align-self:flex-start; white-space:pre-wrap; }
  .ci-row { display:flex; gap:7px; margin-top:10px; }
  .ci { flex:1; background:var(--navy-light); border:1px solid var(--border); color:var(--text); border-radius:6px; padding:8px 11px; font-size:0.82rem; font-family:'DM Sans'; }
  .ci:focus { outline:none; border-color:var(--amber); }
  .tab-bar { display:flex; gap:6px; margin-bottom:16px; flex-wrap:wrap; }
  .tab { padding:6px 14px; border-radius:5px; cursor:pointer; font-size:0.79rem; font-weight:500; font-family:'DM Sans'; transition:all 0.12s; }
  .tab.on { background:var(--amber); color:var(--navy); border:none; }
  .tab:not(.on) { background:transparent; color:var(--slate-light); border:1px solid var(--border); }
  .mod-cust { padding:12px 18px; border-top:1px solid var(--border); }
  .mod-title { font-size:0.62rem; color:var(--slate); text-transform:uppercase; letter-spacing:0.1em; margin-bottom:8px; cursor:pointer; display:flex; justify-content:space-between; }
  .mod-row { display:flex; align-items:center; justify-content:space-between; padding:4px 0; }
  .mod-label { font-size:0.76rem; color:var(--slate-light); }
  .sw { width:28px; height:16px; border-radius:8px; cursor:pointer; transition:background 0.2s; position:relative; flex-shrink:0; }
  .sw.on { background:var(--amber); } .sw.off { background:var(--navy-light); border:1px solid var(--border); }
  .sw::after { content:''; position:absolute; width:10px; height:10px; border-radius:50%; background:#fff; top:3px; transition:left 0.2s; }
  .sw.on::after { left:15px; } .sw.off::after { left:2px; }
  .flex { display:flex; } .aic { align-items:center; } .jb { justify-content:space-between; }
  .gap2 { gap:8px; } .gap3 { gap:12px; }
  .mt2 { margin-top:8px; } .mt3 { margin-top:12px; } .mt4 { margin-top:16px; }
  .mb2 { margin-bottom:8px; } .mb3 { margin-bottom:12px; } .mb4 { margin-bottom:16px; }
  .mono { font-family:'DM Mono',monospace; font-size:0.76rem; }
  .dim { opacity:0.55; font-style:italic; }
  .modal-bg { position:fixed; inset:0; background:rgba(0,0,0,0.65); display:flex; align-items:center; justify-content:center; z-index:200; padding:20px; }
  .modal { background:var(--navy-mid); border:1px solid var(--border-amber); border-radius:var(--r); padding:24px; width:100%; max-width:520px; max-height:90vh; overflow-y:auto; }
  .modal h3 { font-size:1.1rem; color:var(--cream); margin-bottom:16px; }
  .section-hdr { font-size:0.68rem; color:var(--slate); text-transform:uppercase; letter-spacing:0.1em; margin:16px 0 8px; font-weight:600; }
  .empty-state { text-align:center; padding:40px 20px; color:var(--slate); font-size:0.85rem; }
  .del-btn { opacity:0; transition:opacity 0.1s; }
  tr:hover .del-btn { opacity:1; }
`;

// ── Module registry ───────────────────────────────────────────────────────────
var MODULES = [
  { id:"dashboard",    label:"Dashboard",         section:"Overview",  vis:"both",        core:true  },
  { id:"grants",       label:"Grant Tracker",     section:"Revenue",   vis:"nonprofit"               },
  { id:"donations",    label:"Donations",         section:"Revenue",   vis:"nonprofit"               },
  { id:"membership",   label:"Membership",        section:"Revenue",   vis:"nonprofit"               },
  { id:"advertising",  label:"Advertising",       section:"Revenue",   vis:"commercial"              },
  { id:"subscriptions",label:"Subscriptions",     section:"Revenue",   vis:"commercial"              },
  { id:"branded",      label:"Branded Content",   section:"Revenue",   vis:"commercial"              },
  { id:"investor",     label:"Investor Relations",section:"Revenue",   vis:"commercial"              },
  { id:"campaigns",    label:"Campaigns",         section:"Revenue",   vis:"both"                    },
  { id:"sponsorship",  label:"Sponsorships",      section:"Revenue",   vis:"both"                    },
  { id:"events",       label:"Events",            section:"Revenue",   vis:"both"                    },
  { id:"platforms",    label:"Platforms",         section:"Revenue",   vis:"both"                    },
  { id:"licensing",    label:"Licensing",         section:"Revenue",   vis:"both"                    },
  { id:"grants-opt",   label:"Grants (Optional)", section:"Optional",  vis:"opt-cm"                  },
  { id:"subs-opt",     label:"Subs (Optional)",   section:"Optional",  vis:"opt-np"                  },
  { id:"vault",        label:"Document Vault",    section:"Admin",     vis:"both",        core:true  },
  { id:"billing",      label:"Billing",           section:"Admin",     vis:"both",        core:true  },
  { id:"settings",     label:"Settings",          section:"Admin",     vis:"both",        core:true  },
  { id:"ai",           label:"AI Assistant",      section:"Admin",     vis:"both",        core:true  },
];

// ── Default demo data ─────────────────────────────────────────────────────────
var DEFAULT_NP = {
  org: { name:"Riverdale Community News", type:"nonprofit", legal:"501(c)(3)", beat:"Local", geography:"Midwest", audience_email:12400, audience_web:48000, notes:"Independent nonprofit newsroom serving the Riverdale metro area." },
  grants: [
    { id:1, funder:"Knight Foundation",    program:"Local News Initiative", amount:85000,  stage:"Active",    deadline:"2025-12-31", restricted:true,  notes:"Annual reporting required." },
    { id:2, funder:"MacArthur Foundation", program:"Local Journalism",      amount:120000, stage:"Submitted", deadline:"2025-06-15", restricted:false, notes:"Submitted March 2025." },
  ],
  donations: [
    { id:1, name:"Sarah Johnson",   amount:5000,  date:"2025-03-15", type:"Major",     recurring:false, notes:"Board connection." },
    { id:2, name:"Anonymous",       amount:250,   date:"2025-04-01", type:"Online",    recurring:true,  notes:"Monthly recurring." },
    { id:3, name:"Robert Chen",     amount:1200,  date:"2025-02-20", type:"Mid-level", recurring:false, notes:"Second year donor." },
  ],
  membership: { tiers:[
    { id:1, name:"Supporter", price:5,  count:920, benefits:"Newsletter, thank-you" },
    { id:2, name:"Member",    price:10, count:680, benefits:"Newsletter, events invite, name in credits" },
    { id:3, name:"Sustainer", price:25, count:200, benefits:"All above + annual report, tote bag" },
    { id:4, name:"Founding",  price:50, count:40,  benefits:"All above + 1-on-1 with editor" },
  ]},
  campaigns: [
    { id:1, name:"Spring Member Drive", type:"Membership",   goal:25000, raised:18400, status:"Active",    end:"2025-05-15", channels:"Email, Social" },
    { id:2, name:"End-of-Year Appeal",  type:"Donation",     goal:60000, raised:60000, status:"Completed", end:"2024-12-31", channels:"Email, Mail"   },
  ],
  sponsorships: [
    { id:1, name:"First National Bank", category:"Newsletter", amount:12000, stage:"Active",      renewal:"2025-08-01", contact:"Sara Kim"  },
    { id:2, name:"Riverdale Health",    category:"Event",      amount:8000,  stage:"Active",      renewal:"2025-06-30", contact:"Mark Chen" },
  ],
  events: [
    { id:1, name:"Community Journalism Summit", type:"Ticketed", tickets:4200, sponsorships:8000, costs:6800, attendees:210, date:"2025-03-15" },
    { id:2, name:"Members-Only Roundtable",     type:"Members",  tickets:0,    sponsorships:0,    costs:800,  attendees:45,  date:"2025-04-02" },
  ],
  platforms: [
    { id:1, name:"YouTube",        monthly:420, subscribers:3200, notes:"" },
    { id:2, name:"Apple Podcasts", monthly:180, subscribers:1800, notes:"" },
    { id:3, name:"Substack",       monthly:340, subscribers:880,  notes:"" },
  ],
  licensing: [
    { id:1, licensee:"Midwest Tribune Network", content:"Investigative housing series", type:"Syndication", amount:4500, status:"Active" },
  ],
  docs: [
    { id:1, title:"FY2024 Annual Report", type:"Annual Report",  year:"2024", description:"Revenue $761K. Membership grew 28%. Grant revenue stable. Staff 9 FTE.", status:"Indexed", sections:14 },
    { id:2, title:"2025 Strategic Plan",  type:"Strategy",       year:"2025", description:"Goal: 3,000 members. Reduce grant dependency to under 35% of revenue.",  status:"Indexed", sections:22 },
  ],
};

var DEFAULT_CM = {
  org: { name:"Riverdale Independent", type:"commercial", model:"Digital-native + newsletter", beat:"Local", geography:"Midwest", audience_email:28400, audience_web:142000, paywall:"Metered (5 free/month)", notes:"Independent commercial newsroom." },
  advertising: [
    { id:1, placement:"Homepage Banner",  type:"Direct",       cpm:18.40, impressions:420000, revenue:7728  },
    { id:2, placement:"Article Body",     type:"Programmatic", cpm:6.20,  impressions:2100000,revenue:13020 },
    { id:3, placement:"Newsletter Top",   type:"Direct",       cpm:28.00, impressions:85000,  revenue:2380  },
    { id:4, placement:"Mobile",           type:"Programmatic", cpm:4.80,  impressions:1800000,revenue:8640  },
  ],
  subscriptions: [
    { id:1, name:"Monthly",  price:6,  count:1840, churn:3.1 },
    { id:2, name:"Annual",   price:48, count:1680, churn:1.1 },
    { id:3, name:"Founding", price:120,count:320,  churn:0.5 },
  ],
  branded: [
    { id:1, client:"Riverdale Health", campaign:"Healthy Living Series", type:"Article + Social", rate:12000, status:"Active",   disclosed:true  },
    { id:2, client:"First National",   campaign:"Financial Literacy Q2",  type:"Newsletter",       rate:8500,  status:"Active",   disclosed:true  },
    { id:3, client:"City University",  campaign:"Fall Enrollment",         type:"Article",          rate:6000,  status:"Proposal",disclosed:false },
  ],
  investors: [
    { id:1, name:"Blue Ridge Ventures", type:"Equity",        amount:250000, ownership:"12%", stage:"Closed", board:true  },
    { id:2, name:"Local Media Fund",    type:"Revenue-Based", amount:150000, ownership:"N/A", stage:"Active", board:false },
  ],
  campaigns: [
    { id:1, name:"Reader Support Drive", type:"Crowdfunding", goal:15000, raised:4200, status:"Active", end:"2025-07-01", channels:"Email, Social" },
  ],
  sponsorships: [
    { id:1, name:"City Auto Group", category:"Podcast", amount:6000, stage:"Negotiating", renewal:null, contact:"Dave Park" },
  ],
  events: [
    { id:1, name:"Investigative Panel", type:"Free", tickets:0, sponsorships:3500, costs:1200, attendees:320, date:"2025-05-20" },
  ],
  platforms: [
    { id:1, name:"YouTube",  monthly:420, subscribers:3200, notes:"" },
    { id:2, name:"Substack", monthly:340, subscribers:880,  notes:"" },
  ],
  licensing: [],
  docs: [
    { id:1, title:"FY2024 Annual Report",       type:"Annual Report",  year:"2024", description:"Revenue $842K. Ad $380K (45%), subs $210K (25%), branded content $140K (17%).", status:"Indexed", sections:12 },
    { id:2, title:"Q1 2025 Ad Revenue Report",  type:"Audience Report",year:"2025", description:"RPM $8.20. Newsletter CPM $28. Fill rate 78%. Google AdSense -14% YoY due to AI Overviews.", status:"Indexed", sections:8  },
    { id:3, title:"Subscriber Cohort Analysis", type:"Strategy",       year:"2025", description:"3,840 paid subs. Churn 2.8%. LTV $142. CAC: $18 social, $9 SEO, $6 email.", status:"Indexed", sections:10 },
  ],
};

var BILLING_NP = [
  { id:"free",      name:"Free",      monthly:0,   cut:10, credits:10,   over:0.20 },
  { id:"sustainer", name:"Sustainer", monthly:49,  cut:5,  credits:100,  over:0.20 },
  { id:"partner",   name:"Partner",   monthly:149, cut:2,  credits:1000, over:0.15 },
];
var BILLING_CM = [
  { id:"free",      name:"Free",      monthly:0,   cut:10, credits:10,   over:0.20 },
  { id:"sustainer", name:"Sustainer", monthly:99,  cut:5,  credits:100,  over:0.20 },
  { id:"partner",   name:"Partner",   monthly:299, cut:2,  credits:1000, over:0.15 },
];

// ── Shared UI ─────────────────────────────────────────────────────────────────
function PB(props) {
  var pct = Math.min((props.value / props.max) * 100, 100);
  return <div className="pb"><div className="pf" style={{ width:pct+"%", background:props.color||"var(--amber)" }} /></div>;
}
function STag(props) {
  var m = { Active:"tg",Submitted:"tb",Drafting:"ta",Prospecting:"ts",Completed:"tg",Planning:"ts",Negotiating:"ta",Closed:"ts",Proposal:"tb","Active - Disclosed":"tg","Missing Disclosure":"tr" };
  return <span className={"tag "+(m[props.s]||"ts")}>{props.s}</span>;
}
function AIBox(props) {
  if (!props.out && !props.loading) return null;
  return <div className={"ai-box"+(props.blue?" b":"")}><div className={"ai-lbl"+(props.blue?" b":"")}>AI - {props.mode}</div>{props.loading?<p className="dim ai-txt">Generating...</p>:<p className="ai-txt">{props.out}</p>}</div>;
}
function Del(props) {
  return <button className="btn btn-red btn-sm del-btn" onClick={props.onClick}>Delete</button>;
}

// ── Modal form helper ─────────────────────────────────────────────────────────
function Modal(props) {
  if (!props.open) return null;
  return (
    <div className="modal-bg" onClick={function(e){ if(e.target===e.currentTarget) props.onClose(); }}>
      <div className="modal">
        <h3>{props.title}</h3>
        {props.children}
        <div className="flex gap2 mt3">
          <button className="btn btn-amber" onClick={props.onSave}>{props.saveLabel||"Save"}</button>
          <button className="btn btn-out" onClick={props.onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
function Field(props) {
  return <div className="fg"><label className="fl">{props.label}</label>{props.children}</div>;
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard(props) {
  var org = props.org; var data = props.data;
  var isCM = org.type === "commercial";
  var rev = [];
  if (isCM) {
    var adTotal = (data.advertising||[]).reduce(function(s,a){ return s+a.revenue; },0);
    var subTotal = (data.subscriptions||[]).reduce(function(s,p){ return s+(p.name==="Annual"?p.price/12*p.count:p.price*p.count); },0);
    var brTotal = (data.branded||[]).filter(function(b){ return b.status==="Active"; }).reduce(function(s,b){ return s+b.rate; },0);
    var evTotal = (data.events||[]).reduce(function(s,e){ return s+e.tickets+e.sponsorships; },0);
    var spTotal = (data.sponsorships||[]).filter(function(s){ return s.stage==="Active"; }).reduce(function(s,x){ return s+x.amount; },0);
    rev = [
      { name:"Advertising",    amount:adTotal,  color:"#2563d4" },
      { name:"Subscriptions",  amount:Math.round(subTotal*12), color:"#3aaf6f" },
      { name:"Branded Content",amount:brTotal,  color:"#e8a020" },
      { name:"Sponsorships",   amount:spTotal,  color:"#8A4BC0" },
      { name:"Events",         amount:evTotal,  color:"#e07070" },
    ];
  } else {
    var grTotal = (data.grants||[]).filter(function(g){ return g.stage==="Active"; }).reduce(function(s,g){ return s+g.amount; },0);
    var donTotal = (data.donations||[]).reduce(function(s,d){ return s+d.amount; },0);
    var memTotal = (data.membership&&data.membership.tiers||[]).reduce(function(s,t){ return s+t.price*t.count*12; },0);
    var evT = (data.events||[]).reduce(function(s,e){ return s+e.tickets+e.sponsorships; },0);
    var spT = (data.sponsorships||[]).filter(function(s){ return s.stage==="Active"; }).reduce(function(s,x){ return s+x.amount; },0);
    rev = [
      { name:"Grants",      amount:grTotal,  color:"#4a90d9" },
      { name:"Donations",   amount:donTotal, color:"#e8a020" },
      { name:"Membership",  amount:memTotal, color:"#3aaf6f" },
      { name:"Events",      amount:evT,      color:"#e07070" },
      { name:"Sponsorships",amount:spT,      color:"#50c8c8" },
    ];
  }
  var total = rev.reduce(function(s,r){ return s+r.amount; },0);
  var maxRev = Math.max.apply(null, rev.map(function(r){ return r.amount; }).concat([1]));
  return (
    <div>
      <div className="ph">
        <h2>{org.name} <span className={"badge "+(isCM?"cm":"np")}>{isCM?"Commercial":"Nonprofit"}</span></h2>
        <p>{isCM?org.model:org.legal} | {org.beat} | {org.geography}</p>
      </div>
      <div className="g4 mb4">
        <div className="card st"><div className="sl">Total Revenue</div><div className="sv">${Math.round(total/1000)}K</div><div className="ss">All tracked streams</div></div>
        <div className="card st"><div className="sl">{isCM?"Paid Subscribers":"Active Members"}</div>
          <div className="sv">{isCM?(data.subscriptions||[]).reduce(function(s,p){ return s+p.count; },0).toLocaleString():(data.membership&&data.membership.tiers||[]).reduce(function(s,t){ return s+t.count; },0).toLocaleString()}</div>
          <div className="ss">{isCM?"Paying subscribers":"Across all tiers"}</div>
        </div>
        <div className="card st"><div className="sl">{isCM?"Ad Placements":"Active Grants"}</div>
          <div className="sv blue">{isCM?(data.advertising||[]).length:(data.grants||[]).filter(function(g){ return g.stage==="Active"; }).length}</div>
        </div>
        <div className="card st"><div className="sl">Active Campaigns</div>
          <div className="sv">{(data.campaigns||[]).filter(function(c){ return c.status==="Active"; }).length}</div>
        </div>
      </div>
      <div className="card">
        <h3 style={{ fontSize:"1rem", marginBottom:16 }}>Revenue by Stream</h3>
        {rev.filter(function(r){ return r.amount > 0; }).map(function(r,i){
          return (
            <div key={i} style={{ marginBottom:10 }}>
              <div className="pl"><span>{r.name}</span><span>${Math.round(r.amount/1000)}K</span></div>
              <PB value={r.amount} max={maxRev} color={r.color} />
            </div>
          );
        })}
        {total === 0 ? <div className="empty-state">No revenue data yet. Add entries in each module.</div> : null}
      </div>
    </div>
  );
}

// ── Grant Tracker ─────────────────────────────────────────────────────────────
function GrantTracker(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [grants, setGrants] = useState(props.grants||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");

  useEffect(function(){ props.onChange(grants); }, [grants]);

  function openAdd() { setEditing(null); setForm({ funder:"", program:"", amount:"", stage:"Prospecting", deadline:"", restricted:false, notes:"" }); setModal(true); }
  function openEdit(g) { setEditing(g.id); setForm({...g}); setModal(true); }
  function save() {
    if (!form.funder) return;
    if (editing) { setGrants(function(gs){ return gs.map(function(g){ return g.id===editing?{...form,id:editing,amount:Number(form.amount)||0}:g; }); }); }
    else { setGrants(function(gs){ return [...gs, {...form,id:Date.now(),amount:Number(form.amount)||0}]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete this grant?")) setGrants(function(gs){ return gs.filter(function(g){ return g.id!==id; }); }); }

  function runAI(mode, g) {
    setAiLoad(true); setAiOut(""); setAiMode(mode);
    var sys = buildSys(org, props.docs||[]);
    var msg = mode==="loi" ? "Write a Letter of Intent for funder: "+g.funder+", program: "+g.program+". Use org data. Under 300 words." : "Assess eligibility and fit for: "+JSON.stringify(g)+". Be direct.";
    askClaude(apiKey, sys, msg).then(function(o){ setAiOut(o); setAiLoad(false); });
  }

  var stages = ["Prospecting","Drafting","Submitted","Active","Awarded"];
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Grant Tracker <span className="badge np">NP</span></h2><p>Full lifecycle from prospecting to reporting</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Grant</button>
      </div>
      <div className="g4 mb4">
        {stages.slice(0,4).map(function(s){
          var items = grants.filter(function(g){ return g.stage===s; });
          return <div key={s} className="card st"><div className="sl">{s}</div><div className="sv">{items.length}</div><div className="ss">${Math.round(items.reduce(function(a,g){ return a+g.amount; },0)/1000)}K</div></div>;
        })}
      </div>
      {grants.length === 0 ? <div className="card"><div className="empty-state">No grants yet. Click + Add Grant to start tracking.</div></div> : (
        <div className="card mb4">
          <table className="tbl">
            <thead><tr><th>Funder</th><th>Program</th><th>Amount</th><th>Stage</th><th>Deadline</th><th>Actions</th></tr></thead>
            <tbody>
              {grants.map(function(g){
                return (
                  <tr key={g.id}>
                    <td style={{ color:"var(--cream)",fontWeight:500 }}>{g.funder}</td>
                    <td>{g.program}</td>
                    <td style={{ color:"var(--amber)" }}>${(g.amount||0).toLocaleString()}</td>
                    <td><STag s={g.stage} /></td>
                    <td className="mono">{g.deadline||"-"}</td>
                    <td><div className="flex gap2">
                      <button className="btn btn-ghost btn-sm" onClick={function(){ runAI("loi",g); }}>AI LOI</button>
                      <button className="btn btn-out btn-sm" onClick={function(){ openEdit(g); }}>Edit</button>
                      <Del onClick={function(){ del(g.id); }} />
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <AIBox out={aiOut} loading={aiLoad} mode={aiMode} />
      <Modal open={modal} title={editing?"Edit Grant":"Add Grant"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Funder *"><input className="fi" value={form.funder||""} onChange={function(e){ setForm({...form,funder:e.target.value}); }} /></Field>
        <Field label="Program"><input className="fi" value={form.program||""} onChange={function(e){ setForm({...form,program:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Amount ($)"><input className="fi" type="number" value={form.amount||""} onChange={function(e){ setForm({...form,amount:e.target.value}); }} /></Field>
          <Field label="Stage"><select className="fsel" value={form.stage||"Prospecting"} onChange={function(e){ setForm({...form,stage:e.target.value}); }}>{stages.map(function(s){ return <option key={s}>{s}</option>; })}</select></Field>
        </div>
        <Field label="Deadline"><input className="fi" type="date" value={form.deadline||""} onChange={function(e){ setForm({...form,deadline:e.target.value}); }} /></Field>
        <Field label="Notes"><textarea className="fta" value={form.notes||""} onChange={function(e){ setForm({...form,notes:e.target.value}); }} /></Field>
      </Modal>
    </div>
  );
}

// ── Donations ─────────────────────────────────────────────────────────────────
function DonationsModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [donations, setDonations] = useState(props.donations||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false);

  useEffect(function(){ props.onChange(donations); }, [donations]);

  function openAdd() { setEditing(null); setForm({ name:"", amount:"", date:"", type:"Online", recurring:false, notes:"" }); setModal(true); }
  function openEdit(d) { setEditing(d.id); setForm({...d}); setModal(true); }
  function save() {
    if (!form.name) return;
    if (editing) { setDonations(function(ds){ return ds.map(function(d){ return d.id===editing?{...form,id:editing,amount:Number(form.amount)||0}:d; }); }); }
    else { setDonations(function(ds){ return [...ds,{...form,id:Date.now(),amount:Number(form.amount)||0}]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setDonations(function(ds){ return ds.filter(function(d){ return d.id!==id; }); }); }

  var total = donations.reduce(function(s,d){ return s+d.amount; },0);
  var recurring = donations.filter(function(d){ return d.recurring; }).length;

  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Donations <span className="badge np">NP</span></h2><p>Donor records and acknowledgment tools</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Donation</button>
      </div>
      <div className="g3 mb4">
        <div className="card st"><div className="sl">Total Donated</div><div className="sv">${total.toLocaleString()}</div></div>
        <div className="card st"><div className="sl">Donors</div><div className="sv">{donations.length}</div></div>
        <div className="card st"><div className="sl">Recurring</div><div className="sv good">{recurring}</div></div>
      </div>
      {donations.length === 0 ? <div className="card"><div className="empty-state">No donations yet. Click + Add Donation to start.</div></div> : (
        <div className="card mb4">
          <table className="tbl">
            <thead><tr><th>Donor</th><th>Amount</th><th>Date</th><th>Type</th><th>Recurring</th><th>Actions</th></tr></thead>
            <tbody>
              {donations.map(function(d){
                return <tr key={d.id}>
                  <td style={{ color:"var(--cream)",fontWeight:500 }}>{d.name}</td>
                  <td style={{ color:"var(--amber)" }}>${d.amount.toLocaleString()}</td>
                  <td className="mono">{d.date||"-"}</td>
                  <td><span className="tag ts">{d.type}</span></td>
                  <td>{d.recurring?<span className="tag tg">Yes</span>:<span className="tag ts">No</span>}</td>
                  <td><div className="flex gap2">
                    <button className="btn btn-ghost btn-sm" onClick={function(){
                      setAiLoad(true); setAiOut("");
                      askClaude(apiKey, buildSys(org,props.docs||[]), "Write a warm acknowledgment letter for donor "+d.name+" who gave $"+d.amount+". Under 150 words.").then(function(o){ setAiOut(o); setAiLoad(false); });
                    }}>AI Thank-you</button>
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(d); }}>Edit</button>
                    <Del onClick={function(){ del(d.id); }} />
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <AIBox out={aiOut} loading={aiLoad} mode="Acknowledgment letter" />
      <Modal open={modal} title={editing?"Edit Donation":"Add Donation"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Donor name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Amount ($)"><input className="fi" type="number" value={form.amount||""} onChange={function(e){ setForm({...form,amount:e.target.value}); }} /></Field>
          <Field label="Date"><input className="fi" type="date" value={form.date||""} onChange={function(e){ setForm({...form,date:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Type"><select className="fsel" value={form.type||"Online"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            {["Online","Major","Mid-level","Small","Mail","Event"].map(function(t){ return <option key={t}>{t}</option>; })}
          </select></Field>
          <Field label="Recurring"><select className="fsel" value={form.recurring?"yes":"no"} onChange={function(e){ setForm({...form,recurring:e.target.value==="yes"}); }}>
            <option value="no">No</option><option value="yes">Yes</option>
          </select></Field>
        </div>
        <Field label="Notes"><textarea className="fta" value={form.notes||""} onChange={function(e){ setForm({...form,notes:e.target.value}); }} /></Field>
      </Modal>
    </div>
  );
}

// ── Membership ────────────────────────────────────────────────────────────────
function MembershipModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [tiers, setTiers] = useState((props.membership&&props.membership.tiers)||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");

  useEffect(function(){ props.onChange({ tiers:tiers }); }, [tiers]);

  function openAdd() { setEditing(null); setForm({ name:"", price:"", count:"", benefits:"" }); setModal(true); }
  function openEdit(t) { setEditing(t.id); setForm({...t}); setModal(true); }
  function save() {
    if (!form.name) return;
    var item = {...form, id:editing||Date.now(), price:Number(form.price)||0, count:Number(form.count)||0};
    if (editing) { setTiers(function(ts){ return ts.map(function(t){ return t.id===editing?item:t; }); }); }
    else { setTiers(function(ts){ return [...ts,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete tier?")) setTiers(function(ts){ return ts.filter(function(t){ return t.id!==id; }); }); }

  var totalMembers = tiers.reduce(function(s,t){ return s+t.count; },0);
  var mrr = tiers.reduce(function(s,t){ return s+t.price*t.count; },0);

  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Membership <span className="badge np">NP</span></h2><p>Tiers, MRR, and member communications</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Tier</button>
      </div>
      <div className="g4 mb4">
        <div className="card st"><div className="sl">Total Members</div><div className="sv">{totalMembers.toLocaleString()}</div></div>
        <div className="card st"><div className="sl">MRR</div><div className="sv blue">${mrr.toLocaleString()}</div></div>
        <div className="card st"><div className="sl">ARR</div><div className="sv">${(mrr*12).toLocaleString()}</div></div>
        <div className="card st"><div className="sl">Tiers</div><div className="sv">{tiers.length}</div></div>
      </div>
      {tiers.length === 0 ? <div className="card"><div className="empty-state">No membership tiers yet. Click + Add Tier to start.</div></div> : (
        <div className="g3 mb4">
          {tiers.map(function(t){
            return (
              <div key={t.id} className="card">
                <div className="flex jb aic mb2">
                  <h3 style={{ fontSize:"1rem" }}>{t.name}</h3>
                  <div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(t); }}>Edit</button>
                    <Del onClick={function(){ del(t.id); }} />
                  </div>
                </div>
                <div style={{ fontSize:"1.5rem",fontFamily:"Playfair Display",color:"var(--amber)",marginBottom:4 }}>${t.price}<span style={{ fontSize:"0.8rem",color:"var(--slate)" }}>/mo</span></div>
                <div style={{ fontSize:"0.72rem",color:"var(--slate)",marginBottom:8 }}>{t.count} members - ${(t.price*t.count).toLocaleString()}/mo</div>
                <PB value={t.count} max={Math.max(totalMembers,1)} color="var(--amber)" />
                {t.benefits ? <div style={{ fontSize:"0.72rem",color:"var(--slate)",marginTop:8 }}>{t.benefits}</div> : null}
              </div>
            );
          })}
        </div>
      )}
      <div className="card card-amber">
        <div className="ai-lbl mb3">AI Tools</div>
        {[{m:"benefits",l:"Suggest tier benefits"},{m:"welcome",l:"Write welcome email"},{m:"winback",l:"Write win-back email"}].map(function(item){
          return <button key={item.m} className="btn btn-ghost mb2 mr2" onClick={function(){
            setAiLoad(true); setAiOut(""); setAiMode(item.m);
            var msgs = { benefits:"Suggest member benefits for each tier: "+JSON.stringify(tiers)+". Be creative and specific to a local newsroom.", welcome:"Write a warm welcome email for a new Supporter ($"+((tiers[0]&&tiers[0].price)||5)+"/mo) member of "+org.name+".", winback:"Write a win-back email for lapsed members of "+org.name+". Warm, not desperate." };
            askClaude(apiKey, buildSys(org,props.docs||[]), msgs[item.m]).then(function(o){ setAiOut(o); setAiLoad(false); });
          }}>{item.l}</button>;
        })}
      </div>
      <AIBox out={aiOut} loading={aiLoad} mode={aiMode} />
      <Modal open={modal} title={editing?"Edit Tier":"Add Tier"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Tier name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Monthly price ($)"><input className="fi" type="number" value={form.price||""} onChange={function(e){ setForm({...form,price:e.target.value}); }} /></Field>
          <Field label="Current member count"><input className="fi" type="number" value={form.count||""} onChange={function(e){ setForm({...form,count:e.target.value}); }} /></Field>
        </div>
        <Field label="Benefits"><textarea className="fta" value={form.benefits||""} onChange={function(e){ setForm({...form,benefits:e.target.value}); }} placeholder="Newsletter, events, tote bag..." /></Field>
      </Modal>
    </div>
  );
}

// ── Advertising ───────────────────────────────────────────────────────────────
function AdvertisingModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [placements, setPlacements] = useState(props.advertising||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");

  useEffect(function(){ props.onChange(placements); }, [placements]);

  function openAdd() { setEditing(null); setForm({ placement:"", type:"Direct", cpm:"", impressions:"", revenue:"" }); setModal(true); }
  function openEdit(p) { setEditing(p.id); setForm({...p}); setModal(true); }
  function save() {
    if (!form.placement) return;
    var item = {...form,id:editing||Date.now(),cpm:Number(form.cpm)||0,impressions:Number(form.impressions)||0,revenue:Number(form.revenue)||0};
    if (editing) { setPlacements(function(ps){ return ps.map(function(p){ return p.id===editing?item:p; }); }); }
    else { setPlacements(function(ps){ return [...ps,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setPlacements(function(ps){ return ps.filter(function(p){ return p.id!==id; }); }); }

  var totalRev = placements.reduce(function(s,p){ return s+p.revenue; },0);
  var avgRpm = placements.length > 0 ? (placements.reduce(function(s,p){ return s+p.cpm; },0)/placements.length).toFixed(2) : 0;

  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Advertising <span className="badge cm">CM</span></h2><p>Direct-sold and programmatic placements</p></div>
        <button className="btn btn-blue" onClick={openAdd}>+ Add Placement</button>
      </div>
      <div className="g3 mb4">
        <div className="card st"><div className="sl">Total Ad Revenue</div><div className="sv">${totalRev.toLocaleString()}</div></div>
        <div className="card st"><div className="sl">Avg CPM</div><div className="sv blue">${avgRpm}</div></div>
        <div className="card st"><div className="sl">Placements</div><div className="sv">{placements.length}</div></div>
      </div>
      {placements.length === 0 ? <div className="card"><div className="empty-state">No placements yet. Click + Add Placement to start.</div></div> : (
        <div className="card mb4">
          <table className="tbl">
            <thead><tr><th>Placement</th><th>Type</th><th>CPM</th><th>Impressions</th><th>Revenue</th><th>Actions</th></tr></thead>
            <tbody>
              {placements.map(function(p){
                return <tr key={p.id}>
                  <td style={{ color:"var(--cream)",fontWeight:500 }}>{p.placement}</td>
                  <td><span className={"tag "+(p.type==="Direct"?"tb":"ts")}>{p.type}</span></td>
                  <td className="mono blue">${p.cpm.toFixed(2)}</td>
                  <td className="mono">{(p.impressions||0).toLocaleString()}</td>
                  <td style={{ color:"var(--green-light)" }}>${p.revenue.toLocaleString()}</td>
                  <td><div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(p); }}>Edit</button>
                    <Del onClick={function(){ del(p.id); }} />
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="card card-blue mb3">
        <div className="ai-lbl b mb2">AI Tools</div>
        {[{m:"ratecard",l:"Build rate card"},{m:"pitch",l:"Write advertiser pitch"},{m:"floor",l:"Optimize floor prices"}].map(function(item){
          return <button key={item.m} className="btn btn-ghost-b mb2 mr2" onClick={function(){
            setAiLoad(true); setAiOut(""); setAiMode(item.m);
            var msgs = { ratecard:"Build a digital ad rate card for "+org.name+". Audience: "+org.audience_web+" monthly uniques, "+org.audience_email+" email subscribers. Include display, newsletter, podcast packages.", pitch:"Write a compelling advertiser pitch for "+org.name+". Local audience, engagement stats, why local beats national.", floor:"Analyze these ad placements and suggest floor price adjustments: "+JSON.stringify(placements) };
            askClaude(apiKey, buildSys(org,props.docs||[]), msgs[item.m]).then(function(o){ setAiOut(o); setAiLoad(false); });
          }}>{item.l}</button>;
        })}
      </div>
      <AIBox out={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
      <Modal open={modal} title={editing?"Edit Placement":"Add Placement"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Placement name *"><input className="fi" value={form.placement||""} onChange={function(e){ setForm({...form,placement:e.target.value}); }} placeholder="Homepage Banner, Newsletter Top..." /></Field>
        <div className="g2">
          <Field label="Type"><select className="fsel" value={form.type||"Direct"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            <option>Direct</option><option>Programmatic</option>
          </select></Field>
          <Field label="CPM ($)"><input className="fi" type="number" step="0.01" value={form.cpm||""} onChange={function(e){ setForm({...form,cpm:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Monthly impressions"><input className="fi" type="number" value={form.impressions||""} onChange={function(e){ setForm({...form,impressions:e.target.value}); }} /></Field>
          <Field label="Monthly revenue ($)"><input className="fi" type="number" value={form.revenue||""} onChange={function(e){ setForm({...form,revenue:e.target.value}); }} /></Field>
        </div>
      </Modal>
    </div>
  );
}

// ── Subscriptions ─────────────────────────────────────────────────────────────
function SubscriptionsModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [plans, setPlans] = useState(props.subscriptions||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");

  useEffect(function(){ props.onChange(plans); }, [plans]);

  function openAdd() { setEditing(null); setForm({ name:"", price:"", count:"", churn:"" }); setModal(true); }
  function openEdit(p) { setEditing(p.id); setForm({...p}); setModal(true); }
  function save() {
    if (!form.name) return;
    var item = {...form,id:editing||Date.now(),price:Number(form.price)||0,count:Number(form.count)||0,churn:Number(form.churn)||0};
    if (editing) { setPlans(function(ps){ return ps.map(function(p){ return p.id===editing?item:p; }); }); }
    else { setPlans(function(ps){ return [...ps,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete plan?")) setPlans(function(ps){ return ps.filter(function(p){ return p.id!==id; }); }); }

  var totalSubs = plans.reduce(function(s,p){ return s+p.count; },0);
  var mrr = plans.reduce(function(s,p){ return s+(p.name==="Annual"?p.price/12*p.count:p.price*p.count); },0);
  var avgChurn = plans.length > 0 ? (plans.reduce(function(s,p){ return s+p.churn; },0)/plans.length).toFixed(1) : 0;

  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Subscriptions <span className="badge cm">CM</span></h2><p>Plans, subscriber counts, and churn</p></div>
        <button className="btn btn-blue" onClick={openAdd}>+ Add Plan</button>
      </div>
      <div className="g4 mb4">
        <div className="card st"><div className="sl">Total Subscribers</div><div className="sv">{totalSubs.toLocaleString()}</div></div>
        <div className="card st"><div className="sl">MRR</div><div className="sv blue">${Math.round(mrr).toLocaleString()}</div></div>
        <div className="card st"><div className="sl">ARR</div><div className="sv">${Math.round(mrr*12).toLocaleString()}</div></div>
        <div className="card st"><div className="sl">Avg Churn</div><div className={"sv "+(avgChurn>3?"warn":"good")}>{avgChurn}%</div></div>
      </div>
      {plans.length === 0 ? <div className="card"><div className="empty-state">No subscription plans yet. Click + Add Plan to start.</div></div> : (
        <div className="g3 mb4">
          {plans.map(function(p){
            return (
              <div key={p.id} className="card">
                <div className="flex jb aic mb2">
                  <h3 style={{ fontSize:"1rem" }}>{p.name}</h3>
                  <div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(p); }}>Edit</button>
                    <Del onClick={function(){ del(p.id); }} />
                  </div>
                </div>
                <div style={{ fontSize:"1.5rem",fontFamily:"Playfair Display",color:"#6fa8f5",marginBottom:4 }}>${p.price}<span style={{ fontSize:"0.8rem",color:"var(--slate)" }}>{p.name==="Annual"?"/yr":"/mo"}</span></div>
                <div style={{ fontSize:"0.72rem",color:"var(--slate)",marginBottom:8 }}>{p.count.toLocaleString()} subscribers | {p.churn}% churn</div>
                <PB value={p.count} max={Math.max(totalSubs,1)} color="var(--blue)" />
              </div>
            );
          })}
        </div>
      )}
      <div className="card card-blue mb3">
        <div className="ai-lbl b mb2">AI Tools</div>
        {[{m:"winback",l:"Write win-back sequence"},{m:"pricing",l:"Analyze pricing"},{m:"paywall",l:"Paywall strategy"}].map(function(item){
          return <button key={item.m} className="btn btn-ghost-b mb2 mr2" onClick={function(){
            setAiLoad(true); setAiOut(""); setAiMode(item.m);
            var msgs = { winback:"Write a 3-email win-back sequence for churned subscribers of "+org.name+". Warm, not desperate.", pricing:"Analyze these subscription plans: "+JSON.stringify(plans)+". Suggest pricing optimizations based on LTV/CAC.", paywall:"Recommend an optimal paywall strategy for "+org.name+" with "+org.audience_web+" monthly uniques and current subscriber data." };
            askClaude(apiKey, buildSys(org,props.docs||[]), msgs[item.m]).then(function(o){ setAiOut(o); setAiLoad(false); });
          }}>{item.l}</button>;
        })}
      </div>
      <AIBox out={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
      <Modal open={modal} title={editing?"Edit Plan":"Add Plan"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Plan name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} placeholder="Monthly, Annual, Founding..." /></Field>
        <div className="g2">
          <Field label="Price ($)"><input className="fi" type="number" value={form.price||""} onChange={function(e){ setForm({...form,price:e.target.value}); }} /></Field>
          <Field label="Subscriber count"><input className="fi" type="number" value={form.count||""} onChange={function(e){ setForm({...form,count:e.target.value}); }} /></Field>
        </div>
        <Field label="Monthly churn (%)"><input className="fi" type="number" step="0.1" value={form.churn||""} onChange={function(e){ setForm({...form,churn:e.target.value}); }} /></Field>
      </Modal>
    </div>
  );
}

// ── Branded Content ───────────────────────────────────────────────────────────
function BrandedModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [items, setItems] = useState(props.branded||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");

  useEffect(function(){ props.onChange(items); }, [items]);

  function openAdd() { setEditing(null); setForm({ client:"", campaign:"", type:"Article", rate:"", status:"Proposal", disclosed:false }); setModal(true); }
  function openEdit(i) { setEditing(i.id); setForm({...i}); setModal(true); }
  function save() {
    if (!form.client) return;
    var item = {...form,id:editing||Date.now(),rate:Number(form.rate)||0};
    if (editing) { setItems(function(is){ return is.map(function(i){ return i.id===editing?item:i; }); }); }
    else { setItems(function(is){ return [...is,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setItems(function(is){ return is.filter(function(i){ return i.id!==id; }); }); }

  var issues = items.filter(function(i){ return !i.disclosed && i.status==="Active"; }).length;
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Branded Content <span className="badge cm">CM</span></h2><p>Content studio pipeline and FTC compliance</p></div>
        <button className="btn btn-blue" onClick={openAdd}>+ Add Campaign</button>
      </div>
      {issues > 0 ? <div className="alert alert-r mb3">{issues} active campaign(s) missing required FTC disclosure label.</div> : null}
      {items.length === 0 ? <div className="card"><div className="empty-state">No branded content campaigns yet. Click + Add Campaign to start.</div></div> : (
        <div className="card mb4">
          <table className="tbl">
            <thead><tr><th>Client</th><th>Campaign</th><th>Type</th><th>Rate</th><th>Status</th><th>FTC</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map(function(i){
                return <tr key={i.id}>
                  <td style={{ color:"var(--cream)",fontWeight:500 }}>{i.client}</td>
                  <td>{i.campaign}</td>
                  <td><span className="tag ts">{i.type}</span></td>
                  <td style={{ color:"var(--blue)" }}>${(i.rate||0).toLocaleString()}</td>
                  <td><STag s={i.status} /></td>
                  <td>{i.disclosed?<span className="tag tg">Disclosed</span>:<span className="tag tr">Missing</span>}</td>
                  <td><div className="flex gap2">
                    <button className="btn btn-ghost-b btn-sm" onClick={function(){
                      setAiLoad(true); setAiOut(""); setAiMode("pitch");
                      askClaude(apiKey, buildSys(org,props.docs||[]), "Write a branded content pitch for "+i.client+". Campaign: "+i.campaign+". Type: "+i.type+". Under 200 words.").then(function(o){ setAiOut(o); setAiLoad(false); });
                    }}>AI Pitch</button>
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(i); }}>Edit</button>
                    <Del onClick={function(){ del(i.id); }} />
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <button className="btn btn-ghost-b mb3" onClick={function(){
        setAiLoad(true); setAiOut(""); setAiMode("ftc");
        askClaude(apiKey, buildSys(org,props.docs||[]), "Write FTC-compliant disclosure language for: sponsored article, affiliate review, branded social post. Be specific.").then(function(o){ setAiOut(o); setAiLoad(false); });
      }}>AI: Generate FTC disclosure language</button>
      <AIBox out={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
      <Modal open={modal} title={editing?"Edit Campaign":"Add Campaign"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Client *"><input className="fi" value={form.client||""} onChange={function(e){ setForm({...form,client:e.target.value}); }} /></Field>
        <Field label="Campaign name"><input className="fi" value={form.campaign||""} onChange={function(e){ setForm({...form,campaign:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Content type"><select className="fsel" value={form.type||"Article"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            {["Article","Newsletter","Social","Video","Content Series","Podcast"].map(function(t){ return <option key={t}>{t}</option>; })}
          </select></Field>
          <Field label="Rate ($)"><input className="fi" type="number" value={form.rate||""} onChange={function(e){ setForm({...form,rate:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Status"><select className="fsel" value={form.status||"Proposal"} onChange={function(e){ setForm({...form,status:e.target.value}); }}>
            {["Proposal","Active","Completed","Cancelled"].map(function(s){ return <option key={s}>{s}</option>; })}
          </select></Field>
          <Field label="FTC Disclosed"><select className="fsel" value={form.disclosed?"yes":"no"} onChange={function(e){ setForm({...form,disclosed:e.target.value==="yes"}); }}>
            <option value="no">No</option><option value="yes">Yes</option>
          </select></Field>
        </div>
      </Modal>
    </div>
  );
}

// ── Investor Relations ────────────────────────────────────────────────────────
function InvestorModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [investors, setInvestors] = useState(props.investors||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");

  useEffect(function(){ props.onChange(investors); }, [investors]);

  function openAdd() { setEditing(null); setForm({ name:"", type:"Equity", amount:"", ownership:"", stage:"Closed", board:false }); setModal(true); }
  function openEdit(i) { setEditing(i.id); setForm({...i}); setModal(true); }
  function save() {
    if (!form.name) return;
    var item = {...form,id:editing||Date.now(),amount:Number(form.amount)||0};
    if (editing) { setInvestors(function(is){ return is.map(function(i){ return i.id===editing?item:i; }); }); }
    else { setInvestors(function(is){ return [...is,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setInvestors(function(is){ return is.filter(function(i){ return i.id!==id; }); }); }

  var total = investors.reduce(function(s,i){ return s+i.amount; },0);
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Investor Relations <span className="badge cm">CM</span></h2><p>Cap table, runway, and investor communications</p></div>
        <button className="btn btn-blue" onClick={openAdd}>+ Add Investor</button>
      </div>
      <div className="g3 mb4">
        <div className="card st"><div className="sl">Total Raised</div><div className="sv">${Math.round(total/1000)}K</div></div>
        <div className="card st"><div className="sl">Investors</div><div className="sv">{investors.length}</div></div>
        <div className="card st"><div className="sl">Board Seats</div><div className="sv">{investors.filter(function(i){ return i.board; }).length}</div></div>
      </div>
      {investors.length === 0 ? <div className="card"><div className="empty-state">No investors yet. Click + Add Investor to start.</div></div> : (
        <div className="card mb4">
          <table className="tbl">
            <thead><tr><th>Investor</th><th>Type</th><th>Amount</th><th>Ownership</th><th>Stage</th><th>Board</th><th>Actions</th></tr></thead>
            <tbody>
              {investors.map(function(i){
                return <tr key={i.id}>
                  <td style={{ color:"var(--cream)",fontWeight:500 }}>{i.name}</td>
                  <td><span className="tag ts">{i.type}</span></td>
                  <td style={{ color:"var(--blue)" }}>${i.amount.toLocaleString()}</td>
                  <td className="mono">{i.ownership||"-"}</td>
                  <td><STag s={i.stage} /></td>
                  <td>{i.board?<span className="tag ta">Board</span>:<span className="tag ts">No</span>}</td>
                  <td><div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(i); }}>Edit</button>
                    <Del onClick={function(){ del(i.id); }} />
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="card card-blue mb3">
        <div className="ai-lbl b mb2">AI Tools</div>
        {[{m:"update",l:"Write investor update"},{m:"pitch",l:"Write funding pitch"},{m:"rbf",l:"Explain revenue-based financing"}].map(function(item){
          return <button key={item.m} className="btn btn-ghost-b mb2 mr2" onClick={function(){
            setAiLoad(true); setAiOut(""); setAiMode(item.m);
            var msgs = { update:"Write a monthly investor update for "+org.name+". Key metrics, what's working, what's not, asks. Under 250 words.", pitch:"Write a funding pitch for "+org.name+" targeting a local media fund. Market, model, traction. Under 300 words.", rbf:"Explain revenue-based financing for "+org.name+". How it works, realistic facility size, pros/cons vs equity." };
            askClaude(apiKey, buildSys(org,props.docs||[]), msgs[item.m]).then(function(o){ setAiOut(o); setAiLoad(false); });
          }}>{item.l}</button>;
        })}
      </div>
      <AIBox out={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
      <Modal open={modal} title={editing?"Edit Investor":"Add Investor"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Investor name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Investment type"><select className="fsel" value={form.type||"Equity"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            {["Equity","Convertible Note","SAFE","Revenue-Based","Debt","Grant"].map(function(t){ return <option key={t}>{t}</option>; })}
          </select></Field>
          <Field label="Amount ($)"><input className="fi" type="number" value={form.amount||""} onChange={function(e){ setForm({...form,amount:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Ownership %"><input className="fi" value={form.ownership||""} onChange={function(e){ setForm({...form,ownership:e.target.value}); }} placeholder="12%, N/A, TBD" /></Field>
          <Field label="Stage"><select className="fsel" value={form.stage||"Closed"} onChange={function(e){ setForm({...form,stage:e.target.value}); }}>
            {["Prospecting","Negotiating","Closed","Active","Exited"].map(function(s){ return <option key={s}>{s}</option>; })}
          </select></Field>
        </div>
        <Field label="Board seat"><select className="fsel" value={form.board?"yes":"no"} onChange={function(e){ setForm({...form,board:e.target.value==="yes"}); }}>
          <option value="no">No</option><option value="yes">Yes</option>
        </select></Field>
      </Modal>
    </div>
  );
}

// ── Campaigns ─────────────────────────────────────────────────────────────────
function CampaignsModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [campaigns, setCampaigns] = useState(props.campaigns||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false);

  useEffect(function(){ props.onChange(campaigns); }, [campaigns]);

  function openAdd() { setEditing(null); setForm({ name:"", type:"Membership", goal:"", raised:"0", status:"Planning", end:"", channels:"Email" }); setModal(true); }
  function openEdit(c) { setEditing(c.id); setForm({...c}); setModal(true); }
  function save() {
    if (!form.name) return;
    var item = {...form,id:editing||Date.now(),goal:Number(form.goal)||0,raised:Number(form.raised)||0};
    if (editing) { setCampaigns(function(cs){ return cs.map(function(c){ return c.id===editing?item:c; }); }); }
    else { setCampaigns(function(cs){ return [...cs,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setCampaigns(function(cs){ return cs.filter(function(c){ return c.id!==id; }); }); }

  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Campaigns</h2><p>Fundraising campaigns and crowdfunding</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Campaign</button>
      </div>
      {campaigns.length === 0 ? <div className="card"><div className="empty-state">No campaigns yet. Click + Add Campaign to start.</div></div> : (
        <div className="g3 mb4">
          {campaigns.map(function(c){
            return (
              <div key={c.id} className="card" style={{ borderColor:c.status==="Active"?"var(--border-amber)":"var(--border)" }}>
                <div className="flex jb aic mb2"><span className="tag ts">{c.type}</span><STag s={c.status} /></div>
                <h3 style={{ fontSize:"0.95rem", margin:"8px 0" }}>{c.name}</h3>
                <PB value={c.raised} max={Math.max(c.goal,1)} color={c.status==="Completed"?"var(--green-light)":"var(--amber)"} />
                <div style={{ fontSize:"0.74rem",color:"var(--slate)",margin:"5px 0 10px" }}>${c.raised.toLocaleString()} of ${c.goal.toLocaleString()} | Ends {c.end||"-"}</div>
                <div className="flex gap2">
                  <button className="btn btn-ghost btn-sm" onClick={function(){
                    askClaude(apiKey, buildSys(org,props.docs||[]), "Write a fundraising appeal for the "+c.name+" campaign ("+c.type+"). Goal: $"+c.goal+". Under 200 words.").then(function(o){ setAiOut(o); setAiLoad(false); });
                    setAiLoad(true); setAiOut("");
                  }}>AI Appeal</button>
                  <button className="btn btn-out btn-sm" onClick={function(){ openEdit(c); }}>Edit</button>
                  <Del onClick={function(){ del(c.id); }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      <AIBox out={aiOut} loading={aiLoad} mode="Campaign copy" />
      <Modal open={modal} title={editing?"Edit Campaign":"Add Campaign"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Campaign name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Type"><select className="fsel" value={form.type||"Membership"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            {["Membership","Donation","Crowdfunding","Emergency"].map(function(t){ return <option key={t}>{t}</option>; })}
          </select></Field>
          <Field label="Status"><select className="fsel" value={form.status||"Planning"} onChange={function(e){ setForm({...form,status:e.target.value}); }}>
            {["Planning","Active","Completed","Cancelled"].map(function(s){ return <option key={s}>{s}</option>; })}
          </select></Field>
        </div>
        <div className="g2">
          <Field label="Goal ($)"><input className="fi" type="number" value={form.goal||""} onChange={function(e){ setForm({...form,goal:e.target.value}); }} /></Field>
          <Field label="Raised so far ($)"><input className="fi" type="number" value={form.raised||""} onChange={function(e){ setForm({...form,raised:e.target.value}); }} /></Field>
        </div>
        <Field label="End date"><input className="fi" type="date" value={form.end||""} onChange={function(e){ setForm({...form,end:e.target.value}); }} /></Field>
        <Field label="Channels"><input className="fi" value={form.channels||""} onChange={function(e){ setForm({...form,channels:e.target.value}); }} placeholder="Email, Social, Mail..." /></Field>
      </Modal>
    </div>
  );
}

// ── Sponsorships ──────────────────────────────────────────────────────────────
function SponsorshipsModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [sponsors, setSponsors] = useState(props.sponsorships||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false);

  useEffect(function(){ props.onChange(sponsors); }, [sponsors]);

  function openAdd() { setEditing(null); setForm({ name:"", category:"Newsletter", amount:"", stage:"Prospecting", renewal:"", contact:"" }); setModal(true); }
  function openEdit(s) { setEditing(s.id); setForm({...s}); setModal(true); }
  function save() {
    if (!form.name) return;
    var item = {...form,id:editing||Date.now(),amount:Number(form.amount)||0};
    if (editing) { setSponsors(function(ss){ return ss.map(function(s){ return s.id===editing?item:s; }); }); }
    else { setSponsors(function(ss){ return [...ss,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setSponsors(function(ss){ return ss.filter(function(s){ return s.id!==id; }); }); }

  var stages = ["Prospecting","Negotiating","Active","Completed"];
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Sponsorships</h2><p>Pipeline CRM and direct sales</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Sponsor</button>
      </div>
      {sponsors.length === 0 ? <div className="card"><div className="empty-state">No sponsors yet. Click + Add Sponsor to start.</div></div> : (
        <div className="g3 mb4">
          {["Prospecting","Negotiating","Active"].map(function(stage){
            var items = sponsors.filter(function(s){ return s.stage===stage; });
            return (
              <div key={stage} className="card">
                <div className="sl mb2">{stage}</div>
                {items.length === 0 ? <div style={{ fontSize:"0.78rem",color:"var(--slate)" }}>None</div> : null}
                {items.map(function(s){
                  return (
                    <div key={s.id} style={{ padding:"10px",background:"var(--navy-light)",borderRadius:6,marginBottom:8 }}>
                      <div className="flex jb aic">
                        <span style={{ fontSize:"0.83rem",color:"var(--cream)" }}>{s.name}</span>
                        <span style={{ color:"var(--amber)" }}>${Math.round(s.amount/1000)}K</span>
                      </div>
                      <div style={{ fontSize:"0.72rem",color:"var(--slate)",marginTop:2 }}>{s.category}</div>
                      {s.renewal ? <div style={{ fontSize:"0.68rem",color:"var(--amber)",marginTop:2 }}>Renewal: {s.renewal}</div> : null}
                      <div className="flex gap2 mt2">
                        <button className="btn btn-ghost btn-sm" onClick={function(){
                          setAiLoad(true); setAiOut("");
                          askClaude(apiKey, buildSys(org,props.docs||[]), "Write a sponsorship pitch for "+s.name+" (category: "+s.category+", deal: $"+s.amount+"). Include audience value prop.").then(function(o){ setAiOut(o); setAiLoad(false); });
                        }}>AI Pitch</button>
                        <button className="btn btn-out btn-sm" onClick={function(){ openEdit(s); }}>Edit</button>
                        <Del onClick={function(){ del(s.id); }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
      <AIBox out={aiOut} loading={aiLoad} mode="Sponsorship pitch" />
      <Modal open={modal} title={editing?"Edit Sponsor":"Add Sponsor"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Company name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Category"><select className="fsel" value={form.category||"Newsletter"} onChange={function(e){ setForm({...form,category:e.target.value}); }}>
            {["Newsletter","Podcast","Event","Display","Content","Other"].map(function(c){ return <option key={c}>{c}</option>; })}
          </select></Field>
          <Field label="Amount ($)"><input className="fi" type="number" value={form.amount||""} onChange={function(e){ setForm({...form,amount:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Stage"><select className="fsel" value={form.stage||"Prospecting"} onChange={function(e){ setForm({...form,stage:e.target.value}); }}>
            {stages.map(function(s){ return <option key={s}>{s}</option>; })}
          </select></Field>
          <Field label="Contact"><input className="fi" value={form.contact||""} onChange={function(e){ setForm({...form,contact:e.target.value}); }} /></Field>
        </div>
        <Field label="Renewal date"><input className="fi" type="date" value={form.renewal||""} onChange={function(e){ setForm({...form,renewal:e.target.value}); }} /></Field>
      </Modal>
    </div>
  );
}

// ── Events ────────────────────────────────────────────────────────────────────
function EventsModule(props) {
  var [events, setEvents] = useState(props.events||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});

  useEffect(function(){ props.onChange(events); }, [events]);

  function openAdd() { setEditing(null); setForm({ name:"", type:"Ticketed", tickets:"", sponsorships:"", costs:"", attendees:"", date:"" }); setModal(true); }
  function openEdit(e) { setEditing(e.id); setForm({...e}); setModal(true); }
  function save() {
    if (!form.name) return;
    var item = {...form,id:editing||Date.now(),tickets:Number(form.tickets)||0,sponsorships:Number(form.sponsorships)||0,costs:Number(form.costs)||0,attendees:Number(form.attendees)||0};
    if (editing) { setEvents(function(es){ return es.map(function(e){ return e.id===editing?item:e; }); }); }
    else { setEvents(function(es){ return [...es,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setEvents(function(es){ return es.filter(function(e){ return e.id!==id; }); }); }

  var totRev = events.reduce(function(s,e){ return s+e.tickets+e.sponsorships; },0);
  var totCost = events.reduce(function(s,e){ return s+e.costs; },0);
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Events</h2><p>Ticket and sponsorship revenue, costs, ROI</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Event</button>
      </div>
      <div className="g3 mb4">
        <div className="card st"><div className="sl">Total Revenue</div><div className="sv">${totRev.toLocaleString()}</div></div>
        <div className="card st"><div className="sl">Total Costs</div><div className="sv">${totCost.toLocaleString()}</div></div>
        <div className="card st"><div className="sl">Net</div><div className={"sv "+((totRev-totCost)>=0?"good":"bad")}>${(totRev-totCost).toLocaleString()}</div></div>
      </div>
      {events.length === 0 ? <div className="card"><div className="empty-state">No events yet. Click + Add Event to start.</div></div> : (
        <div className="card">
          <table className="tbl">
            <thead><tr><th>Event</th><th>Date</th><th>Attendees</th><th>Tickets</th><th>Sponsorships</th><th>Costs</th><th>ROI</th><th>Actions</th></tr></thead>
            <tbody>
              {events.map(function(e){
                var net = e.tickets+e.sponsorships-e.costs;
                var roi = e.costs > 0 ? Math.round((net/e.costs)*100) : 0;
                return <tr key={e.id}>
                  <td style={{ color:"var(--cream)",fontWeight:500 }}>{e.name}</td>
                  <td className="mono">{e.date||"-"}</td>
                  <td>{e.attendees}</td>
                  <td style={{ color:"var(--amber)" }}>${e.tickets.toLocaleString()}</td>
                  <td style={{ color:"var(--amber)" }}>${e.sponsorships.toLocaleString()}</td>
                  <td style={{ color:"var(--slate)" }}>${e.costs.toLocaleString()}</td>
                  <td><span className={"tag "+(roi>=0?"tg":"tr")}>{roi>=0?"+":""}{roi}%</span></td>
                  <td><div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(e); }}>Edit</button>
                    <Del onClick={function(){ del(e.id); }} />
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={modal} title={editing?"Edit Event":"Add Event"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Event name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Type"><select className="fsel" value={form.type||"Ticketed"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            {["Ticketed","Free","Members","Hybrid"].map(function(t){ return <option key={t}>{t}</option>; })}
          </select></Field>
          <Field label="Date"><input className="fi" type="date" value={form.date||""} onChange={function(e){ setForm({...form,date:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Ticket revenue ($)"><input className="fi" type="number" value={form.tickets||""} onChange={function(e){ setForm({...form,tickets:e.target.value}); }} /></Field>
          <Field label="Sponsorship revenue ($)"><input className="fi" type="number" value={form.sponsorships||""} onChange={function(e){ setForm({...form,sponsorships:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Costs ($)"><input className="fi" type="number" value={form.costs||""} onChange={function(e){ setForm({...form,costs:e.target.value}); }} /></Field>
          <Field label="Attendees"><input className="fi" type="number" value={form.attendees||""} onChange={function(e){ setForm({...form,attendees:e.target.value}); }} /></Field>
        </div>
      </Modal>
    </div>
  );
}

// ── Platforms ─────────────────────────────────────────────────────────────────
function PlatformsModule(props) {
  var [platforms, setPlatforms] = useState(props.platforms||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});

  useEffect(function(){ props.onChange(platforms); }, [platforms]);

  function openAdd() { setEditing(null); setForm({ name:"", monthly:"", subscribers:"", notes:"" }); setModal(true); }
  function openEdit(p) { setEditing(p.id); setForm({...p}); setModal(true); }
  function save() {
    if (!form.name) return;
    var item = {...form,id:editing||Date.now(),monthly:Number(form.monthly)||0,subscribers:Number(form.subscribers)||0};
    if (editing) { setPlatforms(function(ps){ return ps.map(function(p){ return p.id===editing?item:p; }); }); }
    else { setPlatforms(function(ps){ return [...ps,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setPlatforms(function(ps){ return ps.filter(function(p){ return p.id!==id; }); }); }

  var total = platforms.reduce(function(s,p){ return s+p.monthly; },0);
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Platforms</h2><p>YouTube, Podcasts, Substack, Patreon, and others</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Platform</button>
      </div>
      <div className="alert alert-w mb3">Platform revenue is subject to algorithm and policy changes. Treat as supplementary, not core.</div>
      {platforms.length === 0 ? <div className="card"><div className="empty-state">No platforms yet. Click + Add Platform to start.</div></div> : (
        <div className="g4 mb4">
          {platforms.map(function(p){
            return (
              <div key={p.id} className="card st">
                <div className="flex jb aic mb2">
                  <div className="sl">{p.name}</div>
                  <div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(p); }}>Edit</button>
                    <Del onClick={function(){ del(p.id); }} />
                  </div>
                </div>
                <div className="sv">${p.monthly}/mo</div>
                <div className="ss">{p.subscribers.toLocaleString()} subscribers</div>
              </div>
            );
          })}
        </div>
      )}
      {total > 0 ? <div className="card"><div className="flex jb aic"><span>Total platform revenue</span><span style={{ fontSize:"1.3rem",fontFamily:"Playfair Display",color:"var(--amber)" }}>${total}/mo</span></div></div> : null}
      <Modal open={modal} title={editing?"Edit Platform":"Add Platform"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Platform name *"><input className="fi" value={form.name||""} onChange={function(e){ setForm({...form,name:e.target.value}); }} placeholder="YouTube, Substack, Patreon..." /></Field>
        <div className="g2">
          <Field label="Monthly revenue ($)"><input className="fi" type="number" value={form.monthly||""} onChange={function(e){ setForm({...form,monthly:e.target.value}); }} /></Field>
          <Field label="Subscribers/followers"><input className="fi" type="number" value={form.subscribers||""} onChange={function(e){ setForm({...form,subscribers:e.target.value}); }} /></Field>
        </div>
        <Field label="Notes"><input className="fi" value={form.notes||""} onChange={function(e){ setForm({...form,notes:e.target.value}); }} /></Field>
      </Modal>
    </div>
  );
}

// ── Licensing ─────────────────────────────────────────────────────────────────
function LicensingModule(props) {
  var org=props.org; var apiKey=props.apiKey;
  var [items, setItems] = useState(props.licensing||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false);

  useEffect(function(){ props.onChange(items); }, [items]);

  function openAdd() { setEditing(null); setForm({ licensee:"", content:"", type:"Syndication", amount:"", status:"Negotiating" }); setModal(true); }
  function openEdit(i) { setEditing(i.id); setForm({...i}); setModal(true); }
  function save() {
    if (!form.licensee) return;
    var item = {...form,id:editing||Date.now(),amount:Number(form.amount)||0};
    if (editing) { setItems(function(is){ return is.map(function(i){ return i.id===editing?item:i; }); }); }
    else { setItems(function(is){ return [...is,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete?")) setItems(function(is){ return is.filter(function(i){ return i.id!==id; }); }); }

  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Licensing and Services</h2><p>Syndication, archive licensing, training, consulting</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Deal</button>
      </div>
      {items.length === 0 ? <div className="card"><div className="empty-state">No licensing deals yet. Click + Add Deal to start.</div></div> : (
        <div className="card mb4">
          <table className="tbl">
            <thead><tr><th>Licensee</th><th>Content</th><th>Type</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map(function(i){
                return <tr key={i.id}>
                  <td style={{ color:"var(--cream)",fontWeight:500 }}>{i.licensee}</td>
                  <td style={{ fontSize:"0.78rem" }}>{i.content}</td>
                  <td><span className="tag tb">{i.type}</span></td>
                  <td style={{ color:"var(--amber)" }}>${(i.amount||0).toLocaleString()}</td>
                  <td><STag s={i.status} /></td>
                  <td><div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(i); }}>Edit</button>
                    <Del onClick={function(){ del(i.id); }} />
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <button className="btn btn-ghost mb3" onClick={function(){
        setAiLoad(true); setAiOut("");
        askClaude(apiKey, buildSys(org,props.docs||[]), "Write a content syndication pitch for "+org.name+". What content is available, how licensing works, pricing. Under 200 words.").then(function(o){ setAiOut(o); setAiLoad(false); });
      }}>AI: Write syndication pitch</button>
      <AIBox out={aiOut} loading={aiLoad} mode="Syndication pitch" />
      <Modal open={modal} title={editing?"Edit Deal":"Add Deal"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Licensee *"><input className="fi" value={form.licensee||""} onChange={function(e){ setForm({...form,licensee:e.target.value}); }} /></Field>
        <Field label="Content description"><input className="fi" value={form.content||""} onChange={function(e){ setForm({...form,content:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Type"><select className="fsel" value={form.type||"Syndication"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            {["Syndication","Archive License","Data Product","Training","Consulting","Content License"].map(function(t){ return <option key={t}>{t}</option>; })}
          </select></Field>
          <Field label="Annual amount ($)"><input className="fi" type="number" value={form.amount||""} onChange={function(e){ setForm({...form,amount:e.target.value}); }} /></Field>
        </div>
        <Field label="Status"><select className="fsel" value={form.status||"Negotiating"} onChange={function(e){ setForm({...form,status:e.target.value}); }}>
          {["Negotiating","Active","Completed","Expired"].map(function(s){ return <option key={s}>{s}</option>; })}
        </select></Field>
      </Modal>
    </div>
  );
}

// ── Document Vault ────────────────────────────────────────────────────────────
function DocumentVault(props) {
  var [docs, setDocs] = useState(props.docs||[]);
  var [modal, setModal] = useState(false);
  var [editing, setEditing] = useState(null);
  var [form, setForm] = useState({});

  useEffect(function(){ props.onChange(docs); }, [docs]);

  function openAdd() { setEditing(null); setForm({ title:"", type:"Annual Report", year:new Date().getFullYear().toString(), description:"" }); setModal(true); }
  function openEdit(d) { setEditing(d.id); setForm({...d}); setModal(true); }
  function save() {
    if (!form.title) return;
    var item = {...form,id:editing||Date.now(),status:"Indexed",sections:Math.max(3,Math.floor(form.description.length/50))};
    if (editing) { setDocs(function(ds){ return ds.map(function(d){ return d.id===editing?item:d; }); }); }
    else { setDocs(function(ds){ return [...ds,item]; }); }
    setModal(false);
  }
  function del(id) { if(window.confirm("Delete document?")) setDocs(function(ds){ return ds.filter(function(d){ return d.id!==id; }); }); }

  function descQ(d) { return d.length > 120 ? {l:"Good",c:"tg"} : d.length > 50 ? {l:"OK",c:"ta"} : {l:"Short",c:"tr"}; }
  return (
    <div>
      <div className="ph flex jb aic">
        <div><h2>Document Vault</h2><p>Upload reports the AI uses as context for all responses</p></div>
        <button className="btn btn-amber" onClick={openAdd}>+ Add Document</button>
      </div>
      <div className="alert alert-i mb3">Better descriptions = more specific AI output. Include key figures, time period, and important caveats.</div>
      {docs.length === 0 ? <div className="card"><div className="empty-state">No documents yet. Add your annual report, strategy docs, and audience data to improve AI quality.</div></div> : (
        <div className="card">
          <table className="tbl">
            <thead><tr><th>Title</th><th>Type</th><th>Year</th><th>Desc. Quality</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {docs.map(function(d){
                var q = descQ(d.description||"");
                return <tr key={d.id}>
                  <td style={{ color:"var(--cream)",fontWeight:500 }}>{d.title}</td>
                  <td><span className="tag ts">{d.type}</span></td>
                  <td className="mono">{d.year}</td>
                  <td><span className={"tag "+q.c}>{q.l}</span></td>
                  <td><span className="tag tg">{d.status}</span></td>
                  <td><div className="flex gap2">
                    <button className="btn btn-out btn-sm" onClick={function(){ openEdit(d); }}>Edit</button>
                    <Del onClick={function(){ del(d.id); }} />
                  </div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={modal} title={editing?"Edit Document":"Add Document"} onClose={function(){ setModal(false); }} onSave={save}>
        <Field label="Title *"><input className="fi" value={form.title||""} onChange={function(e){ setForm({...form,title:e.target.value}); }} /></Field>
        <div className="g2">
          <Field label="Type"><select className="fsel" value={form.type||"Annual Report"} onChange={function(e){ setForm({...form,type:e.target.value}); }}>
            {["Annual Report","990 Form","Audience Report","Strategy","Budget","Grant Report","Other"].map(function(t){ return <option key={t}>{t}</option>; })}
          </select></Field>
          <Field label="Year"><input className="fi" value={form.year||""} onChange={function(e){ setForm({...form,year:e.target.value}); }} /></Field>
        </div>
        <Field label="Description (be thorough - this is what the AI reads)">
          <textarea className="fta" rows={4} value={form.description||""} onChange={function(e){ setForm({...form,description:e.target.value}); }} placeholder="Revenue totals, key metrics, key findings, important context..." />
          {form.description ? <div style={{ marginTop:4 }}><span className={"tag "+descQ(form.description||"").c}>{descQ(form.description||"").l} description</span></div> : null}
        </Field>
      </Modal>
    </div>
  );
}

// ── Billing ───────────────────────────────────────────────────────────────────
function BillingModule(props) {
  var billingTiers = props.billingTiers;
  var [currentTier, setCurrentTier] = useState(load("ns_tier","free"));
  var [processed, setProcessed] = useState(9800);

  useEffect(function(){ save("ns_tier", currentTier); }, [currentTier]);

  var tier = billingTiers.find(function(t){ return t.id===currentTier; }) || billingTiers[0];
  function calcCost(t,v){ return t.monthly + v*(t.cut/100); }
  var allCosts = billingTiers.map(function(t){ return calcCost(t,processed); });
  return (
    <div>
      <div className="ph"><h2>Billing and Usage</h2><p>Manage your plan and transaction fees</p></div>
      <div className="g3 mb4">
        <div className="card">
          <div className="sl">Current Plan</div>
          <div className="sv" style={{ fontSize:"1.5rem" }}>{tier.name}</div>
          {[["Monthly fee","$"+tier.monthly+"/mo"],["Transaction cut",tier.cut+"%"],["AI credits",tier.credits+"/ mo"]].map(function(row,i){
            return <div key={i} className="flex jb" style={{ padding:"3px 0",fontSize:"0.78rem",borderBottom:i<2?"1px solid var(--border)":"none" }}><span style={{ color:"var(--slate)" }}>{row[0]}</span><span>{row[1]}</span></div>;
          })}
        </div>
        <div className="card">
          <div className="sl">Fee on Processed Revenue</div>
          <div className="sv">${Math.round(processed*(tier.cut/100)).toLocaleString()}</div>
          <div className="ss">at ${processed.toLocaleString()} processed</div>
        </div>
        <div className="card">
          <div className="sl">Effective Cost</div>
          <div className="sv">${Math.round(calcCost(tier,processed)).toLocaleString()}/mo</div>
          <div className="ss">fee + cut combined</div>
        </div>
      </div>
      <div className="card card-amber mb4">
        <h3 style={{ fontSize:"0.95rem",marginBottom:12 }}>Upgrade Calculator</h3>
        <div className="flex aic gap3 mb4">
          <label style={{ fontSize:"0.8rem",color:"var(--slate-light)",whiteSpace:"nowrap" }}>Monthly processed ($)</label>
          <input type="range" min={0} max={50000} step={500} value={processed} onChange={function(e){ setProcessed(Number(e.target.value)); }} style={{ flex:1,accentColor:"var(--amber)" }} />
          <span style={{ fontSize:"0.9rem",color:"var(--amber)",fontWeight:600,minWidth:70 }}>${processed.toLocaleString()}</span>
        </div>
        <div className="g3">
          {billingTiers.map(function(t,i){
            var cost = calcCost(t,processed);
            var isBest = cost === Math.min.apply(null,allCosts);
            var isActive = t.id === currentTier;
            return (
              <div key={t.id} style={{ padding:14,borderRadius:8,background:"var(--navy-light)",border:isBest?"2px solid var(--amber)":"1px solid var(--border)",position:"relative" }}>
                {isBest ? <div style={{ position:"absolute",top:-10,left:"50%",transform:"translateX(-50%)",background:"var(--amber)",color:"var(--navy)",fontSize:"0.62rem",fontWeight:700,padding:"2px 9px",borderRadius:10,whiteSpace:"nowrap" }}>Best value</div> : null}
                <div style={{ fontFamily:"Playfair Display",marginBottom:4 }}>{t.name}</div>
                <div style={{ fontSize:"1.1rem",fontFamily:"Playfair Display",color:"var(--cream)",marginBottom:4 }}>${Math.round(cost)}<span style={{ fontSize:"0.7rem",color:"var(--slate)" }}>/mo</span></div>
                <div style={{ fontSize:"0.7rem",color:"var(--slate)",marginBottom:8 }}>${t.monthly} fee + {t.cut}% cut</div>
                {isActive ? <div style={{ fontSize:"0.72rem",color:"var(--slate)",textAlign:"center" }}>Current plan</div> : <button className="btn btn-amber btn-sm wf" onClick={function(){ setCurrentTier(t.id); }}>Switch to {t.name}</button>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Settings ──────────────────────────────────────────────────────────────────
function SettingsModule(props) {
  var org = props.org; var apiKey = props.apiKey; var setApiKey = props.setApiKey;
  var [keyInput, setKeyInput] = useState(apiKey||"");
  var [saved, setSaved] = useState(false);
  var [orgForm, setOrgForm] = useState({...org});

  function saveKey() {
    setApiKey(keyInput);
    save("ns_apikey", keyInput);
    setSaved(true);
    setTimeout(function(){ setSaved(false); }, 2000);
  }

  function saveOrg() {
    props.onOrgChange(orgForm);
    setSaved(true);
    setTimeout(function(){ setSaved(false); }, 2000);
  }

  var isCM = org.type === "commercial";
  return (
    <div>
      <div className="ph"><h2>Settings</h2><p>API key, org profile, and data management</p></div>

      <div className="card card-amber mb4">
        <h3 style={{ fontSize:"1rem",marginBottom:4 }}>Anthropic API Key</h3>
        <p style={{ fontSize:"0.8rem",color:"var(--slate)",marginBottom:16 }}>Required for all AI features. Get your key at console.anthropic.com. It is stored only in your browser and never sent anywhere except directly to Anthropic.</p>
        <div className="fg">
          <label className="fl">API Key</label>
          <input className="fi" type="password" value={keyInput} onChange={function(e){ setKeyInput(e.target.value); }} placeholder="sk-ant-..." style={{ fontFamily:"DM Mono" }} />
        </div>
        {apiKey ? <div className="alert alert-g mb3">API key is set. AI features are active.</div> : <div className="alert alert-w mb3">No API key set. AI features will not work until you add your key.</div>}
        <button className="btn btn-amber" onClick={saveKey}>{saved?"Saved!":"Save API Key"}</button>
      </div>

      <div className="card mb4">
        <h3 style={{ fontSize:"1rem",marginBottom:16 }}>Org Profile</h3>
        <div className="g2">
          <Field label="Organization name"><input className="fi" value={orgForm.name||""} onChange={function(e){ setOrgForm({...orgForm,name:e.target.value}); }} /></Field>
          <Field label="Geography / Region"><input className="fi" value={orgForm.geography||""} onChange={function(e){ setOrgForm({...orgForm,geography:e.target.value}); }} /></Field>
        </div>
        <div className="g2">
          <Field label="Coverage beat"><input className="fi" value={orgForm.beat||""} onChange={function(e){ setOrgForm({...orgForm,beat:e.target.value}); }} /></Field>
          {isCM
            ? <Field label="Business model"><input className="fi" value={orgForm.model||""} onChange={function(e){ setOrgForm({...orgForm,model:e.target.value}); }} /></Field>
            : <Field label="Legal structure"><input className="fi" value={orgForm.legal||""} onChange={function(e){ setOrgForm({...orgForm,legal:e.target.value}); }} /></Field>
          }
        </div>
        <div className="g2">
          <Field label="Email audience"><input className="fi" type="number" value={orgForm.audience_email||""} onChange={function(e){ setOrgForm({...orgForm,audience_email:Number(e.target.value)}); }} /></Field>
          <Field label="Monthly web uniques"><input className="fi" type="number" value={orgForm.audience_web||""} onChange={function(e){ setOrgForm({...orgForm,audience_web:Number(e.target.value)}); }} /></Field>
        </div>
        <Field label="Notes (context for AI)"><textarea className="fta" value={orgForm.notes||""} onChange={function(e){ setOrgForm({...orgForm,notes:e.target.value}); }} placeholder="Any additional context you want the AI to know about your org..." /></Field>
        <button className="btn btn-amber mt2" onClick={saveOrg}>{saved?"Saved!":"Save Org Profile"}</button>
      </div>

      <div className="card">
        <h3 style={{ fontSize:"1rem",marginBottom:8 }}>Data Management</h3>
        <p style={{ fontSize:"0.8rem",color:"var(--slate)",marginBottom:16 }}>Reset all data to the default demo state. This cannot be undone.</p>
        <button className="btn btn-red" onClick={function(){
          if(window.confirm("Reset all data to defaults? This cannot be undone.")) props.onReset();
        }}>Reset to demo data</button>
      </div>
    </div>
  );
}

// ── AI Assistant ──────────────────────────────────────────────────────────────
function AIAssistant(props) {
  var org=props.org; var docs=props.docs; var apiKey=props.apiKey;
  var isCM = org.type === "commercial";
  var [messages, setMessages] = useState([{ role:"ai", text:"Hello - I'm your revenue advisor for "+org.name+". I have your org profile and "+docs.length+" documents loaded. "+(isCM?"I understand commercial publishing: ad RPM, LTV/CAC, branded content, investor relations.":"I understand nonprofit constraints: grants, UBIT, donors, membership.")+" What do you want to work on?" }]);
  var [input, setInput] = useState(""); var [loading, setLoading] = useState(false);
  var chatRef = useRef();

  function send() {
    if (!input.trim()||loading) return;
    var userMsg = input; setInput(""); setLoading(true);
    setMessages(function(m){ return [...m,{role:"user",text:userMsg}]; });
    var sys = buildSys(org,docs);
    var history = messages.map(function(m){ return {role:m.role==="ai"?"assistant":"user",content:m.text}; });
    askClaude(apiKey, sys, userMsg).then(function(reply){
      setMessages(function(m){ return [...m,{role:"ai",text:reply}]; });
      setLoading(false);
      setTimeout(function(){ if(chatRef.current) chatRef.current.scrollTop=chatRef.current.scrollHeight; },100);
    });
  }

  var suggestions = isCM
    ? ["How do I grow RPM?","What is our biggest revenue risk?","Analyze our subscriber churn","Should we change our paywall model?"]
    : ["What is our biggest revenue risk?","How do we reduce grant dependency?","Suggest membership growth tactics","Which grants to prioritize?"];

  return (
    <div>
      <div className="ph"><h2>AI Assistant</h2><p>Revenue advisor grounded in your org data and documents</p></div>
      {!apiKey ? <div className="alert alert-w mb3">No API key set. Go to Settings to add your Anthropic API key before using AI features.</div> : null}
      <div className="g2">
        <div className="ai-box">
          <div className="ai-lbl">AI Revenue Advisor</div>
          <div className="chat-wrap" ref={chatRef}>
            {messages.map(function(m,i){ return <div key={i} className={"cb "+(m.role==="user"?"cb-u":"cb-a")}>{m.text}</div>; })}
            {loading ? <div className="cb cb-a dim">Thinking...</div> : null}
          </div>
          <div className="ci-row">
            <input className="ci" value={input} onChange={function(e){ setInput(e.target.value); }} onKeyDown={function(e){ if(e.key==="Enter") send(); }} placeholder="Ask about revenue, strategy, compliance..." />
            <button className="btn btn-amber" onClick={send} disabled={loading}>Send</button>
          </div>
        </div>
        <div style={{ display:"flex",flexDirection:"column",gap:12 }}>
          <div className="card">
            <div className="sl mb2">Suggested questions</div>
            {suggestions.map(function(s,i){ return <button key={i} className="btn btn-out wf mb2" style={{ justifyContent:"flex-start",textAlign:"left",fontSize:"0.78rem" }} onClick={function(){ setInput(s); }}>{s}</button>; })}
          </div>
          <div className="card">
            <div className="sl mb2">Context loaded</div>
            <div style={{ fontSize:"0.76rem",color:"var(--slate)",lineHeight:1.8 }}>
              <div>OK  Org profile ({org.type})</div>
              <div>OK  Revenue streams</div>
              <div>OK  {docs.length} document(s)</div>
              <div style={{ color:apiKey?"var(--green-light)":"var(--red)" }}>{apiKey?"OK  API key active":"!  No API key - go to Settings"}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Sidebar Customizer ────────────────────────────────────────────────────────
function SidebarCustomizer(props) {
  var org=props.org; var enabledOptional=props.enabledOptional; var setEnabledOptional=props.setEnabledOptional;
  var [open, setOpen] = useState(false);
  var isCM = org.type === "commercial";
  var opts = MODULES.filter(function(m){ return (isCM&&m.vis==="opt-cm")||(!isCM&&m.vis==="opt-np"); });
  if (opts.length===0) return null;
  return (
    <div className="mod-cust">
      <div className="mod-title" onClick={function(){ setOpen(function(o){ return !o; }); }}>
        <span>Optional Modules</span><span>{open?"^":"v"}</span>
      </div>
      {open ? opts.map(function(m){
        var on = enabledOptional.indexOf(m.id) >= 0;
        return <div key={m.id} className="mod-row"><span className="mod-label">{m.label}</span>
          <div className={"sw "+(on?"on":"off")} onClick={function(){ setEnabledOptional(function(e){ return on?e.filter(function(x){ return x!==m.id; }):[...e,m.id]; }); }} /></div>;
      }) : null}
    </div>
  );
}

// ── Onboarding ────────────────────────────────────────────────────────────────
function Onboarding(props) {
  var [sel, setSel] = useState(null);
  var opts = [
    { type:"nonprofit", badge:"NP", color:"var(--amber)", bg:"rgba(232,160,32,0.15)", label:"Nonprofit Newsroom", desc:"501(c)(3), fiscally sponsored outlet, or public media. Includes grants, donations, membership, underwriting, and planned giving.", examples:"Community newspapers, public radio, investigative nonprofits, ethnic media", pricing:"Free / $49 / $149 per month" },
    { type:"commercial", badge:"CM", color:"#6fa8f5", bg:"rgba(37,99,212,0.2)", label:"Commercial Newsroom", desc:"LLC, corporation, or independent commercial publisher. Includes advertising, subscriptions, branded content, and investor relations.", examples:"Digital-native news sites, local newspapers, newsletter publishers", pricing:"Free / $99 / $299 per month" },
  ];
  return (
    <div style={{ minHeight:"100vh",background:"var(--navy)",display:"flex",alignItems:"center",justifyContent:"center",padding:32 }}>
      <div style={{ maxWidth:700,width:"100%" }}>
        <div style={{ textAlign:"center",marginBottom:40 }}>
          <h1 style={{ fontSize:"2.2rem",color:"var(--amber)",marginBottom:10 }}>Newsroom Sustain</h1>
          <p style={{ color:"var(--slate)",fontSize:"0.92rem",lineHeight:1.7 }}>Choose your account type. This determines which modules are active by default.<br />This setting cannot be changed later.</p>
        </div>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:24 }}>
          {opts.map(function(opt){
            var isSelected = sel===opt.type;
            return (
              <div key={opt.type} onClick={function(){ setSel(opt.type); }}
                style={{ padding:24,borderRadius:8,cursor:"pointer",transition:"all 0.15s",background:isSelected?"var(--navy-light)":"var(--navy-mid)",border:isSelected?"2px solid "+opt.color:"1px solid var(--border)" }}>
                <div style={{ display:"flex",alignItems:"center",gap:10,marginBottom:12 }}>
                  <span style={{ background:opt.bg,color:opt.color,fontSize:"0.68rem",fontWeight:700,padding:"3px 10px",borderRadius:4,letterSpacing:"0.08em",textTransform:"uppercase" }}>{opt.badge}</span>
                  <span style={{ fontFamily:"Playfair Display",fontSize:"1.05rem",color:"var(--cream)" }}>{opt.label}</span>
                </div>
                <p style={{ fontSize:"0.8rem",color:"var(--slate-light)",lineHeight:1.65,marginBottom:10 }}>{opt.desc}</p>
                <p style={{ fontSize:"0.72rem",color:"var(--slate)",marginBottom:12,fontStyle:"italic" }}>{opt.examples}</p>
                <div style={{ fontSize:"0.72rem",color:opt.color,fontFamily:"DM Mono" }}>{opt.pricing}</div>
              </div>
            );
          })}
        </div>
        <div style={{ background:"rgba(143,163,184,0.06)",border:"1px solid var(--border)",borderRadius:6,padding:"11px 14px",marginBottom:20,fontSize:"0.78rem",color:"var(--slate)" }}>
          Account type is permanent. If your organization changes its legal structure, contact support for an assisted migration.
        </div>
        <button className="btn btn-amber wf" style={{ padding:"11px",fontSize:"0.88rem",justifyContent:"center" }} disabled={!sel} onClick={function(){ if(sel) props.onComplete(sel); }}>
          {sel?"Create "+(sel==="nonprofit"?"Nonprofit":"Commercial")+" Account":"Select an account type to continue"}
        </button>
      </div>
    </div>
  );
}

// ── App Root ──────────────────────────────────────────────────────────────────
export default function App() {
  var [orgType, setOrgType] = useState(function(){ return load("ns_orgtype", null); });
  var [data, setData] = useState(function(){
    var t = load("ns_orgtype", null);
    if (!t) return null;
    var def = t==="nonprofit" ? DEFAULT_NP : DEFAULT_CM;
    return load("ns_data", def);
  });
  var [apiKey, setApiKey] = useState(function(){ return load("ns_apikey",""); });
  var [page, setPage] = useState("dashboard");
  var [enabledOptional, setEnabledOptional] = useState(function(){ return load("ns_optional",[]); });
  var [navOrder, setNavOrder] = useState(function(){ return load("ns_navorder",null); });
  var dragItem = useRef(null); var dragOver = useRef(null);

  useEffect(function(){ if(data) save("ns_data",data); }, [data]);
  useEffect(function(){ save("ns_optional",enabledOptional); }, [enabledOptional]);
  useEffect(function(){ if(navOrder) save("ns_navorder",navOrder); }, [navOrder]);

  function handleOnboarding(type) {
    setOrgType(type);
    var def = type==="nonprofit" ? DEFAULT_NP : DEFAULT_CM;
    setData(def);
    save("ns_orgtype",type);
    save("ns_data",def);
  }

  function updateData(key, val) { setData(function(d){ return {...d,[key]:val}; }); }
  function updateOrg(orgUpdate) { setData(function(d){ return {...d,org:orgUpdate}; }); }

  function resetData() {
    var def = orgType==="nonprofit" ? DEFAULT_NP : DEFAULT_CM;
    setData(def);
    save("ns_data",def);
  }

  if (!orgType || !data) {
    return <div><style>{css}</style><Onboarding onComplete={handleOnboarding} /></div>;
  }

  var org = data.org;
  var isCM = org.type === "commercial";
  var billingTiers = isCM ? BILLING_CM : BILLING_NP;

  var baseModules = MODULES.filter(function(m){
    if (m.vis==="both") return true;
    if (!isCM && m.vis==="nonprofit") return true;
    if (isCM && m.vis==="commercial") return true;
    if (m.vis==="opt-cm" && isCM) return enabledOptional.indexOf(m.id)>=0;
    if (m.vis==="opt-np" && !isCM) return enabledOptional.indexOf(m.id)>=0;
    return false;
  });

  var orderedModules = navOrder
    ? navOrder.map(function(id){ return baseModules.find(function(m){ return m.id===id; }); }).filter(Boolean).concat(baseModules.filter(function(m){ return navOrder.indexOf(m.id)<0; }))
    : baseModules;

  var sections = []; var curSec = null;
  orderedModules.forEach(function(m){
    if (!curSec || curSec.label!==m.section) { curSec={label:m.section,items:[]}; sections.push(curSec); }
    curSec.items.push(m);
  });

  function handleDragStart(id){ dragItem.current=id; }
  function handleDragEnter(id){ dragOver.current=id; }
  function handleDragEnd(){
    if(!dragItem.current||!dragOver.current||dragItem.current===dragOver.current){ dragItem.current=null;dragOver.current=null;return; }
    if(dragOver.current==="dashboard"){ dragItem.current=null;dragOver.current=null;return; }
    var ids=orderedModules.map(function(m){ return m.id; });
    var fi=ids.indexOf(dragItem.current),ti=ids.indexOf(dragOver.current);
    if(fi<0||ti<0) return;
    var newIds=ids.slice(); newIds.splice(fi,1); newIds.splice(ti,0,dragItem.current);
    var di=newIds.indexOf("dashboard"); if(di>0){ newIds.splice(di,1); newIds.unshift("dashboard"); }
    setNavOrder(newIds); dragItem.current=null; dragOver.current=null;
  }

  var sharedProps = { org:org, apiKey:apiKey, docs:data.docs||[] };

  function renderPage() {
    switch(page) {
      case "dashboard":    return <Dashboard org={org} data={data} />;
      case "grants":
      case "grants-opt":   return <GrantTracker {...sharedProps} grants={data.grants||[]} onChange={function(v){ updateData("grants",v); }} />;
      case "donations":    return <DonationsModule {...sharedProps} donations={data.donations||[]} onChange={function(v){ updateData("donations",v); }} />;
      case "membership":   return <MembershipModule {...sharedProps} membership={data.membership} onChange={function(v){ updateData("membership",v); }} />;
      case "advertising":  return <AdvertisingModule {...sharedProps} advertising={data.advertising||[]} onChange={function(v){ updateData("advertising",v); }} />;
      case "subscriptions":
      case "subs-opt":     return <SubscriptionsModule {...sharedProps} subscriptions={data.subscriptions||[]} onChange={function(v){ updateData("subscriptions",v); }} />;
      case "branded":      return <BrandedModule {...sharedProps} branded={data.branded||[]} onChange={function(v){ updateData("branded",v); }} />;
      case "investor":     return <InvestorModule {...sharedProps} investors={data.investors||[]} onChange={function(v){ updateData("investors",v); }} />;
      case "campaigns":    return <CampaignsModule {...sharedProps} campaigns={data.campaigns||[]} onChange={function(v){ updateData("campaigns",v); }} />;
      case "sponsorship":  return <SponsorshipsModule {...sharedProps} sponsorships={data.sponsorships||[]} onChange={function(v){ updateData("sponsorships",v); }} />;
      case "events":       return <EventsModule events={data.events||[]} onChange={function(v){ updateData("events",v); }} />;
      case "platforms":    return <PlatformsModule platforms={data.platforms||[]} onChange={function(v){ updateData("platforms",v); }} />;
      case "licensing":    return <LicensingModule {...sharedProps} licensing={data.licensing||[]} onChange={function(v){ updateData("licensing",v); }} />;
      case "vault":        return <DocumentVault docs={data.docs||[]} onChange={function(v){ updateData("docs",v); }} />;
      case "billing":      return <BillingModule org={org} billingTiers={billingTiers} />;
      case "settings":     return <SettingsModule org={org} apiKey={apiKey} setApiKey={setApiKey} onOrgChange={updateOrg} onReset={resetData} />;
      case "ai":           return <AIAssistant org={org} docs={data.docs||[]} apiKey={apiKey} />;
      default:             return <div className="card"><div className="empty-state">Module coming soon.</div></div>;
    }
  }

  return (
    <div>
      <style>{css}</style>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-logo">
            <h1>Newsroom<br />Sustain</h1>
            <div className={isCM?"cm-pill":"np-pill"}>{isCM?"Commercial":"Nonprofit"}</div>
          </div>
          <nav className="sidebar-nav">
            {sections.map(function(sec,si){
              return (
                <div key={si}>
                  {sec.label ? <div className="nav-sec">{sec.label}</div> : null}
                  {sec.items.map(function(item){
                    return (
                      <div key={item.id}
                        className={"nav-item"+(isCM&&item.vis==="commercial"?" cm-item":"")+(page===item.id?" active":"")}
                        onClick={function(){ setPage(item.id); }}
                        draggable={!item.core}
                        onDragStart={function(){ handleDragStart(item.id); }}
                        onDragEnter={function(){ handleDragEnter(item.id); }}
                        onDragEnd={handleDragEnd}
                        onDragOver={function(e){ e.preventDefault(); }}>
                        <span style={{ fontSize:"0.7rem",marginRight:2 }}>+</span>
                        <span style={{ flex:1 }}>{item.label}</span>
                        {(isCM&&item.vis==="commercial") ? <span className="cm-dot" /> : null}
                        {!item.core ? <span className="dh">::</span> : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </nav>
          <SidebarCustomizer org={org} enabledOptional={enabledOptional} setEnabledOptional={setEnabledOptional} />
          <div style={{ padding:"12px 18px",borderTop:"1px solid var(--border)" }}>
            <div style={{ fontSize:"0.68rem",color:"var(--slate)",marginBottom:2 }}>{org.name}</div>
            <div style={{ fontSize:"0.64rem",color:apiKey?"var(--green-light)":"var(--red)",marginBottom:4 }}>{apiKey?"AI active":"No API key - go to Settings"}</div>
            <div style={{ fontSize:"0.62rem",color:"var(--slate)",opacity:0.5 }}>Newsroom Sustain v1.0</div>
          </div>
        </aside>
        <main className="main">{renderPage()}</main>
      </div>
    </div>
  );
}
