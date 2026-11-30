/* =========================================================
   THE APOTHECARY SYNDICATE — BILINGUAL ENGINE (VI / EN)
   Instant mid-game language switching with localStorage sync
   ========================================================= */

(function () {
  let currentLang = localStorage.getItem('apothecary_lang') === 'en' ? 'en' : 'vi';

  const STATIC_STRINGS = {
    // Camera & Overlay Bar
    cam_hint: { vi: '🖱️ Kéo trái: Lia bản đồ · Kéo phải / Q-E: Xoay 3D · Cuộn: Zoom', en: '🖱️ Left-drag: Pan · Right-drag / Q-E: Orbit 3D · Scroll: Zoom' },
    ov_standard: { vi: '🏙️ Chuẩn', en: '🏙️ Standard' },
    ov_turf: { vi: '🏴 Địa bàn', en: '🏴 Turf' },
    ov_trade: { vi: '💰 Cơ hội', en: '💰 Trade' },
    ov_threat: { vi: '🚨 Rủi ro', en: '🚨 Threat' },
    contract_head: { vi: '📩 HỢP ĐỒNG MẬT', en: '📩 SECRET CONTRACT' },

    // Top HUD
    hud_clean: { vi: 'TIỀN SẠCH', en: 'CLEAN CASH' },
    hud_dirty: { vi: 'TIỀN BẨN', en: 'DIRTY CASH' },
    hud_soldiers: { vi: '🔫 ĐÀN EM', en: '🔫 SOLDIERS' },
    hud_heat: { vi: '🔥 HEAT', en: '🔥 HEAT' },
    hud_ap: { vi: 'HÀNH ĐỘNG', en: 'ACTIONS' },
    btn_end_turn: { vi: 'Kết thúc lượt →', en: 'End Turn →' },

    // Left Rail
    rail_market: { vi: 'Chợ Đen', en: 'Market' },
    rail_office: { vi: 'Văn Phòng', en: 'Office' },
    rail_crew: { vi: 'Tướng Lĩnh', en: 'Crew' },
    rail_intel: { vi: 'Tác Chiến', en: 'Ops' },
    rail_news: { vi: 'Chính Trị', en: 'Politics' },
    rail_log: { vi: 'Nhật Ký', en: 'Chronicle' },
    btn_close: { vi: '✕ Đóng', en: '✕ Close' },

    // Market Drawer
    tab_district: { vi: '🏪 Quận', en: '🏪 District' },
    tab_matrix: { vi: '📊 12 Quận', en: '📊 12 Districts' },
    inspect_remote: { vi: '👁 Đang soi giá từ xa', en: '👁 Remote scouting' },
    btn_back_home: { vi: '↩ Quận nhà', en: '↩ Current' },
    btn_start_trade: { vi: '💼 Mở Phiên (1 AP)', en: '💼 Open Trade (1 AP)' },
    btn_end_trade: { vi: '✔ Đóng Phiên', en: '✔ Close Trade' },
    th_good: { vi: 'Hàng', en: 'Good' },
    th_price: { vi: 'Giá (M/B)', en: 'Buy/Sell' },
    th_stock: { vi: 'Kho', en: 'Stock' },
    th_cargo: { vi: 'Xe', en: 'Cargo' },
    th_order: { vi: 'Đặt lệnh', en: 'Order' },
    lbl_cargo: { vi: 'Xe hàng:', en: 'Cargo:' },
    matrix_legend: {
      vi: '<span class="cell-best-buy-tag">Xanh: Rẻ nhất</span> · <span class="cell-best-sell-tag">Vàng: Cao nhất</span> · <code>✚</code> Tiệm nhà · <code>🚓</code> Tuần tra · <code>🎯</code> Bẫy của bạn.',
      en: '<span class="cell-best-buy-tag">Green: Cheapest</span> · <span class="cell-best-sell-tag">Gold: Highest</span> · <code>✚</code> Store · <code>🚓</code> Patrol · <code>🎯</code> Ambush.',
    },

    // Office Drawer
    stat_atk: { vi: '⚔️ CÔNG', en: '⚔️ ATK' },
    stat_def: { vi: '🛡️ THỦ', en: '🛡️ DEF' },
    stat_int: { vi: '🧠 MƯU', en: '🧠 INT' },
    stat_pwr: { vi: '👑 UY THẾ', en: '👑 POWER' },
    debt_lbl: { vi: '🦈 NỢ ĐEN:', en: '🦈 LOAN DEBT:' },
    btn_borrow: { vi: 'Vay $150', en: 'Borrow $150' },
    btn_repay: { vi: 'Trả nợ', en: 'Repay' },
    act_store: { vi: 'Mở Hiệu Thuốc', en: 'Open Drugstore' },
    act_launder: { vi: 'Rửa Tiền', en: 'Launder Cash' },
    act_bribe: { vi: 'Hối Lộ Cảnh Sát', en: 'Bribe Police' },
    act_ambush: { vi: 'Đặt Phục Kích', en: 'Set Ambush' },
    sub_victories: { vi: '🏆 TIẾN ĐỘ 3 CON ĐƯỜNG THẮNG SỚM', en: '🏆 3 EARLY VICTORY TRACKERS' },
    sub_facilities: { vi: '🏗️ NÂNG CẤP CƠ SỞ ĐỊA BÀN (3 NHÁNH)', en: '🏗️ 3-BRANCH TURF FACILITIES' },
    sub_routes: { vi: '🚚 TUYẾN VẬN CHUYỂN NGẦM TỰ ĐỘNG (XE 3D)', en: '🚚 AUTOMATED SMUGGLING ROUTES (3D)' },
    btn_create_route: { vi: '+ Lập ($150)', en: '+ Create ($150)' },

    // Crew & Intel Drawers
    sub_recruit: { vi: '🎖️ Chiêu mộ Tướng Lĩnh mới (0 AP)', en: '🎖️ Recruit New Lieutenants (0 AP)' },
    btn_hijack: { vi: '⚔️ Cướp Hàng (1 AP)', en: '⚔️ Hijack Rival (1 AP)' },
    btn_turf: { vi: '🏴 Chiếm Quận Này (1 AP)', en: '🏴 Claim This Turf (1 AP)' },

    // Politics Drawer
    macro_regime: { vi: 'CHU KỲ KINH TẾ', en: 'MARKET REGIME' },
    macro_federal: { vi: 'ÁP LỰC LIÊN BANG', en: 'FEDERAL PRESSURE' },
    macro_bank: { vi: 'PHÍ NGÂN HÀNG WALL', en: 'WALL BANK FEE' },
    macro_patrol: { vi: 'QUẬN TUẦN TRA (+1 HEAT)', en: 'PATROLLED (+1 HEAT)' },
    sub_politics: { vi: '🏛️ THAO TÚNG CHÍNH TRỊ & BÁO CHÍ (1 AP)', en: '🏛️ POLITICAL MANIPULATION & PRESS (1 AP)' },
    pol_mayor: { vi: 'Mua Chuộc Thị Trưởng', en: 'Bribe the Mayor' },
    pol_press: { vi: 'Giật Dây Báo Chí', en: 'Rig the Press' },
    pol_police: { vi: 'Điều Cảnh Sát Úp Địch', en: 'Order Police Sweep' },
    pol_bank: { vi: 'Vận Động Ngân Hàng', en: 'Lobby Wall Banks' },
    pol_amnesty: { vi: 'Ân Xá Liên Bang', en: 'Federal Amnesty' },

    // Log Drawer
    filter_all: { vi: 'Tất cả', en: 'All' },
    filter_combat: { vi: '⚔️ Chiến sự', en: '⚔️ Combat' },
    filter_market: { vi: '📰 Thị trường', en: '📰 Market' },

    // Bottom Dock
    ticker_tag: { vi: '📰 BÁO CHÍ', en: '📰 PRESS' },
    dock_market: { vi: '🏪 Chợ', en: '🏪 Market' },
    dock_matrix: { vi: '📊 12 Quận', en: '📊 12 Districts' },
    dock_turf: { vi: '🏴 Chiếm', en: '🏴 Turf' },
    dock_hijack: { vi: '⚔️ Cướp', en: '⚔️ Hijack' },
    dock_rumor: { vi: '🗣️ Mật báo', en: '🗣️ Intel' },

    // Setup Modal
    setup_lead: {
      vi: 'Hóa thân thành Bố Già thực thụ: lái xe qua 12 quận sống động với đặc trưng riêng biệt, dựng đế chế hiệu thuốc bình phong, chiêu mộ tướng lĩnh, liên minh hoặc phản bội để thống trị thế giới ngầm!',
      en: 'Step into the shoes of a 1928 Mafia Don: navigate a living 3D 12-district metropolis, build front drugstores, command lieutenants, forge or betray alliances, and survive the Great Depression & FBI Untouchables!',
    },
    setup_pick_don: { vi: 'Chọn Bố Già hóa thân:', en: 'Choose Your Godfather:' },
    setup_players: { vi: 'Số gia tộc:', en: 'Syndicates:' },
    setup_duration: { vi: 'Độ dài chiến dịch:', en: 'Campaign Length:' },
    setup_mode: { vi: 'Chế độ chơi:', en: 'Game Mode:' },
    setup_family_name: { vi: 'Tên Gia Tộc của bạn:', en: 'Your Family Name:' },
    btn_start_game: { vi: '🎩 Bắt Đầu Chiến Dịch 1928 →', en: '🎩 Launch 1928 Campaign →' },
    btn_cancel: { vi: 'Hủy bỏ', en: 'Cancel' },
    btn_play_again: { vi: '🎲 Chơi Ván Mới', en: '🎲 New Campaign' },
    btn_close_rules: { vi: 'Đã rõ, quay lại bàn cờ!', en: 'Understood, Back to City!' },

    // Save / Load Modal
    save_found: { vi: '💾 TÌM THẤY VÁN ĐANG CHƠI DỞ', en: '💾 SAVED CAMPAIGN FOUND' },
    btn_resume: { vi: '▶ Tiếp Tục', en: '▶ Resume' },
    save_modal_title: { vi: '💾 LƯU & TẢI VÁN CHƠI', en: '💾 SAVE & LOAD CAMPAIGN' },
    save_modal_desc: {
      vi: 'Game tự động lưu sau mỗi thao tác vào trình duyệt. Bạn cũng có thể lưu tay hoặc xuất file .json để chuyển máy.',
      en: 'Your campaign auto-saves to your browser after every action. You can also save manually or export/import a .json file.',
    },
    btn_save_now: { vi: '💾 Lưu Ngay', en: '💾 Save Now' },
    btn_load_now: { vi: '📂 Tải Bản Lưu', en: '📂 Load Save' },
    btn_export_save: { vi: '⬇️ Xuất File .json', en: '⬇️ Export .json' },
    btn_import_save: { vi: '⬆️ Nhập File .json', en: '⬆️ Import .json' },
    btn_delete_save: { vi: '🗑️ Xóa Bản Lưu', en: '🗑️ Delete Save' },
  };

  function T(vi, en) {
    return currentLang === 'en' ? en : vi;
  }

  function applyStaticTranslations() {
    document.documentElement.lang = currentLang;
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.dataset.i18n;
      const entry = STATIC_STRINGS[key];
      if (!entry) return;
      if (el.dataset.i18nHtml === '1') el.innerHTML = entry[currentLang];
      else el.textContent = entry[currentLang];
    });
    const langBtns = document.querySelectorAll('.lang-toggle-btn');
    langBtns.forEach((b) => {
      b.textContent = currentLang === 'vi' ? '🇬🇧 EN' : '🇻🇳 VI';
      b.title = currentLang === 'vi' ? 'Switch to English' : 'Chuyển sang Tiếng Việt';
    });
  }

  function setLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'vi';
    localStorage.setItem('apothecary_lang', currentLang);
    applyStaticTranslations();
    if (typeof window.onLanguageChanged === 'function') {
      window.onLanguageChanged(currentLang);
    }
  }

  function toggleLang() {
    setLang(currentLang === 'vi' ? 'en' : 'vi');
  }

  window.I18N = {
    get lang() { return currentLang; },
    T,
    setLang,
    toggleLang,
    applyStaticTranslations,
  };
  window.T = T;
})();
