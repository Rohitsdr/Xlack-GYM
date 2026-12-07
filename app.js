/* XLACK GYM — Auth, Server Excel/Gmail Sync, 15 Muscle Libraries, 69 Meals & Guided Workout */
(function () {
  var USERS_KEY = "xlack_users_v3";
  var SESSION_KEY = "xlack_session_v3";
  var DATA_PREFIX = "xlack_data_v3:";
  var IS_HTTP = location.protocol === "http:" || location.protocol === "https:";

  var LIB = window.XLACK_LIB || [];
  var LIB_MAP = window.XLACK_LIB_MAP || {};
  var GROUPS = window.XLACK_GROUPS || [];
  var SPLIT = window.XLACK_SPLIT || [];
  var WEEK_NOTES = window.XLACK_WEEK_NOTES || [];
  var MISTAKES = window.XLACK_MISTAKES || {};
  var MEALS = window.XLACK_MEALS_LIST || [];
  var MEAL_CATS = window.XLACK_MEAL_CATS || [];
  var ANIM = window.XLACK_ANIM;

  function $(id) {
    return document.getElementById(id);
  }

  function esc(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  // ---------- LOCAL FALLBACK HASHING & STORAGE ----------
  function makeSalt() {
    if (window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint8Array(12);
      window.crypto.getRandomValues(arr);
      return Array.from(arr, function (b) { return b.toString(16).padStart(2, "0"); }).join("");
    }
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  function hashPassword(password, salt) {
    var payload = salt + ":" + password;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      var bytes = new TextEncoder().encode(payload);
      return window.crypto.subtle.digest("SHA-256", bytes).then(function (buf) {
        return Array.from(new Uint8Array(buf), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
      }).catch(function () { return fallbackHash(payload); });
    }
    return Promise.resolve(fallbackHash(payload));
  }

  function fallbackHash(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    return (Math.imul(h1 ^ (h1 >>> 16), 2246822507) >>> 0).toString(16) + (Math.imul(h2 ^ (h2 >>> 16), 2246822507) >>> 0).toString(16);
  }

  function readLocalUsers() {
    try { return JSON.parse(localStorage.getItem(USERS_KEY) || "{}"); } catch (e) { return {}; }
  }
  function writeLocalUsers(u) {
    try { localStorage.setItem(USERS_KEY, JSON.stringify(u)); } catch (e) {}
  }
  function readSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
  }
  function writeSession(s) {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  }

  function defaultUserData(profile) {
    return {
      profile: profile || { name: "Athlete", age: 22, height: 172, weight: 70, sex: "1", goal: "0", activity: "1.55" },
      ticks: {},
      weights: {},
      prs: {},
      favs: {},
      mealLog: {},
      activeWeek: 0,
      focusedMode: false
    };
  }

  function loadLocalData(userId) {
    try {
      var raw = localStorage.getItem(DATA_PREFIX + userId);
      return raw ? Object.assign(defaultUserData(), JSON.parse(raw)) : defaultUserData();
    } catch (e) {
      return defaultUserData();
    }
  }

  // ---------- API HELPER (Server Sync -> Excel CSV + Gmail) ----------
  function apiFetch(url, opts) {
    opts = opts || {};
    var headers = Object.assign({ "Content-Type": "application/json" }, opts.headers || {});
    if (state.token) headers["x-xlack-token"] = state.token;
    return fetch(url, Object.assign({}, opts, { headers: headers })).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        if (!r.ok) {
          var err = new Error(body.error || "Request failed");
          err.status = r.status;
          throw err;
        }
        return body;
      });
    });
  }

  var syncTimer = 0;
  function saveUserData(eventType, details) {
    if (!state.user) return;
    try {
      localStorage.setItem(DATA_PREFIX + state.user.id, JSON.stringify(state.data));
    } catch (e) {}

    if (IS_HTTP && state.token) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(function () {
        apiFetch("/api/sync", {
          method: "POST",
          body: JSON.stringify({
            event: eventType || "SESSION_UPDATE",
            details: details || "Updated workout/nutrition state",
            data: state.data
          })
        }).catch(function () {});
      }, 450);
    }
  }

  // ---------- APP STATE ----------
  var todayIdx = (new Date().getDay() + 6) % 7;
  var state = {
    token: null,
    user: null,
    data: defaultUserData(),
    photos: [],
    phFilter: "all",
    pendingPhotoData: null,
    openDays: {},
    libGroup: "Forearms",
    libLevel: "all",
    mealCat: "All 69 Meals"
  };
  state.openDays[todayIdx] = true;

  // ---------- AUTH UI ----------
  function switchAuthTab(mode) {
    var isLogin = mode === "login";
    $("tabLogin").classList.toggle("active", isLogin);
    $("tabSignup").classList.toggle("active", !isLogin);
    $("loginForm").classList.toggle("hide", !isLogin);
    $("signupForm").classList.toggle("hide", isLogin);
    $("loginErr").classList.add("hide");
    $("signupErr").classList.add("hide");
  }

  document.querySelectorAll("[data-auth-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () { switchAuthTab(btn.dataset.authTab); });
  });

  document.querySelectorAll("[data-toggle-pass]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var inp = $(btn.dataset.togglePass);
      if (!inp) return;
      var show = inp.type === "password";
      inp.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
    });
  });

  function showAuthError(id, msg) {
    var box = $(id);
    box.textContent = msg;
    box.classList.remove("hide");
  }

  $("signupForm").addEventListener("submit", function (e) {
    e.preventDefault();
    $("signupErr").classList.add("hide");
    var name = $("suName").value.trim();
    var username = $("suUser").value.trim();
    var pass = $("suPass").value;
    var pass2 = $("suPass2").value;
    var age = +$("suAge").value || 22;
    var height = +$("suHeight").value || 172;
    var weight = +$("suWeight").value || 70;
    var sex = $("suSex").value;
    var goal = $("suGoal").value;

    if (name.length < 2) return showAuthError("signupErr", "Please enter your full name.");
    if (username.length < 3) return showAuthError("signupErr", "Please enter a valid email or username.");
    if (pass.length < 6) return showAuthError("signupErr", "Password must be at least 6 characters.");
    if (pass !== pass2) return showAuthError("signupErr", "Passwords do not match.");

    if (IS_HTTP) {
      apiFetch("/api/signup", {
        method: "POST",
        body: JSON.stringify({ name: name, username: username, password: pass, age: age, height: height, weight: weight, sex: sex, goal: goal })
      }).then(function (res) {
        startSession(res.user, Object.assign(defaultUserData(), res.data), res.token);
        $("signupForm").reset();
      }).catch(function (err) {
        showAuthError("signupErr", err.message || "Could not create account.");
      });
      return;
    }

    // Offline localStorage fallback
    var users = readLocalUsers();
    var key = username.toLowerCase();
    if (users[key]) return showAuthError("signupErr", "Account already exists. Please sign in.");
    var salt = makeSalt();
    hashPassword(pass, salt).then(function (hash) {
      var id = "u_" + Date.now().toString(36);
      users[key] = { id: id, username: username, displayName: name, salt: salt, passHash: hash, isAdmin: false };
      writeLocalUsers(users);
      var data = defaultUserData({ name: name, age: age, height: height, weight: weight, sex: sex, goal: goal, activity: "1.55" });
      localStorage.setItem(DATA_PREFIX + id, JSON.stringify(data));
      startSession(users[key], data, null);
      $("signupForm").reset();
    });
  });

  $("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    $("loginErr").classList.add("hide");
    var username = $("loginId").value.trim();
    var pass = $("loginPass").value;
    if (!username || !pass) return showAuthError("loginErr", "Enter email/username and password.");

    if (IS_HTTP) {
      apiFetch("/api/login", {
        method: "POST",
        body: JSON.stringify({ username: username, password: pass })
      }).then(function (res) {
        startSession(res.user, Object.assign(defaultUserData(), res.data), res.token);
        $("loginForm").reset();
      }).catch(function (err) {
        showAuthError("loginErr", err.message || "Invalid email/username or password.");
      });
      return;
    }

    var users = readLocalUsers();
    var rec = users[username.toLowerCase()];
    if (!rec) return showAuthError("loginErr", "Account not found.");
    hashPassword(pass, rec.salt).then(function (h) {
      if (h !== rec.passHash) return showAuthError("loginErr", "Incorrect password.");
      startSession(rec, loadLocalData(rec.id), null);
      $("loginForm").reset();
    });
  });

  function startSession(userRec, userData, token) {
    state.token = token || null;
    state.user = {
      id: userRec.id,
      username: userRec.username,
      displayName: userRec.displayName,
      isAdmin: !!userRec.isAdmin
    };
    state.data = Object.assign(defaultUserData(), userData || {});
    state.photos = [];
    state.phFilter = "all";
    state.pendingPhotoData = null;
    state.openDays = {};
    state.openDays[todayIdx] = true;

    writeSession({ token: state.token, userId: state.user.id, username: state.user.username });

    $("authGate").classList.add("hide");
    $("appShell").classList.remove("hide");
    $("navAdminBtn").classList.toggle("hide", !state.user.isAdmin);
    $("phDate").value = new Date().toISOString().slice(0, 10);

    switchMainTab("plan");
    syncProfileForms();
    updateUserHeader();
    renderWorkoutTab();
    renderLibraryTab();
    renderMealsTab();
    loadUserPhotos();
    calculateDietMetrics(false);
    ANIM.startThumbLoop();
    window.scrollTo(0, 0);
  }

  function signOut() {
    if (IS_HTTP && state.token) {
      apiFetch("/api/logout", { method: "POST" }).catch(function () {});
    }
    closeModal();
    stopRestTimer();
    writeSession(null);
    state.token = null;
    state.user = null;
    state.data = defaultUserData();
    state.photos = [];
    state.pendingPhotoData = null;

    $("appShell").classList.add("hide");
    $("authGate").classList.remove("hide");
    switchAuthTab("login");
    window.scrollTo(0, 0);
  }

  $("topSignOut").addEventListener("click", signOut);
  $("signOutBtn").addEventListener("click", signOut);

  // ---------- NAVIGATION ----------
  function switchMainTab(tabId) {
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.tab === tabId);
    });
    ["plan", "lib", "meals", "photos", "diet", "me", "admin"].forEach(function (id) {
      var el = $("tab-" + id);
      if (el) el.classList.toggle("hide", id !== tabId);
    });
    if (tabId === "lib") renderLibraryTab();
    if (tabId === "meals") renderMealsTab();
    if (tabId === "photos") renderPhotosTab();
    if (tabId === "me") renderProfileStats();
    if (tabId === "admin") loadAdminOverview();
  }

  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () { switchMainTab(btn.dataset.tab); });
  });

  function goalLabel(val) {
    if (String(val) === "-400") return "Fat Loss";
    if (String(val) === "350") return "Muscle Gain";
    return "Strength & Fitness";
  }

  function updateUserHeader() {
    var p = state.data.profile || {};
    var name = p.name || (state.user && state.user.displayName) || "Athlete";
    var initials = name.split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase() || "U";
    $("userAvatar").textContent = initials;
    $("profAvatar").textContent = initials;
    $("userDisplay").textContent = name;
    $("userGoalBadge").textContent = state.user && state.user.isAdmin ? "Admin · " + goalLabel(p.goal) : goalLabel(p.goal);
    $("profTitle").textContent = name;
    $("profAccountMeta").textContent = "Signed in as " + (state.user ? state.user.username : "user") + " · Private personal account";
    $("headerTag").textContent = GROUPS.length + " Muscle Libraries · " + MEALS.length + " Meals";
  }

  // ---------- WORKOUT PLAN TAB ----------
  function getDayVisibleExercises(di, week) {
    var w = week == null ? (state.data.activeWeek || 0) : week;
    var day = SPLIT[di];
    var list = [];
    var idx = 0;
    day.groups.forEach(function (grp) {
      grp.list.forEach(function (exName, xi) {
        var key = "w" + w + "d" + di + "e" + idx;
        idx++;
        if (state.data.focusedMode && xi > 3) return;
        var exObj = LIB_MAP[exName];
        if (!exObj) return;
        list.push({ ex: exObj, groupTitle: grp.p, key: key, groupIdx: xi });
      });
    });
    return list;
  }

  function calcTotalStats(week) {
    var done = 0, total = 0;
    SPLIT.forEach(function (_, di) {
      getDayVisibleExercises(di, week).forEach(function (it) {
        total++;
        if (state.data.ticks[it.key]) done++;
      });
    });
    return { done: done, total: total };
  }

  function estimateDayDuration(items) {
    var mins = 0, sets = 0;
    items.forEach(function (it) {
      mins += it.ex.dur || 5;
      var m = String(it.ex.sets).match(/^(\d+)/);
      sets += m ? +m[1] : 3;
    });
    return { mins: mins, sets: sets };
  }

  function renderWorkoutTab() {
    var wk = state.data.activeWeek || 0;
    var focused = !!state.data.focusedMode;

    var wHtml = "";
    for (var w = 0; w < 4; w++) {
      wHtml += '<button type="button" data-week="' + w + '"' + (w === wk ? ' class="active"' : "") + '>Week ' + (w + 1) + "</button>";
    }
    $("weeksRow").innerHTML = wHtml;
    $("weekNote").textContent = WEEK_NOTES[wk];

    document.querySelectorAll("[data-mode]").forEach(function (btn) {
      btn.classList.toggle("active", (btn.dataset.mode === "focused") === focused);
    });

    var todayItems = getDayVisibleExercises(todayIdx, wk);
    var todayDone = todayItems.filter(function (it) { return !!state.data.ticks[it.key]; }).length;
    var todayEst = estimateDayDuration(todayItems);
    var athleteName = (state.data.profile && state.data.profile.name) || "Athlete";

    if (todayItems.length) {
      var nextIdx = todayItems.findIndex(function (it) { return !state.data.ticks[it.key]; });
      if (nextIdx < 0) nextIdx = 0;
      $("todayBanner").innerHTML =
        '<div class="today-banner">' +
          '<div>' +
            '<span class="kicker">TODAY\'S SESSION · ' + SPLIT[todayIdx].n.toUpperCase() + '</span>' +
            '<h2>' + esc(athleteName) + ': ' + esc(SPLIT[todayIdx].f) + '</h2>' +
            '<div class="today-meta-chips">' +
              '<span>' + todayDone + ' / ' + todayItems.length + ' exercises done</span>' +
              '<span>' + todayEst.sets + ' total sets</span>' +
              '<span>Est. ' + todayEst.mins + ' min</span>' +
              '<span>Rest: ' + SPLIT[todayIdx].estRest + '</span>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn-primary" data-open-plan="' + todayIdx + ',' + nextIdx + '">' +
            (todayDone > 0 ? "CONTINUE SESSION" : "START GUIDED WORKOUT") +
          '</button>' +
        '</div>';
    } else {
      $("todayBanner").innerHTML =
        '<div class="today-banner"><div><span class="kicker">TODAY · ' + SPLIT[todayIdx].n.toUpperCase() + '</span>' +
        '<h2>ACTIVE RECOVERY &amp; REST DAY</h2><p class="sub">Hydrate 3-4L, walk lightly 20 minutes, and sleep 7-8 hours.</p></div></div>';
    }

    $("todayDurationStat").textContent = todayEst.mins + " min";
    $("todaySetsStat").textContent = todayEst.sets + " sets · Rest " + SPLIT[todayIdx].estRest;

    var stripHtml = "", daysHtml = "";
    SPLIT.forEach(function (day, di) {
      var items = getDayVisibleExercises(di, wk);
      var dn = items.filter(function (it) { return !!state.data.ticks[it.key]; }).length;
      var tot = items.length;
      var isRest = tot === 0;
      var isFull = !isRest && dn === tot;
      var est = estimateDayDuration(items);

      stripHtml +=
        '<button type="button" class="day-chip' + (di === todayIdx ? " today" : "") + (isFull ? " done" : "") + '" data-jump-day="' + di + '">' +
          '<strong>' + day.n.slice(0, 3) + '</strong><span>' + (isRest ? "Rest" : dn + "/" + tot) + "</span></button>";

      var bodyHtml = "";
      if (state.openDays[di]) {
        if (isRest) {
          bodyHtml = '<div class="rest-msg">Rest &amp; recovery day. Muscle fibers grow during recovery.</div>';
        } else {
          var lastGrp = "", gridOpen = false;
          items.forEach(function (it, vi) {
            if (it.groupTitle !== lastGrp) {
              if (gridOpen) bodyHtml += "</div>";
              lastGrp = it.groupTitle;
              var grpCount = items.filter(function (q) { return q.groupTitle === lastGrp; }).length;
              bodyHtml += '<div class="group-divider"><h4>' + esc(lastGrp) + '</h4><small>' + grpCount + ' exercises</small></div><div class="exercise-grid">';
              gridOpen = true;
            }
            var checked = !!state.data.ticks[it.key];
            var kg = state.data.weights[it.ex.n];
            bodyHtml +=
              '<div class="ex-card' + (checked ? " checked" : "") + '" data-open-plan="' + di + ',' + vi + '">' +
                '<div class="ex-thumb">' + ANIM.renderThumbMarkup(it.ex.pose, it.ex.tg) + '<span class="play-badge">&#9654;</span></div>' +
                '<div class="ex-info">' +
                  '<h4>' + esc(it.ex.n) + '</h4>' +
                  '<div class="ex-meta">' + esc(it.ex.sets) + ' · ~' + it.ex.dur + 'm' + (it.ex.rest ? ' · Rest ' + it.ex.rest + 's' : '') + (kg ? ' · ' + kg + ' kg' : '') + '</div>' +
                  '<ul>' + it.ex.tips.slice(0, 2).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + '</ul>' +
                '</div>' +
                '<input type="checkbox" class="ex-check" data-tick-key="' + it.key + '" aria-label="Mark ' + esc(it.ex.n) + ' complete"' + (checked ? " checked" : "") + '>' +
              '</div>';
          });
          if (gridOpen) bodyHtml += "</div>";
          bodyHtml = '<div class="day-body">' + bodyHtml + "</div>";
        }
      }

      daysHtml +=
        '<div id="dayCard' + di + '" class="day-card' + (isFull ? " done" : "") + (di === todayIdx ? " today" : "") + '">' +
          '<button type="button" class="day-head" data-toggle-day="' + di + '">' +
            '<div><h3>' + day.n + (di === todayIdx ? " (Today)" : "") + '</h3><small>' + esc(day.f) + '</small></div>' +
            '<div class="day-head-right">' +
              (!isRest ? '<span class="dur-pill">~' + est.mins + ' min · ' + est.sets + ' sets</span>' : "") +
              '<span class="status-badge">' + (isRest ? "Rest" : isFull ? "Done &#10003;" : dn + " / " + tot) + "</span>" +
            '</div>' +
          '</button>' + bodyHtml +
        "</div>";
    });

    $("dayStrip").innerHTML = stripHtml;
    $("daysContainer").innerHTML = daysHtml;

    var wkStat = calcTotalStats(wk);
    var moDone = 0;
    for (var m = 0; m < 4; m++) moDone += calcTotalStats(m).done;
    var moTotal = wkStat.total * 4;
    $("weekStat").textContent = wkStat.done + " / " + wkStat.total;
    $("weekBar").style.width = (wkStat.total ? Math.round((wkStat.done / wkStat.total) * 100) : 0) + "%";
    $("monthStat").textContent = moDone + " / " + moTotal;
    $("monthBar").style.width = (moTotal ? Math.round((moDone / moTotal) * 100) : 0) + "%";
  }

  // ---------- BODY ANATOMY & 15 MUSCLE LIBRARIES ----------
  function filteredLib() {
    var q = ($("libSearch").value || "").toLowerCase().trim();
    var grp = state.libGroup;
    var lvl = state.libLevel;
    return LIB.filter(function (ex) {
      if (lvl !== "all" && ex.lv !== lvl) return false;
      if (q) {
        return (
          ex.n.toLowerCase().indexOf(q) > -1 ||
          ex.g.toLowerCase().indexOf(q) > -1 ||
          ex.eq.toLowerCase().indexOf(q) > -1 ||
          ex.about.toLowerCase().indexOf(q) > -1
        );
      }
      if (grp === "fav") return !!state.data.favs[ex.n];
      if (grp === "all") return false;
      return ex.g === grp;
    });
  }

  function renderLibraryTab() {
    var q = ($("libSearch").value || "").trim();
    var favCount = LIB.filter(function (ex) { return !!state.data.favs[ex.n]; }).length;

    // 1. Dark-Red Interactive Front & Back Anatomical Model
    $("interactiveAnatomy").innerHTML = ANIM.renderInteractiveAnatomy(state.libGroup);

    // 2. 15-Muscle Thumbnail Strip (Image 3 style in Dark Red)
    $("muscleThumbStrip").innerHTML = GROUPS.map(function (g) {
      var isAct = state.libGroup === g.id && !q;
      return (
        '<button type="button" class="m-strip-card' + (isAct ? " active" : "") + '" data-lib-grp="' + esc(g.id) + '">' +
          ANIM.renderAnatomyMini(g.tg, g.view, true) +
          "<span>" + esc(g.id.replace(" & Cardio", "").replace(" & Core", "")) + "</span>" +
        "</button>"
      );
    }).join("");

    // 3. Pills & Level filter
    var pills = '<button type="button" data-lib-grp="all"' + (state.libGroup === "all" && !q ? ' class="active"' : "") + '>All 15 Libraries</button>';
    pills += '<button type="button" data-lib-grp="fav"' + (state.libGroup === "fav" ? ' class="active"' : "") + '>&#9733; Saved (' + favCount + ")</button>";
    GROUPS.forEach(function (g) {
      var cnt = LIB.filter(function (ex) { return ex.g === g.id; }).length;
      pills += '<button type="button" data-lib-grp="' + esc(g.id) + '"' + (state.libGroup === g.id && !q ? ' class="active"' : "") + '>' + esc(g.id) + " (" + cnt + ")</button>";
    });
    $("musclePills").innerHTML = pills;

    document.querySelectorAll("#levelFilter button").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.lvl === state.libLevel);
    });

    var showDir = state.libGroup === "all" && !q;
    $("muscleDirectory").classList.toggle("hide", !showDir);
    if (showDir) {
      $("muscleDirectory").innerHTML = GROUPS.map(function (g) {
        var count = LIB.filter(function (ex) { return ex.g === g.id; }).length;
        return (
          '<button type="button" class="muscle-card" data-lib-grp="' + esc(g.id) + '">' +
            '<div class="mc-map">' + ANIM.renderAnatomyMini(g.tg, g.view, true) + "</div>" +
            '<div><h4>' + esc(g.id) + '</h4><small>' + esc(g.desc) + '</small><span class="mc-count">' + count + " Exercises · " + g.avgSession + "</span></div>" +
          "</button>"
        );
      }).join("");
      $("libHeaderArea").innerHTML = "";
      $("libList").innerHTML = "";
      return;
    }

    var list = filteredLib();
    var groupMeta = GROUPS.find(function (g) { return g.id === state.libGroup; });

    if (groupMeta && !q) {
      $("libHeaderArea").innerHTML =
        '<div class="lib-group-banner">' +
          '<div class="lib-group-left">' +
            '<div class="anatomy-mini-strip">' + ANIM.renderAnatomyStrip(groupMeta.tg) + "</div>" +
            '<div><h3>' + esc(groupMeta.id) + ' Library (' + list.length + ' Exercises)</h3>' +
            '<p class="sub">' + esc(groupMeta.desc) + ' · Recommended: <strong>' + groupMeta.weeklySets + "</strong> (" + groupMeta.avgSession + ")</p></div>" +
          "</div>" +
          '<button type="button" class="btn-outline" data-lib-grp="all">&#8592; All 15 Muscle Groups</button>' +
        "</div>";
    } else {
      $("libHeaderArea").innerHTML = '<p class="sub" style="margin:6px 0 12px">' + list.length + " exercises found</p>";
    }

    if (!list.length) {
      $("libList").innerHTML = '<div class="panel-card"><p class="sub">No exercises matched your filter.</p></div>';
      return;
    }

    // MuscleWiki-style Numbered Cards!
    $("libList").innerHTML = list.map(function (ex, idx) {
      var fav = !!state.data.favs[ex.n];
      return (
        '<div class="wiki-card" data-open-lib="' + idx + '">' +
          '<div class="wiki-card-head">' +
            '<h4>' + (idx + 1) + ". " + esc(ex.n) + "</h4>" +
            '<span class="fav-star">' + (fav ? "&#9733;" : "") + "</span>" +
          "</div>" +
          '<div class="wiki-stage">' + ANIM.renderThumbMarkup(ex.pose, ex.tg) + '<span class="play-badge">&#9654;</span></div>' +
          '<div class="wiki-score"><strong>' + esc(ex.setsLogged) + "</strong> SETS LOGGED &bull; <strong>" + esc(ex.mScore) + "</strong> mSCORE</div>" +
          '<p class="wiki-desc">' + esc(ex.about) + "</p>" +
          '<div class="wiki-tags">' +
            '<span class="wiki-eq">' + esc(ex.lv) + " / " + esc(ex.eq) + "</span>" +
            '<span class="wiki-dur">' + esc(ex.sets) + " · ~" + ex.dur + "m</span>" +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  $("btnShowAllMuscles").addEventListener("click", function () {
    state.libGroup = "all";
    $("libSearch").value = "";
    renderLibraryTab();
  });

  // ---------- 69-MEAL NUTRITION LIBRARY (1 TO 69) ----------
  function renderMealsTab() {
    var q = ($("mealSearch").value || "").toLowerCase().trim();
    var loggedIds = Object.keys(state.data.mealLog || {}).filter(function (k) { return state.data.mealLog[k]; });

    var totCal = 0, totPro = 0, totCarb = 0, totFat = 0;
    loggedIds.forEach(function (idStr) {
      var m = MEALS.find(function (x) { return String(x.id) === String(idStr); });
      if (m) {
        totCal += m.cal;
        totPro += m.pro;
        totCarb += m.carb;
        totFat += m.fat;
      }
    });

    $("mealCountStat").textContent = loggedIds.length + " meal" + (loggedIds.length === 1 ? "" : "s");
    $("mealProStat").textContent = totPro.toFixed(1) + " g";
    $("mealCarbFatStat").textContent = totCarb.toFixed(0) + " g Carbs · " + totFat.toFixed(0) + " g Fats";
    $("mealCalStat").textContent = Math.round(totCal) + " kcal";

    $("mealCatPills").innerHTML = MEAL_CATS.map(function (c) {
      return '<button type="button" data-meal-cat="' + esc(c) + '"' + (state.mealCat === c && !q ? ' class="active"' : "") + ">" + esc(c) + "</button>";
    }).join("");

    var list = MEALS.filter(function (m) {
      if (q) {
        return (
          String(m.id) === q ||
          m.name.toLowerCase().indexOf(q) > -1 ||
          m.cat.toLowerCase().indexOf(q) > -1 ||
          m.goal.toLowerCase().indexOf(q) > -1 ||
          m.what.toLowerCase().indexOf(q) > -1
        );
      }
      if (state.mealCat === "All 69 Meals") return true;
      return m.cat === state.mealCat;
    });

    if (!list.length) {
      $("mealsGrid").innerHTML = '<div class="panel-card"><p class="sub">No meals found matching your search.</p></div>';
      return;
    }

    $("mealsGrid").innerHTML = list.map(function (m) {
      var isLogged = !!(state.data.mealLog && state.data.mealLog[m.id]);
      return (
        '<div class="meal-card' + (isLogged ? " logged" : "") + '">' +
          '<div class="meal-top">' +
            '<div><h4><span class="meal-num">#' + m.id + "</span>" + esc(m.name) + '</h4><div class="meal-serving">' + esc(m.cat) + " · Serving: " + esc(m.serving) + "</div></div>" +
            '<span class="meal-goal-badge">' + esc(m.goal) + "</span>" +
          "</div>" +
          '<div class="meal-macros">' +
            '<div class="mm-cell"><strong>' + m.cal + '</strong><span>kcal</span></div>' +
            '<div class="mm-cell"><strong>' + m.pro + 'g</strong><span>Protein</span></div>' +
            '<div class="mm-cell"><strong>' + m.carb + 'g</strong><span>Carbs</span></div>' +
            '<div class="mm-cell"><strong>' + m.fat + 'g</strong><span>Fats</span></div>' +
          "</div>" +
          '<p class="meal-what"><strong>What it does:</strong> ' + esc(m.what) + "</p>" +
          '<p class="meal-prot"><strong>Protein &amp; Quality:</strong> ' + esc(m.proteinInfo) + "</p>" +
          '<p class="meal-how"><strong>How &amp; When:</strong> ' + esc(m.how) + "</p>" +
          '<button type="button" class="meal-btn' + (isLogged ? " logged" : "") + '" data-toggle-meal="' + m.id + '">' +
            (isLogged ? "&#10003; Added to Today's Diet (Tap to remove)" : "+ Add to My Day") +
          "</button>" +
        "</div>"
      );
    }).join("");
  }

  $("mealSearch").addEventListener("input", renderMealsTab);
  $("clearMealLogBtn").addEventListener("click", function () {
    state.data.mealLog = {};
    saveUserData("MEAL_LOG", "Cleared daily meal log");
    renderMealsTab();
  });

  // ---------- TRANSFORMATION & PROGRESS PHOTO GALLERY ----------
  function photoLocalKey() {
    return "xlack_photos_v3:" + (state.user ? state.user.id : "guest");
  }

  function photoSrc(p) {
    if (!p) return "";
    if (p.imageData) return p.imageData;
    if (IS_HTTP && state.token && p.file) {
      return "/api/photos/img/" + encodeURIComponent(p.file) + "?t=" + encodeURIComponent(state.token);
    }
    return "";
  }

  function loadUserPhotos() {
    if (!state.user) return;
    if (IS_HTTP && state.token) {
      apiFetch("/api/photos").then(function (res) {
        state.photos = res.photos || [];
        renderPhotosTab();
      }).catch(function () {
        state.photos = [];
        renderPhotosTab();
      });
    } else {
      try {
        state.photos = JSON.parse(localStorage.getItem(photoLocalKey()) || "[]");
      } catch (e) {
        state.photos = [];
      }
      renderPhotosTab();
    }
  }

  function compressImageFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          var maxDim = 760;
          var w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          var canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = function () { reject(new Error("Could not read image")); };
        img.src = ev.target.result;
      };
      reader.onerror = function () { reject(new Error("Could not read file")); };
      reader.readAsDataURL(file);
    });
  }

  $("phFileInput").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    $("phUploadMsg").textContent = "Preparing photo preview...";
    compressImageFile(file).then(function (dataUrl) {
      state.pendingPhotoData = dataUrl;
      $("phPreviewImg").src = dataUrl;
      $("phPreviewImg").classList.remove("hide");
      $("phDropPrompt").classList.add("hide");
      $("phUploadMsg").textContent = "Photo ready. Select milestone & click Save Photo.";
    }).catch(function (err) {
      $("phUploadMsg").textContent = err.message || "Invalid image file.";
    });
  });

  $("phUploadBtn").addEventListener("click", function () {
    if (!state.pendingPhotoData) {
      $("phUploadMsg").textContent = "Please choose a progress photo first.";
      return;
    }
    var payload = {
      milestone: $("phMilestone").value,
      date: $("phDate").value || new Date().toISOString().slice(0, 10),
      pose: $("phPose").value,
      weight: $("phWeight").value ? +$("phWeight").value : null,
      bodyFat: $("phBodyFat").value ? +$("phBodyFat").value : null,
      notes: $("phNotes").value.trim(),
      imageData: state.pendingPhotoData
    };

    $("phUploadBtn").disabled = true;
    $("phUploadMsg").textContent = "Saving photo...";

    if (IS_HTTP && state.token) {
      apiFetch("/api/photos", { method: "POST", body: JSON.stringify(payload) })
        .then(function (res) {
          state.photos.push(res.photo);
          resetPhotoUploadForm("Saved to your private transformation timeline!");
          renderPhotosTab();
        })
        .catch(function (err) {
          $("phUploadBtn").disabled = false;
          $("phUploadMsg").textContent = err.message || "Upload failed.";
        });
    } else {
      payload.id = "ph_" + Date.now().toString(36);
      state.photos.push(payload);
      try {
        localStorage.setItem(photoLocalKey(), JSON.stringify(state.photos));
      } catch (e) {}
      resetPhotoUploadForm("Saved locally to your transformation timeline!");
      renderPhotosTab();
    }
  });

  function resetPhotoUploadForm(msg) {
    $("phUploadBtn").disabled = false;
    state.pendingPhotoData = null;
    $("phFileInput").value = "";
    $("phPreviewImg").src = "";
    $("phPreviewImg").classList.add("hide");
    $("phDropPrompt").classList.remove("hide");
    $("phNotes").value = "";
    $("phUploadMsg").textContent = msg;
  }

  function renderCompareView() {
    var list = state.photos || [];
    if (list.length < 2) {
      $("phCompareDeltaBadge").textContent = "Upload 2+ photos to compare";
      $("phCompareDeltaBadge").classList.remove("gain");
      $("phCompareGrid").innerHTML = '<p class="sub">Upload at least 2 photos (for example: Week 1 and Month 4 or Month 6) to unlock side-by-side comparison.</p>';
      $("phCompareLeft").innerHTML = "";
      $("phCompareRight").innerHTML = "";
      return;
    }

    var leftVal = $("phCompareLeft").value || list[0].id;
    var rightVal = $("phCompareRight").value || list[list.length - 1].id;
    if (!list.some(function (p) { return p.id === leftVal; })) leftVal = list[0].id;
    if (!list.some(function (p) { return p.id === rightVal; })) rightVal = list[list.length - 1].id;

    var opts = list.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.milestone) + " · " + esc(p.date) + (p.weight ? " (" + p.weight + " kg)" : "") + "</option>";
    }).join("");
    $("phCompareLeft").innerHTML = opts;
    $("phCompareRight").innerHTML = opts;
    $("phCompareLeft").value = leftVal;
    $("phCompareRight").value = rightVal;

    var pA = list.find(function (p) { return p.id === leftVal; }) || list[0];
    var pB = list.find(function (p) { return p.id === rightVal; }) || list[list.length - 1];

    if (pA.weight != null && pB.weight != null) {
      var diff = +(pB.weight - pA.weight).toFixed(1);
      var sign = diff > 0 ? "+" : "";
      $("phCompareDeltaBadge").textContent = (diff === 0 ? "Same Weight (0 kg)" : sign + diff + " kg " + (diff > 0 ? "Gained" : "Lost"));
      $("phCompareDeltaBadge").classList.toggle("gain", diff !== 0);
    } else {
      $("phCompareDeltaBadge").textContent = esc(pA.milestone) + " vs " + esc(pB.milestone);
      $("phCompareDeltaBadge").classList.remove("gain");
    }

    function slotHtml(p, label) {
      return (
        '<div class="compare-slot">' +
          '<img src="' + photoSrc(p) + '" alt="' + esc(p.milestone) + '">' +
          '<div class="compare-meta">' +
            '<div><strong>' + esc(label + ": " + p.milestone) + '</strong><div><span>' + esc(p.date) + " · " + esc(p.pose) + "</span></div></div>" +
            '<strong>' + (p.weight != null ? p.weight + " kg" : "--") + "</strong>" +
          "</div>" +
        "</div>"
      );
    }
    $("phCompareGrid").innerHTML = slotHtml(pA, "BEFORE") + slotHtml(pB, "AFTER");
  }

  $("phCompareLeft").addEventListener("change", renderCompareView);
  $("phCompareRight").addEventListener("change", renderCompareView);

  function renderPhotosTab() {
    var list = state.photos || [];
    $("phTotalStat").textContent = list.length + " photo" + (list.length === 1 ? "" : "s");

    var weighed = list.filter(function (p) { return p.weight != null; });
    if (weighed.length >= 2) {
      var firstW = weighed[0].weight, lastW = weighed[weighed.length - 1].weight;
      var delta = +(lastW - firstW).toFixed(1);
      $("phDeltaStat").textContent = (delta > 0 ? "+" : "") + delta + " kg";
      $("phWeightRangeSub").textContent = firstW + " kg (" + weighed[0].milestone + ") -> " + lastW + " kg (" + weighed[weighed.length - 1].milestone + ")";
    } else if (weighed.length === 1) {
      $("phDeltaStat").textContent = weighed[0].weight + " kg";
      $("phWeightRangeSub").textContent = "Starting weight logged at " + weighed[0].milestone;
    } else {
      $("phDeltaStat").textContent = "--";
      $("phWeightRangeSub").textContent = "Upload 2+ weighed photos to track gain/loss";
    }

    if (list.length) {
      var latest = list[list.length - 1];
      $("phLatestStat").textContent = latest.milestone;
      $("phSpanStat").textContent = "Latest on " + latest.date + " (" + latest.pose + ")";
    } else {
      $("phLatestStat").textContent = "None yet";
      $("phSpanStat").textContent = "Start with Week 1 today";
    }

    document.querySelectorAll("[data-ph-filter]").forEach(function (b) {
      b.classList.toggle("active", b.dataset.phFilter === state.phFilter);
    });

    renderCompareView();

    var filtered = list.filter(function (p) {
      if (state.phFilter === "all") return true;
      if (state.phFilter === "weekly") return p.milestone.indexOf("Week") === 0;
      if (state.phFilter === "monthly") return p.milestone.indexOf("Month") === 0 || p.milestone === "1 Year";
      return p.pose === state.phFilter;
    });

    if (!filtered.length) {
      $("phGalleryGrid").innerHTML = '<p class="sub">No transformation photos in this view yet. Upload your first progress photo above!</p>';
      return;
    }

    $("phGalleryGrid").innerHTML = filtered.map(function (p) {
      return (
        '<div class="photo-card">' +
          '<div class="photo-card-media">' +
            '<img src="' + photoSrc(p) + '" alt="' + esc(p.milestone) + ' progress photo">' +
            '<span class="photo-milestone-tag">' + esc(p.milestone) + "</span>" +
            '<span class="photo-pose-tag">' + esc(p.pose) + "</span>" +
          "</div>" +
          '<div class="photo-card-body">' +
            '<div class="photo-card-top"><strong>' + (p.weight != null ? p.weight + " kg" : "No weight") + "</strong><small>" + esc(p.date) + (p.bodyFat != null ? " · " + p.bodyFat + "% BF" : "") + "</small></div>" +
            '<p class="photo-card-notes">' + esc(p.notes || "Progress check-in") + "</p>" +
            '<div class="photo-card-actions">' +
              '<button type="button" class="btn-ghost-sm" data-set-compare-left="' + esc(p.id) + '">Set Before</button>' +
              '<button type="button" class="btn-ghost-sm" data-set-compare-right="' + esc(p.id) + '">Set After</button>' +
              '<button type="button" class="btn-link-muted" data-del-photo="' + esc(p.id) + '">Delete</button>' +
            "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  // ---------- GUIDED EXERCISE MODAL + IN-WORKOUT REST TIMER ----------
  var modalCtx = null, rafId = 0, lastTs = 0, animTime = 0, isPaused = false, speed = 1, lastPhase = -1;
  var PHASES = ["SETUP", "EXECUTE", "HOLD", "RETURN"], PHASE_DURS = [1, 3, 1, 3], CYCLE_DUR = 8;
  var restInterval = 0, restLeft = 0;

  function playBeep() {
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        var ctx = new AudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = "sine"; osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(); osc.stop(ctx.currentTime + 0.36);
      }
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
    } catch (e) {}
  }

  function formatClock(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function stopRestTimer() {
    clearInterval(restInterval); restInterval = 0; restLeft = 0;
    $("wtClock").textContent = "00:00";
    $("wtClock").classList.remove("running", "done");
    $("wtStopBtn").classList.add("hide");
    document.querySelectorAll("[data-rest]").forEach(function (b) { b.classList.remove("active"); });
  }

  function startRestTimer(seconds, btnEl) {
    clearInterval(restInterval); restLeft = seconds;
    $("wtClock").textContent = formatClock(restLeft);
    $("wtClock").classList.remove("done"); $("wtClock").classList.add("running");
    $("wtStopBtn").classList.remove("hide");
    document.querySelectorAll("[data-rest]").forEach(function (b) { b.classList.toggle("active", b === btnEl); });
    restInterval = setInterval(function () {
      restLeft--;
      if (restLeft > 0) $("wtClock").textContent = formatClock(restLeft);
      else {
        clearInterval(restInterval); restInterval = 0;
        $("wtClock").textContent = "GO!"; $("wtClock").classList.remove("running"); $("wtClock").classList.add("done");
        $("wtStopBtn").classList.add("hide"); playBeep();
      }
    }, 1000);
  }

  document.querySelectorAll("[data-rest]").forEach(function (btn) {
    btn.addEventListener("click", function () { startRestTimer(+btn.dataset.rest, btn); });
  });
  $("wtStopBtn").addEventListener("click", stopRestTimer);

  function easeCos(f) { return 0.5 - 0.5 * Math.cos(Math.PI * f); }

  function openModal(items, startIndex) {
    modalCtx = { list: items, index: startIndex };
    isPaused = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $("modalPlayBtn").textContent = isPaused ? "Play" : "Pause";
    renderModalExercise();
    $("exerciseModal").classList.add("on");
    document.body.style.overflow = "hidden";
    lastTs = 0; cancelAnimationFrame(rafId); rafId = requestAnimationFrame(modalFrameLoop);
  }

  function closeModal() {
    if (!modalCtx) return;
    $("exerciseModal").classList.remove("on");
    document.body.style.overflow = "";
    cancelAnimationFrame(rafId); stopRestTimer(); modalCtx = null;
    renderWorkoutTab(); renderLibraryTab();
  }

  function renderModalExercise() {
    var item = modalCtx.list[modalCtx.index], ex = item.ex;
    $("modalGroupKicker").textContent = (item.groupTitle || ex.g).toUpperCase();
    $("modalTitle").textContent = ex.n;
    $("modalMeta").textContent = ex.sets + " · Est. " + ex.dur + " min" + (ex.rest ? " · Rest " + ex.rest + "s" : "") + " · mSCORE " + ex.mScore;
    $("modalAnatomy").innerHTML = ANIM.renderAnatomyStrip(ex.tg);
    $("modalAbout").textContent = ex.about;

    var badges = [ex.lv, ex.eq, ex.sec && ex.sec !== "None" ? "Also works: " + ex.sec : ""].filter(Boolean);
    $("modalBadges").innerHTML = badges.map(function (b) { return "<span>" + esc(b) + "</span>"; }).join("");
    $("modalSteps").innerHTML = ex.st.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    $("modalCues").innerHTML = ex.tips.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("");
    $("modalMistake").innerHTML = "<strong>Common Mistake &amp; Fix</strong>" + esc(MISTAKES[ex.pose] || "Control the full range of motion.");

    var kg = state.data.weights[ex.n], pr = state.data.prs[ex.n];
    $("modalWeightInput").value = kg || "";
    $("modalPrBadge").textContent = pr ? "Personal Record: " + pr + " kg" : "";

    var hasKey = !!item.key;
    $("modalDoneBtn").style.display = hasKey ? "" : "none";
    $("modalDoneBtn").textContent = hasKey && state.data.ticks[item.key] ? "UNDO DONE" : "MARK DONE";
    $("modalFavBtn").classList.toggle("on", !!state.data.favs[ex.n]);
    animTime = 0; lastPhase = -1;
  }

  function modalFrameLoop(ts) {
    if (!modalCtx) return;
    var dt = lastTs ? (ts - lastTs) / 1000 : 0; lastTs = ts;
    if (!isPaused) animTime += dt * speed;
    var ex = modalCtx.list[modalCtx.index].ex;
    var c = animTime % CYCLE_DUR, ph = 0, acc = 0;
    while (ph < 3 && c >= acc + PHASE_DURS[ph]) { acc += PHASE_DURS[ph]; ph++; }
    var frac = (c - acc) / PHASE_DURS[ph];
    var q = ph === 1 ? easeCos(frac) : ph === 3 ? 1 - easeCos(frac) : ph === 2 ? 1 : 0;
    $("modalStageSvg").innerHTML = ANIM.renderFrame(ex.pose, q, ex.tg);

    if (ph !== lastPhase) {
      lastPhase = ph;
      $("modalCaption").textContent = ph < 3 ? (ex.st[ph] || ex.tips[ph] || "") : "Return slowly under control. Never drop the weight.";
      document.querySelectorAll("#modalCues li").forEach(function (li, i) { li.classList.toggle("on", i === ph); });
    }
    $("modalPhasePill").textContent = PHASES[ph] + " · " + Math.ceil(PHASE_DURS[ph] - (c - acc)) + "s";
    document.querySelectorAll(".tempo-bars b").forEach(function (bar, i) { bar.style.width = (i < ph ? 100 : i === ph ? frac * 100 : 0) + "%"; });
    $("modalRepReadout").textContent = "Rep " + (Math.floor(animTime / CYCLE_DUR) + 1);
    rafId = requestAnimationFrame(modalFrameLoop);
  }

  $("modalCloseBtn").addEventListener("click", closeModal);
  $("exerciseModal").addEventListener("click", function (e) { if (e.target === $("exerciseModal")) closeModal(); });
  $("modalPlayBtn").addEventListener("click", function () { isPaused = !isPaused; this.textContent = isPaused ? "Play" : "Pause"; });
  document.querySelectorAll("[data-speed]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      speed = +btn.dataset.speed;
      document.querySelectorAll("[data-speed]").forEach(function (b) { b.classList.toggle("active", b === btn); });
    });
  });
  $("modalPrevBtn").addEventListener("click", function () { modalCtx.index = (modalCtx.index - 1 + modalCtx.list.length) % modalCtx.list.length; renderModalExercise(); });
  $("modalNextBtn").addEventListener("click", function () { modalCtx.index = (modalCtx.index + 1) % modalCtx.list.length; renderModalExercise(); });

  $("modalDoneBtn").addEventListener("click", function () {
    var item = modalCtx.list[modalCtx.index];
    if (!item.key) return;
    state.data.ticks[item.key] = !state.data.ticks[item.key];
    var wasDone = state.data.ticks[item.key];
    saveUserData("WORKOUT_UPDATE", (wasDone ? "Completed " : "Unchecked ") + item.ex.n);
    renderModalExercise();
    if (wasDone) {
      if (item.ex.rest) startRestTimer(item.ex.rest, null);
      if (modalCtx.list.length > 1) {
        setTimeout(function () {
          if (!modalCtx) return;
          modalCtx.index = (modalCtx.index + 1) % modalCtx.list.length;
          renderModalExercise();
        }, 420);
      }
    }
  });

  $("modalFavBtn").addEventListener("click", function () {
    var name = modalCtx.list[modalCtx.index].ex.n;
    if (state.data.favs[name]) delete state.data.favs[name];
    else state.data.favs[name] = true;
    saveUserData("FAVORITE_UPDATE", "Toggled favorite: " + name);
    this.classList.toggle("on", !!state.data.favs[name]);
  });

  $("modalWeightInput").addEventListener("change", function () {
    var name = modalCtx.list[modalCtx.index].ex.n;
    var val = +this.value;
    if (val > 0) {
      state.data.weights[name] = val;
      if (val > (state.data.prs[name] || 0)) state.data.prs[name] = val;
    } else delete state.data.weights[name];
    saveUserData("WEIGHT_PR", "Logged " + val + " kg on " + name);
    var pr = state.data.prs[name];
    $("modalPrBadge").textContent = pr ? "Personal Record: " + pr + " kg" : "";
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modalCtx) closeModal();
  });

  // ---------- DELEGATED CLICKS & INPUTS ----------
  document.addEventListener("click", function (e) {
    if (!state.user) return;
    var t = e.target;
    if (t.classList.contains("ex-check")) return;

    var weekBtn = t.closest("[data-week]");
    if (weekBtn) { state.data.activeWeek = +weekBtn.dataset.week; saveUserData("WEEK_CHANGE", "Switched to Week " + (state.data.activeWeek + 1)); renderWorkoutTab(); return; }

    var modeBtn = t.closest("[data-mode]");
    if (modeBtn) { state.data.focusedMode = modeBtn.dataset.mode === "focused"; saveUserData("MODE_CHANGE", state.data.focusedMode ? "Focused mode" : "Full mode"); renderWorkoutTab(); return; }

    var dayToggle = t.closest("[data-toggle-day]");
    if (dayToggle) { var di = +dayToggle.dataset.toggleDay; state.openDays[di] = !state.openDays[di]; renderWorkoutTab(); return; }

    var jumpChip = t.closest("[data-jump-day]");
    if (jumpChip) {
      var jdi = +jumpChip.dataset.jumpDay; state.openDays = {}; state.openDays[jdi] = true; renderWorkoutTab();
      var el = $("dayCard" + jdi); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    var libGrpBtn = t.closest("[data-lib-grp]");
    if (libGrpBtn) { state.libGroup = libGrpBtn.dataset.libGrp; $("libSearch").value = ""; renderLibraryTab(); return; }

    var lvlBtn = t.closest("[data-lvl]");
    if (lvlBtn) { state.libLevel = lvlBtn.dataset.lvl; renderLibraryTab(); return; }

    var mealCatBtn = t.closest("[data-meal-cat]");
    if (mealCatBtn) { state.mealCat = mealCatBtn.dataset.mealCat; $("mealSearch").value = ""; renderMealsTab(); return; }

    var mealToggleBtn = t.closest("[data-toggle-meal]");
    if (mealToggleBtn) {
      var mid = mealToggleBtn.dataset.toggleMeal;
      state.data.mealLog = state.data.mealLog || {};
      if (state.data.mealLog[mid]) delete state.data.mealLog[mid];
      else state.data.mealLog[mid] = true;
      var mealObj = MEALS.find(function (m) { return String(m.id) === String(mid); });
      saveUserData("MEAL_LOG", (state.data.mealLog[mid] ? "Added #" : "Removed #") + mid + (mealObj ? " " + mealObj.name : ""));
      renderMealsTab();
      return;
    }

    var phFilterBtn = t.closest("[data-ph-filter]");
    if (phFilterBtn) {
      state.phFilter = phFilterBtn.dataset.phFilter;
      renderPhotosTab();
      return;
    }

    var setLeft = t.closest("[data-set-compare-left]");
    if (setLeft) {
      $("phCompareLeft").value = setLeft.dataset.setCompareLeft;
      renderCompareView();
      $("phCompareCard").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    var setRight = t.closest("[data-set-compare-right]");
    if (setRight) {
      $("phCompareRight").value = setRight.dataset.setCompareRight;
      renderCompareView();
      $("phCompareCard").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    var delPhoto = t.closest("[data-del-photo]");
    if (delPhoto) {
      if (!confirm("Delete this progress photo from your timeline?")) return;
      var pid = delPhoto.dataset.delPhoto;
      if (IS_HTTP && state.token) {
        apiFetch("/api/photos/" + encodeURIComponent(pid), { method: "DELETE" }).then(function () {
          state.photos = state.photos.filter(function (p) { return p.id !== pid; });
          renderPhotosTab();
        }).catch(function () {});
      } else {
        state.photos = state.photos.filter(function (p) { return p.id !== pid; });
        try { localStorage.setItem(photoLocalKey(), JSON.stringify(state.photos)); } catch (e) {}
        renderPhotosTab();
      }
      return;
    }

    var openPlan = t.closest("[data-open-plan]");
    if (openPlan) {
      var parts = openPlan.dataset.openPlan.split(",");
      var planItems = getDayVisibleExercises(+parts[0]).map(function (it) { return { ex: it.ex, groupTitle: it.groupTitle, key: it.key }; });
      if (planItems.length) openModal(planItems, +parts[1] || 0);
      return;
    }

    var openLib = t.closest("[data-open-lib]");
    if (openLib) {
      var libItems = filteredLib().map(function (ex) { return { ex: ex, groupTitle: ex.g, key: null }; });
      if (libItems.length) openModal(libItems, +openLib.dataset.openLib || 0);
    }
  });

  document.addEventListener("change", function (e) {
    if (!state.user) return;
    if (e.target.classList.contains("ex-check")) {
      var key = e.target.dataset.tickKey;
      if (e.target.checked) state.data.ticks[key] = true;
      else delete state.data.ticks[key];
      saveUserData("WORKOUT_UPDATE", (e.target.checked ? "Checked " : "Unchecked ") + key);
      renderWorkoutTab();
    }
  });

  $("libSearch").addEventListener("input", renderLibraryTab);
  $("resetTicksBtn").addEventListener("click", function () {
    if (!confirm("Reset all completed workout ticks for your account?")) return;
    state.data.ticks = {};
    saveUserData("WORKOUT_RESET", "Reset all workout ticks");
    renderWorkoutTab();
  });

  // ---------- PROFILE & DIET ----------
  function syncProfileForms() {
    var p = state.data.profile || {};
    $("pName").value = p.name || ""; $("pAge").value = p.age || 22; $("pHeight").value = p.height || 172;
    $("pWeight").value = p.weight || 70; $("pSex").value = p.sex != null ? String(p.sex) : "1"; $("pGoal").value = p.goal != null ? String(p.goal) : "0";
    $("dAge").value = p.age || 22; $("dHeight").value = p.height || 172; $("dWeight").value = p.weight || 70;
    $("dSex").value = p.sex != null ? String(p.sex) : "1"; $("dGoal").value = p.goal != null ? String(p.goal) : "0"; $("dActivity").value = p.activity || "1.55";
  }

  function renderProfileStats() {
    var ticksDone = Object.keys(state.data.ticks).filter(function (k) { return state.data.ticks[k]; }).length;
    var favCount = Object.keys(state.data.favs).length;
    var prKeys = Object.keys(state.data.prs);
    $("pStatDone").textContent = ticksDone;
    $("pStatFav").textContent = favCount;
    $("pStatPr").textContent = prKeys.length;
    $("pStatGoal").textContent = goalLabel(state.data.profile.goal);

    $("prBoard").innerHTML = !prKeys.length
      ? '<p class="sub">No personal records logged yet. Open any exercise and log weight (kg) to set a PR.</p>'
      : prKeys.map(function (name) { return '<div class="pr-item"><span>' + esc(name) + "</span><strong>" + state.data.prs[name] + " kg</strong></div>"; }).join("");
  }

  $("saveProfBtn").addEventListener("click", function () {
    state.data.profile = {
      name: $("pName").value.trim().slice(0, 40) || "Athlete",
      age: +$("pAge").value || 22, height: +$("pHeight").value || 172, weight: +$("pWeight").value || 70,
      sex: $("pSex").value, goal: $("pGoal").value, activity: (state.data.profile && state.data.profile.activity) || "1.55"
    };
    saveUserData("PROFILE_UPDATE", "Updated profile (" + state.data.profile.weight + " kg, " + goalLabel(state.data.profile.goal) + ")");
    syncProfileForms(); updateUserHeader(); renderWorkoutTab(); renderProfileStats(); calculateDietMetrics(false);
    var toast = $("profSaveMsg"); toast.textContent = "Profile updated and synced privately."; toast.classList.remove("hide");
    setTimeout(function () { toast.classList.add("hide"); }, 3000);
  });

  function calculateDietMetrics(shouldSave) {
    var h = +$("dHeight").value, w = +$("dWeight").value, a = +$("dAge").value, s = +$("dSex").value, ac = +$("dActivity").value, g = +$("dGoal").value;
    if (!(h > 100 && w > 25 && a > 10)) return;
    if (shouldSave) {
      state.data.profile.height = h; state.data.profile.weight = w; state.data.profile.age = a;
      state.data.profile.sex = String(s); state.data.profile.activity = String(ac); state.data.profile.goal = String(g);
      saveUserData("DIET_UPDATE", "Calculated diet target (" + w + " kg)");
      syncProfileForms(); updateUserHeader();
    }
    var m = h / 100, bmi = w / (m * m), lo = 18.5 * m * m, hi = 24.9 * m * m, ideal = 22 * m * m;
    var bf = Math.max(3, 1.2 * bmi + 0.23 * a - 10.8 * s - 5.4);
    var bmr = 10 * w + 6.25 * h - 5 * a + (s ? 5 : -161);
    var kcal = Math.round(bmr * ac + g), protein = Math.round(w * 1.8), fats = Math.round((kcal * 0.25) / 9);
    var carbs = Math.max(50, Math.round((kcal - protein * 4 - fats * 9) / 4));
    var cat = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Healthy" : bmi < 30 ? "Overweight" : "Obese";
    function box(v, l) { return '<div class="metric-box"><strong>' + v + "</strong><span>" + l + "</span></div>"; }
    $("dietMetricsGrid").innerHTML =
      box(bmi.toFixed(1) + " (" + cat + ")", "BMI") + box(lo.toFixed(0) + "-" + hi.toFixed(0) + " kg", "Healthy Weight Range") +
      box(ideal.toFixed(0) + " kg", "Target Weight") + box(bf.toFixed(0) + "%", "Est. Body Fat") +
      box(kcal + " kcal", "Daily Calories") + box(protein + " g", "Daily Protein (1.8g/kg)") +
      box(carbs + " g", "Daily Carbs") + box(fats + " g · 3.5 L water", "Healthy Fats & Hydration");
    var diff = w - ideal;
    $("dietSummaryMsg").textContent = Math.abs(diff) < 2
      ? "You are near your optimal weight. Focus on progressive overload and " + protein + " g protein daily."
      : diff > 0
        ? "You are ~" + diff.toFixed(0) + " kg above target. Target " + kcal + " kcal/day to drop 0.3-0.5 kg/week."
        : "You are ~" + (-diff).toFixed(0) + " kg below target. Eat " + kcal + " kcal/day with strength training.";
    $("dietResultsWrap").classList.remove("hide");
  }
  $("calcPlanBtn").addEventListener("click", function () { calculateDietMetrics(true); });

  // ---------- PERSONAL CSV EXPORT ----------
  function buildCsv() {
    var rows = [["Week", "Day", "Muscle Group", "Exercise", "Sets x Reps", "Duration (min)", "Completed", "Weight (kg)"]];
    for (var w = 0; w < 4; w++) {
      SPLIT.forEach(function (day, di) {
        var idx = 0;
        day.groups.forEach(function (grp) {
          grp.list.forEach(function (exName) {
            var ex = LIB_MAP[exName], key = "w" + w + "d" + di + "e" + idx; idx++;
            if (!ex) return;
            rows.push([w + 1, day.n, grp.p, ex.n, ex.sets, ex.dur, state.data.ticks[key] ? "Yes" : "No", state.data.weights[ex.n] || ""]);
          });
        });
      });
    }
    return "\uFEFF" + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
  }

  $("exportCsvBtn").addEventListener("click", function () {
    var csvText = buildCsv();
    try {
      var blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = "xlack-gym-my-workout-log.csv";
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
    } catch (e) {
      $("csvFallback").value = csvText; $("csvFallback").classList.remove("hide");
    }
  });

  // ---------- ADMIN MONITOR (Server-verified admin only) ----------
  var lastAdminOverview = null;
  function loadAdminOverview() {
    if (!state.user || !state.user.isAdmin) return;
    if (!IS_HTTP) {
      $("adminUsersTableWrap").innerHTML = '<p class="sub">Run the local server (node server.js) on port 8090 to view multi-user Excel logs and email sync.</p>';
      return;
    }
    apiFetch("/api/admin/overview").then(function (res) {
      lastAdminOverview = res;
      var ownerEmail = res.adminEmail || "Owner Email";
      $("adminOwnerMeta").textContent = "Connected Owner Email: " + ownerEmail + " · Live tracking of every user login, workout session, PR & meal log.";
      $("adminWebhook").value = res.webhookUrl || "";
      $("chkNotifyLogin").checked = !!res.notifyOnLogin;
      $("chkNotifyWorkout").checked = !!res.notifyOnWorkout;
      $("adminMailStatus").textContent = res.hasAppPassword
        ? "Gmail SMTP App Password is saved. Automated notifications to " + ownerEmail + " are active."
        : "Excel CSV logs are live! Add your 16-character Gmail App Password above to also receive automatic emails at " + ownerEmail + ".";

      if (!res.users.length) {
        $("adminUsersTableWrap").innerHTML = '<p class="sub">No users registered yet.</p>';
      } else {
        $("adminUsersTableWrap").innerHTML =
          '<table class="admin-table"><thead><tr><th>Name</th><th>Email / Username</th><th>Goal</th><th>Stats</th><th>Completed</th><th>PRs</th><th>Meals</th><th>Last Login</th></tr></thead><tbody>' +
          res.users.map(function (u) {
            var prs = Object.entries(u.prs || {}).map(function (kv) { return kv[0] + ": " + kv[1] + "kg"; }).join(", ") || "-";
            return "<tr><td><strong>" + esc(u.name) + "</strong></td><td>" + esc(u.username) + "</td><td>" + esc(u.goal) +
              "</td><td>" + (u.height || "-") + "cm / " + (u.weight || "-") + "kg</td><td>" + u.doneCount + "</td><td>" + esc(prs) +
              "</td><td>" + u.mealsLogged + "</td><td>" + esc((u.lastLoginAt || "").slice(0, 19).replace("T", " ")) + "</td></tr>";
          }).join("") +
          "</tbody></table>";
      }

      $("adminRecentLogs").innerHTML = (res.recentLogs || []).slice(1).map(function (line) {
        return '<div class="log-row">' + esc(line) + "</div>";
      }).join("") || '<p class="sub">No activity rows yet.</p>';
    }).catch(function (err) {
      $("adminUsersTableWrap").innerHTML = '<p class="sub">' + esc(err.message) + "</p>";
    });
  }

  $("saveMailConfigBtn").addEventListener("click", function () {
    apiFetch("/api/admin/config", {
      method: "POST",
      body: JSON.stringify({
        gmailAppPassword: $("adminAppPass").value.trim(),
        webhookUrl: $("adminWebhook").value.trim(),
        notifyOnLogin: $("chkNotifyLogin").checked,
        notifyOnWorkout: $("chkNotifyWorkout").checked
      })
    }).then(function () {
      $("adminAppPass").value = "";
      $("adminMailStatus").textContent = "Gmail & Webhook sync settings saved!";
      loadAdminOverview();
    }).catch(function (err) { $("adminMailStatus").textContent = err.message; });
  });

  $("testGmailBtn").addEventListener("click", function () {
    $("adminMailStatus").textContent = "Sending test email...";
    apiFetch("/api/admin/test-email", { method: "POST" }).then(function () {
      var ownerEmail = (lastAdminOverview && lastAdminOverview.adminEmail) || "your connected email";
      $("adminMailStatus").textContent = "Success! Check your inbox at " + ownerEmail + ".";
    }).catch(function (err) {
      $("adminMailStatus").textContent = err.message;
    });
  });

  $("emailGmailBtn").addEventListener("click", function () {
    var ownerEmail = (lastAdminOverview && lastAdminOverview.adminEmail) || "";
    var users = (lastAdminOverview && lastAdminOverview.users) || [];
    var summary = users.map(function (u) {
      return u.name + " (" + u.username + ") | Goal: " + u.goal + " | Completed: " + u.doneCount + " | Last Login: " + (u.lastLoginAt || "");
    }).join("\n");
    var url = "https://mail.google.com/mail/?view=cm&to=" + encodeURIComponent(ownerEmail) +
      "&su=" + encodeURIComponent("XLACK GYM User Session & Workout Report") +
      "&body=" + encodeURIComponent("XLACK GYM Registered Users Report:\n\n" + (summary || "No users yet."));
    window.open(url, "_blank", "noopener");
  });

  // ---------- BOOT ----------
  function boot() {
    var sess = readSession();
    if (sess && sess.token && IS_HTTP) {
      state.token = sess.token;
      apiFetch("/api/me").then(function (res) {
        startSession(res.user, res.data, sess.token);
      }).catch(function () {
        writeSession(null);
        $("authGate").classList.remove("hide");
        $("appShell").classList.add("hide");
      });
      return;
    }
    if (sess && sess.userId && !IS_HTTP) {
      var users = readLocalUsers();
      var found = Object.values(users).find(function (u) { return u.id === sess.userId; });
      if (found) {
        startSession(found, loadLocalData(found.id), null);
        return;
      }
      writeSession(null);
    }
    $("authGate").classList.remove("hide");
    $("appShell").classList.add("hide");
  }

  boot();
})();
