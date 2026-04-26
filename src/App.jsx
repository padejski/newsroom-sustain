import { useState, useRef } from "react";

async function askClaude(sys, msg) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: sys,
      messages: [{ role: "user", content: msg }],
    }),
  });
  const d = await res.json();
  return d.content ? d.content.map(b => b.text || "").join("") : "No response.";
}

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --navy: #0f1d2e; --navy-mid: #162436; --navy-light: #1e3148;
    --amber: #e8a020; --amber-dim: #c4841a;
    --blue: #2563d4; --blue-lt: rgba(37,99,212,0.12);
    --cream: #f5f0e8; --slate: #8fa3b8; --slate-light: #b8cad8;
    --red: #c94040; --green: #2e8b57; --green-light: #3aaf6f;
    --text: #f0ece4; --border: rgba(143,163,184,0.18);
    --border-amber: rgba(232,160,32,0.3); --border-blue: rgba(37,99,212,0.3);
    --r: 8px;
  }
  body { background: var(--navy); color: var(--text); font-family: 'DM Sans', sans-serif; min-height: 100vh; }
  h1,h2,h3,h4 { font-family: 'Playfair Display', serif; }
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: var(--navy-mid); }
  ::-webkit-scrollbar-thumb { background: var(--navy-light); border-radius: 3px; }
  .app { display: flex; min-height: 100vh; }
  .sidebar { width: 240px; min-height: 100vh; background: var(--navy-mid); border-right: 1px solid var(--border); display: flex; flex-direction: column; position: fixed; top: 0; left: 0; z-index: 100; }
  .sidebar-logo { padding: 22px 18px 14px; border-bottom: 1px solid var(--border); }
  .sidebar-logo h1 { font-size: 1.1rem; color: var(--amber); line-height: 1.2; }
  .np-badge { display: inline-block; background: rgba(232,160,32,0.15); color: var(--amber); font-size: 0.65rem; font-weight: 600; padding: 2px 8px; border-radius: 3px; margin-top: 5px; letter-spacing: 0.06em; text-transform: uppercase; }
  .cm-badge { display: inline-block; background: rgba(37,99,212,0.2); color: #6fa8f5; font-size: 0.65rem; font-weight: 600; padding: 2px 8px; border-radius: 3px; margin-top: 5px; letter-spacing: 0.06em; text-transform: uppercase; }
  .type-badge-inline { display: inline-block; font-size: 0.62rem; font-weight: 600; padding: 1px 7px; border-radius: 3px; letter-spacing: 0.06em; text-transform: uppercase; margin-left: 8px; vertical-align: middle; font-family: 'DM Sans'; }
  .type-badge-inline.np { background: rgba(232,160,32,0.15); color: var(--amber); }
  .type-badge-inline.cm { background: rgba(37,99,212,0.2); color: #6fa8f5; }
  .sidebar-nav { padding: 8px 0; flex: 1; overflow-y: auto; }
  .nav-section { padding: 10px 18px 3px; font-size: 0.62rem; color: var(--slate); letter-spacing: 0.1em; text-transform: uppercase; }
  .nav-item { display: flex; align-items: center; gap: 9px; padding: 8px 18px; cursor: pointer; font-size: 0.81rem; color: var(--slate-light); transition: all 0.12s; border-left: 2px solid transparent; font-weight: 400; user-select: none; }
  .nav-item:hover { color: var(--text); background: rgba(255,255,255,0.04); }
  .nav-item.active { color: var(--amber); border-left-color: var(--amber); background: rgba(232,160,32,0.08); font-weight: 500; }
  .nav-item.cm-item.active { color: #6fa8f5; border-left-color: #6fa8f5; background: rgba(37,99,212,0.08); }
  .nav-item .icon { width: 14px; text-align: center; font-size: 0.85rem; }
  .nav-item .drag-handle { opacity: 0; font-size: 0.7rem; color: var(--slate); margin-left: auto; cursor: grab; transition: opacity 0.1s; }
  .nav-item:hover .drag-handle { opacity: 0.5; }
  .nav-item .cm-dot { width: 5px; height: 5px; border-radius: 50%; background: #6fa8f5; flex-shrink: 0; }
  .main { margin-left: 240px; flex: 1; padding: 30px 34px; max-width: calc(100vw - 240px); }
  .card { background: var(--navy-mid); border: 1px solid var(--border); border-radius: var(--r); padding: 22px; }
  .card-amber { border-color: var(--border-amber); }
  .card-blue { border-color: var(--border-blue); background: rgba(37,99,212,0.06); }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 16px; }
  .grid-4 { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; }
  .page-header { margin-bottom: 26px; }
  .page-header h2 { font-size: 1.55rem; color: var(--cream); }
  .page-header p { color: var(--slate); font-size: 0.83rem; margin-top: 3px; }
  .stat-tile { padding: 18px; }
  .stat-label { font-size: 0.68rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 7px; }
  .stat-value { font-size: 1.75rem; font-family: 'Playfair Display', serif; color: var(--cream); }
  .stat-sub { font-size: 0.72rem; color: var(--slate); margin-top: 3px; }
  .stat-good { color: var(--green-light); }
  .stat-warn { color: var(--amber); }
  .stat-bad { color: var(--red); }
  .stat-blue { color: #6fa8f5; }
  .progress-bar { height: 5px; background: var(--navy-light); border-radius: 3px; overflow: hidden; }
  .progress-fill { height: 100%; border-radius: 3px; transition: width 0.6s ease; }
  .progress-label { display: flex; justify-content: space-between; font-size: 0.72rem; color: var(--slate-light); margin-bottom: 4px; }
  .btn { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 6px; font-size: 0.8rem; font-family: 'DM Sans'; cursor: pointer; font-weight: 500; border: none; transition: all 0.12s; }
  .btn-amber { background: var(--amber); color: var(--navy); }
  .btn-amber:hover { background: var(--amber-dim); }
  .btn-blue { background: var(--blue); color: #fff; }
  .btn-outline { background: transparent; color: var(--slate-light); border: 1px solid var(--border); }
  .btn-outline:hover { border-color: var(--slate); color: var(--text); }
  .btn-ghost { background: transparent; color: var(--amber); border: 1px solid var(--border-amber); }
  .btn-ghost:hover { background: rgba(232,160,32,0.08); }
  .btn-ghost-blue { background: transparent; color: #6fa8f5; border: 1px solid var(--border-blue); }
  .btn-ghost-blue:hover { background: rgba(37,99,212,0.1); }
  .btn-sm { padding: 4px 10px; font-size: 0.74rem; }
  .btn-danger { background: var(--red); color: #fff; }
  .w-full { width: 100%; }
  .form-group { margin-bottom: 14px; }
  .form-label { display: block; font-size: 0.74rem; color: var(--slate-light); margin-bottom: 5px; font-weight: 500; }
  .form-input,.form-select,.form-textarea { width: 100%; background: var(--navy-light); border: 1px solid var(--border); color: var(--text); border-radius: 6px; padding: 8px 11px; font-family: 'DM Sans'; font-size: 0.82rem; transition: border-color 0.12s; }
  .form-input:focus,.form-select:focus,.form-textarea:focus { outline: none; border-color: var(--amber); }
  .form-textarea { resize: vertical; min-height: 80px; }
  .tag { display: inline-block; padding: 2px 8px; border-radius: 3px; font-size: 0.68rem; font-weight: 500; }
  .tag-amber { background: rgba(232,160,32,0.15); color: var(--amber); }
  .tag-green { background: rgba(46,139,87,0.2); color: var(--green-light); }
  .tag-red { background: rgba(201,64,64,0.2); color: #e07070; }
  .tag-slate { background: rgba(143,163,184,0.15); color: var(--slate-light); }
  .tag-blue { background: rgba(37,99,212,0.15); color: #6fa8f5; }
  .alert { padding: 11px 14px; border-radius: 6px; font-size: 0.8rem; margin-bottom: 12px; display: flex; gap: 9px; align-items: flex-start; }
  .alert-warn { background: rgba(232,160,32,0.1); border: 1px solid rgba(232,160,32,0.25); color: #d4a030; }
  .alert-info { background: rgba(37,99,212,0.08); border: 1px solid rgba(37,99,212,0.2); color: #6fa8f5; }
  .alert-good { background: rgba(46,139,87,0.1); border: 1px solid rgba(46,139,87,0.25); color: var(--green-light); }
  .alert-red { background: rgba(201,64,64,0.1); border: 1px solid rgba(201,64,64,0.25); color: #e07070; }
  .table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
  .table th { text-align: left; padding: 9px 11px; font-size: 0.66rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.08em; border-bottom: 1px solid var(--border); font-weight: 600; }
  .table td { padding: 10px 11px; border-bottom: 1px solid rgba(143,163,184,0.06); color: var(--slate-light); vertical-align: middle; }
  .table tr:last-child td { border-bottom: none; }
  .table tr:hover td { background: rgba(255,255,255,0.02); color: var(--text); }
  .ai-panel { background: linear-gradient(135deg, var(--navy-mid) 0%, #0f2030 100%); border: 1px solid var(--border-amber); border-radius: var(--r); padding: 18px; }
  .ai-panel.blue { border-color: var(--border-blue); }
  .ai-msg { font-size: 0.82rem; line-height: 1.75; color: var(--cream); white-space: pre-wrap; }
  .ai-label { font-size: 0.66rem; color: var(--amber); letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 10px; font-weight: 600; }
  .ai-label.blue { color: #6fa8f5; }
  .chat-wrap { display: flex; flex-direction: column; gap: 10px; max-height: 320px; overflow-y: auto; padding-right: 4px; }
  .chat-bubble { padding: 10px 13px; border-radius: 7px; font-size: 0.81rem; line-height: 1.65; max-width: 92%; }
  .chat-user { background: var(--navy-light); color: var(--text); align-self: flex-end; }
  .chat-ai { background: rgba(232,160,32,0.08); border: 1px solid var(--border-amber); color: var(--cream); align-self: flex-start; white-space: pre-wrap; }
  .chat-input-row { display: flex; gap: 7px; margin-top: 10px; }
  .chat-input { flex: 1; background: var(--navy-light); border: 1px solid var(--border); color: var(--text); border-radius: 6px; padding: 8px 11px; font-size: 0.82rem; font-family: 'DM Sans'; }
  .chat-input:focus { outline: none; border-color: var(--amber); }
  .tab-bar { display: flex; gap: 6px; margin-bottom: 18px; flex-wrap: wrap; }
  .tab-btn { padding: 6px 14px; border-radius: 5px; cursor: pointer; font-size: 0.79rem; font-weight: 500; font-family: 'DM Sans'; transition: all 0.12s; }
  .tab-btn.active { background: var(--amber); color: var(--navy); border: none; }
  .tab-btn:not(.active) { background: transparent; color: var(--slate-light); border: 1px solid var(--border); }
  .module-customizer { padding: 14px 18px; border-top: 1px solid var(--border); }
  .module-title { font-size: 0.64rem; color: var(--slate); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 10px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; }
  .module-toggle { display: flex; align-items: center; justify-content: space-between; padding: 5px 0; }
  .toggle-label { font-size: 0.76rem; color: var(--slate-light); }
  .toggle-sw { width: 28px; height: 16px; border-radius: 8px; cursor: pointer; transition: background 0.2s; position: relative; flex-shrink: 0; }
  .toggle-sw.on { background: var(--amber); }
  .toggle-sw.off { background: var(--navy-light); border: 1px solid var(--border); }
  .toggle-sw::after { content: ''; position: absolute; width: 10px; height: 10px; border-radius: 50%; background: #fff; top: 3px; transition: left 0.2s; }
  .toggle-sw.on::after { left: 15px; }
  .toggle-sw.off::after { left: 2px; }
  .mono { font-family: 'DM Mono', monospace; font-size: 0.76rem; }
  .flex { display: flex; }
  .items-center { align-items: center; }
  .justify-between { justify-content: space-between; }
  .gap-2 { gap: 8px; }
  .mt-2 { margin-top: 8px; } .mt-3 { margin-top: 12px; } .mt-4 { margin-top: 16px; }
  .mb-2 { margin-bottom: 8px; } .mb-3 { margin-bottom: 12px; } .mb-4 { margin-bottom: 16px; }
  .loading { opacity: 0.55; font-style: italic; }
`;

const MODULE_REGISTRY = [
  { id:"dashboard",    label:"Dashboard",           icon:"+", section:"Overview",  visibility:"both",       core:true },
  { id:"grants",       label:"Grant Tracker",       icon:"+", section:"Revenue",   visibility:"nonprofit"        },
  { id:"donations",    label:"Donations",           icon:"+", section:"Revenue",   visibility:"nonprofit"        },
  { id:"membership",   label:"Membership",          icon:"+", section:"Revenue",   visibility:"nonprofit"        },
  { id:"advertising",  label:"Advertising",         icon:"+", section:"Revenue",   visibility:"commercial"       },
  { id:"subscriptions",label:"Subscriptions",       icon:"+", section:"Revenue",   visibility:"commercial"       },
  { id:"branded",      label:"Branded Content",     icon:"+", section:"Revenue",   visibility:"commercial"       },
  { id:"investor",     label:"Investor Relations",  icon:"+", section:"Revenue",   visibility:"commercial"       },
  { id:"campaigns",    label:"Campaigns",           icon:"+", section:"Revenue",   visibility:"both"             },
  { id:"sponsorship",  label:"Sponsorships",        icon:"+", section:"Revenue",   visibility:"both"             },
  { id:"events",       label:"Events",              icon:"+", section:"Revenue",   visibility:"both"             },
  { id:"platforms",    label:"Platforms",           icon:"+", section:"Revenue",   visibility:"both"             },
  { id:"licensing",    label:"Licensing",           icon:"+", section:"Revenue",   visibility:"both"             },
  { id:"grants-opt",   label:"Grants (Optional)",   icon:"+", section:"Optional",  visibility:"optional-cm"      },
  { id:"subs-opt",     label:"Subscriptions (Opt)", icon:"+", section:"Optional",  visibility:"optional-np"      },
  { id:"vault",        label:"Document Vault",      icon:"+", section:"Admin",     visibility:"both",       core:true },
  { id:"billing",      label:"Billing",             icon:"+", section:"Admin",     visibility:"both",       core:true },
  { id:"ai",           label:"AI Assistant",        icon:"+", section:"Admin",     visibility:"both",       core:true },
];

const NP_ORG = { name:"Riverdale Community News", type:"nonprofit", legal:"501c3", budget:"$500K-$1M", beat:"Local", geography:"Midwest", audience_email:12400, audience_web:48000 };
const CM_ORG = { name:"Riverdale Independent",    type:"commercial", model:"Digital + newsletter",   budget:"$500K-$1M", beat:"Local", geography:"Midwest", audience_email:28400, audience_web:142000 };

const NP_REV = [
  { name:"Foundation Grants",    amount:320000, goal:350000, color:"#4a90d9" },
  { name:"Individual Donations", amount:145000, goal:160000, color:"#e8a020" },
  { name:"Membership",           amount:98000,  goal:150000, color:"#3aaf6f" },
  { name:"Events",               amount:48000,  goal:60000,  color:"#e07070" },
  { name:"Sponsorships",         amount:38000,  goal:50000,  color:"#50c8c8" },
];
const CM_REV = [
  { name:"Display Advertising",   amount:192000, goal:220000, color:"#2563d4" },
  { name:"Programmatic",          amount:148000, goal:160000, color:"#5B9BD5" },
  { name:"Subscriptions",         amount:210000, goal:260000, color:"#3aaf6f" },
  { name:"Branded Content",       amount:140000, goal:160000, color:"#e8a020" },
  { name:"Newsletter Sponsor",    amount:68000,  goal:80000,  color:"#8A4BC0" },
  { name:"Events",                amount:52000,  goal:70000,  color:"#e07070" },
];

const GRANTS_DATA = [
  { funder:"Knight Foundation",    program:"Local News Initiative", amount:85000,  stage:"Active",      deadline:"2025-12-31" },
  { funder:"MacArthur Foundation", program:"Local Journalism",      amount:120000, stage:"Submitted",   deadline:"2025-06-15" },
  { funder:"Google News Init.",    program:"Innovation Fund",       amount:35000,  stage:"Drafting",    deadline:"2025-05-01" },
  { funder:"Community Foundation", program:"Media & Democracy",     amount:45000,  stage:"Prospecting", deadline:"2025-09-30" },
];
const MEMBERS = { total:1840, mrr:8166, churn:3.2, tiers:[
  { name:"Supporter", price:5,  count:920 },
  { name:"Member",    price:10, count:680 },
  { name:"Sustainer", price:25, count:200 },
  { name:"Founding",  price:50, count:40  },
]};
const SUBSCRIBERS = { total:3840, mrr:17640, churn:2.8, ltv:142, cac:11, plans:[
  { name:"Monthly", price:6,  count:1840 },
  { name:"Annual",  price:48, count:1680 },
  { name:"Founding",price:120,count:320  },
]};
const AD_DATA = [
  { placement:"Homepage Banner",    type:"Direct",       cpm:18.40, revenue:7728  },
  { placement:"Article Body",       type:"Programmatic", cpm:6.20,  revenue:13020 },
  { placement:"Newsletter Top",     type:"Direct",       cpm:28.00, revenue:2380  },
  { placement:"Mobile",             type:"Programmatic", cpm:4.80,  revenue:8640  },
];
const CAMPAIGNS_DATA = [
  { name:"Spring Member Drive", type:"Membership",   goal:25000, raised:18400, status:"Active",    end:"2025-05-15" },
  { name:"End-of-Year Appeal",  type:"Donation",     goal:60000, raised:60000, status:"Completed", end:"2024-12-31" },
  { name:"Investigative Fund",  type:"Crowdfunding", goal:15000, raised:4200,  status:"Planning",  end:"2025-07-01" },
];
const SPONSORS_DATA = [
  { name:"First National Bank", category:"Newsletter", amount:12000, stage:"Active",      renewal:"2025-08-01" },
  { name:"Riverdale Health",    category:"Event",      amount:8000,  stage:"Active",      renewal:"2025-06-30" },
  { name:"City Auto Group",     category:"Podcast",    amount:6000,  stage:"Negotiating", renewal:null         },
];
const EVENTS_DATA = [
  { name:"Community Summit", type:"Ticketed", tickets:4200, sponsorships:8000, costs:6800, attendees:210 },
  { name:"Members Roundtable",type:"Members", tickets:0,    sponsorships:0,    costs:800,  attendees:45  },
  { name:"Investigative Panel",type:"Free",   tickets:0,    sponsorships:3500, costs:1200, attendees:320 },
];
const PLATFORMS_DATA = [
  { name:"YouTube",       monthly:420, subscribers:3200 },
  { name:"Apple Podcasts",monthly:180, subscribers:1800 },
  { name:"Substack",      monthly:340, subscribers:880  },
  { name:"Patreon",       monthly:95,  subscribers:38   },
];
const INVESTORS_DATA = [
  { name:"Blue Ridge Ventures", type:"Equity",         amount:250000, ownership:"12%", stage:"Closed", board:true  },
  { name:"Local Media Fund",    type:"Revenue-Based",  amount:150000, ownership:"N/A", stage:"Active", board:false },
  { name:"Angel - M. Okafor",   type:"Conv. Note",     amount:75000,  ownership:"TBD", stage:"Closed", board:false },
];
const DOCS_NP = [
  { id:1, title:"FY2024 Annual Report",  type:"Annual Report", year:"2024", description:"Revenue $761K. Membership grew 28%. Grant revenue stable.", status:"Indexed", indexed_sections:14 },
  { id:2, title:"Form 990 - FY2023",     type:"990 Form",      year:"2023", description:"Total revenue $682K. Program expenses $540K.",             status:"Indexed", indexed_sections:9  },
  { id:3, title:"2025 Strategic Plan",   type:"Strategy",      year:"2025", description:"Goal: 3,000 members, reduce grant dependency to 35%.",      status:"Indexed", indexed_sections:22 },
];
const DOCS_CM = [
  { id:1, title:"FY2024 Annual Report",      type:"Annual Report",  year:"2024", description:"Revenue $842K. Ad $380K (45%), subs $210K (25%), branded $140K (17%).", status:"Indexed", indexed_sections:12 },
  { id:2, title:"Q1 2025 Ad Revenue Report", type:"Audience Report",year:"2025", description:"RPM $8.20. Newsletter CPM $28. Fill rate 78%. AdSense -14% YoY.",         status:"Indexed", indexed_sections:8  },
  { id:3, title:"Subscriber Analysis",       type:"Strategy",       year:"2025", description:"3,840 paid subs. Churn 2.8%. LTV $142. CAC $11 avg.",                      status:"Indexed", indexed_sections:10 },
];
const BILLING_NP = [
  { id:"free",      name:"Free",      monthly:0,   cut:10, credits:10,   overageRate:0.20, color:"var(--slate)"       },
  { id:"sustainer", name:"Sustainer", monthly:49,  cut:5,  credits:100,  overageRate:0.20, color:"var(--amber)"       },
  { id:"partner",   name:"Partner",   monthly:149, cut:2,  credits:1000, overageRate:0.15, color:"var(--green-light)" },
];
const BILLING_CM = [
  { id:"free",      name:"Free",      monthly:0,   cut:10, credits:10,   overageRate:0.20, color:"var(--slate)"       },
  { id:"sustainer", name:"Sustainer", monthly:99,  cut:5,  credits:100,  overageRate:0.20, color:"var(--amber)"       },
  { id:"partner",   name:"Partner",   monthly:299, cut:2,  credits:1000, overageRate:0.15, color:"var(--green-light)" },
];

function buildCtx(docs) { return docs.map(d => "[" + d.title + "]: " + d.description).join("\n"); }
function buildSys(org, docs, extra) {
  var t = org.type === "nonprofit" ? "nonprofit newsroom" : "commercial news publisher";
  return "You are a revenue strategist for a " + t + ". Be specific. Org: " + JSON.stringify(org) + ".\nDocs:\n" + buildCtx(docs) + (extra ? "\n" + extra : "");
}

function ProgressBar(props) {
  var pct = Math.min((props.value / props.max) * 100, 100);
  return (
    <div className="progress-bar">
      <div className="progress-fill" style={{ width: pct + "%", background: props.color || "var(--amber)" }} />
    </div>
  );
}

function StageTag(props) {
  var map = { Active:"tag-green", Submitted:"tag-blue", Drafting:"tag-amber", Prospecting:"tag-slate", Completed:"tag-green", Planning:"tag-slate", Negotiating:"tag-amber", Closed:"tag-slate" };
  return <span className={"tag " + (map[props.s] || "tag-slate")}>{props.s}</span>;
}

function ScoreRing(props) {
  var score = props.score;
  var r = 42, circ = 2 * Math.PI * r;
  var fill = circ - (score / 100) * circ;
  var color = score >= 70 ? "var(--green-light)" : score >= 50 ? "var(--amber)" : "var(--red)";
  return (
    <div style={{ position:"relative", width:104, height:104, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <svg width="104" height="104" style={{ position:"absolute", top:0, left:0, transform:"rotate(-90deg)" }}>
        <circle cx="52" cy="52" r={r} fill="none" stroke="var(--navy-light)" strokeWidth="7" />
        <circle cx="52" cy="52" r={r} fill="none" stroke={color} strokeWidth="7"
          strokeDasharray={circ} strokeDashoffset={fill} strokeLinecap="round"
          style={{ transition:"stroke-dashoffset 1s" }} />
      </svg>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:"1.4rem", fontFamily:"Playfair Display", color:color }}>{score}</div>
        <div style={{ fontSize:"0.58rem", color:"var(--slate)", letterSpacing:"0.08em", textTransform:"uppercase" }}>{props.label || "Score"}</div>
      </div>
    </div>
  );
}

function AIPanel(props) {
  if (!props.output && !props.loading) return null;
  return (
    <div className={"ai-panel mt-4" + (props.blue ? " blue" : "")}>
      <div className={"ai-label" + (props.blue ? " blue" : "")}>* AI - {props.mode}</div>
      {props.loading ? <p className="loading ai-msg">Generating...</p> : <p className="ai-msg">{props.output}</p>}
    </div>
  );
}

function Dashboard(props) {
  var org = props.org;
  var revenue = props.revenue;
  var total = revenue.reduce(function(s,r){ return s+r.amount; }, 0);
  var goalTotal = revenue.reduce(function(s,r){ return s+r.goal; }, 0);
  var shares = revenue.map(function(r){ return r.amount/total; });
  var hhi = shares.reduce(function(s,p){ return s+p*p; }, 0);
  var score = Math.min(Math.round((1-hhi)*100)+8, 100);
  var topShare = Math.round(Math.max.apply(null, shares)*100);
  var isCM = org.type === "commercial";
  return (
    <div>
      <div className="page-header">
        <h2>
          {org.name}
          <span className={"type-badge-inline " + (isCM ? "cm" : "np")}>{isCM ? "Commercial" : "Nonprofit"}</span>
        </h2>
        <p>{isCM ? org.model : org.legal} | {org.beat} | {org.geography}</p>
      </div>
      {topShare > 40 ? <div className="alert alert-warn mb-4">Revenue concentration: {topShare}% from one stream. Diversification recommended.</div> : null}
      <div className="grid-4 mb-4">
        <div className="card stat-tile">
          <div className="stat-label">Total Revenue (YTD)</div>
          <div className="stat-value">${Math.round(total/1000)}K</div>
          <div className="stat-sub">Goal ${Math.round(goalTotal/1000)}K</div>
        </div>
        <div className="card stat-tile">
          <div className="stat-label">{isCM ? "Paid Subscribers" : "Active Members"}</div>
          <div className="stat-value">{isCM ? SUBSCRIBERS.total.toLocaleString() : MEMBERS.total.toLocaleString()}</div>
          <div className="stat-sub">MRR ${isCM ? SUBSCRIBERS.mrr.toLocaleString() : MEMBERS.mrr.toLocaleString()}</div>
        </div>
        <div className="card stat-tile">
          <div className="stat-label">{isCM ? "Avg. RPM" : "Active Grants"}</div>
          <div className={"stat-value " + (isCM ? "stat-blue" : "")}>{isCM ? "$8.20" : GRANTS_DATA.filter(function(g){ return g.stage==="Active"; }).length}</div>
          <div className="stat-sub">{isCM ? "All placements" : "2 deadlines this quarter"}</div>
        </div>
        <div className="card stat-tile">
          <div className="stat-label">{isCM ? "Revenue Health" : "Sustainability"}</div>
          <div className={"stat-value " + (score>=70?"stat-good":score>=50?"stat-warn":"stat-bad")}>{score}</div>
          <div className="stat-sub">{topShare > 40 ? "Concentration risk" : "Healthy diversity"}</div>
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h3 style={{ fontSize:"1rem" }}>Revenue by Stream</h3>
            <ScoreRing score={score} label={isCM ? "Health" : "Score"} />
          </div>
          {revenue.map(function(r,i) {
            return (
              <div key={i} style={{ marginBottom:10 }}>
                <div className="progress-label"><span>{r.name}</span><span>${Math.round(r.amount/1000)}K / ${Math.round(r.goal/1000)}K</span></div>
                <ProgressBar value={r.amount} max={r.goal} color={r.color} />
              </div>
            );
          })}
        </div>
        <div className="card">
          <h3 style={{ fontSize:"1rem", marginBottom:12 }}>{isCM ? "Unit Economics" : "Key Metrics"}</h3>
          {(isCM ? [
            { label:"LTV / CAC ratio",   value:Math.round(SUBSCRIBERS.ltv/SUBSCRIBERS.cac) + ":1", good:true },
            { label:"Monthly churn",     value:SUBSCRIBERS.churn + "%", warn:true },
            { label:"Avg. RPM",          value:"$8.20" },
            { label:"Newsletter CPM",    value:"$28.00", good:true },
          ] : [
            { label:"Total members",     value:MEMBERS.total.toLocaleString() },
            { label:"Monthly churn",     value:MEMBERS.churn + "%", warn:true },
            { label:"Active grants",     value:GRANTS_DATA.filter(function(g){ return g.stage==="Active"; }).length },
            { label:"Grant dependency",  value:Math.round(NP_REV[0].amount/total*100) + "% of revenue", warn:true },
          ]).map(function(m,i) {
            return (
              <div key={i} className="flex items-center justify-between" style={{ padding:"5px 0", borderBottom:i<3?"1px solid var(--border)":"none" }}>
                <span style={{ fontSize:"0.78rem", color:"var(--slate)" }}>{m.label}</span>
                <span style={{ fontSize:"0.82rem", color:m.good?"var(--green-light)":m.warn?"var(--amber)":"var(--cream)", fontWeight:500 }}>{m.value}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function GrantTracker(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");
  function runAI(mode, grant) {
    setAiLoad(true); setAiOut(""); setAiMode(mode);
    var sys = buildSys(org, docs);
    var msg = mode === "loi"
      ? "Write a Letter of Intent for funder: " + grant.funder + ", program: " + grant.program + ". Reference org data. Under 300 words."
      : "Assess eligibility and fit for: " + JSON.stringify(grant) + ". Be direct.";
    askClaude(sys, msg).then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  return (
    <div>
      <div className="page-header"><h2>Grant Tracker <span className="type-badge-inline np">NP</span></h2><p>Full lifecycle from prospecting to reporting</p></div>
      <div className="grid-4 mb-4">
        {["Prospecting","Drafting","Submitted","Active"].map(function(stage) {
          var items = GRANTS_DATA.filter(function(g){ return g.stage===stage; });
          return (
            <div key={stage} className="card stat-tile">
              <div className="stat-label">{stage}</div>
              <div className="stat-value">{items.length}</div>
              <div className="stat-sub">${Math.round(items.reduce(function(s,g){ return s+g.amount; },0)/1000)}K</div>
            </div>
          );
        })}
      </div>
      <div className="card mb-4">
        <table className="table">
          <thead><tr><th>Funder</th><th>Program</th><th>Amount</th><th>Stage</th><th>Deadline</th><th>Actions</th></tr></thead>
          <tbody>
            {GRANTS_DATA.map(function(g,i) {
              return (
                <tr key={i}>
                  <td style={{ color:"var(--cream)", fontWeight:500 }}>{g.funder}</td>
                  <td>{g.program}</td>
                  <td style={{ color:"var(--amber)" }}>${Math.round(g.amount/1000)}K</td>
                  <td><StageTag s={g.stage} /></td>
                  <td className="mono">{g.deadline}</td>
                  <td>
                    <div style={{ display:"flex", gap:6 }}>
                      <button className="btn btn-ghost btn-sm" onClick={function(){ runAI("loi", g); }}>* LOI</button>
                      <button className="btn btn-outline btn-sm" onClick={function(){ runAI("check", g); }}>Check</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode={aiMode} />
    </div>
  );
}

function MembershipModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");
  function runAI(mode) {
    setAiLoad(true); setAiOut(""); setAiMode(mode);
    var sys = buildSys(org, docs, "Members: " + JSON.stringify(MEMBERS));
    var prompts = { benefits:"Suggest member benefits for each tier.", welcome:"Write a 3-email welcome sequence for new Supporter ($5) members.", winback:"Write a win-back email for lapsed members.", pricing:"Analyze pricing tiers vs. peer benchmarks." };
    askClaude(sys, prompts[mode]).then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  return (
    <div>
      <div className="page-header"><h2>Membership <span className="type-badge-inline np">NP</span></h2><p>Tier management, MRR tracking, and member communications</p></div>
      <div className="grid-4 mb-4">
        {[{l:"Members",v:MEMBERS.total.toLocaleString()},{l:"MRR",v:"$"+MEMBERS.mrr.toLocaleString()},{l:"Churn",v:MEMBERS.churn+"%",w:true},{l:"Avg Tenure",v:"14 mo"}].map(function(s,i){
          return <div key={i} className="card stat-tile"><div className="stat-label">{s.l}</div><div className={"stat-value "+(s.w?"stat-warn":"")}>{s.v}</div></div>;
        })}
      </div>
      <div className="grid-2 mb-4">
        <div className="card">
          {MEMBERS.tiers.map(function(t,i){
            return (
              <div key={i} style={{ marginBottom:14, padding:12, background:"var(--navy-light)", borderRadius:6 }}>
                <div className="flex items-center justify-between" style={{ marginBottom:6 }}>
                  <span style={{ fontFamily:"Playfair Display" }}>{t.name}</span>
                  <span style={{ color:"var(--amber)", fontWeight:600 }}>${t.price}/mo</span>
                </div>
                <div style={{ fontSize:"0.72rem", color:"var(--slate)", marginBottom:6 }}>{t.count} members</div>
                <ProgressBar value={t.count} max={MEMBERS.total} color="var(--amber)" />
              </div>
            );
          })}
        </div>
        <div className="card card-amber">
          <div className="ai-label mb-3">* AI Tools</div>
          {[{m:"benefits",l:"Suggest tier benefits"},{m:"pricing",l:"Analyze pricing"},{m:"welcome",l:"Write welcome sequence"},{m:"winback",l:"Write win-back email"}].map(function(item){
            return <button key={item.m} className="btn btn-ghost w-full mb-2" style={{ justifyContent:"flex-start" }} onClick={function(){ runAI(item.m); }}>{item.l}</button>;
          })}
        </div>
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode={aiMode} />
    </div>
  );
}

function AdvertisingModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");
  function runAI(mode) {
    setAiLoad(true); setAiOut(""); setAiMode(mode);
    var sys = buildSys(org, docs, "RPM $8.20, newsletter CPM $28, fill rate 78%");
    var prompts = { ratecard:"Build a digital ad rate card for "+org.name+". Include display, newsletter, podcast, branded content packages.", pitch:"Write an advertiser pitch for "+org.name+". Audience profile, formats, local digital value prop.", floor:"Analyze fill rate (78%) and suggest floor price adjustments to improve yield." };
    askClaude(sys, prompts[mode]).then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  return (
    <div>
      <div className="page-header"><h2>Advertising <span className="type-badge-inline cm">CM</span></h2><p>Direct-sold display, programmatic, newsletter, and podcast ad revenue</p></div>
      <div className="grid-4 mb-4">
        {[{l:"Total Ad Revenue",v:"$408K"},{l:"Avg RPM",v:"$8.20",b:true},{l:"Newsletter CPM",v:"$28.00",g:true},{l:"Direct Sellout",v:"62%",w:true}].map(function(s,i){
          return <div key={i} className="card stat-tile"><div className="stat-label">{s.l}</div><div className={"stat-value "+(s.b?"stat-blue":s.g?"stat-good":s.w?"stat-warn":"")}>{s.v}</div></div>;
        })}
      </div>
      <div className="alert alert-warn mb-4">AdSense RPM down 14% YoY from AI search summaries. Prioritize direct deals and newsletter CPM growth.</div>
      <div className="card mb-4">
        <table className="table">
          <thead><tr><th>Placement</th><th>Type</th><th>CPM</th><th>Revenue</th></tr></thead>
          <tbody>
            {AD_DATA.map(function(a,i){
              return (
                <tr key={i}>
                  <td style={{ color:"var(--cream)", fontWeight:500 }}>{a.placement}</td>
                  <td><span className={"tag "+(a.type==="Direct"?"tag-blue":"tag-slate")}>{a.type}</span></td>
                  <td style={{ color:"var(--blue)", fontWeight:600 }} className="mono">${a.cpm.toFixed(2)}</td>
                  <td style={{ color:"var(--green-light)" }}>${a.revenue.toLocaleString()}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card card-blue mb-4">
        <div className="ai-label blue mb-3">* AI Advertising Tools</div>
        {[{m:"ratecard",l:"Build rate card"},{m:"pitch",l:"Write advertiser pitch"},{m:"floor",l:"Optimize floor prices"}].map(function(item){
          return <button key={item.m} className="btn btn-ghost-blue mr-2 mb-2" onClick={function(){ runAI(item.m); }}>{item.l}</button>;
        })}
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
    </div>
  );
}

function SubscriptionsModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");
  function runAI(mode) {
    setAiLoad(true); setAiOut(""); setAiMode(mode);
    var sys = buildSys(org, docs, "Subscribers: " + JSON.stringify(SUBSCRIBERS));
    var prompts = { winback:"Write a 3-email win-back sequence for churned subscribers. Warm, not desperate.", pricing:"Analyze pricing (Monthly $6, Annual $48, Founding $120) vs LTV/CAC data.", paywall:"Recommend optimal paywall strategy for metered (5 free/month) model." };
    askClaude(sys, prompts[mode]).then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  return (
    <div>
      <div className="page-header"><h2>Subscriptions <span className="type-badge-inline cm">CM</span></h2><p>Paywall, subscriber funnel, churn, and retention</p></div>
      <div className="grid-4 mb-4">
        {[{l:"Paid Subscribers",v:SUBSCRIBERS.total.toLocaleString()},{l:"MRR",v:"$"+SUBSCRIBERS.mrr.toLocaleString(),b:true},{l:"Monthly Churn",v:SUBSCRIBERS.churn+"%",w:true},{l:"LTV",v:"$"+SUBSCRIBERS.ltv,g:true}].map(function(s,i){
          return <div key={i} className="card stat-tile"><div className="stat-label">{s.l}</div><div className={"stat-value "+(s.b?"stat-blue":s.g?"stat-good":s.w?"stat-warn":"")}>{s.v}</div></div>;
        })}
      </div>
      <div className="grid-2 mb-4">
        <div className="card">
          {SUBSCRIBERS.plans.map(function(p,i){
            return (
              <div key={i} style={{ marginBottom:14, padding:12, background:"var(--navy-light)", borderRadius:6 }}>
                <div className="flex items-center justify-between" style={{ marginBottom:6 }}>
                  <span style={{ fontFamily:"Playfair Display" }}>{p.name}</span>
                  <span style={{ color:"var(--blue)", fontWeight:600 }}>${p.price}{p.name==="Annual"?"/yr":"/mo"}</span>
                </div>
                <div style={{ fontSize:"0.72rem", color:"var(--slate)", marginBottom:6 }}>{p.count.toLocaleString()} subscribers</div>
                <ProgressBar value={p.count} max={SUBSCRIBERS.total} color="var(--blue)" />
              </div>
            );
          })}
        </div>
        <div className="card card-blue">
          <div className="ai-label blue mb-3">* AI Tools</div>
          {[{m:"winback",l:"Write win-back sequence"},{m:"pricing",l:"Analyze pricing"},{m:"paywall",l:"Paywall strategy"}].map(function(item){
            return <button key={item.m} className="btn btn-ghost-blue w-full mb-2" style={{ justifyContent:"flex-start" }} onClick={function(){ runAI(item.m); }}>{item.l}</button>;
          })}
        </div>
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
    </div>
  );
}

function BrandedContentModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");
  var branded = [
    { client:"Riverdale Health", campaign:"Healthy Living Series", rate:12000, status:"Active",   disclosed:true  },
    { client:"First National",   campaign:"Financial Literacy",    rate:8500,  status:"Active",   disclosed:true  },
    { client:"City University",  campaign:"Fall Enrollment",       rate:6000,  status:"Proposal", disclosed:false },
  ];
  var ftcIssues = branded.filter(function(b){ return !b.disclosed && b.status==="Active"; }).length;
  function runAI(mode) {
    setAiLoad(true); setAiOut(""); setAiMode(mode);
    var sys = buildSys(org, docs);
    var prompts = { pitch:"Write a branded content pitch for a local healthcare advertiser. Include content type, audience fit, pricing.", ftc:"Write FTC-compliant disclosure language for: sponsored article, affiliate review, and branded social post.", ratecard:"Build a branded content rate card for "+org.name+"." };
    askClaude(sys, prompts[mode]).then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  return (
    <div>
      <div className="page-header"><h2>Branded Content <span className="type-badge-inline cm">CM</span></h2><p>Content studio pipeline and FTC compliance</p></div>
      {ftcIssues > 0 ? <div className="alert alert-red mb-4">{ftcIssues} active campaign(s) missing required FTC disclosure.</div> : null}
      <div className="grid-3 mb-4">
        {[{l:"Active Campaigns",v:branded.filter(function(b){return b.status==="Active";}).length},{l:"Pipeline Revenue",v:"$"+branded.reduce(function(s,b){return s+b.rate;},0).toLocaleString()},{l:"FTC Issues",v:ftcIssues,bad:ftcIssues>0}].map(function(s,i){
          return <div key={i} className="card stat-tile"><div className="stat-label">{s.l}</div><div className={"stat-value "+(s.bad?"stat-bad":"")}>{s.v}</div></div>;
        })}
      </div>
      <div className="card mb-4">
        <table className="table">
          <thead><tr><th>Client</th><th>Campaign</th><th>Rate</th><th>Status</th><th>FTC</th></tr></thead>
          <tbody>
            {branded.map(function(b,i){
              return (
                <tr key={i}>
                  <td style={{ color:"var(--cream)", fontWeight:500 }}>{b.client}</td>
                  <td>{b.campaign}</td>
                  <td style={{ color:"var(--blue)", fontWeight:600 }}>${b.rate.toLocaleString()}</td>
                  <td><StageTag s={b.status} /></td>
                  <td>{b.disclosed ? <span className="tag tag-green">Disclosed</span> : <span className="tag tag-red">Missing</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card card-blue mb-4">
        <div className="ai-label blue mb-2">* AI Tools</div>
        {[{m:"pitch",l:"Write advertiser pitch"},{m:"ftc",l:"FTC disclosure language"},{m:"ratecard",l:"Build rate card"}].map(function(item){
          return <button key={item.m} className="btn btn-ghost-blue mr-2 mb-2" onClick={function(){ runAI(item.m); }}>{item.l}</button>;
        })}
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
    </div>
  );
}

function InvestorModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false); var [aiMode, setAiMode] = useState("");
  function runAI(mode) {
    setAiLoad(true); setAiOut(""); setAiMode(mode);
    var sys = buildSys(org, docs, "Investors: " + JSON.stringify(INVESTORS_DATA));
    var prompts = { update:"Write a monthly investor update for "+org.name+". Key metrics, what's working, asks. Under 250 words.", pitch:"Write a funding pitch for a local media fund. Market, model, traction, use of funds.", rbf:"Explain revenue-based financing for "+org.name+". How it works, facility size, pros/cons." };
    askClaude(sys, prompts[mode]).then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  var total = INVESTORS_DATA.reduce(function(s,i){ return s+i.amount; }, 0);
  return (
    <div>
      <div className="page-header"><h2>Investor Relations <span className="type-badge-inline cm">CM</span></h2><p>Cap table, runway, and investor communications</p></div>
      <div className="grid-4 mb-4">
        {[{l:"Total Raised",v:"$"+Math.round(total/1000)+"K"},{l:"Investors",v:INVESTORS_DATA.length},{l:"Runway",v:"14 mo",g:true},{l:"Board Seats",v:INVESTORS_DATA.filter(function(i){return i.board;}).length}].map(function(s,i){
          return <div key={i} className="card stat-tile"><div className="stat-label">{s.l}</div><div className={"stat-value "+(s.g?"stat-good":"")}>{s.v}</div></div>;
        })}
      </div>
      <div className="card mb-4">
        <table className="table">
          <thead><tr><th>Investor</th><th>Type</th><th>Amount</th><th>Ownership</th><th>Stage</th></tr></thead>
          <tbody>
            {INVESTORS_DATA.map(function(inv,i){
              return (
                <tr key={i}>
                  <td style={{ color:"var(--cream)", fontWeight:500 }}>{inv.name}</td>
                  <td><span className="tag tag-slate">{inv.type}</span></td>
                  <td style={{ color:"var(--blue)", fontWeight:600 }}>${inv.amount.toLocaleString()}</td>
                  <td className="mono">{inv.ownership}</td>
                  <td><StageTag s={inv.stage} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="card card-blue mb-4">
        <div className="ai-label blue mb-2">* AI Tools</div>
        {[{m:"update",l:"Write investor update"},{m:"pitch",l:"Write funding pitch"},{m:"rbf",l:"Explain RBF"}].map(function(item){
          return <button key={item.m} className="btn btn-ghost-blue mr-2 mb-2" onClick={function(){ runAI(item.m); }}>{item.l}</button>;
        })}
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode={aiMode} blue={true} />
    </div>
  );
}

function CampaignsModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false);
  function runAI(c) {
    setAiLoad(true); setAiOut("");
    var sys = buildSys(org, docs);
    askClaude(sys, "Write a fundraising appeal for the " + c.name + " campaign (" + c.type + "). Goal: $" + c.goal + ". Make it specific to this org.").then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  return (
    <div>
      <div className="page-header"><h2>Campaigns</h2><p>Fundraising campaigns and crowdfunding</p></div>
      <div className="grid-3 mb-4">
        {CAMPAIGNS_DATA.map(function(c,i){
          return (
            <div key={i} className="card" style={{ borderColor:c.status==="Active"?"var(--border-amber)":"var(--border)" }}>
              <div className="flex items-center justify-between mb-2">
                <span className="tag tag-slate">{c.type}</span>
                <StageTag s={c.status} />
              </div>
              <h3 style={{ fontSize:"0.95rem", margin:"8px 0" }}>{c.name}</h3>
              <ProgressBar value={c.raised} max={c.goal} color={c.status==="Completed"?"var(--green-light)":"var(--amber)"} />
              <div style={{ fontSize:"0.74rem", color:"var(--slate)", margin:"5px 0 10px" }}>${c.raised.toLocaleString()} of ${c.goal.toLocaleString()} - Ends {c.end}</div>
              <button className="btn btn-ghost btn-sm w-full" onClick={function(){ runAI(c); }}>* Generate appeal copy</button>
            </div>
          );
        })}
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode="Campaign copy" />
    </div>
  );
}

function SponsorshipsModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false);
  function runAI(s) {
    setAiLoad(true); setAiOut("");
    var sys = buildSys(org, docs);
    askClaude(sys, "Write a sponsorship pitch for " + s.name + " (category: " + s.category + ", deal: $" + s.amount + "). Include audience value prop.").then(function(out){ setAiOut(out); setAiLoad(false); });
  }
  return (
    <div>
      <div className="page-header"><h2>Sponsorships</h2><p>Pipeline CRM and direct sales</p></div>
      <div className="grid-3 mb-4">
        {["Prospecting","Negotiating","Active"].map(function(stage){
          return (
            <div key={stage} className="card">
              <div className="stat-label mb-2">{stage}</div>
              {SPONSORS_DATA.filter(function(s){ return s.stage===stage; }).map(function(s,i){
                return (
                  <div key={i} style={{ padding:"10px", background:"var(--navy-light)", borderRadius:6, marginBottom:8 }}>
                    <div className="flex items-center justify-between">
                      <span style={{ fontSize:"0.83rem", color:"var(--cream)" }}>{s.name}</span>
                      <span style={{ fontSize:"0.8rem", color:"var(--amber)" }}>${Math.round(s.amount/1000)}K</span>
                    </div>
                    <div style={{ fontSize:"0.72rem", color:"var(--slate)", marginTop:3 }}>{s.category}</div>
                    {s.renewal ? <div style={{ fontSize:"0.68rem", color:"var(--amber)", marginTop:2 }}>Renewal: {s.renewal}</div> : null}
                    <button className="btn btn-ghost btn-sm w-full mt-2" onClick={function(){ runAI(s); }}>* Pitch</button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      <AIPanel output={aiOut} loading={aiLoad} mode="Sponsorship pitch" />
    </div>
  );
}

function EventsModule() {
  var totalRev = EVENTS_DATA.reduce(function(s,e){ return s+e.tickets+e.sponsorships; }, 0);
  var totalCost = EVENTS_DATA.reduce(function(s,e){ return s+e.costs; }, 0);
  return (
    <div>
      <div className="page-header"><h2>Events</h2><p>Revenue, costs, and ROI</p></div>
      <div className="grid-3 mb-4">
        {[{l:"Total Revenue",v:"$"+totalRev.toLocaleString()},{l:"Total Costs",v:"$"+totalCost.toLocaleString()},{l:"Net Surplus",v:"$"+(totalRev-totalCost).toLocaleString(),g:true}].map(function(s,i){
          return <div key={i} className="card stat-tile"><div className="stat-label">{s.l}</div><div className={"stat-value "+(s.g?"stat-good":"")}>{s.v}</div></div>;
        })}
      </div>
      <div className="card">
        <table className="table">
          <thead><tr><th>Event</th><th>Attendees</th><th>Tickets</th><th>Sponsorships</th><th>Costs</th><th>ROI</th></tr></thead>
          <tbody>
            {EVENTS_DATA.map(function(e,i){
              var net = e.tickets + e.sponsorships - e.costs;
              var roi = e.costs > 0 ? Math.round((net/e.costs)*100) : 0;
              return (
                <tr key={i}>
                  <td style={{ color:"var(--cream)", fontWeight:500 }}>{e.name}</td>
                  <td>{e.attendees}</td>
                  <td style={{ color:"var(--amber)" }}>${e.tickets.toLocaleString()}</td>
                  <td style={{ color:"var(--amber)" }}>${e.sponsorships.toLocaleString()}</td>
                  <td style={{ color:"var(--slate)" }}>${e.costs.toLocaleString()}</td>
                  <td><span className={"tag "+(roi>0?"tag-green":"tag-red")}>{roi>0?"+":""}{roi}%</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PlatformsModule() {
  var total = PLATFORMS_DATA.reduce(function(s,p){ return s+p.monthly; }, 0);
  return (
    <div>
      <div className="page-header"><h2>Platforms</h2><p>YouTube, Podcasts, Substack, Patreon</p></div>
      <div className="alert alert-warn mb-4">Platform revenue is subject to algorithm changes. Treat as supplementary.</div>
      <div className="grid-4 mb-4">
        {PLATFORMS_DATA.map(function(p,i){
          return <div key={i} className="card stat-tile"><div className="stat-label">{p.name}</div><div className="stat-value">${p.monthly}/mo</div><div className="stat-sub">{p.subscribers.toLocaleString()} subscribers</div></div>;
        })}
      </div>
      <div className="card">
        <div className="flex items-center justify-between">
          <span style={{ fontSize:"0.9rem" }}>Total platform revenue</span>
          <span style={{ fontSize:"1.4rem", fontFamily:"Playfair Display", color:"var(--amber)" }}>${total}/mo</span>
        </div>
      </div>
    </div>
  );
}

function LicensingModule(props) {
  var org = props.org; var docs = props.docs;
  var [aiOut, setAiOut] = useState(""); var [aiLoad, setAiLoad] = useState(false);
  var items = [
    { licensee:"Midwest Tribune Network", content:"Investigative housing series", type:"Syndication",     amount:4500,  status:"Active"      },
    { licensee:"Journalism Institute",    content:"Photo archive 2010-2020",     type:"Archive License", amount:2400,  status:"Active"      },
    { licensee:"State Policy Institute",  content:"Custom data analysis",        type:"Data Product",    amount:8000,  status:"Completed"   },
    { licensee:"Regional NPR Affiliate",  content:"Weekly news brief audio",     type:"Content License", amount:6000,  status:"Negotiating" },
  ];
  return (
    <div>
      <div className="page-header"><h2>Licensing and Services</h2><p>Content syndication, archive licensing, and training</p></div>
      <div className="card mb-4">
        <table className="table">
          <thead><tr><th>Licensee</th><th>Content</th><th>Type</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>
            {items.map(function(item,i){
              return (
                <tr key={i}>
                  <td style={{ color:"var(--cream)", fontWeight:500 }}>{item.licensee}</td>
                  <td style={{ fontSize:"0.78rem" }}>{item.content}</td>
                  <td><span className="tag tag-blue">{item.type}</span></td>
                  <td style={{ color:"var(--amber)" }}>${item.amount.toLocaleString()}</td>
                  <td><StageTag s={item.status} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button className="btn btn-ghost" onClick={function(){
        setAiLoad(true); setAiOut("");
        askClaude(buildSys(org,docs), "Write a syndication pitch for "+org.name+". Include: what content is available, how licensing works, pricing. Under 200 words.").then(function(out){ setAiOut(out); setAiLoad(false); });
      }}>* Write syndication pitch</button>
      <AIPanel output={aiOut} loading={aiLoad} mode="Syndication pitch" />
    </div>
  );
}

function DocumentVault(props) {
  var docs = props.docs; var setDocs = props.setDocs;
  var [showForm, setShowForm] = useState(false);
  var [form, setForm] = useState({ title:"", type:"Annual Report", year:new Date().getFullYear().toString(), description:"" });
  function descQ(d) { return d.length > 120 ? {l:"Good",c:"tag-green"} : d.length > 50 ? {l:"OK",c:"tag-amber"} : {l:"Short",c:"tag-red"}; }
  return (
    <div>
      <div className="page-header" style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between" }}>
        <div><h2>Document Vault</h2><p>Upload reports the AI uses as context</p></div>
        <button className="btn btn-amber" onClick={function(){ setShowForm(!showForm); }}>+ Upload</button>
      </div>
      <div className="alert alert-info mb-4">Better descriptions = more specific AI output. Include key figures, time period, and caveats.</div>
      {showForm ? (
        <div className="card card-amber mb-4">
          <div className="grid-2">
            <div className="form-group"><label className="form-label">Title</label><input className="form-input" value={form.title} onChange={function(e){ setForm({...form, title:e.target.value}); }} /></div>
            <div className="form-group"><label className="form-label">Year</label><input className="form-input" value={form.year} onChange={function(e){ setForm({...form, year:e.target.value}); }} /></div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" rows={3} value={form.description} onChange={function(e){ setForm({...form, description:e.target.value}); }} placeholder="Key figures, time period, caveats..." />
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button className="btn btn-amber" onClick={function(){
              setDocs([...docs, { ...form, id:docs.length+1, status:"Indexed", indexed_sections:Math.floor(Math.random()*12)+3 }]);
              setShowForm(false);
            }}>Save and Index</button>
            <button className="btn btn-outline" onClick={function(){ setShowForm(false); }}>Cancel</button>
          </div>
        </div>
      ) : null}
      <div className="card">
        <table className="table">
          <thead><tr><th>Title</th><th>Type</th><th>Year</th><th>Quality</th><th>Status</th><th>Sections</th></tr></thead>
          <tbody>
            {docs.map(function(d,i){
              var q = descQ(d.description);
              return (
                <tr key={i}>
                  <td style={{ color:"var(--cream)", fontWeight:500 }}>{d.title}</td>
                  <td><span className="tag tag-slate">{d.type}</span></td>
                  <td className="mono">{d.year}</td>
                  <td><span className={"tag "+q.c}>{q.l}</span></td>
                  <td><span className="tag tag-green">{d.status}</span></td>
                  <td className="mono">{d.indexed_sections}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BillingModule(props) {
  var billingTiers = props.billingTiers;
  var [currentTier, setCurrentTier] = useState("free");
  var [creditBalance, setCreditBalance] = useState(3);
  var [monthlyProcessed, setMonthlyProcessed] = useState(9800);
  var [showTopUp, setShowTopUp] = useState(false);
  var [topUpPack, setTopUpPack] = useState(null);
  var tier = billingTiers.find(function(t){ return t.id === currentTier; });
  var cutRate = tier.cut / 100;
  function calcCost(t, v) { return t.monthly + v * (t.cut / 100); }
  var packs = [{credits:50,price:10,note:"$0.20 each"},{credits:150,price:25,note:"$0.17 each"},{credits:350,price:50,note:"$0.14 each"}];
  var monthHistory = [{m:"Oct",v:8200},{m:"Nov",v:9400},{m:"Dec",v:14800},{m:"Jan",v:10200},{m:"Feb",v:11600},{m:"Mar",v:12400},{m:"Apr",v:9800}];
  var maxBar = 14800;
  return (
    <div>
      <div className="page-header"><h2>Billing and Usage</h2><p>Manage your plan, AI credits, and transaction fees</p></div>
      <div className="grid-3 mb-4">
        <div className="card">
          <div className="stat-label">Current Plan</div>
          <div className="stat-value" style={{ color:tier.color, fontSize:"1.5rem" }}>{tier.name}</div>
          <div style={{ fontSize:"0.78rem", color:"var(--slate)", marginTop:4 }}>{tier.monthly === 0 ? "No monthly fee" : "$"+tier.monthly+"/month"}</div>
          {[["Monthly fee","$"+tier.monthly+"/mo"],["Transaction cut",tier.cut+"%"],["AI credits",tier.credits >= 1000 ? "1,000/month" : tier.credits+"/month"]].map(function(row,i){
            return <div key={i} className="flex items-center justify-between" style={{ padding:"3px 0", fontSize:"0.78rem" }}><span style={{ color:"var(--slate)" }}>{row[0]}</span><span>{row[1]}</span></div>;
          })}
        </div>
        <div className="card">
          <div className="stat-label">AI Credits</div>
          <div className="stat-value" style={{ color: creditBalance/tier.credits < 0.2 ? "var(--red)" : "var(--cream)" }}>{creditBalance}</div>
          <div style={{ fontSize:"0.72rem", color:"var(--slate)", marginTop:2 }}>of {tier.credits.toLocaleString()} this month</div>
          <div style={{ marginTop:8 }}><ProgressBar value={creditBalance} max={tier.credits} color={creditBalance/tier.credits < 0.2 ? "var(--red)" : "var(--amber)"} /></div>
          <div style={{ fontSize:"0.7rem", color:"var(--slate)", marginTop:6 }}>Overage: ${tier.overageRate.toFixed(2)}/credit</div>
          <button className="btn btn-ghost btn-sm w-full mt-2" onClick={function(){ setShowTopUp(true); }}>Buy credits</button>
        </div>
        <div className="card">
          <div className="stat-label">This Month Processed</div>
          <div className="stat-value">${monthlyProcessed.toLocaleString()}</div>
          {[["Platform fee","$"+Math.round(monthlyProcessed*cutRate).toLocaleString()],["Monthly fee","$"+tier.monthly],["Net to outlet","$"+Math.round(monthlyProcessed - monthlyProcessed*cutRate).toLocaleString()]].map(function(row,i){
            return <div key={i} className="flex items-center justify-between" style={{ padding:"3px 0", fontSize:"0.78rem", borderBottom:i<2?"1px solid var(--border)":"none" }}><span style={{ color:"var(--slate)" }}>{row[0]}</span><span style={{ color:i===2?"var(--green-light)":"var(--cream)" }}>{row[1]}</span></div>;
          })}
        </div>
      </div>
      <div className="card card-amber mb-4">
        <h3 style={{ fontSize:"0.95rem", marginBottom:14 }}>Upgrade Calculator</h3>
        <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:16 }}>
          <label style={{ fontSize:"0.8rem", color:"var(--slate-light)", whiteSpace:"nowrap" }}>Monthly processed ($)</label>
          <input type="range" min={0} max={50000} step={500} value={monthlyProcessed} onChange={function(e){ setMonthlyProcessed(Number(e.target.value)); }} style={{ flex:1, accentColor:"var(--amber)" }} />
          <span style={{ fontSize:"0.9rem", color:"var(--amber)", fontWeight:600, minWidth:70 }}>${monthlyProcessed.toLocaleString()}</span>
        </div>
        <div className="grid-3">
          {billingTiers.map(function(t){
            var cost = calcCost(t, monthlyProcessed);
            var allCosts = billingTiers.map(function(x){ return calcCost(x, monthlyProcessed); });
            var isBest = cost === Math.min.apply(null, allCosts);
            var isActive = t.id === currentTier;
            return (
              <div key={t.id} style={{ padding:14, borderRadius:8, background:"var(--navy-light)", border:isBest?"2px solid var(--amber)":"1px solid var(--border)", position:"relative" }}>
                {isBest ? <div style={{ position:"absolute", top:-10, left:"50%", transform:"translateX(-50%)", background:"var(--amber)", color:"var(--navy)", fontSize:"0.62rem", fontWeight:700, padding:"2px 9px", borderRadius:10, whiteSpace:"nowrap" }}>Best value</div> : null}
                <div style={{ fontFamily:"Playfair Display", fontSize:"0.95rem", marginBottom:4, color:t.color }}>{t.name}</div>
                <div style={{ fontSize:"1.2rem", fontFamily:"Playfair Display", color:"var(--cream)", marginBottom:4 }}>${Math.round(cost)}<span style={{ fontSize:"0.7rem", color:"var(--slate)" }}>/mo total</span></div>
                <div style={{ fontSize:"0.7rem", color:"var(--slate)", marginBottom:8 }}>${t.monthly} fee + {t.cut}% cut</div>
                {isActive ? <div style={{ fontSize:"0.72rem", color:"var(--slate)", textAlign:"center" }}>Current plan</div> : <button className="btn btn-amber btn-sm w-full" onClick={function(){ setCurrentTier(t.id); }}>Switch to {t.name}</button>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="card">
        <h3 style={{ fontSize:"0.95rem", marginBottom:12 }}>Revenue Processed (7 months)</h3>
        <div style={{ display:"flex", alignItems:"flex-end", gap:8, height:80 }}>
          {monthHistory.map(function(t,i){
            return (
              <div key={i} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
                <div style={{ fontSize:"0.6rem", color:"var(--slate)" }}>${Math.round(t.v/1000)}K</div>
                <div style={{ width:"100%", borderRadius:"3px 3px 0 0", background:i===monthHistory.length-1?"var(--amber)":"var(--navy-light)", height:Math.round((t.v/maxBar)*65)+"px", border:"1px solid var(--border)" }} />
                <div style={{ fontSize:"0.62rem", color:"var(--slate)" }}>{t.m}</div>
              </div>
            );
          })}
        </div>
      </div>
      {showTopUp ? (
        <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:200 }}>
          <div className="card card-amber" style={{ width:440, padding:26 }}>
            <h3 style={{ fontSize:"1.05rem", marginBottom:16 }}>Buy AI Credits</h3>
            {packs.map(function(pack){
              return (
                <div key={pack.credits} onClick={function(){ setTopUpPack(pack); }}
                  style={{ padding:"11px 14px", borderRadius:7, cursor:"pointer", border:topUpPack && topUpPack.credits===pack.credits ? "2px solid var(--amber)" : "1px solid var(--border)", background:topUpPack && topUpPack.credits===pack.credits ? "rgba(232,160,32,0.1)" : "var(--navy-light)", display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <div><span style={{ fontSize:"0.86rem", fontWeight:600 }}>{pack.credits} credits</span><span style={{ fontSize:"0.72rem", color:"var(--slate)", marginLeft:8 }}>{pack.note}</span></div>
                  <span style={{ color:"var(--amber)", fontWeight:600 }}>${pack.price}</span>
                </div>
              );
            })}
            <div style={{ display:"flex", gap:8, marginTop:12 }}>
              <button className="btn btn-amber" style={{ flex:1 }} disabled={!topUpPack} onClick={function(){
                if (topUpPack) { setCreditBalance(function(b){ return b + topUpPack.credits; }); setShowTopUp(false); setTopUpPack(null); }
              }}>{topUpPack ? "Buy " + topUpPack.credits + " credits for $" + topUpPack.price : "Select a pack"}</button>
              <button className="btn btn-outline" onClick={function(){ setShowTopUp(false); setTopUpPack(null); }}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function AIAssistant(props) {
  var org = props.org; var docs = props.docs;
  var isCM = org.type === "commercial";
  var [messages, setMessages] = useState([{ role:"ai", text:"Hello - I'm your revenue advisor for " + org.name + ". I have your org profile and " + docs.length + " documents loaded. " + (isCM ? "I understand commercial publishing: ad RPM, LTV/CAC, branded content, investor relations." : "I understand nonprofit constraints: grants, UBIT, donors, membership.") + " What do you want to work on?" }]);
  var [input, setInput] = useState("");
  var [loading, setLoading] = useState(false);
  var chatRef = useRef();
  function send() {
    if (!input.trim() || loading) return;
    var userMsg = input;
    setInput("");
    setLoading(true);
    setMessages(function(m){ return [...m, { role:"user", text:userMsg }]; });
    var sys = buildSys(org, docs);
    var history = messages.map(function(m){ return { role:m.role==="ai"?"assistant":"user", content:m.text }; });
    fetch("https://api.anthropic.com/v1/messages", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000, system:sys, messages:[...history, {role:"user",content:userMsg}] })
    }).then(function(r){ return r.json(); }).then(function(d){
      var reply = d.content ? d.content.map(function(b){ return b.text||""; }).join("") : "No response.";
      setMessages(function(m){ return [...m, { role:"ai", text:reply }]; });
      setLoading(false);
      setTimeout(function(){ if(chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, 100);
    });
  }
  var suggestions = isCM
    ? ["How do I grow RPM?","Analyze our churn","Should we change paywall strategy?","What is our biggest revenue risk?"]
    : ["What is our biggest revenue risk?","How do we reduce grant dependency?","Suggest membership growth tactics","Which grants to prioritize?"];
  return (
    <div>
      <div className="page-header"><h2>AI Assistant</h2><p>Revenue advisor grounded in your data and documents</p></div>
      <div className="grid-2">
        <div className="ai-panel">
          <div className="ai-label">* Revenue Advisor</div>
          <div className="chat-wrap" ref={chatRef}>
            {messages.map(function(m,i){ return <div key={i} className={"chat-bubble " + (m.role==="user"?"chat-user":"chat-ai")}>{m.text}</div>; })}
            {loading ? <div className="chat-bubble chat-ai loading">Thinking...</div> : null}
          </div>
          <div className="chat-input-row">
            <input className="chat-input" value={input} onChange={function(e){ setInput(e.target.value); }} onKeyDown={function(e){ if(e.key==="Enter") send(); }} placeholder="Ask about revenue, strategy, compliance..." />
            <button className="btn btn-amber" onClick={send} disabled={loading}>Send</button>
          </div>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div className="card">
            <div style={{ fontSize:"0.72rem", color:"var(--slate)", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.08em" }}>Suggested questions</div>
            {suggestions.map(function(s,i){ return <button key={i} className="btn btn-outline w-full mb-1" style={{ justifyContent:"flex-start", textAlign:"left", fontSize:"0.78rem" }} onClick={function(){ setInput(s); }}>{s}</button>; })}
          </div>
          <div className="card">
            <div style={{ fontSize:"0.72rem", color:"var(--slate)", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.08em" }}>Context loaded</div>
            <div style={{ fontSize:"0.76rem", color:"var(--slate)", lineHeight:1.8 }}>
              <div>OK Org profile ({org.type})</div>
              <div>OK Revenue streams</div>
              <div>OK {docs.length} documents</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarCustomizer(props) {
  var org = props.org; var enabledOptional = props.enabledOptional; var setEnabledOptional = props.setEnabledOptional;
  var [open, setOpen] = useState(false);
  var isCM = org.type === "commercial";
  var optionals = MODULE_REGISTRY.filter(function(m){
    return (isCM && m.visibility === "optional-cm") || (!isCM && m.visibility === "optional-np");
  });
  if (optionals.length === 0) return null;
  return (
    <div className="module-customizer">
      <div className="module-title" onClick={function(){ setOpen(function(o){ return !o; }); }}>
        <span>Optional Modules</span>
        <span style={{ fontSize:"0.75rem" }}>{open ? "^" : "v"}</span>
      </div>
      {open ? optionals.map(function(m){
        var on = enabledOptional.indexOf(m.id) >= 0;
        return (
          <div key={m.id} className="module-toggle">
            <span className="toggle-label">{m.label}</span>
            <div className={"toggle-sw " + (on ? "on" : "off")} onClick={function(){
              setEnabledOptional(function(e){ return on ? e.filter(function(x){ return x !== m.id; }) : [...e, m.id]; });
            }} />
          </div>
        );
      }) : null}
    </div>
  );
}

function renderModule(id, org, docs, setDocs, billingTiers) {
  var p = { org:org, docs:docs, setDocs:setDocs };
  switch (id) {
    case "dashboard":    return <Dashboard org={org} revenue={org.type==="commercial" ? CM_REV : NP_REV} docs={docs} />;
    case "grants":       return <GrantTracker {...p} />;
    case "grants-opt":   return <GrantTracker {...p} />;
    case "membership":   return <MembershipModule {...p} />;
    case "advertising":  return <AdvertisingModule {...p} />;
    case "subscriptions":return <SubscriptionsModule {...p} />;
    case "subs-opt":     return <SubscriptionsModule {...p} />;
    case "branded":      return <BrandedContentModule {...p} />;
    case "investor":     return <InvestorModule {...p} />;
    case "campaigns":    return <CampaignsModule {...p} />;
    case "sponsorship":  return <SponsorshipsModule {...p} />;
    case "events":       return <EventsModule />;
    case "platforms":    return <PlatformsModule />;
    case "licensing":    return <LicensingModule {...p} />;
    case "vault":        return <DocumentVault docs={docs} setDocs={setDocs} />;
    case "billing":      return <BillingModule org={org} billingTiers={billingTiers} />;
    case "ai":           return <AIAssistant {...p} />;
    default:             return <div className="card"><p style={{ color:"var(--slate)" }}>Module coming soon.</p></div>;
  }
}

function OnboardingScreen(props) {
  var onComplete = props.onComplete;
  var [selected, setSelected] = useState(null);
  var options = [
    { type:"nonprofit",  badge:"NP", badgeColor:"var(--amber)",  badgeBg:"rgba(232,160,32,0.15)",
      label:"Nonprofit Newsroom",
      desc:"501(c)(3), fiscally sponsored outlet, or public media. Includes grants, donations, membership, underwriting, and planned giving.",
      examples:"Community newspapers, public radio, investigative nonprofits, ethnic media",
      pricing:"Free / $49 / $149 per month" },
    { type:"commercial", badge:"CM", badgeColor:"#6fa8f5", badgeBg:"rgba(37,99,212,0.2)",
      label:"Commercial Newsroom",
      desc:"LLC, corporation, or independent commercial publisher. Includes advertising, subscriptions, branded content, and investor relations.",
      examples:"Digital-native news sites, local newspapers, newsletter publishers, podcasters",
      pricing:"Free / $99 / $299 per month" },
  ];
  return (
    <div style={{ minHeight:"100vh", background:"var(--navy)", display:"flex", alignItems:"center", justifyContent:"center", padding:32 }}>
      <div style={{ maxWidth:700, width:"100%" }}>
        <div style={{ textAlign:"center", marginBottom:40 }}>
          <h1 style={{ fontSize:"2.2rem", color:"var(--amber)", marginBottom:10 }}>Newsroom Sustain</h1>
          <p style={{ color:"var(--slate)", fontSize:"0.92rem", lineHeight:1.7 }}>Choose your account type. This determines which modules are active by default.<br />This setting cannot be changed later.</p>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16, marginBottom:24 }}>
          {options.map(function(opt){
            var isSelected = selected === opt.type;
            return (
              <div key={opt.type} onClick={function(){ setSelected(opt.type); }}
                style={{ padding:24, borderRadius:8, cursor:"pointer", transition:"all 0.15s", background:isSelected?"var(--navy-light)":"var(--navy-mid)", border:isSelected ? "2px solid " + opt.badgeColor : "1px solid var(--border)" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}>
                  <span style={{ background:opt.badgeBg, color:opt.badgeColor, fontSize:"0.68rem", fontWeight:700, padding:"3px 10px", borderRadius:4, letterSpacing:"0.08em", textTransform:"uppercase", fontFamily:"DM Sans" }}>{opt.badge}</span>
                  <span style={{ fontFamily:"Playfair Display", fontSize:"1.05rem", color:"var(--cream)" }}>{opt.label}</span>
                </div>
                <p style={{ fontSize:"0.8rem", color:"var(--slate-light)", lineHeight:1.65, marginBottom:10 }}>{opt.desc}</p>
                <p style={{ fontSize:"0.72rem", color:"var(--slate)", marginBottom:12, fontStyle:"italic" }}>{opt.examples}</p>
                <div style={{ fontSize:"0.72rem", color:opt.badgeColor, fontFamily:"DM Mono" }}>{opt.pricing}</div>
              </div>
            );
          })}
        </div>
        <div style={{ background:"rgba(143,163,184,0.06)", border:"1px solid var(--border)", borderRadius:6, padding:"11px 14px", marginBottom:20, fontSize:"0.78rem", color:"var(--slate)" }}>
          Account type is permanent. If your organization changes its legal structure, contact support for an assisted migration.
        </div>
        <button className="btn btn-amber w-full" style={{ padding:"11px", fontSize:"0.88rem", justifyContent:"center" }}
          disabled={!selected}
          onClick={function(){ if (selected) onComplete(selected); }}>
          {selected ? "Create " + (selected === "nonprofit" ? "Nonprofit" : "Commercial") + " Account" : "Select an account type to continue"}
        </button>
      </div>
    </div>
  );
}

export default function App() {
  var [orgType, setOrgType] = useState(null);
  var [org, setOrg] = useState(null);
  var [docs, setDocs] = useState([]);
  var [page, setPage] = useState("dashboard");
  var [enabledOptional, setEnabledOptional] = useState([]);
  var [navOrder, setNavOrder] = useState(null);
  var dragItem = useRef(null);
  var dragOver = useRef(null);

  function handleOnboarding(type) {
    setOrgType(type);
    setOrg(type === "nonprofit" ? NP_ORG : CM_ORG);
    setDocs(type === "nonprofit" ? DOCS_NP : DOCS_CM);
  }

  if (!orgType) {
    return (
      <div>
        <style>{css}</style>
        <OnboardingScreen onComplete={handleOnboarding} />
      </div>
    );
  }

  var isCM = org.type === "commercial";
  var billingTiers = isCM ? BILLING_CM : BILLING_NP;

  var baseModules = MODULE_REGISTRY.filter(function(m){
    if (m.visibility === "both") return true;
    if (!isCM && m.visibility === "nonprofit") return true;
    if (isCM && m.visibility === "commercial") return true;
    if (m.visibility === "optional-cm" && isCM) return enabledOptional.indexOf(m.id) >= 0;
    if (m.visibility === "optional-np" && !isCM) return enabledOptional.indexOf(m.id) >= 0;
    return false;
  });

  var orderedModules = navOrder
    ? navOrder.map(function(id){ return baseModules.find(function(m){ return m.id===id; }); }).filter(Boolean).concat(baseModules.filter(function(m){ return navOrder.indexOf(m.id) < 0; }))
    : baseModules;

  var sections = [];
  var currentSection = null;
  orderedModules.forEach(function(m){
    if (!currentSection || currentSection.label !== m.section) {
      currentSection = { label:m.section, items:[] };
      sections.push(currentSection);
    }
    currentSection.items.push(m);
  });

  function handleDragStart(id) { dragItem.current = id; }
  function handleDragEnter(id) { dragOver.current = id; }
  function handleDragEnd() {
    if (!dragItem.current || !dragOver.current || dragItem.current === dragOver.current) { dragItem.current=null; dragOver.current=null; return; }
    if (dragOver.current === "dashboard") { dragItem.current=null; dragOver.current=null; return; }
    var ids = orderedModules.map(function(m){ return m.id; });
    var fromIdx = ids.indexOf(dragItem.current);
    var toIdx = ids.indexOf(dragOver.current);
    if (fromIdx < 0 || toIdx < 0) return;
    var newIds = ids.slice();
    newIds.splice(fromIdx, 1);
    newIds.splice(toIdx, 0, dragItem.current);
    var dashIdx = newIds.indexOf("dashboard");
    if (dashIdx > 0) { newIds.splice(dashIdx,1); newIds.unshift("dashboard"); }
    setNavOrder(newIds);
    dragItem.current=null; dragOver.current=null;
  }

  return (
    <div>
      <style>{css}</style>
      <div className="app">
        <aside className="sidebar">
          <div className="sidebar-logo">
            <h1>Newsroom<br />Sustain</h1>
            <div className={isCM ? "cm-badge" : "np-badge"}>{isCM ? "Commercial" : "Nonprofit"}</div>
          </div>
          <nav className="sidebar-nav">
            {sections.map(function(sec, si){
              return (
                <div key={si}>
                  {sec.label ? <div className="nav-section">{sec.label}</div> : null}
                  {sec.items.map(function(item){
                    return (
                      <div key={item.id}
                        className={"nav-item" + (isCM && item.visibility==="commercial" ? " cm-item" : "") + (page===item.id ? " active" : "")}
                        onClick={function(){ setPage(item.id); }}
                        draggable={!item.core}
                        onDragStart={function(){ handleDragStart(item.id); }}
                        onDragEnter={function(){ handleDragEnter(item.id); }}
                        onDragEnd={handleDragEnd}
                        onDragOver={function(e){ e.preventDefault(); }}>
                        <span className="icon">{item.icon}</span>
                        <span style={{ flex:1 }}>{item.label}</span>
                        {(isCM && item.visibility === "commercial") ? <span className="cm-dot" /> : null}
                        {!item.core ? <span className="drag-handle">::</span> : null}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </nav>
          <SidebarCustomizer org={org} enabledOptional={enabledOptional} setEnabledOptional={setEnabledOptional} />
          <div style={{ padding:"12px 18px", borderTop:"1px solid var(--border)" }}>
            <div style={{ fontSize:"0.68rem", color:"var(--slate)", marginBottom:2 }}>{org.name}</div>
            <div style={{ fontSize:"0.64rem", color:"var(--slate)", opacity:0.5 }}>Newsroom Sustain v1.0</div>
          </div>
        </aside>
        <main className="main">
          {renderModule(page, org, docs, setDocs, billingTiers)}
        </main>
      </div>
    </div>
  );
}
