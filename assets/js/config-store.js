/* ============================================================
   CONFIG STORE — localStorage-based site configuration
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "cirkle_config_v2";

  var DEFAULTS = {
    adminPassword: "cirkle-admin",
    brandName: "Cirkle Development",

    /* Hero */
    heroTitle: "Building Connections,",
    heroTitleAccent: "Creating Solutions.",
    heroSub: "Cirkle Development is a Roblox Technology Company committed to delivering top-tier products that seamlessly combine quality and simplicity.",

    /* Legacy store fields (unused) */
    storeUrl: "",
    storeApiKey: "",
    storeFeedUrl: "",
    syncIntervalMinutes: 15,

    /* External links */
    backupAdminUrl: "https://portal.cirkledevelopment.co.uk/admin/backup.html",

    /* Analytics */
    gaMeasurementId: "G-H0J53NYPDS"
  };

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULTS);
      var saved = JSON.parse(raw);
      return Object.assign({}, DEFAULTS, saved);
    } catch (e) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function save(cfg) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    return cfg;
  }

  window.CirkleConfig = { DEFAULTS: DEFAULTS, load: load, save: save };
})();
