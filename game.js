/* =========================================================
   THE APOTHECARY SYNDICATE (Hiệu Thuốc Bóng Đêm — 1928–1932)
   Unified Noir Edition: Don Traits/Counters + Gang Manpower/Turf Wars
   + Political Manipulation + Procedural Don Speech Cutscenes
   ========================================================= */

const BASE_CARGO = 10;
const MAX_CARGO_UPGRADES = 2;
const CARGO_UPGRADE_COST = 120;
const MAX_HEAT = 10;
const MAX_SOLDIERS = 60;
const SOLDIER_UPKEEP = 2; // $2 per soldier per month
const MAX_DRUGSTORES_PER_PLAYER = 4;
const MAX_LIEUTENANTS = 3;
const MAX_AMBUSHES_PER_PLAYER = 2;
const ALLIANCE_COST = 50;
const ALLIANCE_DURATION = 6;
const SLIPPAGE_PER_UNIT = 0.05;
const SMUGGLING_ROUTE_COST = 150;
const MAX_ROUTES_PER_PLAYER = 2;
const ROUTE_ESCORTS = 4;

const FACILITIES = {
  distillery: { id: 'distillery', icon: '🥃', name: 'Hầm Rượu / Xưởng Chế', nameEn: 'Speakeasy Distillery', cost: 180, desc: '+2 hàng đặc sản/tháng (đầy kho → tự quy ra Tiền Bẩn).', descEn: '+2 specialty goods/mo (overflow auto-sells for Dirty Cash).' },
  fortress:   { id: 'fortress',   icon: '🏰', name: 'Đồn Canh Băng Đảng',   nameEn: 'Syndicate Fortress',   cost: 160, desc: '+3 Thủ tại quận, +1 Thủ quận kề & phá ổ Phục Kích địch.', descEn: '+3 DEF here, +1 DEF adjacent & clears enemy ambushes.' },
  front_club: { id: 'front_club', icon: '🎷', name: 'CLB Rửa Tiền Ngầm',    nameEn: 'Front Jazz Club',      cost: 200, desc: 'Thu thụ động +$40 Tiền Sạch/tháng không cần AP.', descEn: 'Passive +$40 Clean Cash/mo without spending AP.' },
};

const DISTRICT_SPECIALTY_GOOD = {
  docks: 'cigars', rail_yard: 'spirit', wall: 'alkaloid', chinatown: 'laudanum',
  little_italy: 'bourbon', midtown: 'absinthe', medical_row: 'tonic', casino_row: 'cigars',
  ironworks: 'spirit', slums: 'bourbon', courthouse: 'permits', city_hall: 'permits',
};

const ELECTION_STAGES = [
  { stage: 1, name: 'Bước 1/3: Tài Trợ Tranh Cử', nameEn: 'Stage 1/3: Fund Campaign', baseCost: 350 },
  { stage: 2, name: 'Bước 2/3: Mua Chuộc Hội Đồng', nameEn: 'Stage 2/3: Bribe City Council', baseCost: 550 },
  { stage: 3, name: 'Bước 3/3: Dựng Thị Trưởng Bù Nhìn (THẮNG NGAY!)', nameEn: 'Stage 3/3: Install Puppet Mayor (INSTANT WIN!)', baseCost: 800 },
];

const ERAS = {
  1: { id: 1, name: 'Hồi I · Thời Hoàng Kim (1928–1929)', badge: '🥂 HỒI I: HOÀNG KIM', badgeEn: '🥂 ACT I: ROARING 20s', desc: 'Kinh tế phồn vinh, dễ tích vốn mở rộng địa bàn 12 quận.' },
  2: { id: 2, name: 'Hồi II · Đại Suy Thoái 1929', badge: '📉 HỒI II: ĐẠI SUY THOÁI', badgeEn: '📉 ACT II: DEPRESSION', desc: 'Khủng hoảng Phố Wall: Phí ngân hàng +4%, lãi nợ đen lên 30%/tháng, giá chợ đen biến động mạnh!' },
  3: { id: 3, name: 'Hồi III · Chiến Dịch FBI "Untouchables"', badge: '🕵️‍♂️ HỒI III: FBI UNTOUCHABLES', badgeEn: '🕵️‍♂️ ACT III: UNTOUCHABLES', desc: 'Đặc vụ Eliot Ness xuất hiện trên bản đồ 3D, truy lùng gia tộc dẫn đầu (+2 Heat & chặn rửa tiền nơi FBI đóng)!' },
};

function isEn() { return window.I18N && window.I18N.lang === 'en'; }
function dName(d) { return isEn() ? d.en : d.name; }
function dPerk(d) { return isEn() ? (d.perkEn || d.perk) : d.perk; }
function gShort(g) { return isEn() ? (g.shortEn || g.short) : g.short; }
function getDrawerTitle(name) {
  const map = {
    market: T('🏪 CHỢ ĐEN & BẢNG GIÁ 12 QUẬN', '🏪 BLACK MARKET & 12-DISTRICT LEDGER'),
    office: T('💼 VĂN PHÒNG BỐ GIÀ', '💼 DON\'S OFFICE & EMPIRE'),
    crew: T('🎖️ ĐÀN EM & TƯỚNG LĨNH', '🎖️ SOLDIERS & LIEUTENANTS'),
    intel: T('🎯 TÁC CHIẾN & TÌNH BÁO GIA TỘC', '🎯 OPERATIONS & RIVAL INTEL'),
    news: T('🏛️ CHÍNH TRƯỜNG, BÁO CHÍ & VĨ MÔ', '🏛️ POLITICS, PRESS & MACRO'),
    log: T('📜 NHẬT KÝ THẾ GIỚI NGẦM', '📜 UNDERWORLD CHRONICLE'),
  };
  return map[name] || 'MENU';
}

function getTycoonTargetClean(maxRounds) {
  return maxRounds <= 12 ? 2200 : maxRounds <= 30 ? 3500 : 5000;
}

function getEraForRound(round, maxRounds) {
  const e2 = Math.max(4, Math.floor(maxRounds * 0.35) + 1);
  const e3 = Math.max(8, Math.floor(maxRounds * 0.70) + 1);
  if (round >= e3) return 3;
  if (round >= e2) return 2;
  return 1;
}

const DRAWER_TITLES = {
  market: '🏪 CHỢ ĐEN & BẢNG GIÁ 12 QUẬN',
  office: '💼 VĂN PHÒNG BỐ GIÀ',
  crew: '🎖️ ĐÀN EM & TƯỚNG LĨNH',
  intel: '🎯 TÁC CHIẾN & TÌNH BÁO GIA TỘC',
  news: '🏛️ CHÍNH TRƯỜNG, BÁO CHÍ & VĨ MÔ',
  log: '📜 NHẬT KÝ THẾ GIỚI NGẦM',
};

const GOODS = [
  { id: 'tonic', name: 'Thuốc Ho Thảo Dược', short: 'Tonic', shortEn: 'Tonic', color: '#52b788', baseMin: 14, baseMax: 32, heat: 0, contraband: false, baseStock: 9 },
  { id: 'cigars', name: 'Xì Gà Lậu Cuba', short: 'Xì Gà', shortEn: 'Cigars', color: '#c98a4b', baseMin: 28, baseMax: 60, heat: 1, contraband: true, baseStock: 8 },
  { id: 'bourbon', name: 'Rượu Kê Đơn', short: 'Bourbon', shortEn: 'Bourbon', color: '#dd8b28', baseMin: 42, baseMax: 88, heat: 1, contraband: true, baseStock: 7 },
  { id: 'absinthe', name: 'Absinthe Pháp', short: 'Absinthe', shortEn: 'Absinthe', color: '#38d39f', baseMin: 62, baseMax: 128, heat: 2, contraband: true, baseStock: 6 },
  { id: 'laudanum', name: 'Thuốc Phiện Y Tế', short: 'Laudanum', shortEn: 'Laudanum', color: '#a864fd', baseMin: 82, baseMax: 158, heat: 2, contraband: true, baseStock: 5 },
  { id: 'spirit', name: 'Cồn Tinh Khiết', short: 'Cồn', shortEn: 'Spirit', color: '#cbd5e1', baseMin: 118, baseMax: 228, heat: 3, contraband: true, baseStock: 4 },
  { id: 'alkaloid', name: 'Bột Tuyết Y Khoa', short: 'Bột Tuyết', shortEn: 'Snow', color: '#f8fafc', baseMin: 165, baseMax: 310, heat: 3, contraband: true, baseStock: 3 },
  { id: 'permits', name: 'Kê Đơn Giả Liên Bang', short: 'Kê Đơn', shortEn: 'Permits', color: '#f43f5e', baseMin: 215, baseMax: 395, heat: 4, contraband: true, baseStock: 2 },
];

// 4 GODFATHER ARCHETYPES WITH COUNTER CYCLE & ALLIANCE SYNERGY
// Cycle: Moretti (Brute) > Sterling (Tycoon) > Costello (Street) > Bellini (Politician) > Moretti
const DON_ARCHETYPES = [
  {
    id: 'moretti',
    label: 'Don Moretti',
    title: 'Bạo Chúa Phố Cảng',
    roleTag: '⚔️ Hỏa Lực',
    defaultFamily: 'Gia tộc Moretti',
    color: '#e63946',
    img: 'assets/don-moretti.jpg',
    counters: 'sterling',
    counteredBy: 'bellini',
    bonusAtk: 2, bonusDef: 0, bonusInt: 0, bonusCargo: 0, startCash: 250,
    traitDesc: '+2 Công, tuyển Đàn Em rẻ -20% ($60). Khắc chế Sterling (+2 Công).',
    allyPerk: 'Bổ sung Đồng minh: +2 Công khi giao tranh.',
  },
  {
    id: 'bellini',
    label: 'Don Bellini',
    title: 'Bóng Ma Nghị Trường',
    roleTag: '🏛️ Chính Trị',
    defaultFamily: 'Gia tộc Bellini',
    color: '#4ea8de',
    img: 'assets/don-bellini.jpg',
    counters: 'moretti',
    counteredBy: 'costello',
    bonusAtk: 0, bonusDef: 0, bonusInt: 3, bonusCargo: 0, startCash: 250,
    traitDesc: '+3 Mưu, Thao Túng Chính Trị & Hối Lộ giảm -30%. Khắc chế Moretti (+1 Heat phụ).',
    allyPerk: 'Bổ sung Đồng minh: -25% phí Hối lộ & Ngân hàng.',
  },
  {
    id: 'costello',
    label: 'Don Costello',
    title: 'Vua Đường Phố',
    roleTag: '🎯 Đường Phố',
    defaultFamily: 'Gia tộc Costello',
    color: '#f4a261',
    img: 'assets/don-costello.jpg',
    counters: 'bellini',
    counteredBy: 'sterling',
    bonusAtk: 0, bonusDef: 2, bonusInt: 0, bonusCargo: 3, startCash: 250,
    traitDesc: '+2 Thủ, +3 ô kho xe, Phục Kích rẻ -$20. Khắc chế Bellini (+2 lực giao tranh).',
    allyPerk: 'Bổ sung Đồng minh: Miễn phí Taxi & +1 Thủ.',
  },
  {
    id: 'sterling',
    label: 'Don Sterling',
    title: 'Tài Phiệt Phố Wall',
    roleTag: '💰 Tài Phiệt',
    defaultFamily: 'Gia tộc Sterling',
    color: '#c77dff',
    img: 'assets/don-sterling.jpg',
    counters: 'costello',
    counteredBy: 'moretti',
    bonusAtk: 0, bonusDef: 0, bonusInt: 1, bonusCargo: 0, startCash: 350,
    traitDesc: 'Khởi đầu $350, Rửa tiền +$50 giới hạn/lượt. Khắc chế Costello (+2 Công khi ép giá/đánh).',
    allyPerk: 'Bổ sung Đồng minh: Chia cổ tức +$40 Tiền Sạch/tháng.',
  },
];

function getDonArchetype(donId) {
  return DON_ARCHETYPES.find((d) => d.id === donId) || DON_ARCHETYPES[0];
}

function getDonPortraitHTML(donId) {
  const don = getDonArchetype(donId);
  return `<img src="${don.img}" alt="${don.label}" />`;
}

const LIEUTENANTS = [
  { id: 'enforcer', name: 'Sát Thủ "Tommy Gun"', role: 'Enforcer', cost: 180, upkeep: 20, atk: 4, def: 2, int: 0, perk: '+1 hàng cướp được khi thắng Cướp Hàng & tăng sát thương Chiến Tranh.' },
  { id: 'bodyguard', name: 'Vệ Sĩ "Iron Vito"', role: 'Bodyguard', cost: 160, upkeep: 15, atk: 1, def: 5, int: 0, perk: 'Giảm 1 hàng bị mất & giảm thương vong Đàn Em khi phòng thủ.' },
  { id: 'chemist', name: 'Bác Sĩ "Doc Moreau"', role: 'Chemist', cost: 220, upkeep: 25, atk: 1, def: 1, int: 2, perk: 'Giảm -1 Heat mỗi phiên hàng cấm & +5% giá bán hàng cao cấp.' },
  { id: 'consigliere', name: 'Quân Sư "Silvio"', role: 'Consigliere', cost: 240, upkeep: 25, atk: 0, def: 1, int: 4, perk: 'Giảm 25% phí Hối Lộ/Chỉ Điểm; Rửa tiền tối đa +$100/lượt.' },
  { id: 'smuggler', name: 'Trùm Vận Tải "Fast Eddie"', role: 'Smuggler', cost: 170, upkeep: 15, atk: 2, def: 2, int: 1, perk: '+4 ô kho xe miễn phí & miễn phí Taxi xuyên thành phố!' },
  { id: 'spymaster', name: 'Điệp Viên "Red Clara"', role: 'Spymaster', cost: 200, upkeep: 20, atk: 2, def: 0, int: 4, perk: 'Giảm 50% phí Phục Kích & soi chính xác hàng trên xe địch.' },
];

const MARKET_REGIMES = [
  { id: 'stable', name: 'Ổn Định', nameEn: 'Stable', priceMult: 1.0, contrabandMult: 1.0, stockMult: 1.0, extraHeat: 0, federalDelta: 0 },
  { id: 'boom', name: 'Bùng Nổ Cầu', nameEn: 'Demand Boom', priceMult: 1.16, contrabandMult: 1.06, stockMult: 1.0, extraHeat: 0, federalDelta: 0 },
  { id: 'shortage', name: 'Khan Hàng Chợ Đen', nameEn: 'Supply Shortage', priceMult: 1.05, contrabandMult: 1.24, stockMult: 0.65, extraHeat: 0, federalDelta: 1 },
  { id: 'glut', name: 'Bão Hòa / Phá Giá', nameEn: 'Market Glut', priceMult: 0.82, contrabandMult: 0.95, stockMult: 1.35, extraHeat: 0, federalDelta: -1 },
  { id: 'clampdown', name: 'Siết Chặt Liên Bang', nameEn: 'Federal Clampdown', priceMult: 1.0, contrabandMult: 1.20, stockMult: 0.8, extraHeat: 1, federalDelta: 1 },
];

const DISTRICTS = [
  // Row 0 (North Waterfront & High Finance)
  {
    id: 'docks', name: 'Bến Cảng', en: 'The Docks',
    neighbors: ['rail_yard', 'little_italy'],
    bias: { tonic: 0.95, cigars: 0.78, bourbon: 0.80, absinthe: 0.85, laudanum: 0.96, spirit: 0.82, alkaloid: 0.95, permits: 1.05 },
    stockBias: { tonic: 1.0, cigars: 1.45, bourbon: 1.35, absinthe: 1.2, laudanum: 0.9, spirit: 1.35, alkaloid: 0.9, permits: 0.8 },
    perk: '⚓ Cửa ngõ nhập lậu: Xì Gà, Bourbon, Absinthe & Cồn rẻ. Nâng cấp kho xe tại đây giảm -$30 ($90)!',
    perkEn: '⚓ Smuggler Gateway: Cheap Cigars, Bourbon, Absinthe & Spirit. Cargo upgrades cost -$30 ($90) here!',
  },
  {
    id: 'rail_yard', name: 'Ga Xe Lửa', en: 'Union Station',
    neighbors: ['docks', 'wall', 'midtown'],
    bias: { tonic: 0.92, cigars: 0.86, bourbon: 0.88, absinthe: 0.95, laudanum: 0.95, spirit: 0.86, alkaloid: 0.96, permits: 0.98 },
    stockBias: { tonic: 1.2, cigars: 1.25, bourbon: 1.2, absinthe: 1.0, laudanum: 1.0, spirit: 1.3, alkaloid: 0.95, permits: 1.0 },
    perk: '🚂 Đầu mối liên bang: Cồn & Xì Gà rẻ (-14%). Đi Taxi từ Ga Xe Lửa đến MỌI quận đều MIỄN PHÍ ($0)!',
    perkEn: '🚂 Federal Rail Hub: Cheap Spirit & Cigars (-14%). Travel from Union Station to ANY district is FREE ($0)!',
  },
  {
    id: 'wall', name: 'Khu Tài Chính', en: 'Wall District',
    neighbors: ['rail_yard', 'chinatown', 'medical_row'],
    bias: { tonic: 1.05, cigars: 1.12, bourbon: 1.10, absinthe: 1.22, laudanum: 1.22, spirit: 1.24, alkaloid: 1.28, permits: 1.22 },
    stockBias: { tonic: 0.9, cigars: 0.85, bourbon: 0.85, absinthe: 0.8, laudanum: 0.75, spirit: 0.7, alkaloid: 0.7, permits: 0.8 },
    perk: '🏦 Phố Wall: Mua Absinthe, Laudanum, Cồn & Bột Tuyết giá cắt cổ (+25%). Rửa tiền trực tiếp qua Ngân hàng!',
    perkEn: '🏦 High Finance: Top prices for Absinthe, Laudanum, Spirit & Snow (+25%). Launder cash directly at Wall Bank!',
  },
  {
    id: 'chinatown', name: 'Khu Phố Tàu', en: 'Chinatown',
    neighbors: ['wall', 'casino_row'],
    bias: { tonic: 0.90, cigars: 0.95, bourbon: 1.05, absinthe: 1.02, laudanum: 0.76, spirit: 1.05, alkaloid: 0.84, permits: 1.0 },
    stockBias: { tonic: 1.1, cigars: 1.0, bourbon: 0.9, absinthe: 0.9, laudanum: 1.45, spirit: 0.9, alkaloid: 1.35, permits: 0.9 },
    perk: '🏮 Dược đường ngầm: Laudanum (-24%) & Bột Tuyết (-16%) rẻ nhất. Phiên hàng cấm tại đây giảm -1 Heat!',
    perkEn: '🏮 Apothecary Dens: Cheapest Laudanum (-24%) & Snow (-16%). Contraband trade sessions gain -1 Heat here!',
  },
  // Row 1 (Heart of the City)
  {
    id: 'little_italy', name: 'Khu Dân Cư', en: 'Little Italy',
    neighbors: ['docks', 'midtown', 'ironworks'],
    bias: { tonic: 1.18, cigars: 1.16, bourbon: 1.15, absinthe: 1.12, laudanum: 0.95, spirit: 0.95, alkaloid: 0.92, permits: 0.95 },
    stockBias: { tonic: 1.2, cigars: 1.1, bourbon: 1.0, absinthe: 0.9, laudanum: 0.85, spirit: 0.8, alkaloid: 0.75, permits: 0.8 },
    perk: '⛪ Cái nôi gia tộc: Bán Tonic, Xì Gà & Bourbon giá cao (+15%). Tuyển Đàn Em tại đây rẻ -$15!',
    perkEn: '⛪ Syndicate Cradle: Strong demand for Tonic, Cigars & Bourbon (+15%). Recruiting Soldiers costs -$15 here!',
  },
  {
    id: 'midtown', name: 'Đại Lộ Jazz', en: 'Jazz Midtown',
    neighbors: ['rail_yard', 'little_italy', 'medical_row', 'slums'],
    bias: { tonic: 1.05, cigars: 1.22, bourbon: 1.26, absinthe: 1.28, laudanum: 1.08, spirit: 1.12, alkaloid: 1.15, permits: 1.05 },
    stockBias: { tonic: 0.9, cigars: 0.85, bourbon: 0.75, absinthe: 0.75, laudanum: 0.85, spirit: 0.85, alkaloid: 0.8, permits: 0.85 },
    perk: '🎷 Thiên đường Speakeasy: Bán Bourbon & Absinthe giá cực đỉnh (+27%). Mở Hiệu Thuốc tại đây lãi thêm +$25 Tiền Sạch/tháng!',
    perkEn: '🎷 Speakeasy Strip: Peak prices for Bourbon & Absinthe (+27%). Owning a Drugstore here yields +$25 Clean Cash/mo!',
  },
  {
    id: 'medical_row', name: 'Phố Bệnh Viện', en: 'St. Jude Medical',
    neighbors: ['wall', 'midtown', 'casino_row', 'courthouse'],
    bias: { tonic: 0.78, cigars: 0.98, bourbon: 0.96, absinthe: 0.98, laudanum: 0.82, spirit: 0.92, alkaloid: 0.94, permits: 0.85 },
    stockBias: { tonic: 1.5, cigars: 0.9, bourbon: 0.9, absinthe: 0.9, laudanum: 1.4, spirit: 1.1, alkaloid: 1.1, permits: 1.35 },
    perk: '🏥 Bình phong Y tế: Tonic (-22%), Laudanum & Kê Đơn rẻ. Mọi phiên hàng cấm tại đây được giảm -1 Heat!',
    perkEn: '🏥 Medical Cover: Cheap Tonic (-22%), Laudanum & Permits. Contraband sessions gain -1 Heat (stacks with Doc Moreau)!',
  },
  {
    id: 'casino_row', name: 'Phố Sòng Bạc', en: 'Velvet Quarter',
    neighbors: ['chinatown', 'medical_row', 'city_hall'],
    bias: { tonic: 1.0, cigars: 1.20, bourbon: 1.18, absinthe: 1.18, laudanum: 1.12, spirit: 1.14, alkaloid: 1.26, permits: 1.12 },
    stockBias: { tonic: 0.85, cigars: 0.8, bourbon: 0.8, absinthe: 0.8, laudanum: 0.8, spirit: 0.8, alkaloid: 0.7, permits: 0.85 },
    perk: '🎰 Sòng bạc Rửa Tiền: Mua Bột Tuyết & Xì Gà giá cao (+24%). Rửa tiền không cần tiệm (phí 10%, hạn mức +$100)!',
    perkEn: '🎰 Casino Laundering: High prices for Snow & Cigars (+24%). Launder without a Drugstore (10% fee, +$100 cap)!',
  },
  // Row 2 (South Industry, Underworld & Law)
  {
    id: 'ironworks', name: 'Khu Công Nghiệp', en: 'Ironworks',
    neighbors: ['little_italy', 'slums'],
    bias: { tonic: 0.84, cigars: 0.95, bourbon: 0.94, absinthe: 0.92, laudanum: 1.02, spirit: 0.82, alkaloid: 0.96, permits: 1.02 },
    stockBias: { tonic: 1.35, cigars: 1.0, bourbon: 1.1, absinthe: 1.0, laudanum: 0.85, spirit: 1.4, alkaloid: 0.9, permits: 0.8 },
    perk: '🏭 Lò chưng cất ngầm: Tonic & Cồn rẻ (-18%). Chủ địa bàn (🏴) nhận miễn phí +2 Cồn Tinh Khiết mỗi cuối tháng!',
    perkEn: '🏭 Underground Stills: Cheap Tonic & Spirit (-18%). Turf owner (🏴) receives +2 free Spirit every month!',
  },
  {
    id: 'slums', name: 'Khu Ổ Chuột', en: 'The Bowery',
    neighbors: ['midtown', 'ironworks', 'courthouse'],
    bias: { tonic: 0.86, cigars: 0.88, bourbon: 0.86, absinthe: 0.92, laudanum: 0.92, spirit: 0.90, alkaloid: 0.88, permits: 0.95 },
    stockBias: { tonic: 1.25, cigars: 1.2, bourbon: 1.2, absinthe: 1.05, laudanum: 1.1, spirit: 1.1, alkaloid: 0.95, permits: 0.85 },
    perk: '🗡️ Hang ổ thế giới ngầm: Phục Kích rẻ -50%, Tuyển Đàn Em rẻ -$15, và Cướp Hàng tại đây được +2 Công!',
    perkEn: '🗡️ Underworld Den: Ambushes -50% cheaper, Soldiers -$15 cheaper, and Hijacking here gains +2 ATK!',
  },
  {
    id: 'courthouse', name: 'Phố Tòa Án', en: 'Federal Court',
    neighbors: ['medical_row', 'slums', 'city_hall'],
    bias: { tonic: 1.02, cigars: 1.06, bourbon: 1.04, absinthe: 1.06, laudanum: 1.05, spirit: 1.04, alkaloid: 1.10, permits: 1.18 },
    stockBias: { tonic: 0.9, cigars: 0.9, bourbon: 0.9, absinthe: 0.85, laudanum: 0.85, spirit: 0.85, alkaloid: 0.8, permits: 1.15 },
    perk: '⚖️ Sân sau Công lý: Kê Đơn Giả bán giá cao (+18%). Thao túng Chính trị giảm -20%, Chỉ điểm gây thêm +1 Heat!',
    perkEn: '⚖️ Backroom Justice: High Permit prices (+18%). Political Ops cost -20%, Tip-Off inflicts +1 extra Heat!',
  },
  {
    id: 'city_hall', name: 'Tòa Thị Chính', en: 'City Hall',
    neighbors: ['casino_row', 'courthouse'],
    bias: { tonic: 1.0, cigars: 1.08, bourbon: 1.05, absinthe: 1.08, laudanum: 1.08, spirit: 1.05, alkaloid: 1.12, permits: 0.80 },
    stockBias: { tonic: 0.9, cigars: 0.9, bourbon: 0.85, absinthe: 0.85, laudanum: 0.8, spirit: 0.75, alkaloid: 0.8, permits: 1.55 },
    perk: '🏛️ Quyền lực tối cao: Nguồn Kê Đơn Giả rẻ nhất (-20%). Hối lộ giảm -3 Heat, chỉ điểm không tăng Heat, miễn tuần tra!',
    perkEn: '🏛️ Seat of Power: Cheapest Permits (-20%). Bribes clear -3 Heat, Tip-Off adds 0 self-Heat, never randomly patrolled!',
  },
];

const HEADLINES = [
  { id: 'port_storm', title: 'Bão Lớn Tại Bến Cảng!', desc: 'Tàu hàng trễ chuyến: Xì Gà, Bourbon & Cồn tăng +40%, tồn kho Bến Cảng giảm nửa.', priceMod: (d, g) => (['cigars', 'bourbon', 'spirit'].includes(g) ? 1.4 : 1), stockMod: (d) => (d === 'docks' ? 0.5 : 1) },
  { id: 'winter_flu', title: 'Dịch Cúm Mùa Đông Bùng Phát', desc: 'Tonic, Laudanum & Kê Đơn Giả tăng giá +45% tại Khu Dân Cư, Phố Bệnh Viện & Khu Tài Chính.', priceMod: (d, g) => (['little_italy', 'medical_row', 'wall'].includes(d) && ['tonic', 'laudanum', 'permits'].includes(g) ? 1.45 : 1) },
  {
    id: 'crackdown',
    title: 'Cảnh Sát Trưởng Mở Đợt Truy Quét!',
    desc: 'Áp lực Liên bang +1 ★; mọi Gia tộc có Heat ≥ 4 tăng thêm +2 Heat.',
    onStart: (st) => {
      st.federalLevel = Math.min(5, st.federalLevel + 1);
      st.players.forEach((p) => {
        if (p.heat >= 4) {
          p.heat = Math.min(MAX_HEAT, p.heat + 2);
          logEvent(`🚨 ${p.name} bị truy quét liên đới (+2 Heat → ${p.heat}).`, 'raid');
        }
      });
    },
  },
  { id: 'gala', title: 'Dạ Tiệc Thượng Lưu Phố Tài Chính', desc: 'Khu Tài Chính & Phố Sòng Bạc thu mua Absinthe, Cồn & Bột Tuyết giá tăng vọt +45%!', priceMod: (d, g) => ((d === 'wall' || d === 'casino_row') && ['absinthe', 'spirit', 'alkaloid'].includes(g) ? 1.45 : 1) },
  { id: 'jazz_festival', title: 'Đêm Hội Nhạc Jazz Đại Lộ Midtown', desc: 'Các quán Speakeasy Đại Lộ Jazz gom Bourbon, Absinthe & Xì Gà giá +42%!', priceMod: (d, g) => (d === 'midtown' && ['bourbon', 'absinthe', 'cigars'].includes(g) ? 1.42 : 1) },
  { id: 'rail_strike', title: 'Công Nhân Ga Xe Lửa Xả Kho', desc: 'Hàng tồn ứ đọng tại Ga Xe Lửa: mọi mặt hàng giảm giá -32%, kho đầy ắp.', priceMod: (d) => (d === 'rail_yard' ? 0.68 : 1), stockMod: (d) => (d === 'rail_yard' ? 1.6 : 1) },
  { id: 'smuggler_ship', title: 'Tàu Buôn Lậu Cập Bến Đêm', desc: 'Bến Cảng xả hàng: giảm giá -35% và tồn kho tăng +60% tại Bến Cảng.', priceMod: (d) => (d === 'docks' ? 0.65 : 1), stockMod: (d) => (d === 'docks' ? 1.6 : 1) },
  { id: 'chinatown_dump', title: 'Kho Dược Phẩm Phố Tàu Xả Hàng', desc: 'Laudanum & Bột Tuyết tại Khu Phố Tàu giảm giá -38%, kho đầy ắp.', priceMod: (d, g) => (d === 'chinatown' && ['laudanum', 'alkaloid'].includes(g) ? 0.62 : 1), stockMod: (d, g) => (d === 'chinatown' && ['laudanum', 'alkaloid'].includes(g) ? 1.5 : 1) },
  { id: 'hospital_leak', title: 'Bệnh Viện St. Jude Tuồn Thuốc', desc: 'Tonic, Laudanum & Kê Đơn Giả tại Phố Bệnh Viện giảm -35%, kho tăng vọt!', priceMod: (d, g) => (d === 'medical_row' && ['tonic', 'laudanum', 'permits'].includes(g) ? 0.65 : 1), stockMod: (d, g) => (d === 'medical_row' && ['tonic', 'laudanum', 'permits'].includes(g) ? 1.6 : 1) },
  { id: 'court_scandal', title: 'Bê Bối Hối Lộ Phố Tòa Án', desc: 'Kê Đơn Giả tại Phố Tòa Án sốt giá +45%!', priceMod: (d, g) => (d === 'courthouse' && g === 'permits' ? 1.45 : 1) },
  { id: 'tax_audit', title: 'Thanh Tra Thuế Đột Xuất', desc: 'Không thể dùng hành động Rửa Tiền trong tháng này (trừ khi vận động Ngân hàng).', blockLaunder: true },
  { id: 'mayor_bribe', title: 'Thị Trưởng Nhận Phong Bì', desc: 'Chi phí Hối Lộ giảm 50%, Kê Đơn Giả tại Tòa Thị Chính giảm -30%, Áp lực Liên bang -1 ★.', bribeDiscount: 0.5, priceMod: (d, g) => (d === 'city_hall' && g === 'permits' ? 0.7 : 1), onStart: (st) => { st.federalLevel = Math.max(1, st.federalLevel - 1); } },
  { id: 'distillery_fire', title: 'Xưởng Rượu Lậu Bị Cháy', desc: 'Khu Công Nghiệp khan hàng: Bourbon, Absinthe & Cồn tăng giá +45%.', priceMod: (d, g) => (d === 'ironworks' && ['bourbon', 'absinthe', 'spirit'].includes(g) ? 1.45 : 1), stockMod: (d, g) => (d === 'ironworks' && ['bourbon', 'absinthe', 'spirit'].includes(g) ? 0.5 : 1) },
  { id: 'quiet_month', title: 'Tuần Lễ An Ninh Yên Ả', desc: 'Cảnh sát bận diễu hành: KHÔNG có Police Raid vào cuối tháng này!', noRaid: true },
  { id: 'auction', title: 'Đấu Giá Giới Siêu Giàu', desc: 'Giá Bột Tuyết & Kê Đơn Giả toàn thành phố tăng +30%.', priceMod: (d, g) => (['alkaloid', 'permits'].includes(g) ? 1.3 : 1) },
  { id: 'cash_crunch', title: 'Khủng Hoảng Mặt Bằng Cho Thuê', desc: 'Chi phí mở Hiệu Thuốc Bình Phong giảm từ $150 xuống còn $100 tháng này!', drugstoreCost: 100 },
];

// =========================================================
// GAME STATE & DRAWER CONTROLLER
// =========================================================
let state = null;
let setupConfig = { playerCount: 3, mode: 'solo', maxRounds: 60, humanDonId: 'moretti' };
let activeDrawer = null;

function openDrawer(name) {
  activeDrawer = name;
  const shell = document.getElementById('drawerShell');
  shell.classList.remove('closed');
  shell.classList.toggle('wide-drawer', name === 'market');
  document.getElementById('drawerTitle').textContent = getDrawerTitle(name);

  document.querySelectorAll('.drawer-pane').forEach((p) => p.classList.add('hidden'));
  const targetPane = document.getElementById(`pane-${name}`);
  if (targetPane) targetPane.classList.remove('hidden');

  document.querySelectorAll('#sideRail .rail-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.drawer === name);
  });
}

function closeDrawer() {
  activeDrawer = null;
  document.getElementById('drawerShell').classList.add('closed');
  document.querySelectorAll('#sideRail .rail-btn').forEach((btn) => btn.classList.remove('active'));
}

function toggleDrawer(name) {
  if (activeDrawer === name) closeDrawer();
  else openDrawer(name);
}

function initLivingWorld() {
  if (window.City3D) {
    window.City3D.init((districtId) => {
      if (!state) return;
      const p = getActivePlayer();
      if (p.isBot || state.isAnimatingBot) return;
      state.inspectedDistrictId = districtId === p.districtId ? null : districtId;
      state.marketViewMode = 'district';
      openDrawer('market');
      renderAll();
    });
  }
}

function syncDynamicWorldEntities() {
  if (window.City3D && state) {
    window.City3D.syncDynamicWorld(state);
  }
}

function animateCargoLoading() {
  // Handled visually via 3D FX toasts & 3D Cargo Truck convoys
}

function animateGangCombat(districtId, atkColor, defColor) {
  if (window.City3D) {
    window.City3D.triggerCombat(districtId, atkColor, defColor);
  }
}

function spawnMapFx(districtId, text, color = '#e9c46a') {
  if (window.City3D) {
    window.City3D.spawnFx(districtId, text, color);
  }
}

function animateCargoConvoy(fromDistrictId, toDistrictId, player) {
  if (window.City3D) {
    window.City3D.spawnCargoConvoy(fromDistrictId, toDistrictId, player, GOODS);
  }
}

// =========================================================
// INITIAL STATE & HELPERS
// =========================================================
function createEmptyGoodMap(val = 0) {
  const m = {};
  GOODS.forEach((g) => { m[g.id] = val; });
  return m;
}

function createInitialState(playerCount, mode, humanName, maxRounds, humanDonId) {
  const orderedDons = [
    getDonArchetype(humanDonId),
    ...DON_ARCHETYPES.filter((d) => d.id !== humanDonId),
  ];

  const players = [];
  for (let i = 0; i < playerCount; i++) {
    const don = orderedDons[i];
    const isBot = mode === 'solo' && i > 0;
    const name = i === 0 ? (humanName.trim() || don.defaultFamily) : don.defaultFamily;
    players.push({
      id: i,
      donId: don.id,
      name,
      isBot,
      color: don.color,
      districtId: 'little_italy',
      dirtyCash: don.startCash,
      cleanCash: 0,
      debt: 0,
      soldiers: 12,
      cargoUpgrades: 0,
      heat: 0,
      inventory: createEmptyGoodMap(0),
      avgCost: createEmptyGoodMap(0),
      drugstores: [],
      lieutenants: [],
      electionStage: 0,
      dominationStreak: 0,
    });
  }

  return {
    round: 1,
    maxRounds: maxRounds || 60,
    currentEra: 1,
    fbiDistrictId: null,
    earlyWinner: null,
    players,
    startPlayerIdx: 0,
    turnOffset: 0,
    apLeft: 2,
    inTradeSession: false,
    tradeSessionMaxHeat: 0,
    tradeSessionLightQty: 0,
    tradeSessionContraband: false,
    drugstoreOwners: {},
    districtControl: {}, // districtId -> playerId (Turf War control!)
    districtFacilities: {}, // districtId -> { ownerId, type }
    smugglingRoutes: [], // { id, ownerId, fromId, toId, goodId, escorts }
    activeContract: null,
    mapOverlay: 'standard', // 'standard' | 'turf' | 'trade' | 'threat'
    ambushes: [],
    alliances: [],
    betrayalCooldown: {},
    mayorBribedNoRaid: false,
    bankLobbied: false,
    rumorTriggeredThisRound: false,
    prices: {},
    prevPrices: {},
    districtStock: {},
    marketRegime: MARKET_REGIMES[0],
    federalLevel: 1,
    patrolDistricts: [],
    cityContrabandVolume: 0,
    orderQty: createEmptyGoodMap(1),
    roundTradeLocks: {},
    inspectedDistrictId: null,
    marketViewMode: 'district',
    logFilter: 'all',
    headlineDeck: shuffle([...HEADLINES]),
    currentHeadline: null,
    logs: [],
    isAnimatingBot: false,
    gameOver: false,
  };
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function formatCalendarDate(round, maxRounds) {
  const year = 1928 + Math.floor((round - 1) / 12);
  const month = ((round - 1) % 12) + 1;
  return `T${month}/${year} (${round}/${maxRounds})`;
}
function pairKey(id1, id2) { return id1 < id2 ? `${id1}:${id2}` : `${id2}:${id1}`; }
function getAllianceBetween(id1, id2) {
  return state.alliances.find((al) => ((al.a === id1 && al.b === id2) || (al.a === id2 && al.b === id1)) && al.expiresRound >= state.round);
}
function areAllies(id1, id2) { return id1 !== id2 && Boolean(getAllianceBetween(id1, id2)); }
function getPlayerAlliance(playerId) {
  return state.alliances.find((al) => (al.a === playerId || al.b === playerId) && al.expiresRound >= state.round) || null;
}
function getAllyPlayer(playerId) {
  const al = getPlayerAlliance(playerId);
  if (!al) return null;
  return state.players[al.a === playerId ? al.b : al.a];
}
function getActivePlayer() { return state.players[(state.startPlayerIdx + state.turnOffset) % state.players.length]; }
function getDistrict(id) { return DISTRICTS.find((d) => d.id === id); }
function getLt(id) { return LIEUTENANTS.find((l) => l.id === id); }
function hasLt(player, ltId) { return player.lieutenants.includes(ltId); }
function getControlledDistricts(playerId) {
  return Object.entries(state.districtControl).filter(([, owner]) => owner === playerId).map(([dId]) => dId);
}

function getCounterBonus(attacker, defender) {
  const aDon = getDonArchetype(attacker.donId);
  return aDon.counters === defender.donId ? 2 : 0;
}

function getGangStats(player) {
  const don = getDonArchetype(player.donId);
  const ally = getAllyPlayer(player.id);
  let atk = 2 + don.bonusAtk + (ally && ally.donId === 'moretti' ? 2 : 0);
  let def = 2 + don.bonusDef + (ally && ally.donId === 'costello' ? 1 : 0);
  let int = 1 + don.bonusInt;
  let ltUpkeep = 0;

  player.lieutenants.forEach((id) => {
    const lt = getLt(id);
    if (!lt) return;
    atk += lt.atk; def += lt.def; int += lt.int; ltUpkeep += lt.upkeep;
  });

  const controlled = getControlledDistricts(player.id).length;
  const power = atk + def + int + player.drugstores.length * 2 + controlled * 3 + Math.floor(player.soldiers / 5);
  const maxCargo = BASE_CARGO + don.bonusCargo + player.cargoUpgrades * 5 + (hasLt(player, 'smuggler') ? 4 : 0);
  const soldierUpkeep = player.soldiers * SOLDIER_UPKEEP;
  return { atk, def, int, power, ltUpkeep, soldierUpkeep, totalUpkeep: ltUpkeep + soldierUpkeep, maxCargo, controlled };
}

function getCargoCount(player) { return Object.values(player.inventory).reduce((a, b) => a + b, 0); }
function getPlayerScore(player) {
  const stats = getGangStats(player);
  return Math.floor(
    player.cleanCash +
    player.dirtyCash * 0.5 +
    player.drugstores.length * 100 +
    stats.controlled * 200 +
    stats.power * 25 -
    player.debt * 2
  );
}
function getDrugstoreCost() { return state.currentHeadline?.drugstoreCost ?? 150; }
function getCargoUpgradeCost(player) { return player && player.districtId === 'docks' ? 90 : CARGO_UPGRADE_COST; }
function getSoldierHireCost(player) {
  let cost = player.donId === 'moretti' ? 60 : 75;
  if (player.districtId === 'little_italy' || player.districtId === 'slums') cost = Math.max(35, cost - 15);
  return cost;
}
function getPoliticsCost(player, baseCost) {
  let mult = player.donId === 'bellini' ? 0.7 : 1;
  if (player.districtId === 'courthouse') mult *= 0.8;
  return Math.round(baseCost * mult);
}
function getWallBankFeeRate(player) {
  const eraPenalty = state.currentEra >= 2 ? 4 : 0; // Great Depression bank squeeze
  let rate = Math.round(8 + eraPenalty + (state.federalLevel - 1) * 2.5) / 100;
  if (state.bankLobbied) rate *= 0.5;
  const ally = player ? getAllyPlayer(player.id) : null;
  if (ally && ally.donId === 'bellini') rate *= 0.75;
  return Math.max(0.02, rate);
}

// Connected Turf Corridor (3+ adjacent controlled districts = Safe Corridor)
function getConnectedCluster(playerId, startDistrictId) {
  if (state.districtControl[startDistrictId] !== playerId) return [];
  const visited = new Set([startDistrictId]);
  const q = [startDistrictId];
  while (q.length) {
    const cur = q.shift();
    getDistrict(cur).neighbors.forEach((nId) => {
      if (!visited.has(nId) && state.districtControl[nId] === playerId) {
        visited.add(nId);
        q.push(nId);
      }
    });
  }
  return [...visited];
}

function isInConnectedCorridor(playerId, districtId) {
  return getConnectedCluster(playerId, districtId).length >= 3;
}

function getFortressDefenseBonus(playerId, districtId) {
  let bonus = 0;
  const fac = state.districtFacilities[districtId];
  if (fac && fac.ownerId === playerId && fac.type === 'fortress') bonus += 3;
  const adjFort = getDistrict(districtId).neighbors.some((nId) => {
    const nf = state.districtFacilities[nId];
    return nf && nf.ownerId === playerId && nf.type === 'fortress';
  });
  if (adjFort) bonus += 1;
  if (isInConnectedCorridor(playerId, districtId)) bonus += 2;
  return bonus;
}

function maybeSpawnContract() {
  if (state.activeContract && state.activeContract.expiresRound >= state.round) return;
  if (state.activeContract && state.activeContract.expiresRound < state.round) {
    logEvent(`📜 Hợp đồng mật "${state.activeContract.title}" đã quá hạn.`, 'headline');
    state.activeContract = null;
  }
  if (state.round === 1 || state.round % 3 === 0) {
    const targetDist = DISTRICTS[randInt(0, DISTRICTS.length - 1)];
    if (Math.random() < 0.65) {
      const contrabandGoods = GOODS.filter((g) => g.contraband);
      const g = contrabandGoods[randInt(0, contrabandGoods.length - 1)];
      const qty = randInt(2, 4);
      const rewardClean = Math.round(g.baseMax * qty * 0.65 + 160);
      state.activeContract = {
        id: `c_${state.round}`,
        type: 'deliver',
        title: `Chuyến Hàng Mật tới ${targetDist.name}`,
        desc: `Giao ${qty} ${g.short} tại ${targetDist.name} trước cuối tháng ${state.round + 3}.`,
        targetDistrictId: targetDist.id,
        goodId: g.id,
        qty,
        expiresRound: Math.min(state.maxRounds, state.round + 3),
        rewardClean,
        rewardSoldiers: 4,
      };
    } else {
      state.activeContract = {
        id: `c_${state.round}`,
        type: 'control',
        title: `Lệnh Bình Định ${targetDist.name}`,
        desc: `Chiếm quyền kiểm soát (🏴) ${targetDist.name} trước cuối tháng ${state.round + 4}.`,
        targetDistrictId: targetDist.id,
        goodId: null,
        qty: 0,
        expiresRound: Math.min(state.maxRounds, state.round + 4),
        rewardClean: 420,
        rewardSoldiers: 5,
      };
    }
    logEvent(`📩 HỢP ĐỒNG MẬT MỚI: ${state.activeContract.title} — ${state.activeContract.desc} (Thưởng +$${state.activeContract.rewardClean} Tiền Sạch & +${state.activeContract.rewardSoldiers} Đàn Em)`, 'headline');
  }
}
function hasFreeTaxi(player) {
  if (player.districtId === 'rail_yard') return true;
  const ally = getAllyPlayer(player.id);
  return hasLt(player, 'smuggler') || (ally && ally.donId === 'costello');
}
function getBribeInfo(player) {
  const atCityHall = player.districtId === 'city_hall';
  const baseCost = atCityHall ? 40 : 50;
  const fedMult = 1 + (state.federalLevel - 1) * 0.15;
  const headlineMult = state.currentHeadline?.bribeDiscount ?? 1;
  const ltMult = hasLt(player, 'consigliere') ? 0.75 : 1;
  const donMult = player.donId === 'bellini' ? 0.7 : 1;
  const ally = getAllyPlayer(player.id);
  const allyMult = ally && ally.donId === 'bellini' ? 0.75 : 1;
  return { cost: Math.round(baseCost * fedMult * headlineMult * ltMult * donMult * allyMult), reduction: atCityHall ? 3 : 2 };
}
function getTipOffCost(player) { return Math.round((hasLt(player, 'consigliere') ? 45 : 60) * (player.donId === 'bellini' ? 0.75 : 1)); }
function getAmbushCost(player) {
  let base = hasLt(player, 'spymaster') ? 40 : 80;
  if (player.donId === 'costello') base = Math.max(20, base - 20);
  if (player.districtId === 'slums') base = Math.round(base * 0.5);
  return base;
}

function getEffectiveUnitPrice(player, districtId, goodId) {
  const base = state.prices[districtId][goodId];
  const ownerId = state.drugstoreOwners[districtId];
  const ownsStore = ownerId === player.id;
  const allyStore = ownerId !== undefined && areAllies(player.id, ownerId);
  const chemistBonus = hasLt(player, 'chemist') && ['laudanum', 'spirit', 'alkaloid', 'permits'].includes(goodId) ? 1.05 : 1.0;

  let buyMult = 1.04, sellMult = 0.94;
  if (ownsStore) { buyMult = 0.92; sellMult = 1.06; }
  else if (allyStore) { buyMult = 0.96; sellMult = 1.02; }

  return { base, buy: Math.max(5, Math.round(base * buyMult)), sell: Math.max(5, Math.round(base * sellMult * chemistBonus)) };
}

function getTradeLock(playerId, districtId, goodId) { return state.roundTradeLocks[`${playerId}:${districtId}:${goodId}`] || null; }
function setTradeLock(playerId, districtId, goodId, side) { state.roundTradeLocks[`${playerId}:${districtId}:${goodId}`] = side; }

function quoteOrder(player, districtId, goodId, side, qty) {
  const n = Math.max(0, Math.floor(qty));
  if (n === 0) return { total: 0, avgUnit: 0 };
  const ep = getEffectiveUnitPrice(player, districtId, goodId);
  const startPrice = side === 'buy' ? ep.buy : ep.sell;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const mult = side === 'buy' ? (1 + SLIPPAGE_PER_UNIT * i) : Math.max(0.5, 1 - SLIPPAGE_PER_UNIT * i);
    total += Math.max(5, Math.round(startPrice * mult));
  }
  return { total, avgUnit: Math.round(total / n) };
}

function getMaxBuyableQty(player, districtId, goodId) {
  const stock = state.districtStock[districtId][goodId];
  const stats = getGangStats(player);
  const hardCap = Math.min(stock, stats.maxCargo - getCargoCount(player));
  let best = 0;
  for (let q = 1; q <= hardCap; q++) {
    if (quoteOrder(player, districtId, goodId, 'buy', q).total <= player.dirtyCash) best = q;
    else break;
  }
  return best;
}

function getRaidProbability(player) {
  if (player.heat < 5 || state.currentHeadline?.noRaid || state.mayorBribedNoRaid) return 0;
  const stats = getGangStats(player);
  const effHeat = Math.max(4, player.heat - (stats.int >= 5 ? 1 : 0));
  let hits = 0;
  for (let d1 = 1; d1 <= 6; d1++) for (let d2 = 1; d2 <= 6; d2++) if (d1 + d2 <= effHeat) hits++;
  return Math.round((hits / 36) * 100);
}

function logEvent(text, type = '') {
  state.logs.unshift({ text, type, round: state.round });
  if (state.logs.length > 150) state.logs.pop();
}

// =========================================================
// PROCEDURAL DON SPEECH CUTSCENE ENGINE (HUNDREDS OF SCENARIOS)
// =========================================================
function closeDonSpeech() {
  document.getElementById('donSpeechOverlay').classList.add('hidden');
}

function triggerDonSpeechEncounter(manual = false) {
  const human = getActivePlayer();
  if (!human || human.isBot) return;
  if (manual && state.rumorTriggeredThisRound) {
    alert('Tháng này bạn đã tiếp nhận mật báo từ các Bố Già rồi! Hãy chờ sang tháng sau.');
    return;
  }

  const rivals = state.players.filter((pl) => pl.id !== human.id);
  if (rivals.length === 0) return;

  state.rumorTriggeredThisRound = true;
  const speaker = rivals[randInt(0, rivals.length - 1)];
  const speakerArch = getDonArchetype(speaker.donId);
  const otherRivals = rivals.filter((r) => r.id !== speaker.id);
  const thirdParty = otherRivals.length > 0 ? otherRivals[randInt(0, otherRivals.length - 1)] : speaker;
  const dist = DISTRICTS[randInt(0, DISTRICTS.length - 1)];
  const good = GOODS[randInt(1, GOODS.length - 1)];

  const plotTypes = ['corner_market', 'joint_hit', 'kidnap_ransom', 'turf_plot', 'bribe_pool', 'extortion', 'insider_tip', 'summit_pact'];
  const plot = plotTypes[randInt(0, plotTypes.length - 1)];

  let title = '', quote = '', meta = '', choices = [];

  if (plot === 'corner_market') {
    const buyIn = 80;
    title = `ÂM MƯU GHIM HÀNG: ${good.name.toUpperCase()}`;
    quote = `"Này ${human.name}, ta đang âm thầm gom sạch ${good.short} tại ${dist.name}. Góp $${buyIn} đi chung với ta — ta sẽ đẩy giá ${good.short} toàn thành phố vọt +45% ngay lập tức và chia cho ngươi 2 đơn vị!"`;
    meta = `Ý đồ: ${speaker.name} (${speakerArch.roleTag}) muốn thao túng giá ${good.short}.`;
    choices = [
      {
        label: `🤝 Góp $${buyIn} ghim hàng (+45% giá & +2 ${good.short})`,
        cls: 'btn-gold',
        disabled: human.dirtyCash < buyIn,
        onClick: () => {
          human.dirtyCash -= buyIn;
          DISTRICTS.forEach((d) => { state.prices[d.id][good.id] = Math.round(state.prices[d.id][good.id] * 1.45); });
          state.districtStock[dist.id][good.id] = 1;
          const space = getGangStats(human).maxCargo - getCargoCount(human);
          const got = Math.min(2, space);
          if (got > 0) human.inventory[good.id] += got;
          human.heat = Math.min(MAX_HEAT, human.heat + 1);
          spawnMapFx(dist.id, `📈 GHIM ${good.short} +45%!`, '#f2d26b');
          logEvent(`🗣️ ${human.name} bắt tay ${speaker.name} ghim ${good.short} (+45% giá toàn thành phố, nhận ${got} hàng)!`, 'market');
          closeDonSpeech(); renderAll();
        },
      },
      {
        label: `🗞️ Phá kèo! Xì tin cho báo (-15% giá ${good.short})`,
        cls: 'btn-outline',
        onClick: () => {
          DISTRICTS.forEach((d) => { state.prices[d.id][good.id] = Math.max(8, Math.round(state.prices[d.id][good.id] * 0.85)); });
          speaker.heat = Math.min(MAX_HEAT, speaker.heat + 1);
          logEvent(`🗣️ ${human.name} phá âm mưu ghim ${good.short} của ${speaker.name} (-15% giá, địch +1 Heat)!`, 'combat');
          closeDonSpeech(); renderAll();
        },
      },
      { label: '🚫 Làm ngơ', cls: 'btn-ghost', onClick: () => closeDonSpeech() },
    ];
  } else if (plot === 'joint_hit' && thirdParty.id !== speaker.id) {
    title = `RỦ RÊ ĐÁNH HỘI ĐỒNG ${thirdParty.name.toUpperCase()}`;
    quote = `"Tên ${thirdParty.name} đang quá lộng hành! Đem đàn em đi cùng ta tập kích chúng ngay bây giờ — ta chia cho ngươi $130 chiến lợi phẩm và làm giảm mạnh quân số của nó!"`;
    meta = `Ý đồ: ${speaker.name} muốn mượn tay bạn triệt hạ ${thirdParty.name}.`;
    choices = [
      {
        label: `⚔️ Đồng ý đánh hội đồng (+$130, -2 Đàn Em, +2 Heat)`,
        cls: 'btn-crimson',
        disabled: human.soldiers < 4,
        onClick: () => {
          human.soldiers = Math.max(2, human.soldiers - 2);
          thirdParty.soldiers = Math.max(2, thirdParty.soldiers - 5);
          const stolen = Math.min(thirdParty.dirtyCash, 130);
          thirdParty.dirtyCash -= stolen;
          human.dirtyCash += Math.max(100, stolen);
          human.heat = Math.min(MAX_HEAT, human.heat + 2);
          spawnMapFx(thirdParty.districtId, `💥 BỊ ĐÁNH HỘI ĐỒNG!`, '#ff595e');
          logEvent(`🗣️ ${human.name} cùng ${speaker.name} đánh hội đồng ${thirdParty.name} (-5 đàn em địch, bạn thu $${Math.max(100, stolen)})!`, 'combat');
          closeDonSpeech(); renderAll();
        },
      },
      {
        label: `☎️ Mật báo cho ${thirdParty.name} (nhận $60 & địch +2 Heat)`,
        cls: 'btn-outline',
        onClick: () => {
          human.dirtyCash += 60;
          speaker.heat = Math.min(MAX_HEAT, speaker.heat + 2);
          logEvent(`🗣️ ${human.name} báo tin mật cho ${thirdParty.name}, nhận $60 tiền cảm ơn; ${speaker.name} bị lộ (+2 Heat)!`, 'combat');
          closeDonSpeech(); renderAll();
        },
      },
      { label: '🚫 Từ chối', cls: 'btn-ghost', onClick: () => closeDonSpeech() },
    ];
  } else if (plot === 'kidnap_ransom') {
    const victim = thirdParty.id !== speaker.id ? thirdParty : speaker;
    title = `PHI VỤ BẮT CÓC TỐNG TIỀN`;
    quote = `"Ta vừa phát hiện kế toán trưởng của ${victim.name} đang lẻn qua ${dist.name}. Phối hợp bắt cóc đòi tiền chuộc $180 không? Rủi ro cao nhưng tiền tươi thóc thật!"`;
    meta = `Rủi ro: +2 Heat nếu thành công; +3 Heat nếu cảnh sát ập tới.`;
    choices = [
      {
        label: `🎭 Thực hiện vụ bắt cóc (Thắng: +$180 / Thua: +3 Heat)`,
        cls: 'btn-crimson',
        onClick: () => {
          const ok = randInt(1, 10) + getGangStats(human).int >= 6;
          if (ok) {
            const ransom = Math.min(victim.dirtyCash, 120);
            victim.dirtyCash -= ransom;
            human.dirtyCash += 180;
            human.heat = Math.min(MAX_HEAT, human.heat + 2);
            spawnMapFx(dist.id, `🎭 TỐNG TIỀN +$180!`, '#f2d26b');
            logEvent(`🎭 Vụ bắt cóc thành công! ${human.name} cùng ${speaker.name} đòi được $180 tiền chuộc từ ${victim.name} (+2 Heat)!`, 'combat');
          } else {
            human.heat = Math.min(MAX_HEAT, human.heat + 3);
            human.soldiers = Math.max(2, human.soldiers - 2);
            spawnMapFx(dist.id, `🚨 BẮT CÓC BẠI LỘ!`, '#ff595e');
            logEvent(`🚨 Vụ bắt cóc bại lộ! ${human.name} mất 2 đàn em và tăng +3 Heat!`, 'raid');
          }
          closeDonSpeech(); renderAll();
        },
      },
      { label: '🚫 Quá bẩn, từ chối', cls: 'btn-ghost', onClick: () => closeDonSpeech() },
    ];
  } else if (plot === 'turf_plot') {
    title = `ÂM MƯU CHIẾM ĐÓNG ${dist.name.toUpperCase()}`;
    quote = `"${dist.name} là yết hầu của cả New Verbena! Bỏ ra $90 và 3 đàn em cùng ta càn quét — ta sẽ nhường quyền kiểm soát ${dist.name} cho gia tộc ngươi!"`;
    meta = `Chiếm quận mang lại +$55 bảo kê mỗi tháng & +200 điểm thống trị.`;
    choices = [
      {
        label: `🏴 Đổ quân chiếm ${dist.name} (-$90, -3 Đàn Em, +1 Heat)`,
        cls: 'btn-gold',
        disabled: human.dirtyCash < 90 || human.soldiers < 5,
        onClick: () => {
          human.dirtyCash -= 90;
          human.soldiers = Math.max(2, human.soldiers - 3);
          state.districtControl[dist.id] = human.id;
          human.heat = Math.min(MAX_HEAT, human.heat + 1);
          spawnMapFx(dist.id, `🏴 CHIẾM ĐƯỢC ${dist.name}!`, '#7ae5a8');
          logEvent(`🏴 ${human.name} bắt tay ${speaker.name} đánh chiếm thành công ${dist.name}!`, 'combat');
          closeDonSpeech(); renderAll();
        },
      },
      { label: '🚫 Chưa phải lúc', cls: 'btn-ghost', onClick: () => closeDonSpeech() },
    ];
  } else if (plot === 'bribe_pool') {
    title = `QUỸ ĐEN MUA CHUỘC THỊ TRƯỞNG`;
    quote = `"Cảnh sát Liên bang tháng này quá căng! Góp $70 cùng ta gửi phong bì cho Thị Trưởng — đảm bảo tháng này KHÔNG có Police Raid nào!"`;
    meta = `Hủy hoàn toàn Police Raid cuối tháng ${state.round} cho cả thành phố.`;
    choices = [
      {
        label: `🎩 Góp $70 hủy Police Raid tháng này`,
        cls: 'btn-gold',
        disabled: human.dirtyCash < 70,
        onClick: () => {
          human.dirtyCash -= 70;
          state.mayorBribedNoRaid = true;
          state.federalLevel = Math.max(1, state.federalLevel - 1);
          spawnMapFx('city_hall', `🎩 ĐÃ MUA THỊ TRƯỞNG!`, '#7ae5a8');
          logEvent(`🎩 ${human.name} góp $70 cùng ${speaker.name} mua chuộc Thị Trưởng — hủy Raid tháng ${state.round}!`, 'market');
          closeDonSpeech(); renderAll();
        },
      },
      { label: '🚫 Để mặc cảnh sát', cls: 'btn-ghost', onClick: () => closeDonSpeech() },
    ];
  } else if (plot === 'extortion') {
    title = `LỜI ĐE DỌA TỪ ${speaker.name.toUpperCase()}`;
    quote = `"Ngươi tưởng cứ đi lại tự do ở New Verbena mà không hỏi ý ta sao? Nộp $65 tiền trà nước, hoặc chuẩn bị đón đạn trên phố!"`;
    meta = `Đối đầu trực diện với ${speaker.name} (${speakerArch.title}).`;
    choices = [
      {
        label: `💸 Nộp $65 cho yên chuyện`,
        cls: 'btn-outline',
        disabled: human.dirtyCash < 65,
        onClick: () => {
          human.dirtyCash -= 65;
          speaker.dirtyCash += 65;
          logEvent(`💸 ${human.name} nộp $65 tiền bảo kê cho ${speaker.name}.`, 'combat');
          closeDonSpeech(); renderAll();
        },
      },
      {
        label: `🔫 Đáp trả bằng hỏa lực! (Đọ Đàn Em & Công)`,
        cls: 'btn-crimson',
        onClick: () => {
          const myPow = getGangStats(human).atk + Math.floor(human.soldiers / 3) + getCounterBonus(human, speaker) + randInt(1, 6);
          const enPow = getGangStats(speaker).atk + Math.floor(speaker.soldiers / 3) + getCounterBonus(speaker, human) + randInt(1, 6);
          if (myPow >= enPow) {
            speaker.soldiers = Math.max(2, speaker.soldiers - 3);
            human.dirtyCash += 90;
            spawnMapFx(human.districtId, `💥 ĐẬP TAN ĐE DỌA +$90!`, '#7ae5a8');
            logEvent(`💥 ${human.name} đập tan đe dọa của ${speaker.name} (${myPow} vs ${enPow}), thu $90!`, 'combat');
          } else {
            human.soldiers = Math.max(2, human.soldiers - 3);
            const lost = Math.min(human.dirtyCash, 70);
            human.dirtyCash -= lost;
            spawnMapFx(human.districtId, `💥 BỊ PHỤC KÍCH -$${lost}`, '#ff595e');
            logEvent(`💥 ${human.name} thua đụng độ với ${speaker.name} (${myPow} vs ${enPow}), mất 3 đàn em & $${lost}!`, 'combat');
          }
          closeDonSpeech(); renderAll();
        },
      },
    ];
  } else if (plot === 'insider_tip') {
    title = `MẬT BÁO LÔ HÀNG BÍ MẬT TẠI ${dist.name.toUpperCase()}`;
    quote = `"Ta vừa chặn được một xe chở ${good.short} vô chủ ở ${dist.name}. Trả ta $55, ta nhường toàn bộ lô 3 đơn vị ${good.short} này cho ngươi!"`;
    meta = `Giá hời hơn nhiều so với mua trên Chợ Đen.`;
    choices = [
      {
        label: `📦 Mua đứt 3 ${good.short} giá $55`,
        cls: 'btn-gold',
        disabled: human.dirtyCash < 55 || getCargoCount(human) >= getGangStats(human).maxCargo,
        onClick: () => {
          human.dirtyCash -= 55;
          const got = Math.min(3, getGangStats(human).maxCargo - getCargoCount(human));
          human.inventory[good.id] += got;
          spawnMapFx(human.districtId, `📦 +${got} ${good.short}!`, '#7ae5a8');
          logEvent(`📦 ${human.name} mua chui ${got} ${good.short} giá hời $55 từ mật báo của ${speaker.name}.`, 'market');
          closeDonSpeech(); renderAll();
        },
      },
      { label: '🚫 Không tin tưởng', cls: 'btn-ghost', onClick: () => closeDonSpeech() },
    ];
  } else {
    title = `HỘI NGHỊ THƯỢNG ĐỈNH MAFIA`;
    quote = `"Thành phố này đủ lớn cho cả hai ta. Ký Hiệp Ước Liên Thủ 6 tháng miễn phí tiệc chiêu đãi — thế mạnh ${speakerArch.roleTag} của ta sẽ bổ sung hoàn hảo cho ngươi!"`;
    meta = `${speakerArch.allyPerk}`;
    const canSign = !getPlayerAlliance(human.id) && !getPlayerAlliance(speaker.id);
    choices = [
      {
        label: `🤝 Ký Hiệp Ước Liên Minh Miễn Phí (6 tháng)`,
        cls: 'btn-gold',
        disabled: !canSign,
        onClick: () => {
          state.alliances.push({ a: human.id, b: speaker.id, expiresRound: state.round + ALLIANCE_DURATION });
          spawnMapFx(human.districtId, `🤝 LIÊN MINH THƯỢNG ĐỈNH!`, '#7ae5a8');
          logEvent(`🤝 ${human.name} & ${speaker.name} ký Hiệp Ước Liên Minh miễn phí tại Hội nghị Thượng đỉnh!`, 'combat');
          closeDonSpeech(); renderAll();
        },
      },
      { label: '🚫 Ta thích đi một mình', cls: 'btn-ghost', onClick: () => closeDonSpeech() },
    ];
  }

  document.getElementById('speechDonPortrait').innerHTML = getDonPortraitHTML(speaker.donId);
  document.getElementById('speechDonTag').textContent = `${speakerArch.label.toUpperCase()} · ${speakerArch.roleTag}`;
  document.getElementById('speechEyebrow').textContent = `🗣️ ${speaker.name.toUpperCase()} PHÁT BIỂU · ${formatCalendarDate(state.round, state.maxRounds)}`;
  document.getElementById('speechTitle').textContent = title;
  document.getElementById('speechQuote').textContent = quote;
  document.getElementById('speechMeta').textContent = meta;

  const box = document.getElementById('speechChoices');
  box.innerHTML = '';
  choices.forEach((c) => {
    const btn = document.createElement('button');
    btn.className = `btn ${c.cls || 'btn-outline'}`;
    btn.textContent = c.label;
    btn.disabled = Boolean(c.disabled);
    btn.addEventListener('click', c.onClick);
    box.appendChild(btn);
  });

  document.getElementById('donSpeechOverlay').classList.remove('hidden');
}

// =========================================================
// MARKET GENERATION & ROUND FLOW
// =========================================================
function startRound() {
  state.mayorBribedNoRaid = false;
  state.bankLobbied = false;
  state.rumorTriggeredThisRound = false;
  state.ambushes = state.ambushes.filter((a) => a.expiresRound >= state.round);
  state.alliances = state.alliances.filter((al) => {
    if (al.expiresRound < state.round) {
      logEvent(`📜 Hiệp ước liên minh giữa ${state.players[al.a].name} & ${state.players[al.b].name} đã hết hạn.`, 'combat');
      return false;
    }
    return true;
  });

  const deckIdx = (state.round - 1) % state.headlineDeck.length;
  if (deckIdx === 0 && state.round > 1) state.headlineDeck = shuffle([...HEADLINES]);

  state.marketRegime = state.round === 1 ? MARKET_REGIMES[0] : MARKET_REGIMES[randInt(0, MARKET_REGIMES.length - 1)];
  if (state.round > 1) {
    let fedShift = state.marketRegime.federalDelta;
    if (state.cityContrabandVolume >= 16) fedShift += 1;
    else if (state.cityContrabandVolume <= 4) fedShift -= 1;
    state.federalLevel = Math.max(1, Math.min(5, state.federalLevel + fedShift));
  }
  state.cityContrabandVolume = 0;
  state.roundTradeLocks = {};

  state.currentHeadline = state.headlineDeck[deckIdx];

  // 3 HISTORICAL ERAS & FBI UNTOUCHABLES (ANTI-SNOWBALL)
  const newEra = getEraForRound(state.round, state.maxRounds);
  if (newEra !== state.currentEra) {
    state.currentEra = newEra;
    const eraInfo = ERAS[newEra];
    logEvent(`⚡ CHUYỂN GIAI ĐOẠN LỊCH SỬ: ${eraInfo.name} — ${eraInfo.desc}`, 'raid');
    if (newEra === 2) {
      state.federalLevel = Math.min(5, state.federalLevel + 1);
      spawnMapFx('wall', '📉 ĐẠI SUY THOÁI 1929!', '#ff595e');
    } else if (newEra === 3) {
      state.federalLevel = Math.min(5, state.federalLevel + 1);
      spawnMapFx('courthouse', '🕵️‍♂️ FBI UNTOUCHABLES VÀO CUỘC!', '#ff595e');
    }
  }
  if (state.currentEra === 3) {
    const leader = [...state.players].sort((a, b) => getPlayerScore(b) - getPlayerScore(a))[0];
    state.fbiDistrictId = leader ? leader.districtId : 'wall';
    logEvent(`🕵️‍♂️ Đặc vụ FBI Eliot Ness đưa đội Untouchables áp sát ${getDistrict(state.fbiDistrictId).name} (săn lùng ${leader.name})!`, 'raid');
  } else {
    state.fbiDistrictId = null;
  }

  maybeSpawnContract();
  logEvent(`📰 ${formatCalendarDate(state.round, state.maxRounds)} [${state.marketRegime.name}]: "${state.currentHeadline.title}" — ${state.currentHeadline.desc}`, 'headline');

  state.prevPrices = JSON.parse(JSON.stringify(state.prices));
  const patrolCount = state.federalLevel >= 4 ? 4 : state.federalLevel >= 2 ? 3 : 2;
  const candidateDistricts = DISTRICTS.filter((d) => d.id !== 'city_hall').map((d) => d.id);
  state.patrolDistricts = shuffle(candidateDistricts).slice(0, patrolCount);

  state.prices = {};
  state.districtStock = {};
  DISTRICTS.forEach((d) => {
    state.prices[d.id] = {};
    state.districtStock[d.id] = {};
    GOODS.forEach((g) => {
      const freshRoll = randInt(g.baseMin, g.baseMax);
      const bias = d.bias[g.id] ?? 1;
      const regimeMult = state.marketRegime.priceMult * (g.contraband ? state.marketRegime.contrabandMult : 1);
      const headlineMod = state.currentHeadline.priceMod ? state.currentHeadline.priceMod(d.id, g.id) : 1;
      const targetPrice = freshRoll * bias * regimeMult * headlineMod;
      const prev = state.prevPrices[d.id]?.[g.id];
      state.prices[d.id][g.id] = Math.max(8, prev ? Math.round(prev * 0.3 + targetPrice * 0.7) : Math.round(targetPrice));

      const sBias = d.stockBias[g.id] ?? 1;
      const sHead = state.currentHeadline.stockMod ? state.currentHeadline.stockMod(d.id, g.id) : 1;
      state.districtStock[d.id][g.id] = Math.max(1, Math.min(14, Math.round(g.baseStock * sBias * state.marketRegime.stockMult * sHead + randInt(-1, 2))));
    });
  });

  if (state.currentHeadline.onStart) state.currentHeadline.onStart(state);
  state.turnOffset = 0;
  beginPlayerTurn();
}

function beginPlayerTurn() {
  state.apLeft = 2;
  state.inTradeSession = false;
  state.tradeSessionMaxHeat = 0;
  state.tradeSessionLightQty = 0;
  state.tradeSessionContraband = false;
  state.inspectedDistrictId = null;
  renderAll();

  const p = getActivePlayer();
  if (p.isBot && !state.gameOver) {
    state.isAnimatingBot = true;
    renderAll();
    setTimeout(() => runBotTurn(p), 500);
  } else if (!p.isBot && state.round >= 2 && !state.rumorTriggeredThisRound && Math.random() < 0.62) {
    setTimeout(() => triggerDonSpeechEncounter(false), 380);
  }
}

function finalizeTradeSessionIfOpen() {
  if (!state.inTradeSession) return;
  const p = getActivePlayer();
  let heatGain = state.tradeSessionMaxHeat;
  if (heatGain === 0 && state.tradeSessionLightQty >= 2) heatGain = 1;
  if (state.tradeSessionContraband) {
    if (state.patrolDistricts.includes(p.districtId)) heatGain += 1;
    if (state.fbiDistrictId === p.districtId) heatGain += 2;
    if (state.marketRegime.extraHeat > 0) heatGain += state.marketRegime.extraHeat;
    if (hasLt(p, 'chemist') && heatGain > 0) heatGain = Math.max(0, heatGain - 1);
    if ((p.districtId === 'medical_row' || p.districtId === 'chinatown' || isInConnectedCorridor(p.id, p.districtId)) && heatGain > 0) {
      heatGain = Math.max(0, heatGain - 1);
    }
  }
  if (heatGain > 0) {
    p.heat = Math.min(MAX_HEAT, p.heat + heatGain);
    logEvent(`🔥 ${p.name} đóng phiên giao dịch (+${heatGain} Heat → ${p.heat}).`, 'market');
  }
  state.inTradeSession = false;
  state.tradeSessionMaxHeat = 0;
  state.tradeSessionLightQty = 0;
  state.tradeSessionContraband = false;
}

function endPlayerTurn() {
  closeDonSpeech();
  finalizeTradeSessionIfOpen();
  state.turnOffset++;
  if (state.turnOffset >= state.players.length) runEndOfRoundUpkeep();
  else beginPlayerTurn();
}

function runEndOfRoundUpkeep() {
  const summaryLines = [];

  // 1. Turf Protection Money, District Passive Perks & City Domination Bonus
  state.players.forEach((p) => {
    const controlled = getControlledDistricts(p.id).length;
    if (controlled > 0) {
      const tribute = controlled * 55;
      p.dirtyCash += tribute;
      summaryLines.push({ type: 'launder', html: `🏴 <strong>${p.name}</strong> thu <strong>+$${tribute}</strong> thuế bảo kê từ ${controlled} quận kiểm soát.` });
      if (controlled >= 6) {
        p.cleanCash += 150;
        summaryLines.push({ type: 'launder', html: `👑 <strong>CHÚA TỂ NEW VERBENA!</strong> ${p.name} kiểm soát ${controlled}/12 quận → thưởng <strong>+$150 Tiền Sạch</strong>!` });
      }
    }
    // Midtown Speakeasy Drugstore passive clean profit
    if (state.drugstoreOwners['midtown'] === p.id) {
      p.cleanCash += 25;
      summaryLines.push({ type: 'launder', html: `🎷 <strong>${p.name}</strong> thu <strong>+$25 Tiền Sạch</strong> từ Quán Jazz Speakeasy tại Đại Lộ Jazz.` });
    }
    // Ironworks Turf Control passive free Spirit production
    if (state.districtControl['ironworks'] === p.id) {
      const freeSpace = getGangStats(p).maxCargo - getCargoCount(p);
      const bonusUnits = Math.min(2, freeSpace);
      if (bonusUnits > 0) {
        p.inventory.spirit += bonusUnits;
        summaryLines.push({ type: 'launder', html: `🏭 <strong>${p.name}</strong> xuất xưởng <strong>+${bonusUnits} Cồn Tinh Khiết</strong> miễn phí từ Khu Công Nghiệp.` });
      }
    }
    // Sterling Alliance Dividend
    const ally = getAllyPlayer(p.id);
    if (ally && ally.donId === 'sterling') {
      p.cleanCash += 40;
      summaryLines.push({ type: 'launder', html: `💰 <strong>${p.name}</strong> nhận <strong>+$40 Tiền Sạch</strong> cổ tức liên minh từ Tài phiệt Sterling.` });
    }
  });

  // 1B. 3-Branch District Facilities Upkeep (Distillery & Front Club)
  Object.entries(state.districtFacilities).forEach(([distId, fac]) => {
    const owner = state.players[fac.ownerId];
    if (!owner || state.districtControl[distId] !== owner.id) return;
    const dist = getDistrict(distId);
    if (fac.type === 'front_club') {
      owner.cleanCash += 40;
      summaryLines.push({ type: 'launder', html: `🎷 <strong>${owner.name}</strong> thu <strong>+$40 Tiền Sạch</strong> từ CLB Rửa Tiền tại ${dist.name}.` });
    } else if (fac.type === 'distillery') {
      const goodId = DISTRICT_SPECIALTY_GOOD[distId] || 'bourbon';
      const g = GOODS.find((x) => x.id === goodId);
      const freeSpace = getGangStats(owner).maxCargo - getCargoCount(owner);
      const added = Math.min(2, freeSpace);
      if (added > 0) owner.inventory[goodId] += added;
      const overflow = 2 - added;
      let cashVal = 0;
      if (overflow > 0) {
        cashVal = Math.round((state.prices[distId]?.[goodId] || g.baseMin) * overflow * 0.75);
        owner.dirtyCash += cashVal;
      }
      summaryLines.push({ type: 'launder', html: `🥃 <strong>${owner.name}</strong> (Xưởng ${dist.name}): ${added > 0 ? `+${added} ${g.short}` : ''}${added > 0 && overflow > 0 ? ' & ' : ''}${overflow > 0 ? `+$${cashVal} Tiền Bẩn` : ''}.` });
    }
  });

  // 1C. Automated Smuggling Routes (Live 3D Convoys + Profit/Interception)
  state.smugglingRoutes.forEach((rt, idx) => {
    const owner = state.players[rt.ownerId];
    if (!owner) return;
    const g = GOODS.find((x) => x.id === rt.goodId);
    const fromD = getDistrict(rt.fromId), toD = getDistrict(rt.toId);
    const buyUnit = getEffectiveUnitPrice(owner, rt.fromId, rt.goodId).buy;
    const sellUnit = getEffectiveUnitPrice(owner, rt.toId, rt.goodId).sell;
    const stock = state.districtStock[rt.fromId]?.[rt.goodId] || 0;
    const qty = Math.min(3, stock, Math.floor(owner.dirtyCash / Math.max(1, buyUnit)));
    if (qty <= 0) {
      summaryLines.push({ type: 'raid-safe', html: `🚚 Tuyến <strong>${fromD.name} → ${toD.name}</strong> (${owner.name}): thiếu hàng/vốn nên tạm nghỉ tháng này.` });
      return;
    }

    // Trigger visual 3D cargo convoy on the avenues!
    setTimeout(() => animateCargoConvoy(rt.fromId, rt.toId, owner), 250 + idx * 350);

    const enemyControl = state.districtControl[rt.toId] !== undefined && state.districtControl[rt.toId] !== owner.id && !areAllies(owner.id, state.districtControl[rt.toId]);
    const enemyAmbush = state.ambushes.some((a) => a.districtId === rt.toId && a.ownerId !== owner.id && !areAllies(owner.id, a.ownerId));
    const fbiHit = state.fbiDistrictId === rt.toId || state.fbiDistrictId === rt.fromId;
    const riskChance = (enemyControl ? 0.22 : 0) + (enemyAmbush ? 0.28 : 0) + (fbiHit ? 0.35 : 0);

    const cost = buyUnit * qty;
    owner.dirtyCash -= cost;
    state.districtStock[rt.fromId][rt.goodId] = Math.max(0, stock - qty);

    if (riskChance > 0 && Math.random() < riskChance) {
      const recovered = Math.round(sellUnit * Math.max(0, qty - 1) * 0.65);
      owner.dirtyCash += recovered;
      owner.heat = Math.min(MAX_HEAT, owner.heat + 1);
      animateGangCombat(rt.toId, '#ff595e', owner.color);
      summaryLines.push({ type: 'raid-hit', html: `🚨 <strong>ĐOÀN XE BỊ ĐÁNH CHẶN!</strong> Tuyến ${fromD.name} → ${toD.name} (${owner.name}) mất hàng ${g.short} (lỗ $${cost - recovered}, +1 Heat).` });
    } else {
      const gross = Math.round(sellUnit * qty * 0.95);
      owner.dirtyCash += gross;
      const net = gross - cost;
      summaryLines.push({ type: 'launder', html: `🚚 <strong>Tuyến ${fromD.name} → ${toD.name}</strong> (${owner.name}): chở ${qty} ${g.short} → <strong>${net >= 0 ? `+$${net}` : `-$${Math.abs(net)}`}</strong> Tiền Bẩn.` });
    }
  });

  // 2. Payroll (Lieutenants + Soldiers)
  state.players.forEach((p) => {
    const stats = getGangStats(p);
    if (stats.totalUpkeep > 0) {
      if (p.dirtyCash >= stats.totalUpkeep) {
        p.dirtyCash -= stats.totalUpkeep;
        summaryLines.push({ type: 'launder', html: `🎖️ <strong>${p.name}</strong> chi <strong>$${stats.totalUpkeep}</strong> lương (${p.soldiers} đàn em &amp; ${p.lieutenants.length} tướng).` });
      } else {
        p.dirtyCash = 0;
        if (p.lieutenants.length > 0) {
          const lost = getLt(p.lieutenants.pop());
          summaryLines.push({ type: 'raid-hit', html: `💸 <strong>${p.name}</strong> vỡ lương — <strong>${lost.name}</strong> bỏ đi!` });
        } else {
          const deserted = Math.min(4, Math.max(0, p.soldiers - 4));
          p.soldiers -= deserted;
          summaryLines.push({ type: 'raid-hit', html: `💸 <strong>${p.name}</strong> thiếu lương — ${deserted} đàn em đào ngũ!` });
        }
      }
    }
  });

  // 3. Loan Shark Interest (20% in Era 1, 30% during Great Depression Era 2+)
  const loanRate = state.currentEra >= 2 ? 0.30 : 0.20;
  state.players.forEach((p) => {
    if (p.debt > 0) {
      const interest = Math.ceil(p.debt * loanRate);
      p.debt += interest;
      summaryLines.push({ type: 'raid-hit', html: `🦈 <strong>${p.name}</strong> bị cộng lãi nợ đen (${Math.round(loanRate * 100)}%) <strong>+$${interest}</strong> (Tổng: <strong>$${p.debt}</strong>).` });
    }
  });

  // 4. Auto-launder Drugstores
  state.players.forEach((p) => {
    if (p.drugstores.length > 0 && p.dirtyCash > 0) {
      const amt = Math.min(p.dirtyCash, p.drugstores.length * 80);
      p.dirtyCash -= amt;
      p.cleanCash += amt;
      summaryLines.push({ type: 'launder', html: `🏪 <strong>${p.name}</strong> rửa tự động <strong>$${amt}</strong> qua ${p.drugstores.length} hiệu thuốc.` });
    }
  });

  // 5. Police Raid
  if (state.currentHeadline?.noRaid || state.mayorBribedNoRaid) {
    summaryLines.push({ type: 'raid-safe', html: `🎩 <strong>Tháng An Toàn</strong>: Không có đợt Police Raid nào cuối tháng ${state.round}!` });
  } else {
    const raidFineBase = 70 + state.federalLevel * 15;
    state.players.forEach((p) => {
      if (p.heat >= 5) {
        const stats = getGangStats(p);
        const fbiPenalty = state.fbiDistrictId === p.districtId ? 1 : 0;
        const effHeat = Math.max(4, p.heat - (stats.int >= 5 ? 1 : 0) + fbiPenalty);
        const d1 = randInt(1, 6), d2 = randInt(1, 6), roll = d1 + d2;
        if (roll <= effHeat) {
          let confiscated = [];
          GOODS.forEach((g) => {
            if (g.contraband && p.inventory[g.id] > 0) {
              const lost = Math.ceil(p.inventory[g.id] * 0.5);
              p.inventory[g.id] -= lost;
              if (p.inventory[g.id] === 0) p.avgCost[g.id] = 0;
              confiscated.push(`${lost} ${g.short}`);
            }
          });
          const fine = Math.min(p.dirtyCash, raidFineBase);
          p.dirtyCash -= fine;
          p.heat = 2;
          animateGangCombat(p.districtId, '#1b3a6b', p.color);
          spawnMapFx(p.districtId, `🚨 RAID! -$${fine}`, '#ff595e');
          summaryLines.push({ type: 'raid-hit', html: `🚨 <strong>${p.name} BỊ ÚP SỌT!</strong> (2d6=${roll} ≤ ${effHeat}) — Mất ${confiscated.join(', ') || 'không hàng'}, phạt <strong>$${fine}</strong>.` });
          logEvent(`🚨 ${p.name} bị Police Raid! Phạt $${fine}.`, 'raid');
        } else {
          p.heat = Math.max(0, p.heat - 1);
          summaryLines.push({ type: 'raid-safe', html: `🎲 <strong>${p.name}</strong> thoát Raid (2d6=${roll} > ${effHeat}). Heat còn ${p.heat}.` });
        }
      } else if (p.heat > 0) {
        p.heat = Math.max(0, p.heat - 1);
      }
    });
  }

  // 6. Check 3 Early Victory Conditions
  const tycoonTarget = getTycoonTargetClean(state.maxRounds);
  state.players.forEach((p) => {
    if (state.earlyWinner) return;
    const controlled = getControlledDistricts(p.id).length;
    if (controlled >= 9) p.dominationStreak = (p.dominationStreak || 0) + 1;
    else p.dominationStreak = 0;

    if (p.cleanCash >= tycoonTarget) {
      state.earlyWinner = { player: p, reason: `💰 THẮNG SỚM — TRÙM KINH TẾ: Đạt $${p.cleanCash} / $${tycoonTarget} Tiền Sạch, tẩy trắng thành đại tài phiệt hợp pháp!` };
    } else if (p.dominationStreak >= 3) {
      state.earlyWinner = { player: p, reason: `🏴 THẮNG SỚM — BÁ CHỦ THẾ GIỚI NGẦM: Kiểm soát ${controlled}/12 quận suốt 3 tháng liên tiếp!` };
    } else if (p.electionStage >= 3) {
      state.earlyWinner = { player: p, reason: `🏛️ THẮNG SỚM — BÓNG MA NGHỊ TRƯỜNG: Đưa người lên ghế Thị Trưởng New Verbena!` };
    }
  });
  if (state.earlyWinner) {
    summaryLines.push({ type: 'launder', html: `👑 <strong>${state.earlyWinner.reason}</strong>` });
  }

  if (summaryLines.length === 0) summaryLines.push({ type: 'raid-safe', html: `🌙 Tháng ${state.round} kết thúc êm đẹp.` });
  renderAll();
  showRoundSummaryModal(summaryLines);
}

function proceedToNextRound() {
  document.getElementById('roundSummaryModal').classList.add('hidden');
  if (state.earlyWinner || state.round >= state.maxRounds) { showGameOver(); return; }
  state.round++;
  state.startPlayerIdx = (state.startPlayerIdx + 1) % state.players.length;
  startRound();
}

// =========================================================
// GANG MANPOWER, TURF WAR & POLITICAL MANIPULATION ACTIONS
// =========================================================
function actionRecruitSoldiers() {
  const p = getActivePlayer();
  const cost = getSoldierHireCost(p);
  if (p.soldiers >= MAX_SOLDIERS || p.dirtyCash < cost) return;
  p.dirtyCash -= cost;
  p.soldiers = Math.min(MAX_SOLDIERS, p.soldiers + 5);
  spawnMapFx(p.districtId, `🔫 +5 ĐÀN EM!`, '#f4a261');
  logEvent(`🔫 ${p.name} tuyển thêm +5 Đàn Em (-$${cost}, quân số: ${p.soldiers}).`, 'combat');
  renderAll();
}

function actionTurfWar() {
  const attacker = getActivePlayer();
  const distId = attacker.districtId;
  const dist = getDistrict(distId);
  const currentOwnerId = state.districtControl[distId];
  if (state.apLeft <= 0 || currentOwnerId === attacker.id) return;
  if (currentOwnerId !== undefined && areAllies(attacker.id, currentOwnerId)) {
    alert('Quận này thuộc quyền kiểm soát của Đồng Minh! Hãy Phản bội trước nếu muốn đánh chiếm.');
    return;
  }

  finalizeTradeSessionIfOpen();
  state.apLeft--;
  const aStats = getGangStats(attacker);

  if (currentOwnerId === undefined) {
    // Neutral district guarded by local gangs & police
    animateGangCombat(distId, attacker.color, '#5c4b3c');
    const aPower = Math.floor(attacker.soldiers * 0.5) + aStats.atk + randInt(1, 6);
    const neutralDef = 8 + state.federalLevel * 2;
    const losses = Math.min(attacker.soldiers - 2, randInt(1, 3));
    attacker.soldiers = Math.max(2, attacker.soldiers - Math.max(0, losses));
    attacker.heat = Math.min(MAX_HEAT, attacker.heat + 1);

    if (aPower >= neutralDef) {
      state.districtControl[distId] = attacker.id;
      spawnMapFx(distId, `🏴 CHIẾM ĐƯỢC ${dist.name}!`, '#7ae5a8');
      logEvent(`🏴 ${attacker.name} càn quét băng vô danh và chiếm quyền kiểm soát ${dist.name} (${aPower} vs ${neutralDef}, tổn thất ${losses} đàn em)!`, 'combat');
    } else {
      spawnMapFx(distId, `💥 CHIẾM QUẬN THẤT BẠI!`, '#ff595e');
      logEvent(`💥 ${attacker.name} đánh chiếm ${dist.name} bất thành (${aPower} vs ${neutralDef}, mất ${losses} đàn em)!`, 'combat');
    }
  } else {
    // FULL GANG WAR AGAINST RIVAL SYNDICATE!
    const defender = state.players[currentOwnerId];
    animateGangCombat(distId, attacker.color, defender.color);
    const dStats = getGangStats(defender);
    const counterBonus = getCounterBonus(attacker, defender);
    const aAlly = getAllyPlayer(attacker.id), dAlly = getAllyPlayer(defender.id);
    const aAllyBonus = aAlly && aAlly.districtId === distId ? 3 : 0;
    const dAllyBonus = dAlly && dAlly.districtId === distId ? 3 : 0;

    const dFortress = getFortressDefenseBonus(defender.id, distId);
    const aTotal = Math.floor(attacker.soldiers * 0.5) + aStats.atk + counterBonus + aAllyBonus + randInt(1, 6);
    const dTotal = Math.floor(defender.soldiers * 0.5) + dStats.def + 2 + dFortress + dAllyBonus + randInt(1, 6);

    const aLoss = Math.min(Math.max(0, attacker.soldiers - 2), randInt(2, 5));
    const dLoss = Math.min(Math.max(0, defender.soldiers - 2), Math.max(1, randInt(2, 6) - (hasLt(defender, 'bodyguard') ? 1 : 0)));
    attacker.soldiers -= aLoss;
    defender.soldiers -= dLoss;
    attacker.heat = Math.min(MAX_HEAT, attacker.heat + 2);
    defender.heat = Math.min(MAX_HEAT, defender.heat + 1);

    if (aTotal > dTotal) {
      state.districtControl[distId] = attacker.id;
      if (state.districtFacilities[distId] && state.districtFacilities[distId].ownerId !== attacker.id) {
        delete state.districtFacilities[distId];
      }
      const loot = Math.min(defender.dirtyCash, attacker.donId === 'moretti' ? 140 : 100);
      defender.dirtyCash -= loot;
      attacker.dirtyCash += loot;
      spawnMapFx(distId, `💥 ĐOẠT QUẬN ${dist.name}! +$${loot}`, '#7ae5a8');
      logEvent(`💥 CHIẾN TRANH BĂNG ĐẢNG! ${attacker.name} đánh bại ${defender.name} (${aTotal} vs ${dTotal}), đoạt quyền kiểm soát ${dist.name} & $${loot} (Thương vong: bạn -${aLoss}, địch -${dLoss} đàn em)!`, 'combat');
    } else {
      spawnMapFx(distId, `🛡️ ${defender.name} GIỮ VỮNG ĐỊA BÀN!`, '#ff595e');
      logEvent(`🛡️ CHIẾN TRANH BĂNG ĐẢNG! ${defender.name} giữ vững ${dist.name} trước ${attacker.name} (${dTotal} vs ${aTotal}, thương vong: bạn -${aLoss}, địch -${dLoss} đàn em)!`, 'combat');
    }
  }
  renderAll();
}

function actionBuildFacility(type) {
  const p = getActivePlayer();
  const fac = FACILITIES[type];
  if (!fac || state.apLeft <= 0 || state.districtControl[p.districtId] !== p.id || p.dirtyCash < fac.cost) return;
  finalizeTradeSessionIfOpen();
  p.dirtyCash -= fac.cost;
  state.districtFacilities[p.districtId] = { ownerId: p.id, type };
  state.apLeft--;
  if (type === 'fortress') {
    const before = state.ambushes.length;
    state.ambushes = state.ambushes.filter((a) => !(a.districtId === p.districtId && a.ownerId !== p.id));
    if (state.ambushes.length < before) logEvent(`🏰 Đồn Canh tại ${getDistrict(p.districtId).name} đã quét sạch ổ Phục Kích địch!`, 'combat');
  }
  spawnMapFx(p.districtId, `${fac.icon} XÂY ${fac.name.toUpperCase()}!`, '#f2d26b');
  logEvent(`${fac.icon} ${p.name} xây dựng ${fac.name} tại ${getDistrict(p.districtId).name} (-$${fac.cost}).`, 'market');
  renderAll();
}

function actionCreateSmugglingRoute(fromId, toId, goodId) {
  const p = getActivePlayer();
  const myRoutes = state.smugglingRoutes.filter((r) => r.ownerId === p.id);
  if (fromId === toId || myRoutes.length >= MAX_ROUTES_PER_PLAYER) return;
  if (p.dirtyCash < SMUGGLING_ROUTE_COST || p.soldiers < ROUTE_ESCORTS + 2) {
    alert(`Cần $${SMUGGLING_ROUTE_COST} Tiền Bẩn và ít nhất ${ROUTE_ESCORTS + 2} Đàn Em (để cử ${ROUTE_ESCORTS} tên hộ tống)!`);
    return;
  }
  p.dirtyCash -= SMUGGLING_ROUTE_COST;
  p.soldiers -= ROUTE_ESCORTS;
  const g = GOODS.find((x) => x.id === goodId) || GOODS[2];
  state.smugglingRoutes.push({ id: `rt_${Date.now()}_${Math.random()}`, ownerId: p.id, fromId, toId, goodId: g.id, escorts: ROUTE_ESCORTS });
  animateCargoConvoy(fromId, toId, p);
  spawnMapFx(fromId, `🚚 MỞ TUYẾN ${g.short.toUpperCase()}!`, '#7ae5a8');
  logEvent(`🚚 ${p.name} lập Tuyến Vận Chuyển Ngầm ${getDistrict(fromId).name} → ${getDistrict(toId).name} (${g.short}, -$${SMUGGLING_ROUTE_COST}, cử ${ROUTE_ESCORTS} đàn em).`, 'market');
  renderAll();
}

function actionRemoveSmugglingRoute(routeId) {
  const p = getActivePlayer();
  const idx = state.smugglingRoutes.findIndex((r) => r.id === routeId && r.ownerId === p.id);
  if (idx === -1) return;
  const rt = state.smugglingRoutes.splice(idx, 1)[0];
  p.soldiers = Math.min(MAX_SOLDIERS, p.soldiers + rt.escorts);
  logEvent(`🛑 ${p.name} giải tán tuyến ${getDistrict(rt.fromId).name} → ${getDistrict(rt.toId).name} (+${rt.escorts} đàn em về đội).`, 'market');
  renderAll();
}

function actionElectionStep() {
  const p = getActivePlayer();
  if (state.apLeft <= 0 || p.electionStage >= 3) return;
  const nextStage = ELECTION_STAGES[p.electionStage];
  const cost = getPoliticsCost(p, nextStage.baseCost);
  if (p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen();
  p.dirtyCash -= cost;
  p.electionStage++;
  state.apLeft--;
  spawnMapFx('city_hall', `🗳️ BẦU CỬ ${p.electionStage}/3!`, '#f2d26b');
  logEvent(`🗳️ ${p.name} hoàn thành ${nextStage.name} (-$${cost})!`, 'combat');
  if (p.electionStage >= 3) {
    state.earlyWinner = { player: p, reason: `🏛️ THẮNG SỚM — BÓNG MA NGHỊ TRƯỜNG: ${p.name} đã dựng Thị Trưởng bù nhìn và thâu tóm toàn bộ New Verbena!` };
    showGameOver();
    return;
  }
  renderAll();
}

function actionClaimContract() {
  const p = getActivePlayer();
  const c = state.activeContract;
  if (!c) return;
  if (c.type === 'deliver') {
    if (p.districtId !== c.targetDistrictId || (p.inventory[c.goodId] || 0) < c.qty) return;
    p.inventory[c.goodId] -= c.qty;
    if (p.inventory[c.goodId] === 0) p.avgCost[c.goodId] = 0;
  } else if (c.type === 'control') {
    if (state.districtControl[c.targetDistrictId] !== p.id) return;
  }
  p.cleanCash += c.rewardClean;
  p.soldiers = Math.min(MAX_SOLDIERS, p.soldiers + c.rewardSoldiers);
  spawnMapFx(c.targetDistrictId, `📩 XONG HỢP ĐỒNG! +$${c.rewardClean} SẠCH`, '#7ae5a8');
  logEvent(`📩 ${p.name} hoàn thành Hợp Đồng Mật "${c.title}" → thưởng +$${c.rewardClean} Tiền Sạch & +${c.rewardSoldiers} Đàn Em!`, 'headline');
  state.activeContract = null;
  renderAll();
}

function actionPolMayor() {
  const p = getActivePlayer();
  const cost = getPoliticsCost(p, 120);
  if (state.apLeft <= 0 || state.mayorBribedNoRaid || p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen();
  p.dirtyCash -= cost;
  state.mayorBribedNoRaid = true;
  state.federalLevel = Math.max(1, state.federalLevel - 1);
  state.apLeft--;
  spawnMapFx('city_hall', `🎩 MUA THỊ TRƯỞNG: HỦY RAID!`, '#7ae5a8');
  logEvent(`🎩 ${p.name} mua chuộc Thị Trưởng (-$${cost}): Hủy Police Raid tháng này & giảm -1★ Áp lực Liên bang!`, 'market');
  renderAll();
}

function actionPolBank() {
  const p = getActivePlayer();
  const cost = getPoliticsCost(p, 90);
  if (state.apLeft <= 0 || state.bankLobbied || p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen();
  p.dirtyCash -= cost;
  state.bankLobbied = true;
  state.apLeft--;
  spawnMapFx('wall', `🏛️ VẬN ĐỘNG NGÂN HÀNG!`, '#f2d26b');
  logEvent(`🏛️ ${p.name} vận động hành lang Ngân hàng Wall District (-$${cost}): Mở khóa rửa tiền & giảm 50% phí tháng này!`, 'market');
  renderAll();
}

function actionPolAmnesty() {
  const p = getActivePlayer();
  const cost = getPoliticsCost(p, 160);
  if (state.apLeft <= 0 || p.heat <= 0 || p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen();
  p.dirtyCash -= cost;
  p.heat = Math.max(0, p.heat - 5);
  const ally = getAllyPlayer(p.id);
  if (ally) ally.heat = Math.max(0, ally.heat - 3);
  state.apLeft--;
  spawnMapFx(p.districtId, `⚖️ ÂN XÁ LIÊN BANG!`, '#4ea8de');
  logEvent(`⚖️ ${p.name} chạy Ân Xá Liên Bang (-$${cost}): Xóa 5 Heat${ally ? ` & giảm 3 Heat cho đồng minh ${ally.name}` : ''}!`, 'combat');
  renderAll();
}

function openPoliticsPressModal() {
  const p = getActivePlayer();
  const cost = getPoliticsCost(p, 100);
  if (state.apLeft <= 0 || p.dirtyCash < cost) return;
  document.getElementById('politicsModalTitle').textContent = `🗞️ GIẬT DÂY BÁO CHÍ ($${cost} · 1 AP)`;
  document.getElementById('politicsModalDesc').textContent = 'Chọn 1 mặt hàng để tờ The Verbena Chronicle tung tin khan hiếm, bơm giá +35% toàn thành phố ngay lập tức:';
  const box = document.getElementById('politicsModalTargets');
  box.innerHTML = '';
  GOODS.forEach((g) => {
    const btn = document.createElement('button');
    btn.className = 'btn btn-outline';
    btn.style.textAlign = 'left';
    btn.textContent = `📈 Bơm giá +35% cho ${g.name} (${g.short})`;
    btn.addEventListener('click', () => {
      finalizeTradeSessionIfOpen();
      p.dirtyCash -= cost;
      state.apLeft--;
      DISTRICTS.forEach((d) => { state.prices[d.id][g.id] = Math.round(state.prices[d.id][g.id] * 1.35); });
      state.currentHeadline = { ...state.currentHeadline, title: `TIN ĐỘC QUYỀN: ${g.name.toUpperCase()} CHÁY HÀNG!`, desc: `Thị trường náo loạn sau bài báo giật gân — giá ${g.short} tăng vọt +35% toàn thành phố!` };
      spawnMapFx('wall', `🗞️ BƠM GIÁ ${g.short} +35%!`, '#f2d26b');
      logEvent(`🗞️ ${p.name} giật dây báo chí (-$${cost}) đẩy giá ${g.short} tăng +35% toàn thành phố!`, 'headline');
      document.getElementById('politicsModal').classList.add('hidden');
      renderAll();
    });
    box.appendChild(btn);
  });
  document.getElementById('politicsModal').classList.remove('hidden');
}

function openPoliticsPoliceModal() {
  const p = getActivePlayer();
  const cost = getPoliticsCost(p, 110);
  if (state.apLeft <= 0 || p.dirtyCash < cost) return;
  document.getElementById('politicsModalTitle').textContent = `🚓 ĐIỀU CẢNH SÁT ÚP ĐỊCH ($${cost} · 1 AP)`;
  document.getElementById('politicsModalDesc').textContent = 'Chọn 1 Gia tộc đối thủ để điều xe tuần tra đến quận của họ và tăng +3 Heat (+4 Heat nếu Bellini đánh Moretti):';
  const box = document.getElementById('politicsModalTargets');
  box.innerHTML = '';
  state.players.filter((pl) => pl.id !== p.id).forEach((target) => {
    const extra = p.donId === 'bellini' && target.donId === 'moretti' ? 1 : 0;
    const btn = document.createElement('button');
    btn.className = 'btn btn-outline';
    btn.style.textAlign = 'left';
    btn.textContent = `🚓 Úp ${target.name} tại ${getDistrict(target.districtId).name} (+${3 + extra} Heat)`;
    btn.addEventListener('click', () => {
      finalizeTradeSessionIfOpen();
      p.dirtyCash -= cost;
      state.apLeft--;
      target.heat = Math.min(MAX_HEAT, target.heat + 3 + extra);
      if (!state.patrolDistricts.includes(target.districtId)) state.patrolDistricts.push(target.districtId);
      spawnMapFx(target.districtId, `🚓 CẢNH SÁT BAO VÂY! +${3 + extra}H`, '#ff595e');
      logEvent(`🚓 ${p.name} giật dây cảnh sát bao vây ${target.name} tại ${getDistrict(target.districtId).name} (+${3 + extra} Heat)!`, 'combat');
      document.getElementById('politicsModal').classList.add('hidden');
      renderAll();
    });
    box.appendChild(btn);
  });
  document.getElementById('politicsModal').classList.remove('hidden');
}

// =========================================================
// ALLIANCES, MOVEMENT, COMBAT & TRADING ACTIONS
// =========================================================
function actionProposeAlliance(targetId) {
  const p = getActivePlayer(), target = state.players[targetId];
  if (!target || target.id === p.id || getPlayerAlliance(p.id) || getPlayerAlliance(target.id)) return;
  if (p.dirtyCash < ALLIANCE_COST) { alert(`Cần $${ALLIANCE_COST} Tiền Bẩn!`); return; }
  const key = pairKey(p.id, target.id);
  if ((state.betrayalCooldown[key] || 0) > state.round) { alert(`${target.name} cạch mặt đến Tháng ${state.betrayalCooldown[key]}!`); return; }

  if (!target.isBot) {
    if (!confirm(`${p.name} đề nghị Liên Minh 6 tháng với ${target.name}. Đồng ý không?`)) return;
  } else {
    const accepts = getPlayerScore(p) <= getPlayerScore(target) * 1.45 || Math.random() < 0.65;
    if (!accepts) { logEvent(`❌ ${target.name} từ chối liên minh với ${p.name}.`, 'combat'); renderAll(); return; }
  }
  p.dirtyCash -= ALLIANCE_COST;
  state.alliances.push({ a: p.id, b: target.id, expiresRound: state.round + ALLIANCE_DURATION });
  spawnMapFx(p.districtId, `🤝 LIÊN MINH!`, '#7ae5a8');
  logEvent(`🤝 LIÊN MINH! ${p.name} & ${target.name} ký Hiệp Ước 6 tháng (-$${ALLIANCE_COST}).`, 'combat');
  renderAll();
}

function actionBetrayAlliance(targetId) {
  const p = getActivePlayer(), target = state.players[targetId];
  const idx = state.alliances.findIndex((al) => (al.a === p.id && al.b === targetId) || (al.b === p.id && al.a === targetId));
  if (idx === -1) return;
  state.alliances.splice(idx, 1);
  p.heat = Math.min(MAX_HEAT, p.heat + 2);
  state.betrayalCooldown[pairKey(p.id, targetId)] = state.round + 12;
  spawnMapFx(p.districtId, `🗡️ PHẢN BỘI!`, '#ff595e');
  logEvent(`🗡️ PHẢN BỘI! ${p.name} xé Hiệp Ước với ${target.name} (+2 Heat, cạch mặt 12 tháng)!`, 'combat');
  renderAll();
}

function resolveAmbushTrigger(victim, districtId) {
  const idx = state.ambushes.findIndex((a) => a.districtId === districtId && a.ownerId !== victim.id && !areAllies(victim.id, a.ownerId));
  if (idx === -1) return;
  const ambush = state.ambushes.splice(idx, 1)[0];
  const owner = state.players[ambush.ownerId];
  animateGangCombat(districtId, owner.color, victim.color);
  const oStats = getGangStats(owner), vStats = getGangStats(victim);
  const trapTotal = oStats.atk + oStats.int + getCounterBonus(owner, victim) + randInt(1, 6);
  const evadeTotal = vStats.def + vStats.int + randInt(1, 6);

  if (trapTotal > evadeTotal) {
    const cashStolen = Math.min(victim.dirtyCash, 80);
    victim.dirtyCash -= cashStolen; owner.dirtyCash += cashStolen;
    let stolenItems = [], maxLoot = hasLt(victim, 'bodyguard') ? 1 : 2, added = 0;
    const free = oStats.maxCargo - getCargoCount(owner);
    for (const g of [...GOODS].reverse()) {
      while (victim.inventory[g.id] > 0 && maxLoot > 0) {
        victim.inventory[g.id]--; if (victim.inventory[g.id] === 0) victim.avgCost[g.id] = 0;
        if (added < free) { owner.inventory[g.id]++; added++; stolenItems.push(`1 ${g.short}`); }
        else { const val = Math.round(state.prices[districtId][g.id] * 0.6); owner.dirtyCash += val; stolenItems.push(`1 ${g.short} (+$${val})`); }
        maxLoot--;
      }
    }
    victim.heat = Math.min(MAX_HEAT, victim.heat + 1);
    spawnMapFx(districtId, `🎯 DÍNH PHỤC KÍCH!`, '#ff595e');
    logEvent(`🎯 PHỤC KÍCH! ${victim.name} lọt bẫy của ${owner.name} (${trapTotal} vs ${evadeTotal}) — mất $${cashStolen} & ${stolenItems.join(', ') || 'xe rỗng'}!`, 'combat');
  } else {
    spawnMapFx(districtId, `🛡️ PHÁ BẪY!`, '#4ea8de');
    logEvent(`🛡️ ${victim.name} phá vỡ ổ phục kích của ${owner.name} (${evadeTotal} vs ${trapTotal})!`, 'combat');
  }
}

function actionMove(targetDistrictId) {
  const p = getActivePlayer();
  if (p.districtId === targetDistrictId || state.apLeft <= 0) return;
  finalizeTradeSessionIfOpen();
  const originId = p.districtId;
  const taxiCost = getDistrict(originId).neighbors.includes(targetDistrictId) || hasFreeTaxi(p) ? 0 : 20;
  if (p.dirtyCash < taxiCost) { alert('Không đủ $20 Tiền Bẩn đi taxi!'); return; }

  p.dirtyCash -= taxiCost;
  p.districtId = targetDistrictId;
  state.inspectedDistrictId = null;
  state.marketViewMode = 'district';
  state.apLeft--;
  animateCargoConvoy(originId, targetDistrictId, p);
  logEvent(`🚗 ${p.name} lái xe đến ${getDistrict(targetDistrictId).name}${taxiCost > 0 ? ' (Taxi -$20)' : ''}.`, 'market');
  resolveAmbushTrigger(p, targetDistrictId);
  renderAll();
}

function actionSetAmbush() {
  const p = getActivePlayer(), cost = getAmbushCost(p);
  const myAmbushes = state.ambushes.filter((a) => a.ownerId === p.id);
  if (state.apLeft <= 0 || myAmbushes.length >= MAX_AMBUSHES_PER_PLAYER || myAmbushes.some((a) => a.districtId === p.districtId) || p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen();
  p.dirtyCash -= cost;
  state.ambushes.push({ ownerId: p.id, districtId: p.districtId, expiresRound: state.round + 3 });
  state.apLeft--;
  spawnMapFx(p.districtId, `🎯 CÀI PHỤC KÍCH`, '#f2d26b');
  logEvent(`🎯 ${p.name} cài ổ phục kích tại ${getDistrict(p.districtId).name} (-$${cost}, 3 tháng).`, 'combat');
  renderAll();
}

function actionHijack(targetId) {
  const attacker = getActivePlayer(), target = state.players[targetId];
  if (!target || target.id === attacker.id || target.districtId !== attacker.districtId || state.apLeft <= 0) return;
  if (areAllies(attacker.id, target.id)) { alert('Không thể tấn công Đồng Minh!'); return; }
  finalizeTradeSessionIfOpen();
  state.apLeft--;
  animateGangCombat(attacker.districtId, attacker.color, target.color);

  const aStats = getGangStats(attacker), tStats = getGangStats(target);
  const storeDef = state.drugstoreOwners[target.districtId] === target.id ? 2 : 0;
  const fortDef = getFortressDefenseBonus(target.id, target.districtId);
  const counterBonus = getCounterBonus(attacker, target);
  const slumsAtkBonus = attacker.districtId === 'slums' ? 2 : 0;
  const aAlly = getAllyPlayer(attacker.id), tAlly = getAllyPlayer(target.id);
  const aTotal = aStats.atk + counterBonus + slumsAtkBonus + (aAlly && aAlly.districtId === attacker.districtId ? 2 : 0) + randInt(1, 6);
  const tTotal = tStats.def + storeDef + fortDef + (tAlly && tAlly.districtId === target.districtId ? 2 : 0) + randInt(1, 6);

  if (aTotal > tTotal) {
    const cashLoot = Math.min(150, Math.floor(target.dirtyCash * 0.25));
    target.dirtyCash -= cashLoot; attacker.dirtyCash += cashLoot;
    let lootUnits = Math.max(0, Math.ceil(getCargoCount(target) * 0.5) + (hasLt(attacker, 'enforcer') ? 1 : 0) - (hasLt(target, 'bodyguard') ? 1 : 0));
    let free = aStats.maxCargo - getCargoCount(attacker);
    const stolenNames = [];
    for (const g of [...GOODS].reverse()) {
      while (target.inventory[g.id] > 0 && lootUnits > 0 && free > 0) {
        target.inventory[g.id]--; if (target.inventory[g.id] === 0) target.avgCost[g.id] = 0;
        attacker.inventory[g.id]++; free--; lootUnits--; stolenNames.push(g.short);
      }
    }
    attacker.heat = Math.min(MAX_HEAT, attacker.heat + 2);
    spawnMapFx(attacker.districtId, `⚔️ CƯỚP THẮNG! +$${cashLoot}`, '#7ae5a8');
    logEvent(`⚔️ CƯỚP THẮNG! ${attacker.name} hạ ${target.name} (${aTotal} vs ${tTotal}${counterBonus ? ', khắc chế!' : ''}) — cướp $${cashLoot} & ${stolenNames.join(', ') || 'không hàng'}!`, 'combat');
  } else {
    const penalty = Math.min(attacker.dirtyCash, 60);
    attacker.dirtyCash -= penalty;
    attacker.heat = Math.min(MAX_HEAT, attacker.heat + 2);
    target.heat = Math.min(MAX_HEAT, target.heat + 1);
    spawnMapFx(attacker.districtId, `🛡️ CƯỚP THUA! -$${penalty}`, '#ff595e');
    logEvent(`🛡️ CƯỚP THẤT BẠI! ${target.name} đẩy lùi ${attacker.name} (${tTotal} vs ${aTotal}). Mất $${penalty}!`, 'combat');
  }
  document.getElementById('hijackModal').classList.add('hidden');
  renderAll();
}

function actionRecruitLieutenant(ltId) {
  const p = getActivePlayer(), lt = getLt(ltId);
  if (!lt || p.lieutenants.length >= MAX_LIEUTENANTS || hasLt(p, ltId) || p.dirtyCash < lt.cost) return;
  p.dirtyCash -= lt.cost; p.lieutenants.push(ltId);
  spawnMapFx(p.districtId, `🎖️ +${lt.role}`, '#f2d26b');
  logEvent(`🎖️ ${p.name} chiêu mộ ${lt.name} (-$${lt.cost}).`, 'combat');
  renderAll();
}

function actionFireLieutenant(ltId) {
  const p = getActivePlayer(), idx = p.lieutenants.indexOf(ltId);
  if (idx === -1) return;
  logEvent(`🚪 ${p.name} sa thải ${getLt(ltId).name}.`, 'combat');
  p.lieutenants.splice(idx, 1);
  renderAll();
}

function actionStartTradeSession() {
  if (state.apLeft <= 0 || state.inTradeSession) return;
  state.apLeft--; state.inTradeSession = true; state.tradeSessionMaxHeat = 0; state.tradeSessionLightQty = 0; state.tradeSessionContraband = false;
  renderAll();
}

function actionBuyGood(goodId, requestedQty) {
  const p = getActivePlayer();
  if (!state.inTradeSession || getTradeLock(p.id, p.districtId, goodId) === 'sell') return;
  const actual = Math.min(Math.max(0, Math.floor(requestedQty)), getMaxBuyableQty(p, p.districtId, goodId));
  if (actual <= 0) return;
  const g = GOODS.find((x) => x.id === goodId);
  const quote = quoteOrder(p, p.districtId, goodId, 'buy', actual);
  const newQty = p.inventory[goodId] + actual;
  p.avgCost[goodId] = Math.round((p.inventory[goodId] * (p.avgCost[goodId] || 0) + quote.total) / newQty);
  p.dirtyCash -= quote.total; p.inventory[goodId] = newQty;
  state.districtStock[p.districtId][goodId] -= actual;
  setTradeLock(p.id, p.districtId, goodId, 'buy');
  state.prices[p.districtId][goodId] = Math.round(state.prices[p.districtId][goodId] * (1 + 0.035 * actual));
  if (g.contraband) { state.tradeSessionContraband = true; state.cityContrabandVolume += actual; }
  if (g.heat === 1) state.tradeSessionLightQty += actual; else if (g.heat > state.tradeSessionMaxHeat) state.tradeSessionMaxHeat = g.heat;
  animateCargoLoading(p.districtId, p.color, true, actual);
  spawnMapFx(p.districtId, `📦 +${actual} ${g.short} (-$${quote.total})`, '#f2d26b');
  logEvent(`📦 ${p.name} mua ${actual} ${g.short} ($${quote.total}) tại ${getDistrict(p.districtId).name}.`, 'market');
  renderAll();
}

function actionSellGood(goodId, requestedQty) {
  const p = getActivePlayer();
  if (!state.inTradeSession || getTradeLock(p.id, p.districtId, goodId) === 'buy') return;
  const actual = Math.min(Math.max(0, Math.floor(requestedQty)), p.inventory[goodId]);
  if (actual <= 0) return;
  const g = GOODS.find((x) => x.id === goodId);
  const quote = quoteOrder(p, p.districtId, goodId, 'sell', actual);
  p.inventory[goodId] -= actual; if (p.inventory[goodId] === 0) p.avgCost[goodId] = 0;
  p.dirtyCash += quote.total;
  state.districtStock[p.districtId][goodId] = Math.min(16, state.districtStock[p.districtId][goodId] + actual);
  setTradeLock(p.id, p.districtId, goodId, 'sell');
  state.prices[p.districtId][goodId] = Math.max(8, Math.round(state.prices[p.districtId][goodId] * Math.max(0.55, 1 - 0.035 * actual)));
  if (g.contraband) { state.tradeSessionContraband = true; state.cityContrabandVolume += actual; }
  if (g.heat === 1) state.tradeSessionLightQty += actual; else if (g.heat > state.tradeSessionMaxHeat) state.tradeSessionMaxHeat = g.heat;
  animateCargoLoading(p.districtId, p.color, false, actual);
  spawnMapFx(p.districtId, `💵 +$${quote.total} (${actual} ${g.short})`, '#7ae5a8');
  logEvent(`💵 ${p.name} bán ${actual} ${g.short} thu $${quote.total} tại ${getDistrict(p.districtId).name}.`, 'market');
  renderAll();
}

function actionUpgradeCargo() {
  const p = getActivePlayer();
  const cost = getCargoUpgradeCost(p);
  if (p.cargoUpgrades >= MAX_CARGO_UPGRADES || p.dirtyCash < cost) return;
  p.dirtyCash -= cost; p.cargoUpgrades++;
  logEvent(`🚚 ${p.name} nâng xe lên ${getGangStats(p).maxCargo} ô (-$${cost}).`, 'market');
  renderAll();
}

function actionBorrowLoan() { const p = getActivePlayer(); if (p.debt > 0) return; p.dirtyCash += 150; p.debt = 150; logEvent(`🦈 ${p.name} vay nóng $150.`, 'market'); renderAll(); }
function actionRepayLoan() { const p = getActivePlayer(); if (p.debt <= 0 || p.dirtyCash <= 0) return; const pay = Math.min(p.dirtyCash, p.debt); p.dirtyCash -= pay; p.debt -= pay; logEvent(`💸 ${p.name} trả $${pay} nợ đen.`, 'market'); renderAll(); }

function actionOpenDrugstore() {
  const p = getActivePlayer(), cost = getDrugstoreCost();
  if (state.apLeft <= 0 || state.drugstoreOwners[p.districtId] !== undefined || p.drugstores.length >= MAX_DRUGSTORES_PER_PLAYER || p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen(); p.dirtyCash -= cost; p.drugstores.push(p.districtId); state.drugstoreOwners[p.districtId] = p.id; state.apLeft--;
  spawnMapFx(p.districtId, `🏪 KHAI TRƯƠNG HIỆU THUỐC!`, '#7ae5a8');
  logEvent(`🏪 ${p.name} mở Hiệu Thuốc tại ${getDistrict(p.districtId).name} (-$${cost})!`, 'market');
  renderAll();
}

function actionLaunder() {
  const p = getActivePlayer();
  const fbiBlocked = state.fbiDistrictId === p.districtId && !state.mayorBribedNoRaid && state.drugstoreOwners[p.districtId] !== p.id;
  const blocked = (state.currentHeadline?.blockLaunder && !state.bankLobbied) || fbiBlocked;
  if (state.apLeft <= 0 || blocked) return;
  const ownerId = state.drugstoreOwners[p.districtId];
  const ownsHere = ownerId === p.id, allyStore = ownerId !== undefined && areAllies(p.id, ownerId);
  const atWall = p.districtId === 'wall', atCasino = p.districtId === 'casino_row';
  if (!ownsHere && !allyStore && !atWall && !atCasino) return;
  if (p.dirtyCash <= 0) return;

  finalizeTradeSessionIfOpen();
  const limit = 200 + (hasLt(p, 'consigliere') ? 100 : 0) + (p.donId === 'sterling' ? 50 : 0) + (atCasino ? 100 : 0);
  const gross = Math.min(p.dirtyCash, limit);
  const feeRate = ownsHere ? 0 : allyStore ? 0.05 : atCasino ? 0.10 : getWallBankFeeRate(p);
  const cleanGain = Math.floor(gross * (1 - feeRate));
  p.dirtyCash -= gross; p.cleanCash += cleanGain; state.apLeft--;
  spawnMapFx(p.districtId, `🏦 RỬA +$${cleanGain} SẠCH`, '#f2d26b');
  logEvent(`🏦 ${p.name} rửa $${gross} → $${cleanGain} Tiền Sạch tại ${getDistrict(p.districtId).name}.`, 'market');
  renderAll();
}

function actionBribe() {
  const p = getActivePlayer(), { cost, reduction } = getBribeInfo(p);
  if (state.apLeft <= 0 || p.heat <= 0 || p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen(); p.dirtyCash -= cost; p.heat = Math.max(0, p.heat - reduction); state.apLeft--;
  spawnMapFx(p.districtId, `🕵️ HỐI LỘ -${reduction} HEAT`, '#4ea8de');
  logEvent(`🕵️ ${p.name} hối lộ cảnh sát (-$${cost}, giảm ${reduction} Heat).`, 'combat');
  renderAll();
}

function actionTipOff(targetPlayerId) {
  const p = getActivePlayer(), target = state.players[targetPlayerId], cost = getTipOffCost(p);
  if (!target || target.id === p.id || state.apLeft <= 0 || p.dirtyCash < cost) return;
  finalizeTradeSessionIfOpen(); p.dirtyCash -= cost;
  const extra = (p.donId === 'bellini' && target.donId === 'moretti' ? 1 : 0) + (p.districtId === 'courthouse' ? 1 : 0);
  target.heat = Math.min(MAX_HEAT, target.heat + 2 + extra);
  if (p.districtId !== 'city_hall') p.heat = Math.min(MAX_HEAT, p.heat + 1);
  state.apLeft--;
  spawnMapFx(target.districtId, `☎️ BỊ CHỈ ĐIỂM! +${2 + extra}H`, '#ff595e');
  logEvent(`☎️ ${p.name} chỉ điểm ${target.name} (+${2 + extra} Heat)!`, 'combat');
  renderAll();
}

// =========================================================
// SMART MAFIA AI BOT (ECONOMY + TURF WAR + POLITICS)
// =========================================================
function runBotTurn(bot) {
  const stepDelay = 500;
  function executeNextBotAP() {
    if (state.apLeft <= 0) {
      finalizeTradeSessionIfOpen(); state.isAnimatingBot = false; endPlayerTurn(); return;
    }

    const stats = getGangStats(bot);
    if (bot.debt > 0 && bot.dirtyCash >= bot.debt + 50) actionRepayLoan();
    if (bot.soldiers < 22 && bot.dirtyCash >= getSoldierHireCost(bot) + 140) actionRecruitSoldiers();
    if (bot.lieutenants.length < MAX_LIEUTENANTS && bot.dirtyCash >= 340) {
      const avail = LIEUTENANTS.filter((l) => !hasLt(bot, l.id) && bot.dirtyCash >= l.cost + 120);
      if (avail.length > 0) actionRecruitLieutenant(avail[randInt(0, avail.length - 1)].id);
    }
    if (bot.cargoUpgrades < MAX_CARGO_UPGRADES && bot.dirtyCash >= 360) actionUpgradeCargo();

    const bribe = getBribeInfo(bot);
    if (bot.heat >= 6 && bot.dirtyCash >= bribe.cost) { actionBribe(); setTimeout(executeNextBotAP, stepDelay); return; }

    // Bot Turf War if district is unowned or weakly defended
    const curOwner = state.districtControl[bot.districtId];
    if (curOwner !== bot.id && (curOwner === undefined || !areAllies(bot.id, curOwner)) && bot.soldiers >= 14 && bot.heat <= 5 && Math.random() < 0.3) {
      actionTurfWar(); setTimeout(executeNextBotAP, stepDelay); return;
    }

    // Bot Hijack
    const rivalsHere = state.players.filter((pl) => pl.id !== bot.id && !areAllies(bot.id, pl.id) && pl.districtId === bot.districtId && (getCargoCount(pl) >= 2 || pl.dirtyCash >= 160));
    if (rivalsHere.length > 0 && bot.heat <= 5) {
      const target = rivalsHere.find((r) => stats.atk + getCounterBonus(bot, r) >= getGangStats(r).def + 1);
      if (target && Math.random() < 0.45) { actionHijack(target.id); setTimeout(executeNextBotAP, stepDelay); return; }
    }

    // Bot Launder
    const ownerId = state.drugstoreOwners[bot.districtId];
    const canLaunder = !(state.currentHeadline?.blockLaunder && !state.bankLobbied) && (ownerId === bot.id || (ownerId !== undefined && areAllies(bot.id, ownerId)) || bot.districtId === 'wall' || bot.districtId === 'casino_row');
    if (canLaunder && bot.dirtyCash >= 240 && (state.round >= state.maxRounds - 4 || bot.dirtyCash >= 400)) {
      actionLaunder(); setTimeout(executeNextBotAP, stepDelay); return;
    }

    // Bot Drugstore
    if (state.round <= state.maxRounds - 4 && bot.drugstores.length < 2 && state.drugstoreOwners[bot.districtId] === undefined && bot.dirtyCash >= getDrugstoreCost() + 100) {
      actionOpenDrugstore(); setTimeout(executeNextBotAP, stepDelay); return;
    }

    // Bot Trade
    const cargo = getCargoCount(bot);
    let worthSelling = false, worthBuying = false;
    GOODS.forEach((g) => {
      const ep = getEffectiveUnitPrice(bot, bot.districtId, g.id), mid = (g.baseMin + g.baseMax) / 2;
      if (bot.inventory[g.id] > 0 && getTradeLock(bot.id, bot.districtId, g.id) !== 'buy' && (ep.sell >= (bot.avgCost[g.id] || mid) * 1.1 || ep.sell >= mid * 1.06 || state.round === state.maxRounds)) worthSelling = true;
      if (state.round < state.maxRounds && cargo < stats.maxCargo && getTradeLock(bot.id, bot.districtId, g.id) !== 'sell' && state.districtStock[bot.districtId][g.id] > 0 && ep.buy <= mid * 0.92 && bot.dirtyCash >= ep.buy) worthBuying = true;
    });

    if (worthSelling || worthBuying) {
      actionStartTradeSession();
      GOODS.forEach((g) => {
        const ep = getEffectiveUnitPrice(bot, bot.districtId, g.id), mid = (g.baseMin + g.baseMax) / 2;
        if (bot.inventory[g.id] > 0 && (ep.sell >= (bot.avgCost[g.id] || mid) * 1.1 || ep.sell >= mid * 1.04 || state.round === state.maxRounds)) actionSellGood(g.id, Math.min(bot.inventory[g.id], 4));
      });
      if (state.round < state.maxRounds) {
        const cands = GOODS.map((g) => ({ g, discount: (((g.baseMin + g.baseMax) / 2) - getEffectiveUnitPrice(bot, bot.districtId, g.id).buy) / ((g.baseMin + g.baseMax) / 2) }))
          .filter((c) => c.discount > 0.05 && state.districtStock[bot.districtId][c.g.id] > 0 && (bot.heat + c.g.heat <= 7 || c.g.heat === 0))
          .sort((a, b) => b.discount - a.discount);
        for (const c of cands) { const qty = Math.min(getMaxBuyableQty(bot, bot.districtId, c.g.id), 3); if (qty > 0) actionBuyGood(c.g.id, qty); }
      }
      finalizeTradeSessionIfOpen(); renderAll(); setTimeout(executeNextBotAP, stepDelay); return;
    }

    // Bot Move
    let bestDistrict = null, bestScore = -Infinity;
    const current = getDistrict(bot.districtId);
    DISTRICTS.forEach((d) => {
      if (d.id === bot.districtId) return;
      const taxi = current.neighbors.includes(d.id) || hasFreeTaxi(bot) ? 0 : 20;
      if (bot.dirtyCash < taxi) return;
      let score = -taxi;
      if (state.patrolDistricts.includes(d.id) && bot.heat >= 4) score -= 45;
      GOODS.forEach((g) => {
        if (bot.inventory[g.id] > 0) score += getEffectiveUnitPrice(bot, d.id, g.id).sell * bot.inventory[g.id] * 0.65;
        if (state.round < state.maxRounds && getCargoCount(bot) < stats.maxCargo && state.districtStock[d.id][g.id] > 0) {
          const mid = (g.baseMin + g.baseMax) / 2, buy = getEffectiveUnitPrice(bot, d.id, g.id).buy;
          if (buy < mid) score += (mid - buy) * Math.min(state.districtStock[d.id][g.id], 2);
        }
      });
      if (score > bestScore) { bestScore = score; bestDistrict = d.id; }
    });

    if (bestDistrict) { actionMove(bestDistrict); setTimeout(executeNextBotAP, stepDelay + 120); }
    else { state.apLeft = 0; executeNextBotAP(); }
  }
  executeNextBotAP();
}

// =========================================================
// RENDERING
// =========================================================
function renderAll() {
  const p = getActivePlayer();
  const locked = p.isBot || state.isAnimatingBot;
  const stats = getGangStats(p);
  const arch = getDonArchetype(p.donId);

  // Top HUD
  document.getElementById('hudDonPortrait').innerHTML = getDonPortraitHTML(p.donId);
  const activeEl = document.getElementById('activePlayerDisplay');
  activeEl.textContent = p.name + (p.isBot ? ' (AI)' : '');
  activeEl.style.color = p.color;
  document.getElementById('roundDisplay').textContent = `${formatCalendarDate(state.round, state.maxRounds)} · ${isEn() ? ERAS[state.currentEra].badgeEn : ERAS[state.currentEra].badge}`;
  document.getElementById('hudPowerSummary').textContent = `${arch.roleTag} · ⚔️${stats.atk} 🛡️${stats.def} 🧠${stats.int} · 🏴${stats.controlled}/12`;

  document.getElementById('hudCleanCash').textContent = `$${p.cleanCash}`;
  document.getElementById('hudDirtyCash').textContent = `$${p.dirtyCash}`;
  document.getElementById('hudSoldiersVal').textContent = p.soldiers;
  const heatEl = document.getElementById('hudHeatVal');
  heatEl.textContent = `${p.heat}/10`;
  heatEl.style.color = p.heat >= 5 ? '#ff595e' : '#f0e8da';

  document.querySelectorAll('#apPips .pip').forEach((pip, idx) => pip.classList.toggle('active', idx < state.apLeft));
  document.getElementById('btnEndTurn').disabled = locked;

  const allyPill = document.getElementById('allyStatusPill');
  const al = getPlayerAlliance(p.id);
  if (al) { allyPill.textContent = `🤝 ${getAllyPlayer(p.id).name} (${al.expiresRound - state.round + 1}th)`; allyPill.classList.remove('hidden'); }
  else allyPill.classList.add('hidden');

  const badgeCrew = document.getElementById('badgeCrew');
  badgeCrew.textContent = p.lieutenants.length;
  badgeCrew.classList.toggle('hidden', p.lieutenants.length === 0);

  const rivalsHere = state.players.filter((pl) => pl.id !== p.id && !areAllies(p.id, pl.id) && pl.districtId === p.districtId);
  const badgeCombat = document.getElementById('badgeCombat');
  badgeCombat.textContent = rivalsHere.length;
  badgeCombat.classList.toggle('hidden', rivalsHere.length === 0);

  // Bottom Dock
  const curDist = getDistrict(p.districtId);
  document.getElementById('dockDistrictName').textContent = dName(curDist);
  document.getElementById('dockBtnTurf').disabled = locked || state.apLeft <= 0 || state.districtControl[p.districtId] === p.id;
  document.getElementById('dockBtnHijack').disabled = locked || state.apLeft <= 0 || rivalsHere.length === 0;
  document.getElementById('dockBtnRumor').disabled = locked || state.rumorTriggeredThisRound;

  if (state.currentHeadline) {
    document.getElementById('tickerHeadline').textContent = `${state.currentHeadline.title} — ${state.currentHeadline.desc}`;
    document.getElementById('headlineTitle').textContent = state.currentHeadline.title;
    document.getElementById('headlineDesc').textContent = state.currentHeadline.desc;
    document.getElementById('newsDateDisplay').textContent = `${formatCalendarDate(state.round, state.maxRounds)} · ${T('CHU KỲ', 'REGIME')}: ${(isEn() ? state.marketRegime.nameEn : state.marketRegime.name).toUpperCase()}`;
  }

  document.getElementById('macroRegime').textContent = isEn() ? state.marketRegime.nameEn : state.marketRegime.name;
  document.getElementById('macroFederal').textContent = `${'★'.repeat(state.federalLevel)}${'☆'.repeat(5 - state.federalLevel)} (${state.federalLevel}/5)`;
  document.getElementById('macroBankFee').textContent = `${Math.round(getWallBankFeeRate(p) * 100)}%`;
  document.getElementById('macroPatrol').textContent = state.patrolDistricts.map((id) => dName(getDistrict(id))).join(', ') || T('Không có', 'None');

  renderPolitics(p, locked);
  renderContractHUD(p, locked);
  renderMap(p, locked);
  syncDynamicWorldEntities();
  renderMarket(p, locked);
  renderOffice(p, locked);
  renderCrew(p, locked);
  renderRivalIntel(p, locked);
  renderLog();
  if (!state.gameOver && !state.isAnimatingBot) saveGameToStorage(true);
}

function renderContractHUD(p, locked) {
  const box = document.getElementById('contractFloatingCard');
  if (!box) return;
  const c = state.activeContract;
  if (!c) { box.classList.add('hidden'); return; }
  box.classList.remove('hidden');
  document.getElementById('contractTitle').textContent = c.title;
  document.getElementById('contractDesc').textContent = `${c.desc} (Thưởng +$${c.rewardClean} Sạch, +${c.rewardSoldiers} quân)`;
  let canClaim = false;
  if (c.type === 'deliver') canClaim = p.districtId === c.targetDistrictId && (p.inventory[c.goodId] || 0) >= c.qty;
  else if (c.type === 'control') canClaim = state.districtControl[c.targetDistrictId] === p.id;
  const btn = document.getElementById('btnClaimContract');
  btn.disabled = locked || !canClaim;
  btn.textContent = canClaim ? '✅ Bàn giao ngay!' : `Hạn: T${c.expiresRound}`;
}

function renderPolitics(p, locked) {
  document.getElementById('politicsDiscountNote').textContent = p.donId === 'bellini' ? '🏛️ Don Bellini: Giảm -30% chi phí!' : 'Giá chuẩn (1 AP)';
  const cMayor = getPoliticsCost(p, 120), cPress = getPoliticsCost(p, 100), cPol = getPoliticsCost(p, 110), cBank = getPoliticsCost(p, 90), cAmn = getPoliticsCost(p, 160);
  document.getElementById('polMayorCost').textContent = state.mayorBribedNoRaid ? '✔ Đã mua tháng này' : `$${cMayor} · Hủy Raid & -1★ Liên bang`;
  document.getElementById('btnPolMayor').disabled = locked || state.apLeft <= 0 || state.mayorBribedNoRaid || p.dirtyCash < cMayor;

  document.getElementById('polPressCost').textContent = `$${cPress} · Bơm giá +35% 1 mặt hàng`;
  document.getElementById('btnPolPress').disabled = locked || state.apLeft <= 0 || p.dirtyCash < cPress;

  document.getElementById('polPoliceCost').textContent = `$${cPol} · Tuần tra + 3 Heat lên địch`;
  document.getElementById('btnPolPolice').disabled = locked || state.apLeft <= 0 || p.dirtyCash < cPol;

  document.getElementById('polBankCost').textContent = state.bankLobbied ? '✔ Đã vận động tháng này' : `$${cBank} · Mở khóa & giảm 50% phí rửa`;
  document.getElementById('btnPolBank').disabled = locked || state.apLeft <= 0 || state.bankLobbied || p.dirtyCash < cBank;

  document.getElementById('polAmnestyCost').textContent = `$${cAmn} · Xóa 5 Heat (và -3 Heat Đồng minh)`;
  document.getElementById('btnPolAmnesty').disabled = locked || state.apLeft <= 0 || p.heat <= 0 || p.dirtyCash < cAmn;

  // Election Victory 3-Stage Chain
  const elBtn = document.getElementById('btnPolElection');
  const elTitle = document.getElementById('polElectionTitle');
  const elCostLbl = document.getElementById('polElectionCost');
  if (elBtn && elTitle && elCostLbl) {
    if (p.electionStage >= 3) {
      elTitle.textContent = T('👑 Đã Dựng Thị Trưởng!', '👑 Puppet Mayor Installed!');
      elCostLbl.textContent = T('Hoàn thành 3/3', 'Completed 3/3');
      elBtn.disabled = true;
    } else {
      const nextSt = ELECTION_STAGES[p.electionStage];
      const cost = getPoliticsCost(p, nextSt.baseCost);
      elTitle.textContent = `🗳️ ${isEn() ? nextSt.nameEn : nextSt.name}`;
      elCostLbl.textContent = `1 AP · $${cost} (${T('Thắng sớm khi đủ 3/3', 'Instant Win at 3/3')})`;
      elBtn.disabled = locked || state.apLeft <= 0 || p.dirtyCash < cost;
    }
  }
}

function renderMap(activePlayer, locked) {
  if (window.City3D && state) {
    window.City3D.syncLabels(state, activePlayer, DISTRICTS, getDonArchetype, areAllies, hasFreeTaxi, locked);
    if (window.City3D.syncOverlay) window.City3D.syncOverlay(state, DISTRICTS, GOODS);
  }
}

function renderMarket(p, locked) {
  const viewDistrictId = state.inspectedDistrictId || p.districtId;
  const isRemote = viewDistrictId !== p.districtId;
  const dist = getDistrict(viewDistrictId);
  const isPatrolled = state.patrolDistricts.includes(viewDistrictId);
  const stats = getGangStats(p);

  document.getElementById('tabDistrictView').classList.toggle('active', state.marketViewMode === 'district');
  document.getElementById('tabMatrixView').classList.toggle('active', state.marketViewMode === 'matrix');
  document.getElementById('districtMarketView').classList.toggle('hidden', state.marketViewMode !== 'district');
  document.getElementById('matrixMarketView').classList.toggle('hidden', state.marketViewMode !== 'matrix');

  if (state.marketViewMode === 'matrix') {
    document.getElementById('marketDistrictName').textContent = T('SOI GIÁ 8 MẶT HÀNG · 12 QUẬN', '8 GOODS · 12-DISTRICT MATRIX');
    document.getElementById('marketDistrictPerk').textContent = T('Bấm tên quận để soi chi tiết, hoặc bấm "Đi" để lái xe sang ngay.', 'Click any district to scout, or click "Go" to travel there.');
    renderPriceMatrix(p, locked);
    return;
  }

  const turfOwner = state.districtControl[viewDistrictId] !== undefined ? state.players[state.districtControl[viewDistrictId]].name : T('Chưa có chủ', 'Unclaimed');
  document.getElementById('marketDistrictName').textContent = `${dName(dist)}${isPatrolled ? ' 🚓' : ''}${isRemote ? T(' [ĐANG SOI]', ' [SCOUTING]') : ''}`;
  document.getElementById('marketDistrictPerk').textContent = `${dPerk(dist)} · 🏴 ${T('Kiểm soát', 'Control')}: ${turfOwner}`;

  const inspectBanner = document.getElementById('inspectBanner');
  if (isRemote) {
    inspectBanner.classList.remove('hidden');
    const taxiCost = getDistrict(p.districtId).neighbors.includes(viewDistrictId) || hasFreeTaxi(p) ? 0 : 20;
    const btnMove = document.getElementById('btnMoveToInspected');
    btnMove.textContent = taxiCost > 0 ? `🚕 Taxi đến ${dist.name} (1 AP · $20)` : `🚗 Lái xe đến ${dist.name} (1 AP · Miễn phí)`;
    btnMove.disabled = locked || state.apLeft <= 0 || p.dirtyCash < taxiCost;
  } else inspectBanner.classList.add('hidden');

  const badge = document.getElementById('tradeSessionBadge'), btnStart = document.getElementById('btnStartTrade'), btnEnd = document.getElementById('btnEndTrade');
  if (isRemote) { badge.textContent = '👁 Chế độ soi giá từ xa'; badge.classList.remove('active'); btnStart.classList.remove('hidden'); btnEnd.classList.add('hidden'); btnStart.disabled = true; }
  else if (state.inTradeSession) { badge.textContent = '🟢 ĐANG MỞ PHIÊN (Trượt giá ±5% · 1 chiều/tháng)'; badge.classList.add('active'); btnStart.classList.add('hidden'); btnEnd.classList.remove('hidden'); btnEnd.disabled = locked; }
  else { badge.textContent = 'Phiên giao dịch: 1 AP (Phí cò ~10%)'; badge.classList.remove('active'); btnStart.classList.remove('hidden'); btnEnd.classList.add('hidden'); btnStart.disabled = locked || state.apLeft <= 0; }

  const ownerId = state.drugstoreOwners[viewDistrictId];
  const bonusNote = document.getElementById('drugstoreBonusNote');
  if (ownerId === p.id) { bonusNote.textContent = '✚ Tiệm nhà: Mua 92% / Bán 106%'; bonusNote.style.color = '#7ae5a8'; }
  else if (ownerId !== undefined && areAllies(p.id, ownerId)) { bonusNote.textContent = '🤝 Tiệm đồng minh: Mua 96% / Bán 102%'; bonusNote.style.color = '#7ae5a8'; }
  else { bonusNote.textContent = 'Quận thường: Mua 104% / Bán 94%'; bonusNote.style.color = '#a69884'; }

  const cargo = getCargoCount(p);
  const upCost = getCargoUpgradeCost(p);
  document.getElementById('cargoDisplay').textContent = `${cargo} / ${stats.maxCargo}`;
  const btnUp = document.getElementById('btnUpgradeCargo');
  btnUp.textContent = p.cargoUpgrades >= MAX_CARGO_UPGRADES ? '🚚 Xe tối đa' : `🚚 +5 ô ($${upCost})`;
  btnUp.disabled = locked || p.cargoUpgrades >= MAX_CARGO_UPGRADES || p.dirtyCash < upCost;

  const tbody = document.getElementById('marketBody');
  tbody.innerHTML = '';
  GOODS.forEach((g) => {
    const ep = getEffectiveUnitPrice(p, viewDistrictId, g.id), prev = state.prevPrices[viewDistrictId]?.[g.id];
    const stock = state.districtStock[viewDistrictId][g.id], owned = p.inventory[g.id], avgCost = p.avgCost[g.id] || 0;
    let deltaHtml = '<span class="price-delta flat">—</span>';
    if (prev) { const pct = Math.round(((ep.base - prev) / prev) * 100); deltaHtml = pct > 0 ? `<span class="price-delta up">▲+${pct}%</span>` : pct < 0 ? `<span class="price-delta down">▼${pct}%</span>` : '<span class="price-delta flat">0%</span>'; }
    let costNoteHtml = '';
    if (owned > 0 && avgCost > 0) { const diff = ep.sell - avgCost; costNoteHtml = `<span class="avg-cost-note">$${avgCost} (<span class="${diff >= 0 ? 'profit-pos' : 'profit-neg'}">${diff >= 0 ? '+' : ''}${diff}</span>)</span>`; }

    const qty = Math.max(1, state.orderQty[g.id] || 1), maxBuy = getMaxBuyableQty(p, viewDistrictId, g.id);
    const buyQuote = quoteOrder(p, viewDistrictId, g.id, 'buy', qty), sellQuote = quoteOrder(p, viewDistrictId, g.id, 'sell', Math.min(qty, Math.max(1, owned)));
    const canTradeHere = !locked && !isRemote && state.inTradeSession;
    const tradeLock = getTradeLock(p.id, viewDistrictId, g.id), buyLocked = tradeLock === 'sell', sellLocked = tradeLock === 'buy';
    const canBuyCustom = canTradeHere && !buyLocked && maxBuy > 0 && buyQuote.total <= p.dirtyCash && qty <= stock && qty <= (stats.maxCargo - cargo);
    const canSellCustom = canTradeHere && !sellLocked && owned > 0;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><div class="good-name"><span class="good-dot" style="background:${g.color}"></span><div><div>${gShort(g)}</div><span class="heat-tag ${g.heat === 0 ? 'safe' : ''}">${g.heat === 0 ? '0H' : '+' + g.heat + 'H'}</span></div></div></td>
      <td class="price-cell">${ep.buy}/${ep.sell}${deltaHtml}</td>
      <td><span class="stock-pill ${stock === 0 ? 'out' : stock <= 2 ? 'low' : ''}">${stock}</span></td>
      <td><span class="qty-badge">${owned}</span>${costNoteHtml}${buyLocked ? `<span class="avg-cost-note">🔒${T('Bán', 'Sold')}</span>` : sellLocked ? `<span class="avg-cost-note">🔒${T('Mua', 'Bought')}</span>` : ''}</td>
      <td class="right"><div class="qty-order-box">
        <div class="qty-stepper"><button data-step="-1" data-good="${g.id}" ${locked ? 'disabled' : ''}>−</button><input type="number" class="qty-input" min="1" max="24" value="${qty}" data-good="${g.id}" ${locked ? 'disabled' : ''} /><button data-step="1" data-good="${g.id}" ${locked ? 'disabled' : ''}>+</button></div>
        <button class="btn-mini buy" data-act="buyQty" data-good="${g.id}" ${canBuyCustom ? '' : 'disabled'}>${T('M', 'B')} $${buyQuote.total}</button>
        <button class="btn-mini sell" data-act="sellQty" data-good="${g.id}" ${canSellCustom ? '' : 'disabled'}>${T('B', 'S')} $${sellQuote.total}</button>
        <button class="btn-mini buy" data-act="buyMax" data-good="${g.id}" ${canTradeHere && !buyLocked && maxBuy > 0 ? '' : 'disabled'}>Max</button>
        <button class="btn-mini sell" data-act="sellAll" data-good="${g.id}" ${canSellCustom ? '' : 'disabled'}>${T('Hết', 'All')}</button>
      </div></td>`;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button[data-step]').forEach((b) => b.addEventListener('click', () => { state.orderQty[b.dataset.good] = Math.max(1, Math.min(24, (state.orderQty[b.dataset.good] || 1) + Number(b.dataset.step))); renderMarket(p, locked); }));
  tbody.querySelectorAll('input.qty-input').forEach((inp) => inp.addEventListener('change', () => { const v = parseInt(inp.value, 10); state.orderQty[inp.dataset.good] = isNaN(v) ? 1 : Math.max(1, Math.min(24, v)); renderMarket(p, locked); }));
  tbody.querySelectorAll('button[data-act]').forEach((b) => b.addEventListener('click', () => {
    const gId = b.dataset.good, act = b.dataset.act, qty = state.orderQty[gId] || 1;
    if (act === 'buyQty') actionBuyGood(gId, qty);
    else if (act === 'buyMax') actionBuyGood(gId, getMaxBuyableQty(p, p.districtId, gId));
    else if (act === 'sellQty') actionSellGood(gId, qty);
    else if (act === 'sellAll') actionSellGood(gId, p.inventory[gId]);
  }));
}

function renderPriceMatrix(p, locked) {
  document.getElementById('matrixHeadRow').innerHTML = `<th>${T('Quận', 'District')}</th>` + GOODS.map((g) => `<th>${gShort(g)}</th>`).join('') + `<th class="right">${T('Đi', 'Go')}</th>`;
  const tbody = document.getElementById('matrixBody'); tbody.innerHTML = '';
  const minMax = {};
  GOODS.forEach((g) => { const vals = DISTRICTS.map((d) => state.prices[d.id][g.id]); minMax[g.id] = { min: Math.min(...vals), max: Math.max(...vals) }; });
  const currentDist = getDistrict(p.districtId);

  DISTRICTS.forEach((d) => {
    const isHere = d.id === p.districtId, taxiCost = currentDist.neighbors.includes(d.id) || hasFreeTaxi(p) ? 0 : 20;
    const cellsHtml = GOODS.map((g) => {
      const price = state.prices[d.id][g.id], stock = state.districtStock[d.id][g.id];
      const cls = price === minMax[g.id].min ? 'matrix-cell-buy' : price === minMax[g.id].max ? 'matrix-cell-sell' : '';
      return `<td class="${cls}">$${price}<span class="matrix-stock">(${stock})</span></td>`;
    }).join('');
    const actionHtml = isHere ? `<span class="muted">${T('Đây', 'Here')}</span>` : `<button class="btn-mini buy" data-move="${d.id}" ${locked || state.apLeft <= 0 || p.dirtyCash < taxiCost ? 'disabled' : ''}>${taxiCost > 0 ? '$20' : T('Đi', 'Go')}</button>`;
    const tr = document.createElement('tr');
    if (isHere) tr.className = 'matrix-row-here';
    tr.innerHTML = `<td><span style="cursor:pointer;text-decoration:underline" data-inspect="${d.id}">${dName(d)}</span>${state.drugstoreOwners[d.id] === p.id ? ' <span style="color:#7ae5a8">✚</span>' : ''}${state.patrolDistricts.includes(d.id) ? '🚓' : ''}${state.districtControl[d.id] === p.id ? '🏴' : ''}</td>${cellsHtml}<td class="right">${actionHtml}</td>`;
    tbody.appendChild(tr);
  });
  tbody.querySelectorAll('[data-inspect]').forEach((el) => el.addEventListener('click', () => { state.inspectedDistrictId = el.dataset.inspect === p.districtId ? null : el.dataset.inspect; state.marketViewMode = 'district'; renderAll(); }));
  tbody.querySelectorAll('button[data-move]').forEach((b) => b.addEventListener('click', () => actionMove(b.dataset.move)));
}

function renderOffice(p, locked) {
  const stats = getGangStats(p), arch = getDonArchetype(p.donId);
  document.getElementById('officeDonPortrait').innerHTML = getDonPortraitHTML(p.donId);
  document.getElementById('officeDonName').textContent = `${p.name} — ${arch.title}`;
  document.getElementById('officeScoreLine').textContent = `Điểm: $${getPlayerScore(p)} · Tiệm: ${p.drugstores.length}/${MAX_DRUGSTORES_PER_PLAYER} · Quận: ${stats.controlled}/12`;
  document.getElementById('officeTraitBadge').textContent = `${arch.roleTag}: ${arch.traitDesc}`;

  document.getElementById('cleanCashVal').textContent = `$${p.cleanCash}`;
  document.getElementById('dirtyCashVal').textContent = `$${p.dirtyCash}`;
  document.getElementById('statAtk').textContent = stats.atk;
  document.getElementById('statDef').textContent = stats.def;
  document.getElementById('statInt').textContent = stats.int;
  document.getElementById('statPower').textContent = stats.power;

  document.getElementById('debtVal').textContent = `$${p.debt}`;
  document.getElementById('btnBorrow').disabled = locked || p.debt > 0;
  document.getElementById('btnRepay').disabled = locked || p.debt <= 0 || p.dirtyCash <= 0;

  document.getElementById('heatVal').textContent = `${p.heat} / ${MAX_HEAT}`;
  document.getElementById('heatBarFill').style.width = `${(p.heat / MAX_HEAT) * 100}%`;
  const raidProb = getRaidProbability(p), raidEl = document.getElementById('raidChanceText');
  raidEl.textContent = (state.currentHeadline?.noRaid || state.mayorBribedNoRaid) ? 'Không Raid tháng này' : raidProb === 0 ? 'An toàn (Raid ≥ 5)' : `⚠ Raid: ${raidProb}%`;
  raidEl.classList.toggle('danger', raidProb > 0);

  const storeCost = getDrugstoreCost();
  document.getElementById('drugstoreCostLabel').textContent = `1 AP · $${storeCost} (${p.drugstores.length}/${MAX_DRUGSTORES_PER_PLAYER})`;
  document.getElementById('btnOpenDrugstore').disabled = locked || state.apLeft <= 0 || state.drugstoreOwners[p.districtId] !== undefined || p.drugstores.length >= MAX_DRUGSTORES_PER_PLAYER || p.dirtyCash < storeCost;

  const ownerId = state.drugstoreOwners[p.districtId], ownsHere = ownerId === p.id, allyStore = ownerId !== undefined && areAllies(p.id, ownerId), atWall = p.districtId === 'wall', atCasino = p.districtId === 'casino_row';
  const blocked = state.currentHeadline?.blockLaunder && !state.bankLobbied;
  const cap = 200 + (hasLt(p, 'consigliere') ? 100 : 0) + (p.donId === 'sterling' ? 50 : 0) + (atCasino ? 100 : 0);
  document.getElementById('launderCostLabel').textContent = blocked ? 'Bị khóa (Thanh tra)' : ownsHere ? `1 AP · $${cap} (0%)` : allyStore ? `1 AP · $${cap} (5%)` : atCasino ? `1 AP · $${cap} (10% Sòng)` : atWall ? `1 AP · $${cap} (${Math.round(getWallBankFeeRate(p) * 100)}%)` : 'Cần ở Tiệm / Tài Chính / Sòng Bạc';
  document.getElementById('btnLaunder').disabled = locked || state.apLeft <= 0 || blocked || (!ownsHere && !allyStore && !atWall && !atCasino) || p.dirtyCash <= 0;

  const bribe = getBribeInfo(p);
  document.getElementById('bribeCostLabel').textContent = `1 AP · $${bribe.cost} (-${bribe.reduction}H)`;
  document.getElementById('btnBribe').disabled = locked || state.apLeft <= 0 || p.heat <= 0 || p.dirtyCash < bribe.cost;

  const ambushCost = getAmbushCost(p), myAmbushes = state.ambushes.filter((a) => a.ownerId === p.id), alreadyHere = myAmbushes.some((a) => a.districtId === p.districtId);
  document.getElementById('ambushCostLabel').textContent = alreadyHere ? 'Đã cài tại đây' : `1 AP · $${ambushCost} (${myAmbushes.length}/${MAX_AMBUSHES_PER_PLAYER})`;
  document.getElementById('btnSetAmbush').disabled = locked || state.apLeft <= 0 || alreadyHere || myAmbushes.length >= MAX_AMBUSHES_PER_PLAYER || p.dirtyCash < ambushCost;

  // 3 Early Victory Progress Bars
  const vicBox = document.getElementById('victoryTrackers');
  if (vicBox) {
    const tyTarget = getTycoonTargetClean(state.maxRounds);
    const corridor = isInConnectedCorridor(p.id, p.districtId);
    vicBox.innerHTML = `
      <div class="vic-row"><span>${T('💰 Trùm Kinh Tế:', '💰 Tycoon Victory:')}</span><strong>$${p.cleanCash} / $${tyTarget} ${T('Sạch', 'Clean')}</strong></div>
      <div class="vic-row"><span>${T('🏴 Bá Chủ (9/12 quận · 3th):', '🏴 Hegemony (9/12 · 3mo):')}</span><strong>${stats.controlled}/9 (${T('Chuỗi', 'Streak')} ${p.dominationStreak}/3)</strong></div>
      <div class="vic-row"><span>${T('🏛️ Bóng Ma Nghị Trường:', '🏛️ Puppet Mayor:')}</span><strong>${p.electionStage}/3 ${T('bước', 'stages')}</strong></div>
      ${corridor ? `<div class="vic-row" style="color:#7ae5a8"><span>${T('🛡️ Hành Lang An Toàn:', '🛡️ Safe Corridor:')}</span><strong>${T('Đang kích hoạt (+2 Thủ, -1 Heat)', 'Active (+2 DEF, -1 Heat)')}</strong></div>` : ''}
    `;
  }

  // 3-Branch District Facility Upgrades (only in controlled district)
  const facBox = document.getElementById('facilityGrid');
  if (facBox) {
    const ownsTurf = state.districtControl[p.districtId] === p.id;
    const curFac = state.districtFacilities[p.districtId];
    facBox.innerHTML = '';
    if (!ownsTurf) {
      facBox.innerHTML = `<div class="muted" style="font-size:0.75rem;grid-column:1/-1">${T(`Hãy chiếm quyền kiểm soát (🏴) ${dName(getDistrict(p.districtId))} để xây Cơ Sở Địa Bàn 3 nhánh.`, `Claim turf control (🏴) of ${dName(getDistrict(p.districtId))} to build 3-branch Turf Facilities.`)}</div>`;
    } else {
      Object.values(FACILITIES).forEach((f) => {
        const isBuilt = curFac && curFac.ownerId === p.id && curFac.type === f.id;
        const btn = document.createElement('button');
        btn.className = `action-btn ${isBuilt ? 'built-fac' : ''}`;
        btn.disabled = locked || isBuilt || state.apLeft <= 0 || p.dirtyCash < f.cost;
        btn.innerHTML = `<span class="a-icon">${f.icon}</span><span class="a-title">${isEn() ? f.nameEn : f.name}</span><span class="a-cost">${isBuilt ? T('✔ Đã xây', '✔ Built') : `1 AP · $${f.cost}`}</span>`;
        btn.title = isEn() ? f.descEn : f.desc;
        btn.addEventListener('click', () => actionBuildFacility(f.id));
        facBox.appendChild(btn);
      });
    }
  }

  // Automated Smuggling Routes UI
  const routeList = document.getElementById('smugglingRoutesList');
  if (routeList) {
    const myRoutes = state.smugglingRoutes.filter((r) => r.ownerId === p.id);
    routeList.innerHTML = myRoutes.length === 0
      ? `<div class="muted" style="font-size:0.74rem;margin-bottom:6px">${T(`Chưa có tuyến ngầm nào (Tối đa ${MAX_ROUTES_PER_PLAYER} tuyến · $${SMUGGLING_ROUTE_COST} + ${ROUTE_ESCORTS} đàn em).`, `No active routes (Max ${MAX_ROUTES_PER_PLAYER} · $${SMUGGLING_ROUTE_COST} + ${ROUTE_ESCORTS} soldiers).`)}</div>`
      : myRoutes.map((r) => {
          const g = GOODS.find((x) => x.id === r.goodId);
          return `<div class="route-item"><span>🚚 <strong>${dName(getDistrict(r.fromId))} → ${dName(getDistrict(r.toId))}</strong> (${gShort(g)})</span><button class="btn-mini betray" data-del-route="${r.id}" ${locked ? 'disabled' : ''}>${T('Hủy', 'Stop')}</button></div>`;
        }).join('');
    routeList.querySelectorAll('[data-del-route]').forEach((b) => b.addEventListener('click', () => actionRemoveSmugglingRoute(b.dataset.delRoute)));
    const btnAddRt = document.getElementById('btnCreateRoute');
    if (btnAddRt) btnAddRt.disabled = locked || myRoutes.length >= MAX_ROUTES_PER_PLAYER || p.dirtyCash < SMUGGLING_ROUTE_COST || p.soldiers < ROUTE_ESCORTS + 2;
  }
}

function renderCrew(p, locked) {
  const stats = getGangStats(p);
  const hireCost = getSoldierHireCost(p);
  document.getElementById('crewSoldiersVal').textContent = `${p.soldiers} / ${MAX_SOLDIERS} tên`;
  document.getElementById('crewSoldiersSub').textContent = `Lương đàn em: $${stats.soldierUpkeep}/tháng · Dùng cho Chiến Tranh Băng Đảng & Chiếm Quận`;
  const btnSol = document.getElementById('btnRecruitSoldiers');
  btnSol.textContent = p.soldiers >= MAX_SOLDIERS ? 'Quân số tối đa' : `+5 Đàn Em ($${hireCost})`;
  btnSol.disabled = locked || p.soldiers >= MAX_SOLDIERS || p.dirtyCash < hireCost;

  document.getElementById('crewCountLabel').textContent = `${p.lieutenants.length}/${MAX_LIEUTENANTS}`;
  document.getElementById('upkeepDisplay').textContent = `Lương tướng: $${stats.ltUpkeep}/tháng`;

  const rosterBox = document.getElementById('lieutenantRoster');
  rosterBox.innerHTML = '';
  if (p.lieutenants.length === 0) rosterBox.innerHTML = '<div class="muted" style="font-size:0.78rem">Chưa có Tướng Lĩnh nào.</div>';
  else {
    p.lieutenants.forEach((id) => {
      const lt = getLt(id);
      const card = document.createElement('div');
      card.className = 'roster-card';
      card.innerHTML = `<div><div class="roster-title">${lt.name}</div><div class="roster-sub">⚔️+${lt.atk} 🛡️+${lt.def} 🧠+${lt.int} · Lương $${lt.upkeep}/th — ${lt.perk}</div></div><button class="btn-mini" data-fire="${lt.id}" ${locked ? 'disabled' : ''}>Sa thải</button>`;
      rosterBox.appendChild(card);
    });
    rosterBox.querySelectorAll('button[data-fire]').forEach((b) => b.addEventListener('click', () => actionFireLieutenant(b.dataset.fire)));
  }

  const grid = document.getElementById('recruitList'); grid.innerHTML = '';
  LIEUTENANTS.forEach((lt) => {
    const hired = hasLt(p, lt.id), canHire = !locked && !hired && p.lieutenants.length < MAX_LIEUTENANTS && p.dirtyCash >= lt.cost;
    const card = document.createElement('div'); card.className = 'recruit-card';
    card.innerHTML = `<div><h4>${lt.name}</h4><div class="recruit-stats">⚔️+${lt.atk} 🛡️+${lt.def} 🧠+${lt.int} · $${lt.upkeep}/th</div><p class="recruit-perk">${lt.perk}</p></div><button class="btn ${hired ? 'btn-ghost' : 'btn-gold'}" data-hire="${lt.id}" ${canHire ? '' : 'disabled'}>${hired ? '✔ Đã thuê' : p.lieutenants.length >= MAX_LIEUTENANTS ? 'Đủ 3' : `Thuê $${lt.cost}`}</button>`;
    grid.appendChild(card);
  });
  grid.querySelectorAll('button[data-hire]').forEach((b) => b.addEventListener('click', () => actionRecruitLieutenant(b.dataset.hire)));
}

function renderRivalIntel(activePlayer, locked) {
  const rivalsHere = state.players.filter((pl) => pl.id !== activePlayer.id && !areAllies(activePlayer.id, pl.id) && pl.districtId === activePlayer.districtId);
  const btnHijack = document.getElementById('btnHijack');
  btnHijack.disabled = locked || state.apLeft <= 0 || rivalsHere.length === 0;
  btnHijack.textContent = rivalsHere.length > 0 ? `⚔️ Cướp Hàng (${rivalsHere.length} địch · 1 AP)` : '⚔️ Cướp (Cần cùng quận)';

  const btnTurf = document.getElementById('btnTurfWar');
  const curOwner = state.districtControl[activePlayer.districtId];
  btnTurf.disabled = locked || state.apLeft <= 0 || curOwner === activePlayer.id;
  btnTurf.textContent = curOwner === activePlayer.id ? '🏴 Đã kiểm soát quận này' : `🏴 Chiếm ${getDistrict(activePlayer.districtId).name} (1 AP)`;

  const list = document.getElementById('standingsList'); list.innerHTML = '';
  const hasSpy = hasLt(activePlayer, 'spymaster'), tipCost = getTipOffCost(activePlayer), myAlliance = getPlayerAlliance(activePlayer.id);
  const myArch = getDonArchetype(activePlayer.donId);
  const sorted = [...state.players].sort((a, b) => getPlayerScore(b) - getPlayerScore(a));

  sorted.forEach((pl, rank) => {
    const isSelf = pl.id === activePlayer.id, isAlly = areAllies(activePlayer.id, pl.id);
    const st = getGangStats(pl), arch = getDonArchetype(pl.donId), dist = getDistrict(pl.districtId), cargo = getCargoCount(pl);
    const sameDistrict = !isSelf && pl.districtId === activePlayer.districtId;
    const counterTag = !isSelf && myArch.counters === pl.donId ? '<span class="profit-pos"> · ⚡Bạn khắc chế</span>' : !isSelf && myArch.counteredBy === pl.donId ? '<span class="danger-text"> · ⚠Khắc chế bạn</span>' : '';

    let cargoDetail = `📦 Xe: <strong>${cargo}/${st.maxCargo}</strong> · 🔫 Đàn em: <strong>${pl.soldiers}</strong>`;
    if (isSelf || isAlly || hasSpy) {
      const items = GOODS.filter((g) => pl.inventory[g.id] > 0).map((g) => `${pl.inventory[g.id]} ${g.short}`);
      cargoDetail += items.length ? ` (${items.join(', ')})` : '';
    }

    const canAlly = !isSelf && !isAlly && !myAlliance && !getPlayerAlliance(pl.id) && activePlayer.dirtyCash >= ALLIANCE_COST;
    const card = document.createElement('div');
    card.className = `intel-card ${isSelf ? 'active-player' : isAlly ? 'ally-card' : ''}`;
    card.innerHTML = `
      <div class="intel-top">
        <div class="standing-left"><div class="don-portrait-mini">${getDonPortraitHTML(pl.donId)}</div><div><strong>#${rank + 1} ${pl.name}</strong> ${pl.isBot ? '<span class="muted">(AI)</span>' : ''}<div style="font-size:0.68rem;color:var(--text-muted)">${arch.roleTag}${counterTag}${isAlly ? ' · 🤝 Đồng minh' : ''}</div></div></div>
        <div class="standing-score">$${getPlayerScore(pl)}</div>
      </div>
      <div class="intel-stats-row"><span>📍 ${dist.name}</span><span>⚔️${st.atk} 🛡️${st.def} 🧠${st.int}</span><span>🔥${pl.heat}</span><span>🏴${st.controlled}</span><span>🏪${pl.drugstores.length}</span></div>
      <div class="intel-stats-row"><span>Sạch $${pl.cleanCash}</span><span>Bẩn $${pl.dirtyCash}</span>${pl.debt > 0 ? `<span class="danger-text">🦈-$${pl.debt}</span>` : ''}</div>
      <div class="intel-cargo-row">${cargoDetail}</div>
      ${isSelf ? '' : `<div class="intel-actions">
        ${isAlly ? `<button class="btn-mini betray" data-intel-betray="${pl.id}" ${locked ? 'disabled' : ''}>🗡️ Phản bội</button>`
          : `<button class="btn-mini buy" data-intel-ally="${pl.id}" ${!locked && canAlly ? '' : 'disabled'}>🤝 Liên minh ($${ALLIANCE_COST})</button>
             <button class="btn-mini sell" data-intel-hijack="${pl.id}" ${!locked && sameDistrict && state.apLeft > 0 ? '' : 'disabled'}>⚔️ Cướp</button>`}
        <button class="btn-mini" data-intel-tip="${pl.id}" ${!locked && state.apLeft > 0 && activePlayer.dirtyCash >= tipCost ? '' : 'disabled'}>☎️ Chỉ điểm ($${tipCost})</button>
        <button class="btn-mini" data-intel-scout="${pl.districtId}" ${locked ? 'disabled' : ''}>👁 Soi</button>
      </div>`}`;
    list.appendChild(card);
  });

  list.querySelectorAll('[data-intel-ally]').forEach((b) => b.addEventListener('click', () => actionProposeAlliance(Number(b.dataset.intelAlly))));
  list.querySelectorAll('[data-intel-betray]').forEach((b) => b.addEventListener('click', () => actionBetrayAlliance(Number(b.dataset.intelBetray))));
  list.querySelectorAll('[data-intel-hijack]').forEach((b) => b.addEventListener('click', () => actionHijack(Number(b.dataset.intelHijack))));
  list.querySelectorAll('[data-intel-tip]').forEach((b) => b.addEventListener('click', () => actionTipOff(Number(b.dataset.intelTip))));
  list.querySelectorAll('[data-intel-scout]').forEach((b) => b.addEventListener('click', () => { state.inspectedDistrictId = b.dataset.intelScout === activePlayer.districtId ? null : b.dataset.intelScout; state.marketViewMode = 'district'; openDrawer('market'); renderAll(); }));
}

function renderLog() {
  const box = document.getElementById('activityLog'); box.innerHTML = '';
  state.logs.filter((e) => state.logFilter === 'all' || (state.logFilter === 'combat' ? (e.type === 'combat' || e.type === 'raid') : (e.type === 'headline' || e.type === 'market'))).slice(0, 60).forEach((e) => {
    const div = document.createElement('div'); div.className = `log-entry ${e.type}`; div.textContent = `[T${e.round}] ${e.text}`; box.appendChild(div);
  });
}

function openHijackModal() {
  const p = getActivePlayer(), aStats = getGangStats(p), aAlly = getAllyPlayer(p.id), aAllyBonus = aAlly && aAlly.districtId === p.districtId ? 2 : 0;
  const container = document.getElementById('hijackTargets'); container.innerHTML = '';
  state.players.filter((pl) => pl.id !== p.id && !areAllies(p.id, pl.id) && pl.districtId === p.districtId).forEach((target) => {
    const tStats = getGangStats(target), storeDef = state.drugstoreOwners[target.districtId] === target.id ? 2 : 0;
    const tAlly = getAllyPlayer(target.id), tAllyBonus = tAlly && tAlly.districtId === target.districtId ? 2 : 0;
    const cBonus = getCounterBonus(p, target);
    const btn = document.createElement('button'); btn.className = 'btn btn-outline'; btn.style.textAlign = 'left';
    btn.innerHTML = `⚔️ <strong>${target.name}</strong> — Công: ${aStats.atk + aAllyBonus + cBonus}${cBonus ? ' (Khắc chế +2)' : ''} vs Thủ: ${tStats.def + storeDef + tAllyBonus} · Hàng: ${getCargoCount(target)} đv`;
    btn.addEventListener('click', () => actionHijack(target.id));
    container.appendChild(btn);
  });
  document.getElementById('hijackModal').classList.remove('hidden');
}

function showRoundSummaryModal(lines) {
  document.getElementById('summaryEyebrow').textContent = `KẾT THÚC ${formatCalendarDate(state.round, state.maxRounds)}`;
  document.getElementById('summaryTitle').textContent = state.round >= state.maxRounds ? 'BÁO CÁO THÁNG CUỐI' : `BÁO CÁO CUỐI THÁNG ${state.round}`;
  const body = document.getElementById('summaryBody'); body.innerHTML = '';
  lines.forEach((l) => { const d = document.createElement('div'); d.className = `summary-item ${l.type}`; d.innerHTML = l.html; body.appendChild(d); });
  document.getElementById('btnNextRound').textContent = state.round >= state.maxRounds ? '🏆 Xem Xếp Hạng Chung Cuộc' : `Sang Tháng ${state.round + 1} →`;
  document.getElementById('roundSummaryModal').classList.remove('hidden');
}

function showGameOver() {
  state.gameOver = true;
  const sorted = [...state.players].sort((a, b) => getPlayerScore(b) - getPlayerScore(a));
  if (state.earlyWinner) {
    document.getElementById('winnerTitle').textContent = `👑 ${state.earlyWinner.player.name.toUpperCase()} THẮNG SỚM!`;
  } else {
    document.getElementById('winnerTitle').textContent = `🏆 ${sorted[0].name.toUpperCase()} THỐNG TRỊ NEW VERBENA!`;
  }
  const lb = document.getElementById('finalLeaderboard'); lb.innerHTML = '';
  if (state.earlyWinner) {
    const banner = document.createElement('div');
    banner.className = 'summary-item launder';
    banner.innerHTML = `<strong>${state.earlyWinner.reason}</strong>`;
    lb.appendChild(banner);
  }
  sorted.forEach((pl, idx) => {
    const st = getGangStats(pl);
    const d = document.createElement('div'); d.className = 'summary-item';
    d.innerHTML = `<strong>#${idx + 1} ${pl.name}</strong> — <strong class="gold-text">$${getPlayerScore(pl)} điểm</strong><br/><span class="muted">Sạch $${pl.cleanCash} · 50% Bẩn $${Math.floor(pl.dirtyCash * 0.5)} · ${pl.drugstores.length} Tiệm · ${st.controlled} Quận · Uy Thế ${st.power}${pl.debt > 0 ? ` · Phạt nợ -$${pl.debt * 2}` : ''}</span>`;
    lb.appendChild(d);
  });
  document.getElementById('gameOverModal').classList.remove('hidden');
}

function renderDonPicker() {
  const grid = document.getElementById('donPickerGrid'); grid.innerHTML = '';
  DON_ARCHETYPES.forEach((don) => {
    const card = document.createElement('div');
    card.className = `don-pick-card ${setupConfig.humanDonId === don.id ? 'active' : ''}`;
    card.title = `${don.traitDesc}\n${don.allyPerk}`;
    card.innerHTML = `<div class="don-portrait-box">${getDonPortraitHTML(don.id)}</div><div class="don-pick-name">${don.label}</div><div style="font-size:0.62rem;color:var(--gold);text-align:center">${don.roleTag}</div>`;
    card.addEventListener('click', () => {
      setupConfig.humanDonId = don.id;
      document.getElementById('playerNameInput').value = don.defaultFamily;
      renderDonPicker();
    });
    grid.appendChild(card);
  });
}

// =========================================================
// SAVE / LOAD / AUTO-SAVE / JSON EXPORT-IMPORT
// =========================================================
const SAVE_STORAGE_KEY = 'apothecary_syndicate_save_v1';

function serializeGameState(st) {
  const clone = JSON.parse(JSON.stringify(st));
  clone.currentHeadlineId = st.currentHeadline ? st.currentHeadline.id : null;
  clone.headlineDeckIds = Array.isArray(st.headlineDeck) ? st.headlineDeck.map((h) => h.id) : [];
  clone.marketRegimeId = st.marketRegime ? st.marketRegime.id : 'stable';
  clone.isAnimatingBot = false;
  clone.savedAt = Date.now();
  delete clone.currentHeadline;
  delete clone.headlineDeck;
  delete clone.marketRegime;
  return clone;
}

function rehydrateGameState(raw) {
  if (!raw || !Array.isArray(raw.players) || !raw.prices) return null;
  const st = JSON.parse(JSON.stringify(raw));
  st.currentHeadline = HEADLINES.find((h) => h.id === raw.currentHeadlineId) || HEADLINES[0];
  st.headlineDeck = (raw.headlineDeckIds || []).map((id) => HEADLINES.find((h) => h.id === id)).filter(Boolean);
  if (st.headlineDeck.length === 0) st.headlineDeck = shuffle([...HEADLINES]);
  st.marketRegime = MARKET_REGIMES.find((r) => r.id === raw.marketRegimeId) || MARKET_REGIMES[0];
  st.isAnimatingBot = false;
  st.districtFacilities = st.districtFacilities || {};
  st.smugglingRoutes = st.smugglingRoutes || [];
  st.mapOverlay = st.mapOverlay || 'standard';
  st.currentEra = st.currentEra || getEraForRound(st.round || 1, st.maxRounds || 60);
  return st;
}

function getSavedMeta() {
  try {
    const str = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!str) return null;
    const raw = JSON.parse(str);
    if (!raw || !Array.isArray(raw.players) || raw.players.length === 0) return null;
    return raw;
  } catch { return null; }
}

function saveGameToStorage(silent = false) {
  if (!state) return;
  try {
    const payload = serializeGameState(state);
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    updateSaveUI();
    if (!silent) {
      const p = getActivePlayer();
      spawnMapFx(p.districtId, T('💾 ĐÃ LƯU VÁN CHƠI!', '💾 GAME SAVED!'), '#7ae5a8');
    }
  } catch (e) {
    console.warn('Auto-save failed:', e);
  }
}

function loadGameFromRaw(raw) {
  const restored = rehydrateGameState(raw);
  if (!restored) {
    alert(T('File lưu không hợp lệ hoặc bị hỏng!', 'Invalid or corrupted save file!'));
    return false;
  }
  state = restored;
  document.getElementById('setupModal').classList.add('hidden');
  document.getElementById('saveModal').classList.add('hidden');
  document.getElementById('gameOverModal').classList.add('hidden');
  closeDrawer();
  closeDonSpeech();
  document.querySelectorAll('#mapOverlayBar button').forEach((b) => b.classList.toggle('active', b.dataset.overlay === state.mapOverlay));
  renderAll();
  const p = getActivePlayer();
  spawnMapFx(p.districtId, T(`📂 ĐÃ TẢI THÁNG ${state.round}!`, `📂 LOADED MONTH ${state.round}!`), '#f2d26b');
  return true;
}

function updateSaveUI() {
  const saved = getSavedMeta();
  const banner = document.getElementById('resumeSaveBanner');
  const metaEl = document.getElementById('resumeSaveMeta');
  const slotEl = document.getElementById('saveSlotInfo');
  const btnLoad = document.getElementById('btnLoadNow');
  const btnDel = document.getElementById('btnDeleteSave');
  const btnSave = document.getElementById('btnSaveNow');
  const btnExp = document.getElementById('btnExportSave');

  if (btnSave) btnSave.disabled = !state || state.gameOver;
  if (btnExp) btnExp.disabled = !state;

  if (!saved) {
    if (banner) banner.classList.add('hidden');
    if (slotEl) slotEl.textContent = T('Chưa có bản lưu nào trong trình duyệt.', 'No saved campaign found in this browser.');
    if (btnLoad) btnLoad.disabled = true;
    if (btnDel) btnDel.disabled = true;
    return;
  }

  const p0 = saved.players[0];
  const dtStr = saved.savedAt ? new Date(saved.savedAt).toLocaleString() : '';
  const summary = `${p0.name} · ${T('Tháng', 'Month')} ${saved.round}/${saved.maxRounds} · ${T('Sạch', 'Clean')} $${p0.cleanCash} · ${T('Bẩn', 'Dirty')} $${p0.dirtyCash}`;
  if (banner) banner.classList.remove('hidden');
  if (metaEl) metaEl.textContent = summary;
  if (slotEl) slotEl.innerHTML = `<strong style="color:#f0e8da">${summary}</strong><br/><span class="muted">${T('Lưu lúc', 'Saved at')}: ${dtStr}</span>`;
  if (btnLoad) btnLoad.disabled = false;
  if (btnDel) btnDel.disabled = false;
}

function exportSaveFile() {
  if (!state) return;
  const payload = serializeGameState(state);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `apothecary-syndicate-T${state.round}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

// =========================================================
// EVENT LISTENERS & INIT
// =========================================================
function initUI() {
  initLivingWorld();
  renderDonPicker();

  document.querySelectorAll('#sideRail .rail-btn').forEach((b) => b.addEventListener('click', () => toggleDrawer(b.dataset.drawer)));
  document.getElementById('btnCloseDrawer').addEventListener('click', closeDrawer);
  document.getElementById('cityStage').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrawer(); closeDonSpeech(); } });

  document.getElementById('tickerPill').addEventListener('click', () => openDrawer('news'));
  document.getElementById('dockBtnMarket').addEventListener('click', () => { if (!state) return; state.inspectedDistrictId = null; state.marketViewMode = 'district'; openDrawer('market'); renderAll(); });
  document.getElementById('dockBtnMatrix').addEventListener('click', () => { if (!state) return; state.marketViewMode = 'matrix'; openDrawer('market'); renderAll(); });
  document.getElementById('dockBtnTurf').addEventListener('click', actionTurfWar);
  document.getElementById('dockBtnHijack').addEventListener('click', openHijackModal);
  document.getElementById('dockBtnRumor').addEventListener('click', () => triggerDonSpeechEncounter(true));

  document.querySelectorAll('#playerCountSeg button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('#playerCountSeg button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); setupConfig.playerCount = Number(b.dataset.count); }));
  document.querySelectorAll('#durationSeg button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('#durationSeg button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); setupConfig.maxRounds = Number(b.dataset.rounds); }));
  document.querySelectorAll('#gameModeSeg button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('#gameModeSeg button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); setupConfig.mode = b.dataset.mode; }));

  document.getElementById('btnStartGame').addEventListener('click', () => {
    state = createInitialState(setupConfig.playerCount, setupConfig.mode, document.getElementById('playerNameInput').value, setupConfig.maxRounds, setupConfig.humanDonId);
    document.getElementById('setupModal').classList.add('hidden');
    document.getElementById('gameOverModal').classList.add('hidden');
    closeDrawer(); closeDonSpeech();
    startRound();
  });

  document.getElementById('btnNewGame').addEventListener('click', () => { updateSaveUI(); document.getElementById('setupModal').classList.remove('hidden'); });
  document.getElementById('btnPlayAgain').addEventListener('click', () => { updateSaveUI(); document.getElementById('gameOverModal').classList.add('hidden'); document.getElementById('setupModal').classList.remove('hidden'); });
  document.getElementById('btnRules').addEventListener('click', () => document.getElementById('rulesModal').classList.remove('hidden'));
  document.getElementById('btnCloseRules').addEventListener('click', () => document.getElementById('rulesModal').classList.add('hidden'));

  // Save / Load modal & controls
  document.getElementById('btnSaveLoad').addEventListener('click', () => { updateSaveUI(); document.getElementById('saveModal').classList.remove('hidden'); });
  document.getElementById('btnCloseSaveModal').addEventListener('click', () => document.getElementById('saveModal').classList.add('hidden'));
  document.getElementById('btnSaveNow').addEventListener('click', () => { saveGameToStorage(false); });
  document.getElementById('btnLoadNow').addEventListener('click', () => { const s = getSavedMeta(); if (s) loadGameFromRaw(s); });
  document.getElementById('btnResumeSaved').addEventListener('click', () => { const s = getSavedMeta(); if (s) loadGameFromRaw(s); });
  document.getElementById('btnExportSave').addEventListener('click', exportSaveFile);
  document.getElementById('btnImportSave').addEventListener('click', () => document.getElementById('importSaveInput').click());
  document.getElementById('importSaveInput').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const raw = JSON.parse(String(reader.result));
        if (loadGameFromRaw(raw)) saveGameToStorage(true);
      } catch { alert(T('Không đọc được file JSON!', 'Failed to read JSON file!')); }
    };
    reader.readAsText(file);
    e.target.value = '';
  });
  document.getElementById('btnDeleteSave').addEventListener('click', () => {
    localStorage.removeItem(SAVE_STORAGE_KEY);
    updateSaveUI();
  });
  updateSaveUI();

  document.getElementById('tabDistrictView').addEventListener('click', () => { if (state) { state.marketViewMode = 'district'; renderAll(); } });
  document.getElementById('tabMatrixView').addEventListener('click', () => { if (state) { state.marketViewMode = 'matrix'; renderAll(); } });
  document.getElementById('btnMoveToInspected').addEventListener('click', () => { if (state && state.inspectedDistrictId) actionMove(state.inspectedDistrictId); });
  document.getElementById('btnBackToCurrent').addEventListener('click', () => { if (state) { state.inspectedDistrictId = null; renderAll(); } });

  document.querySelectorAll('#logFilters button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('#logFilters button').forEach((x) => x.classList.remove('active')); b.classList.add('active'); if (state) { state.logFilter = b.dataset.filter; renderLog(); } }));

  document.getElementById('btnStartTrade').addEventListener('click', actionStartTradeSession);
  document.getElementById('btnEndTrade').addEventListener('click', () => { finalizeTradeSessionIfOpen(); renderAll(); });
  document.getElementById('btnUpgradeCargo').addEventListener('click', actionUpgradeCargo);
  document.getElementById('btnBorrow').addEventListener('click', actionBorrowLoan);
  document.getElementById('btnRepay').addEventListener('click', actionRepayLoan);
  document.getElementById('btnOpenDrugstore').addEventListener('click', actionOpenDrugstore);
  document.getElementById('btnLaunder').addEventListener('click', actionLaunder);
  document.getElementById('btnBribe').addEventListener('click', actionBribe);
  document.getElementById('btnSetAmbush').addEventListener('click', actionSetAmbush);
  document.getElementById('btnRecruitSoldiers').addEventListener('click', actionRecruitSoldiers);
  document.getElementById('btnTurfWar').addEventListener('click', actionTurfWar);
  document.getElementById('btnHijack').addEventListener('click', openHijackModal);
  document.getElementById('btnCancelHijack').addEventListener('click', () => document.getElementById('hijackModal').classList.add('hidden'));

  // Political Manipulation bindings
  document.getElementById('btnPolMayor').addEventListener('click', actionPolMayor);
  document.getElementById('btnPolPress').addEventListener('click', openPoliticsPressModal);
  document.getElementById('btnPolPolice').addEventListener('click', openPoliticsPoliceModal);
  document.getElementById('btnPolBank').addEventListener('click', actionPolBank);
  document.getElementById('btnPolAmnesty').addEventListener('click', actionPolAmnesty);
  document.getElementById('btnPolElection').addEventListener('click', actionElectionStep);
  document.getElementById('btnClaimContract').addEventListener('click', actionClaimContract);
  document.getElementById('btnCancelPolitics').addEventListener('click', () => document.getElementById('politicsModal').classList.add('hidden'));

  // Bind VI / EN live language toggle buttons
  function populateRouteSelects() {
    const sf = document.getElementById('routeFromSel');
    const st = document.getElementById('routeToSel');
    const sg = document.getElementById('routeGoodSel');
    if (!sf || !st || !sg) return;
    const prevF = sf.value || DISTRICTS[0].id;
    const prevT = st.value || DISTRICTS[5].id;
    const prevG = sg.value || GOODS[2].id;
    sf.innerHTML = DISTRICTS.map((d) => `<option value="${d.id}" ${d.id === prevF ? 'selected' : ''}>${dName(d)}</option>`).join('');
    st.innerHTML = DISTRICTS.map((d) => `<option value="${d.id}" ${d.id === prevT ? 'selected' : ''}>${dName(d)}</option>`).join('');
    sg.innerHTML = GOODS.map((g) => `<option value="${g.id}" ${g.id === prevG ? 'selected' : ''}>${gShort(g)}</option>`).join('');
  }

  window.onLanguageChanged = () => {
    populateRouteSelects();
    renderDonPicker();
    updateSaveUI();
    if (activeDrawer) document.getElementById('drawerTitle').textContent = getDrawerTitle(activeDrawer);
    if (state) renderAll();
  };

  document.querySelectorAll('.lang-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => { if (window.I18N) window.I18N.toggleLang(); });
  });
  if (window.I18N) window.I18N.applyStaticTranslations();
  populateRouteSelects();

  const btnCreateRt = document.getElementById('btnCreateRoute');
  if (btnCreateRt) {
    btnCreateRt.addEventListener('click', () => {
      const sf = document.getElementById('routeFromSel'), st = document.getElementById('routeToSel'), sg = document.getElementById('routeGoodSel');
      if (state && sf && st && sg) actionCreateSmugglingRoute(sf.value, st.value, sg.value);
    });
  }

  // 3D Map Tactical Overlay Bar
  document.querySelectorAll('#mapOverlayBar button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('#mapOverlayBar button').forEach((x) => x.classList.remove('active'));
    b.classList.add('active');
    if (state) {
      state.mapOverlay = b.dataset.overlay;
      if (window.City3D && window.City3D.syncOverlay) window.City3D.syncOverlay(state, DISTRICTS, GOODS);
      renderAll();
    }
  }));

  document.getElementById('btnEndTurn').addEventListener('click', endPlayerTurn);
  document.getElementById('btnNextRound').addEventListener('click', proceedToNextRound);
}

initUI();
