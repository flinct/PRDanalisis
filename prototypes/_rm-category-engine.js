// ==== VERBATIM from ui-roadmap.js (kategori milestone roadmap) ====
const RM_CATEGORY_DEFAULTS = [
  { slug: 'superadmin',   name: 'SuperAdmin Global Company Access', tier: 'primary' },
  { slug: 'export',       name: 'Advanced Offline Export Suite',    tier: 'primary' },
  { slug: 'release',      name: 'Release Engineering',              tier: 'primary' },
  { slug: 'sales',        name: 'Sales Module & Leads',            tier: 'primary' },
  { slug: 'conversation', name: 'Conversation & Inbox Experience',  tier: 'primary' },
  { slug: 'ticket',       name: 'Ticketing & Post-Sales Flow',      tier: 'primary' },
  { slug: 'channels',     name: 'Channel Expansion & WhatsApp Web', tier: 'primary' },
  { slug: 'broadcast',    name: 'Broadcast & Anti-Spam Engine',     tier: 'primary' },
  { slug: 'analytics',    name: 'Analytics & Reporting',            tier: 'primary' },
  { slug: 'ai',           name: 'AI & Automation',                  tier: 'primary' },
  { slug: 'notification', name: 'Notification Service',             tier: 'primary' },
  { slug: 'widget',       name: 'Widget Platform',                  tier: 'primary' },
  { slug: 'setting',      name: 'Settings & Onboarding',            tier: 'primary' },
  { slug: 'growth',       name: 'Growth, GTM & Demo Readiness',     tier: 'primary' },
  { slug: 'infra',        name: 'Infra, Performance & Security',    tier: 'supporting' },
  { slug: 'billing',      name: 'Billing, Subscription & Fraud',    tier: 'supporting' },
  { slug: 'stab',         name: 'Production Stabilization',         tier: 'supporting' },
  { slug: 'ops',          name: 'Ops, QA & BAU',                    tier: 'supporting' },
];
const RM_CAT_RULES = [
  ['stab', /^\[(?:[^\]]*service|auth|redash|webhook|compass|mongodb|nestjs|rabbit|grpc|fastify|api[ -]?gateway|auth-failures|mongodb-timeout|webhook-delivery|widget-settings)|occurrence|oomkilled|oom killed|memory leak|network ?timeout|root cause|investigasi|v2\.8\.[0-9] regression|regression:|degraded channel|silently drops|bad decrypt/i],
  ['ops', /template-tmp|rules to create|adjusting regression/i],
  ['infra', /cicd|ci\/cd/i],
  ['superadmin', /superadmin|super admin|global company/i],
  ['export', /advance export|advanced offline export|export row-level|row-level collection|column registry|sap template|zero-impact sync/i],
  ['infra', /public api|api platform|api gateway|tenant isolation|api versioning|chat tools api/i],
  ['release', /release|deploy|branch v|align repo|realign|remove legacy|set v2 as default|version v2|v2\.[0-9]|mapping automation|sprint planing|sprint planning|tech(nical)? analysis|grooming|workflow .*qa|uiux.*qa|ui\/ux \+ qa|qa flow|qa product meeting/i],
  ['growth', /\bgtm\b|marketing|demo form|kandidat|weekly demo|email blast|research strategy/i],
  ['sales', /sales|leads?\b|prospect/i],
  ['broadcast', /broadcast|re-broadcast|email blast/i],
  ['channels', /whatsapp|whatsmeow|baileys|telegram|shopee|tiktok|wapi|\bwag\b|instagram|messenger|channel|saluran|outbound|outbond|call log|call history|history[- ]sync|phone number|chat import|account pool|rotation|edit & delete|lion parcel|\bawb\b/i],
  ['notification', /notification|notifikasi|\bnotif\b|reminder (missing|interaction)/i],
  ['ai', /auto[- ]?(tagging|reply|assign|closure|follow|pull|split)|automation|chat bot|ai summary|email summary|summary report|3x broadcast/i],
  ['widget', /\bwidget\b|faq|landing|loading stage/i],
  ['infra', /mongodb|mongo\b|rmq|rabbitmq|kubernetes|k8s|eks\b|cluster|node group|gateway|horizontal|topology|read preference|index|database|migrasi|selfhosted|self-hosted|performance|stability|cloudflare|auth|rbac|roles?|security|hijack|socket|websocket|\bses\b|dns|ses |connection|reconnect/i],
  ['analytics', /analityc|analytic|statistic|laporan|report|\bmuv\b|unique (inbound )?client|ketanggapan|responsiveness|chart|kpi|dashboard/i],
  ['ticket', /ticket|tiket/i],
  ['conversation', /conversation|inbox|global search|contact|bubble|room|notes?|mention|collaborator|drawer|mobile|photo|name and photo/i],
  ['billing', /subscription|\bsubs\b|payment|qris|invoice|voucher|top ?up|billing|e-wallet|ewallet|\btoken\b|pricing|cost simulation|fraud|npwp|add-on/i],
  ['setting', /simplicity settings|wizard|onboarding|guidance|sidebar|menu state|navigation|preferensi|preference|setting redesign/i],
  ['ops', /test|testing|test case|create test|create acceptance|verifikasi|re ?check|recheck|check fixed|create automation|tcl|list todo|list fixed|monitoring number|response console|setup mac|sosialisasi|diskusi|gathering|brainstorm|meeting|daily|weekly|sprint|presentation|presentasi|brief|documentation|manual|tutorial|user guide|guide book|research|audit|monitoring|setup|access|draft/i],
];
function suggestCategory(title, desc) {
  const s = ((title || '') + ' ' + (desc || '')).toLowerCase();
  for (let i = 0; i < RM_CAT_RULES.length; i++) if (RM_CAT_RULES[i][1].test(s)) return RM_CAT_RULES[i][0];
  return 'ops'; // last-resort
}