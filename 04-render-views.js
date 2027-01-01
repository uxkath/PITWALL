      function renderStrategy() {
        renderCircuitMap();
        const activeSpec = TYRE_COMPOUNDS[state.selectedCompound] || TYRE_COMPOUNDS.SOFT;
        const limit = activeSpec.maxHours;
        const activeFilter = VALID_DECK_FILTERS.includes(state.deckFilter) ? state.deckFilter : "ALL";

        const tyreCountEl = document.getElementById("tyrePlanCountPill");
        if (tyreCountEl) tyreCountEl.textContent = `${getAllocatedTyreCount()}/24H`;

        const liveStintEl = document.getElementById("tyreLiveStintGraphic");
        if (liveStintEl) {
          const activePresetId = detectActiveTyrePreset(state.hours);
          const activePresetObj = TYRE_RHYTHM_PRESETS.find(p => p.id === activePresetId);
          const label = activePresetObj ? activePresetObj.title.toUpperCase() : (getAllocatedTyreCount() === 0 ? "NOT SET" : "CUSTOM PLAN");
          const stintSig = getStintSegments24h(state.hours).map(s => `${s.compound}:${s.startHour}:${s.len}`).join("|");
          const hasChanged = window._lastLiveStintSignature !== undefined && window._lastLiveStintSignature !== stintSig;
          window._lastLiveStintSignature = stintSig;
          liveStintEl.innerHTML = `
            <div class="tyre-live-stint-box">
              <div class="tyre-live-stint-head">
                <span>CURRENT STINT PLAN · 5 AM – 5 AM</span>
                <span>${esc(label)}</span>
              </div>
              ${renderF1StintGraphic(state.hours, { size: "lg", showTicks: true, animate: hasChanged })}
            </div>
          `;
        }

        const presetRowEl = document.getElementById("tyrePresetPickerRow");
        if (presetRowEl) {
          const activePresetId = detectActiveTyrePreset(state.hours);
          presetRowEl.innerHTML = TYRE_RHYTHM_PRESETS.map(p => {
            const isAct = activePresetId === p.id;
            return `
              <button type="button" class="tyre-preset-card ${isAct ? "is-active" : ""}" data-action="apply-tyre-preset" data-preset="${p.id}" aria-pressed="${isAct ? "true" : "false"}">
                <div class="tyre-preset-card-top">
                  <span class="tyre-preset-card-title">${esc(p.title)}</span>
                  <span class="tyre-preset-card-tag">${isAct ? "✓ " : ""}${p.tag}</span>
                </div>
                ${renderF1StintGraphic(buildTyrePresetHours(p.id), { size: "sm", showTicks: true })}
              </button>
            `;
          }).join("");
        }

        const customDrawerEl = document.getElementById("tyreCustomDrawer");
        const customToggleBtn = document.getElementById("tyreCustomToggleBtn");
        const customChevron = document.getElementById("tyreCustomToggleChevron");
        if (customDrawerEl) customDrawerEl.hidden = !tyreCustomizerOpen;
        if (customToggleBtn) customToggleBtn.setAttribute("aria-expanded", tyreCustomizerOpen ? "true" : "false");
        if (customChevron) customChevron.textContent = tyreCustomizerOpen ? "▾" : "▸";

        document.getElementById("tyreCompoundSelectorRow").innerHTML = COMPOUND_ORDER.map(compKey => {
          const spec = TYRE_COMPOUNDS[compKey];
          const usedSets = getCompoundSetsUsed(compKey);
          const leftSets = Math.max(0, spec.maxSets - usedSets);
          const isSelected = state.selectedCompound === compKey;
          const pipColor = compKey === "HARD" ? "#0f172a" : compKey === "MEDIUM" ? "#eab308" : "#e10600";
          const pipsHtml = Array.from({ length: spec.maxSets }, (_, idx) => {
            const isAvail = idx < leftSets;
            return `<span class="tyre-set-pip ${isAvail ? "" : "is-used"}" style="background:${pipColor}; border:1.5px solid ${compKey === "MEDIUM" ? "#ca8a04" : pipColor};"></span>`;
          }).join("");

          return `
            <button
              type="button"
              class="compound-selector-btn ${isSelected ? "is-selected" : ""}"
              data-action="select-compound"
              data-compound="${compKey}"
              aria-pressed="${isSelected ? "true" : "false"}"
              aria-label="${spec.name}, max ${spec.maxHours} hours, ${leftSets} of ${spec.maxSets} sets left, ${spec.paceLabel} XP"
              style="width:100%; justify-content:flex-start; text-align:left; padding:12px 14px; gap:14px; border-radius:14px;"
            >
              ${renderTyreCompoundBadge(compKey, 48)}
              <span style="display:flex; flex-direction:column; gap:7px; flex:1; min-width:0;">
                <span style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                  <span style="font-family:var(--font-display); font-size:15px; font-weight:700; letter-spacing:0.03em;">${spec.name.toUpperCase()}</span>
                  <span class="tyre-pace-pill">${spec.paceLabel} XP</span>
                </span>
                <span style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                  <span class="tyre-spec-chip">⏱ ${spec.maxHours}H</span>
                  <span class="tyre-sets-pips" title="${leftSets} of ${spec.maxSets} sets left">${pipsHtml}</span>
                </span>
              </span>
            </button>
          `;
        }).join("");

        const hasStart = state.stintStartHour !== null;
        const startLapIdx = hasStart ? getLapIndex(state.stintStartHour) : -1;

        document.getElementById("stintHoursGrid").innerHTML = Array.from({ length: 24 }, (_, lapIdx) => {
          const h = getHourFromLapIndex(lapIdx);
          const comp = state.hours[h];
          const compSpec = comp && TYRE_COMPOUNDS[comp];
          const isStart = hasStart && state.stintStartHour === h;
          const diff = hasStart ? (lapIdx - startLapIdx) : 0;
          const inRange = hasStart && diff > 0 && diff < limit;
          const outRange = hasStart && !isStart && !inRange;
          const rangeCls = isStart ? "active-start" : inRange ? "in-stint-range" : outRange ? "out-of-stint-range" : "";
          return `
            <button
              type="button"
              class="hour-slot-btn ${rangeCls}"
              data-action="click-hour-slot"
              data-hour="${h}"
              aria-label="${formatHour12(h)}"
            >
              <span style="font-family:var(--font-mono); font-size:10px; font-weight:800; line-height:1;">${formatHour12(h)}</span>
              ${compSpec
                ? renderTyreCompoundBadge(comp, 32)
                : `<span class="stint-open-slot" aria-hidden="true">--</span>`
              }
            </button>
          `;
        }).join("");

        const activeTab = state.deckTab === "RECHARGE" ? "RECHARGE" : "DRIVE";
        const tabModes = activeTab === "DRIVE"
          ? [
              { key: "ALL", label: "ALL", color: "" },
              { key: "OVERTAKE", label: "OVERTAKE", color: "#e10600" },
              { key: "BOOST", label: "BOOST", color: "#ea580c" },
              { key: "CRUISE", label: "CRUISE", color: "#ca8a04" }
            ]
          : [
              { key: "ALL", label: "ALL", color: "" },
              { key: "FUEL", label: "FUEL", color: "#16a34a" },
              { key: "PREP", label: "PREP", color: "#2563eb" },
              { key: "COOLDOWN", label: "COOLDOWN", color: "#7c3aed" },
              { key: "MEDIA", label: "MEDIA", color: "#db2777" }
            ];

        const validTabFilter = tabModes.some(m => m.key === activeFilter) ? activeFilter : "ALL";
        if (validTabFilter !== state.deckFilter) {
          state.deckFilter = validTabFilter;
        }

        document.querySelectorAll("[data-action='switch-deck-tab']").forEach(btn => {
          const isAct = btn.dataset.tab === activeTab;
          btn.classList.toggle("active", isAct);
          btn.setAttribute("aria-selected", isAct ? "true" : "false");
          const tablist = btn.closest(".deck-umbrella-tabs");
          if (tablist) tablist.dataset.activeTab = activeTab;
        });

        if (window.__lastRenderedDeckTab && window.__lastRenderedDeckTab !== activeTab) {
          const slideCls = activeTab === "RECHARGE" ? "deck-slide-right" : "deck-slide-left";
          ["deckModeFilterPills", "strategyCardsGrid"].forEach(id => {
            const node = document.getElementById(id);
            if (!node) return;
            node.classList.remove("deck-slide-right", "deck-slide-left");
            void node.offsetWidth;
            node.classList.add(slideCls);
          });
        }
        window.__lastRenderedDeckTab = activeTab;

        const newCardBtn = document.getElementById("strategyNewCardBtn");
        if (newCardBtn) {
          newCardBtn.dataset.tab = activeTab === "RECHARGE" ? "recovery" : "strategy";
        }

        const pillsEl = document.getElementById("deckModeFilterPills");
        if (pillsEl) {
          pillsEl.innerHTML = tabModes.map(m => `
            <button
              type="button"
              class="mode-filter-btn ${validTabFilter === m.key ? "active" : ""}"
              data-action="filter-deck"
              data-filter="${m.key}"
              style="${m.color ? `color:${m.color};` : ""}"
            >${m.label}</button>
          `).join("");
        }

        const filteredTasks = state.tasks.filter(t => matchesDeckFilter(t, activeTab, validTabFilter));
        const cols = getDeckColsCount();
        const perPage = cols * 2;
        const totalPages = Math.max(1, Math.ceil(filteredTasks.length / perPage));
        deckPageIndex = Math.max(0, Math.min(totalPages - 1, deckPageIndex));
        lastDeckCols = cols;

        const startIdx = deckPageIndex * perPage;
        const pageTasks = filteredTasks.slice(startIdx, startIdx + perPage);

        const deckGridEl = document.getElementById("strategyCardsGrid");
        deckGridEl.innerHTML = pageTasks.map(buildCardHtml).join("");
        deckGridEl.classList.remove("anim-next", "anim-prev");
        if (deckPageAnimDir === "next" || deckPageAnimDir === "prev") {
          void deckGridEl.offsetWidth;
          deckGridEl.classList.add(deckPageAnimDir === "next" ? "anim-next" : "anim-prev");
          deckPageAnimDir = null;
        }

        const pagEl = document.getElementById("strategyDeckPagination");
        if (pagEl) {
          if (totalPages <= 1) {
            pagEl.style.display = "none";
            pagEl.innerHTML = "";
          } else {
            pagEl.style.display = "inline-flex";
            pagEl.innerHTML = `
              <span class="mono-kicker" style="font-size:10px; margin-right:2px;">${deckPageIndex + 1}/${totalPages}</span>
              <button type="button" class="btn-hud btn-hud-sm deck-arrow-btn" data-action="deck-page-prev" aria-label="Previous page" ${deckPageIndex === 0 ? "disabled style='opacity:0.38; cursor:default;'" : ""}>←</button>
              <button type="button" class="btn-hud btn-hud-sm deck-arrow-btn" data-action="deck-page-next" aria-label="Next page" ${deckPageIndex >= totalPages - 1 ? "disabled style='opacity:0.38; cursor:default;'" : ""}>→</button>
            `;
          }
        }
      }

      let deckPageIndex = 0;
      let lastDeckCols = 4;
      let deckPageAnimDir = null;

      function getDeckColsCount() {
        const w = window.innerWidth || 1200;
        if (w <= 768) return 2;
        if (w <= 1060) return 3;
        return 4;
      }

      setInterval(() => {
        const view = document.getElementById("view-cockpit");
        if (view && view.classList.contains("active") && !state.timerRunning) {
          renderCockpitTopLeftHud();
        }
      }, 10000);

      const cockpitTrackState = {
        dist: 0,
        lastTs: 0,
        rafId: 0
      };

      let cockpitVideoObjectUrl = "";

      function openCockpitVideoDb() {
        return new Promise((resolve, reject) => {
          try {
            if (!window.indexedDB) return reject(new Error("No IndexedDB"));
            const req = window.indexedDB.open("pitwall_cockpit_media", 1);
            req.onupgradeneeded = () => {
              const db = req.result;
              if (!db.objectStoreNames.contains("videos")) db.createObjectStore("videos");
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
          } catch (err) {
            reject(err);
          }
        });
      }

      async function saveCockpitVideoBlob(blob) {
        try {
          const db = await openCockpitVideoDb();
          await new Promise((resolve, reject) => {
            const tx = db.transaction("videos", "readwrite");
            tx.objectStore("videos").put(blob, "bgTrackVideo");
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        } catch (err) {}
      }

      async function loadCockpitVideoBlob() {
        try {
          const db = await openCockpitVideoDb();
          return await new Promise((resolve, reject) => {
            const tx = db.transaction("videos", "readonly");
            const req = tx.objectStore("videos").get("bgTrackVideo");
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
          });
        } catch (err) {
          return null;
        }
      }

      async function clearCockpitVideoBlob() {
        try {
          const db = await openCockpitVideoDb();
          await new Promise((resolve, reject) => {
            const tx = db.transaction("videos", "readwrite");
            tx.objectStore("videos").delete("bgTrackVideo");
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
          });
        } catch (err) {}
      }

      function tryPlayCockpitVideo(video) {
        if (!video || !video.classList.contains("is-active")) return;
        const cockpitView = document.getElementById("view-cockpit");
        if (!cockpitView || !cockpitView.classList.contains("active") || !state.timerRunning) return;
        video.muted = true;
        video.defaultMuted = true;
        video.playsInline = true;
        video.loop = true;
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        const p = video.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {});
        }
      }

      function applyCockpitBgVideo(blobOrFile) {
        const video = document.getElementById("cockpitBgVideo");
        const gifImg = document.getElementById("cockpitBgGif");
        const scrim = document.getElementById("cockpitBgVideoScrim");
        const canvas = document.getElementById("cockpitTrackCanvas");
        const clearBtn = document.getElementById("cockpitClearVideoBtn");
        const pickBtn = document.getElementById("cockpitTrackVideoBtn");
        if (!blobOrFile) return;

        if (cockpitVideoObjectUrl) {
          try { URL.revokeObjectURL(cockpitVideoObjectUrl); } catch (e) {}
          cockpitVideoObjectUrl = "";
        }
        cockpitVideoObjectUrl = URL.createObjectURL(blobOrFile);

        const mime = (blobOrFile.type || "").toLowerCase();
        const fname = (blobOrFile.name || "").toLowerCase();
        const isGif = mime === "image/gif" || fname.endsWith(".gif");

        if (isGif && gifImg) {
          if (video) {
            try { video.pause(); } catch (e) {}
            video.removeAttribute("src");
            video.classList.remove("is-active");
          }
          gifImg.src = cockpitVideoObjectUrl;
          gifImg.classList.add("is-active");
        } else if (video) {
          if (gifImg) {
            gifImg.removeAttribute("src");
            gifImg.classList.remove("is-active");
          }
          video.autoplay = false;
          video.removeAttribute("autoplay");
          video.muted = true;
          video.defaultMuted = true;
          video.loop = true;
          video.playsInline = true;
          video.setAttribute("muted", "");
          video.setAttribute("playsinline", "");
          video.setAttribute("webkit-playsinline", "");
          let didPrimeFrame = false;
          const syncLoadedVideoState = () => {
            const cockpitView = document.getElementById("view-cockpit");
            const shouldPlay = !!(cockpitView && cockpitView.classList.contains("active") && state.timerRunning);
            if (shouldPlay) {
              tryPlayCockpitVideo(video);
              return;
            }
            if (!didPrimeFrame) {
              didPrimeFrame = true;
              try {
                if (video.currentTime === 0) video.currentTime = 0.001;
              } catch (e) {}
              try {
                const p = video.play();
                if (p && typeof p.then === "function") {
                  p.then(() => {
                    const viewNow = document.getElementById("view-cockpit");
                    if (!viewNow || !viewNow.classList.contains("active") || !state.timerRunning) {
                      try { video.pause(); } catch (e) {}
                    }
                  }).catch(() => {});
                }
              } catch (e) {}
            } else if (!video.paused) {
              try { video.pause(); } catch (e) {}
            }
          };
          video.onloadedmetadata = () => {
            if (!state.timerRunning) {
              try { if (video.currentTime === 0) video.currentTime = 0.001; } catch (e) {}
            }
          };
          video.onloadeddata = syncLoadedVideoState;
          video.oncanplay = syncLoadedVideoState;
          video.onerror = () => {
            showToast("VIDEO FORMAT NOT SUPPORTED — TRY MP4 OR GIF");
          };
          video.src = cockpitVideoObjectUrl;
          video.classList.add("is-active");
          try { video.load(); } catch (e) {}
          tryPlayCockpitVideo(video);
        }

        if (scrim) scrim.classList.add("is-active");
        if (canvas) canvas.style.display = "none";
        if (clearBtn) clearBtn.style.display = "inline-flex";
        if (pickBtn) pickBtn.textContent = "🎬 CHANGE VIDEO";
        syncCockpitTrackLoop();
      }

      function removeCockpitBgVideo() {
        const video = document.getElementById("cockpitBgVideo");
        const gifImg = document.getElementById("cockpitBgGif");
        const scrim = document.getElementById("cockpitBgVideoScrim");
        const canvas = document.getElementById("cockpitTrackCanvas");
        const clearBtn = document.getElementById("cockpitClearVideoBtn");
        const pickBtn = document.getElementById("cockpitTrackVideoBtn");
        if (video) {
          try { video.pause(); } catch (e) {}
          video.onloadedmetadata = null;
          video.onloadeddata = null;
          video.oncanplay = null;
          video.onerror = null;
          video.removeAttribute("src");
          try { video.load(); } catch (e) {}
          video.classList.remove("is-active");
        }
        if (gifImg) {
          gifImg.removeAttribute("src");
          gifImg.classList.remove("is-active");
        }
        if (cockpitVideoObjectUrl) {
          try { URL.revokeObjectURL(cockpitVideoObjectUrl); } catch (e) {}
          cockpitVideoObjectUrl = "";
        }
        if (scrim) scrim.classList.remove("is-active");
        const pHint = document.getElementById("cockpitBgVideoPausedHint"); if (pHint) pHint.style.display = "none";
        if (canvas) canvas.style.display = "block";
        if (clearBtn) clearBtn.style.display = "none";
        if (pickBtn) pickBtn.textContent = "🎬 TRACK VIDEO";
        clearCockpitVideoBlob();
        syncCockpitTrackLoop();
      }

      function syncCockpitTrackLoop() {
        const cockpitView = document.getElementById("view-cockpit");
        const isCockpitVisible = !!(cockpitView && cockpitView.classList.contains("active"));
        const bgVideo = document.getElementById("cockpitBgVideo");
        const bgGif = document.getElementById("cockpitBgGif");
        const hasBgVideo = !!(bgVideo && bgVideo.classList.contains("is-active"));
        const hasBgGif = !!(bgGif && bgGif.classList.contains("is-active"));
        if (hasBgVideo || hasBgGif) {
          if (cockpitTrackState.rafId) {
            cancelAnimationFrame(cockpitTrackState.rafId);
            cockpitTrackState.rafId = 0;
          }
          if (hasBgVideo) {
            const task = getActiveTask();
            const modeKey = task ? normalizeDriveMode(task.driveMode || task.category, task.tab) : "CRUISE";
            try {
              bgVideo.playbackRate = state.vscActive ? 0.65 : (modeKey === "OVERTAKE" ? 1.45 : modeKey === "BOOST" ? 1.2 : 1.0);
            } catch (e) {}
            const pausedHint = document.getElementById("cockpitBgVideoPausedHint");
            if (isCockpitVisible && state.timerRunning) {
              if (bgVideo.paused) tryPlayCockpitVideo(bgVideo);
              if (pausedHint) pausedHint.style.display = "none";
            } else {
              if (!bgVideo.paused) { try { bgVideo.pause(); } catch (e) {} }
              if (pausedHint) pausedHint.style.display = isCockpitVisible ? "block" : "none";
            }
          }
          return;
        }
        const curSpeed = Number(cockpitTrackState.speed) || 0;
        if (!isCockpitVisible || (!state.timerRunning && curSpeed <= 0.02)) {
          if (cockpitTrackState.rafId) {
            cancelAnimationFrame(cockpitTrackState.rafId);
            cockpitTrackState.rafId = 0;
          }
          cockpitTrackState.lastTs = 0;
          if (isCockpitVisible) drawCockpitPerspectiveTrack(0);
          return;
        }
        if (cockpitTrackState.rafId) return;
        const step = ts => {
          const view = document.getElementById("view-cockpit");
          const vBg = document.getElementById("cockpitBgVideo");
          const gBg = document.getElementById("cockpitBgGif");
          const liveSpeed = Number(cockpitTrackState.speed) || 0;
          if (!view || !view.classList.contains("active") || (!state.timerRunning && liveSpeed <= 0.02) || (vBg && vBg.classList.contains("is-active")) || (gBg && gBg.classList.contains("is-active"))) {
            cockpitTrackState.rafId = 0;
            cockpitTrackState.lastTs = 0;
            return;
          }
          const dt = cockpitTrackState.lastTs ? (ts - cockpitTrackState.lastTs) / 1000 : 0.016;
          cockpitTrackState.lastTs = ts;
          drawCockpitPerspectiveTrack(dt);
          if (state.timerRunning) {
            const nowMs = Date.now();
            if (!window._miniCircuitLastTick || nowMs - window._miniCircuitLastTick > 450) {
              window._miniCircuitLastTick = nowMs;
              renderCockpitTopLeftHud();
            }
          }
          cockpitTrackState.rafId = requestAnimationFrame(step);
        };
        cockpitTrackState.rafId = requestAnimationFrame(step);
      }

      function drawCockpitPerspectiveTrack(dtSec) {
        const canvas = document.getElementById("cockpitTrackCanvas");
        if (!canvas) return;
        const shell = canvas.parentElement;
        if (!shell) return;
        const rect = shell.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.round(rect.width);
        const h = Math.round(rect.height);
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, w, h);

        const task = getActiveTask();
        const modeKey = task ? normalizeDriveMode(task.driveMode || task.category, task.tab) : "CRUISE";
        const isRunning = !!state.timerRunning;
        const vsc = !!state.vscActive;
        const targetSpeed = !isRunning
          ? 0
          : vsc
            ? 1.1
            : (modeKey === "OVERTAKE" ? 6.2 : modeKey === "BOOST" ? 4.4 : 2.9);

        if (typeof cockpitTrackState.speed !== "number" || !Number.isFinite(cockpitTrackState.speed)) {
          cockpitTrackState.speed = 0;
        }
        if (dtSec > 0) {
          const dt = Math.min(dtSec, 0.08);
          // Firm F1 braking when decelerating, brisk throttle pull when accelerating
          const rate = targetSpeed < cockpitTrackState.speed ? 4.2 : 2.8;
          const k = 1 - Math.exp(-dt * rate);
          cockpitTrackState.speed += (targetSpeed - cockpitTrackState.speed) * k;
          if (!isRunning && cockpitTrackState.speed < 0.02) cockpitTrackState.speed = 0;
          cockpitTrackState.dist += cockpitTrackState.speed * dt;
        }
        const dist = cockpitTrackState.dist;
        const nowSec = (performance && performance.now ? performance.now() : Date.now()) / 1000;

        // Team-driven 2-tone neon palette (grid floor color + wireframe mountain color)
        const teamObj = (typeof getTeam === "function" ? getTeam() : null) || null;
        const teamId = (teamObj && teamObj.id) ? String(teamObj.id).toLowerCase() : "mercedes";
        const TEAM_CANVAS_PALETTES = {
          mercedes: {
            grid: "#00D2BE",     // Petronas teal
            wire: "#38bdf8",     // Electric silver-cyan peaks
            sunTop: "#e6fffb",
            sunMid: "#00f0d8",
            sunBot: "#0284c7",
            glow: "#00D2BE",
            horizonBg: "#04161e"
          },
          ferrari: {
            grid: "#ff2a3c",     // Rosso Corsa neon
            wire: "#fbbf24",     // Scuderia gold peaks
            sunTop: "#fef08a",
            sunMid: "#ff5c38",
            sunBot: "#b91c1c",
            glow: "#ef4444",
            horizonBg: "#1b0509"
          },
          redbull: {
            grid: "#3b82f6",     // Electric racing blue
            wire: "#f43f5e",     // Red Bull crimson peaks
            sunTop: "#fef08a",
            sunMid: "#f97316",
            sunBot: "#2563eb",
            glow: "#3b82f6",
            horizonBg: "#070d24"
          },
          mclaren: {
            grid: "#ff8000",     // Papaya neon
            wire: "#22d3ee",     // Gulf/electric cyan peaks
            sunTop: "#fef9c3",
            sunMid: "#fb923c",
            sunBot: "#ea580c",
            glow: "#ff8000",
            horizonBg: "#1a0c04"
          }
        };
        const parseHex = hx => {
          const clean = String(hx || "#00D2BE").replace("#", "");
          return [
            parseInt(clean.slice(0, 2), 16) || 0,
            parseInt(clean.slice(2, 4), 16) || 0,
            parseInt(clean.slice(4, 6), 16) || 0
          ];
        };
        const rgba = (hx, a) => {
          const [r, g, b] = parseHex(hx);
          return `rgba(${r}, ${g}, ${b}, ${a})`;
        };
        const mixHex = (h1, h2, t) => {
          const [r1, g1, b1] = parseHex(h1);
          const [r2, g2, b2] = parseHex(h2);
          return `rgb(${Math.round(r1 + (r2 - r1) * t)}, ${Math.round(g1 + (g2 - g1) * t)}, ${Math.round(b1 + (b2 - b1) * t)})`;
        };

        const rawPal = TEAM_CANVAS_PALETTES[teamId] || (() => {
          const c = (teamObj && /^#[0-9a-f]{6}$/i.test(teamObj.color || "")) ? teamObj.color : "#00D2BE";
          return {
            grid: c,
            wire: "#38bdf8",
            sunTop: "#fef9c3",
            sunMid: c,
            sunBot: mixHex(c, "#090d1a", 0.45),
            glow: c,
            horizonBg: "#070914"
          };
        })();
        const pal = vsc ? {
          grid: "#f59e0b",
          wire: "#fde047",
          sunTop: "#fef9c3",
          sunMid: "#fbbf24",
          sunBot: "#b45309",
          glow: "#f59e0b",
          horizonBg: "#1a0e04"
        } : rawPal;

        const isPortrait = h > w;
        const vx = w * 0.5;
        const vy = Math.round(h * (isPortrait ? 0.44 : 0.39));

        // 1. Deep starry night space sky fading to subtle horizon glow
        const skyGrad = ctx.createLinearGradient(0, 0, 0, vy + 4);
        skyGrad.addColorStop(0, "#020208");
        skyGrad.addColorStop(0.58, "#05040f");
        skyGrad.addColorStop(0.86, rgba(pal.glow, 0.24));
        skyGrad.addColorStop(1, rgba(pal.glow, 0.52));
        ctx.fillStyle = "#020208";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, vy + 4);

        // Multi-scale crisp twinkling stars
        for (let i = 0; i < 95; i++) {
          const sx = (((i * 233.7 + 19.1) % 1000) / 1000) * w;
          const sy = (((i * 97.3 + 41.7) % 1000) / 1000) * (vy * 0.92);
          const sr = (i % 13 === 0) ? 1.85 : (i % 4 === 0 ? 1.25 : 0.75);
          const tw = 0.35 + ((i * 37) % 60) / 100;
          ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Gentle shooting stars / meteors streaking smoothly across upper sky
        const meteors = [
          { period: 7.5, offset: 0.6, sx: 0.08, sy: 0.06, dx: 0.14, dy: 0.18 },
          { period: 9.8, offset: 3.4, sx: 0.91, sy: 0.08, dx: -0.15, dy: 0.19 },
          { period: 12.5, offset: 7.2, sx: 0.25, sy: 0.03, dx: 0.12, dy: 0.15 }
        ];
        meteors.forEach(m => {
          const phase = ((nowSec + m.offset) % m.period) / m.period;
          if (phase > 0.22) return;
          const p = phase / 0.22;
          const hx = (m.sx + m.dx * p) * w;
          const hy = (m.sy + m.dy * p) * vy;
          const tailLen = 0.085;
          const tx = hx - m.dx * tailLen * w;
          const ty = hy - m.dy * tailLen * vy;
          const alpha = Math.sin(p * Math.PI) * 0.78;
          const mg = ctx.createLinearGradient(hx, hy, tx, ty);
          mg.addColorStop(0, `rgba(255,255,255,${alpha.toFixed(3)})`);
          mg.addColorStop(0.35, rgba(pal.wire, alpha * 0.45));
          mg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.strokeStyle = mg;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(hx, hy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        });

                // 2. Massive soft bloom aura behind the retro sun
        const sunR = isPortrait ? Math.min(w * 0.25, h * 0.135) : Math.min(w, h) * 0.21;
        const sunCy = vy - sunR * 0.26;
        const aura = ctx.createRadialGradient(vx, sunCy, sunR * 0.45, vx, sunCy, sunR * 2.35);
        aura.addColorStop(0, rgba(pal.glow, 0.55));
        aura.addColorStop(0.45, rgba(pal.grid, 0.22));
        aura.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, w, vy + sunR * 0.4);

        // 3. Banded retro sun with crisp scanline cutouts
        ctx.save();
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(vx, sunCy, sunR, 0, Math.PI * 2);
        ctx.fillStyle = pal.sunMid;
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(vx, sunCy, sunR, 0, Math.PI * 2);
        ctx.clip();
        const sunGrad = ctx.createLinearGradient(0, sunCy - sunR, 0, sunCy + sunR);
        sunGrad.addColorStop(0, pal.sunTop);
        sunGrad.addColorStop(0.32, "#fde047");
        sunGrad.addColorStop(0.62, pal.sunMid);
        sunGrad.addColorStop(1, pal.sunBot);
        ctx.fillStyle = sunGrad;
        ctx.fillRect(vx - sunR, sunCy - sunR, sunR * 2, sunR * 2);

        // Progressively thicker horizontal scanlines across lower half
        const slices = [
          { f: 0.04, h: 0.016 },
          { f: 0.17, h: 0.024 },
          { f: 0.31, h: 0.034 },
          { f: 0.46, h: 0.044 },
          { f: 0.62, h: 0.055 },
          { f: 0.78, h: 0.068 }
        ];
        ctx.fillStyle = pal.horizonBg;
        slices.forEach(sl => {
          ctx.fillRect(vx - sunR, sunCy + sunR * sl.f, sunR * 2, sunR * sl.h);
        });
        ctx.restore();

        // Dark floor base under horizon
        const floorBg = ctx.createLinearGradient(0, vy, 0, h);
        floorBg.addColorStop(0, pal.horizonBg);
        floorBg.addColorStop(0.42, "#05020d");
        floorBg.addColorStop(1, "#020107");
        ctx.fillStyle = floorBg;
        ctx.fillRect(0, vy, w, h - vy);

        // Soft glowing road vanishing pool right at center horizon
        const vanishGlow = ctx.createRadialGradient(vx, vy + 2, 2, vx, vy + 10, w * 0.22);
        vanishGlow.addColorStop(0, rgba(pal.grid, 0.55));
        vanishGlow.addColorStop(0.45, rgba(pal.glow, 0.18));
        vanishGlow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = vanishGlow;
        ctx.fillRect(0, vy - 18, w, h - vy + 18);

        // 4. TRUE 3D PROCEDURAL WIREFRAME CANYON TERRAIN
        // Real perspective projection: sx = vx + (x * fov) / z, sy = vy + (camY - y) * fov / z
        const cols = 18;               // grid columns across X (-9..+9)
        const halfCols = cols / 2;
        const rows = 28;               // depth slices into Z
        const cellW = 2.8;
        const cellZ = 4.2;
        const camY = 3.65;
        const fov = isPortrait ? Math.min(w, h) * 0.88 : Math.min(w, h) * 1.18;
        const zScroll = dist % 1;
        const zBaseIndex = Math.floor(dist);
        const maxZ = (rows - 1) * cellZ;

        // Deterministic terrain height function customized per constructor
        const hash2 = (ix, iz) => {
          const s = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
          return s - Math.floor(s);
        };
        const terrainHeight = (ix, iz) => {
          const ax = Math.abs(ix);
          // Flat central highway corridor
          if (ax <= 2) return 0;
          const distOut = ax - 2; // 1..7
          const n1 = hash2(ix, iz);
          const n2 = hash2(ix + 11, iz - 7);
          const wave = 0.5 + 0.5 * Math.sin(iz * 0.28 + ix * 0.55);

          if (teamId === "ferrari") {
            // Sweeping Tuscan hills with occasional tall dramatic ridges
            const ramp = Math.pow(distOut / 6.5, 1.25);
            return ramp * (1.8 + 4.2 * (0.55 * wave + 0.45 * n1));
          }
          if (teamId === "redbull") {
            // Tall jagged extreme Alpine canyon walls rising sharply
            const ramp = Math.pow(distOut / 5.5, 1.15);
            const spike = n1 > 0.72 ? 2.4 : 0;
            return ramp * (2.6 + 5.0 * n1 + spike) * (0.75 + 0.25 * wave);
          }
          if (teamId === "mclaren") {
            // Sleek angular geometric dunes
            const ramp = Math.pow(distOut / 6.0, 1.3);
            return ramp * (1.6 + 4.4 * Math.abs(Math.sin(iz * 0.38 + n2 * 2.2)));
          }
          // Mercedes (default): dramatic sharp wireframe synthwave peaks
          const ramp = Math.pow(distOut / 5.8, 1.22);
          const peak = n1 > 0.65 ? 1.85 : 0;
          return ramp * (2.1 + 4.5 * n1 + peak) * (0.7 + 0.3 * wave);
        };

        const project = (x, y, z) => {
          const safeZ = Math.max(0.25, z);
          return {
            x: vx + (x * fov) / safeZ,
            y: vy + ((camY - y) * fov) / safeZ,
            z: safeZ
          };
        };

        // Precompute grid vertices back-to-front
        const verts = [];
        for (let r = 0; r <= rows; r++) {
          const z = (r - zScroll) * cellZ + 2.85;
          const iz = zBaseIndex + r;
          const rowArr = [];
          for (let c = 0; c <= cols; c++) {
            const ix = c - halfCols;
            const x = ix * cellW;
            const y = terrainHeight(ix, iz);
            rowArr.push({ ix, x, y, z, p: project(x, y, z) });
          }
          verts.push(rowArr);
        }

        // Draw quads from BACK (far z) to FRONT (near z) for proper solid occlusion
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        for (let r = rows - 1; r >= 0; r--) {
          const zNear = (r - zScroll) * cellZ + 2.85;
          const zFar = (r + 1 - zScroll) * cellZ + 2.85;
          const fog = Math.max(0, Math.min(1, 1 - (zFar / (maxZ + 2.85)) * 0.90));
          const nearFade = Math.max(0, Math.min(1, (zNear - 1.55) / 1.4));
          const fadeAlpha = Math.pow(fog, 0.72) * nearFade;
          if (fadeAlpha <= 0.03) continue;

          const rowNear = verts[r];
          const rowFar = verts[r + 1];

          for (let c = 0; c < cols; c++) {
            const v0 = rowNear[c];
            const v1 = rowNear[c + 1];
            const v2 = rowFar[c + 1];
            const v3 = rowFar[c];

            const isRoad = v0.ix >= -2 && v1.ix <= 2 && v0.y === 0 && v1.y === 0 && v2.y === 0 && v3.y === 0;
            const maxY = Math.max(v0.y, v1.y, v2.y, v3.y);

            // Solid dark mountain occlusion face (hides sun & peaks behind it!)
            if (!isRoad && maxY > 0.01) {
              ctx.beginPath();
              ctx.moveTo(v0.p.x, v0.p.y);
              ctx.lineTo(v1.p.x, v1.p.y);
              ctx.lineTo(v2.p.x, v2.p.y);
              ctx.lineTo(v3.p.x, v3.p.y);
              ctx.closePath();
              ctx.fillStyle = `rgba(3, 4, 12, ${(0.96 * fadeAlpha + 0.04).toFixed(3)})`;
              ctx.fill();
            }

            // Glowing neon wireframe edges
            ctx.beginPath();
            ctx.moveTo(v0.p.x, v0.p.y);
            ctx.lineTo(v1.p.x, v1.p.y);
            ctx.lineTo(v2.p.x, v2.p.y);
            ctx.moveTo(v0.p.x, v0.p.y);
            ctx.lineTo(v3.p.x, v3.p.y);
            if (!isRoad && maxY > 0.45) {
              // Diagonal triangulation line gives crisp faceted 3D low-poly look
              ctx.moveTo(v0.p.x, v0.p.y);
              ctx.lineTo(v2.p.x, v2.p.y);
            }

            const strokeHex = isRoad ? pal.grid : pal.wire;
            const lineW = isRoad ? (0.85 + fog * 1.4) : (0.6 + fog * 0.95);
            ctx.shadowBlur = 0;
            ctx.strokeStyle = rgba(strokeHex, isRoad ? (0.30 + fadeAlpha * 0.68) : (0.20 + fadeAlpha * 0.68));
            ctx.lineWidth = lineW;
            ctx.stroke();
          }
        }
        ctx.shadowBlur = 0;

        // 5. Crisp soft vignette so HUD gauges stay ultra-readable
        const vig = ctx.createRadialGradient(vx, h * 0.52, Math.min(w, h) * 0.28, vx, h * 0.52, Math.max(w, h) * 0.76);
        vig.addColorStop(0, "rgba(0, 0, 0, 0)");
        vig.addColorStop(1, "rgba(2, 2, 10, 0.48)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, w, h);

        ctx.restore();
      }

      function updateCockpitHeroArc() {
        // Cards are stacked on the right side; no horizontal arc transforms needed.
      }

      function renderCockpitTopLeftHud() {
        const circuit = getActiveCircuit();
        const targetPts = circuit.targetPts || 200;
        const pts = Math.max(0, Number(state.score) || 0);
        const pct = Math.min(100, Math.round((pts / targetPts) * 100));

        const goalCard = document.getElementById("cockpitMiniGoalCard");
        if (goalCard) {
          goalCard.innerHTML = `
            <div class="cockpit-mini-goal-head">
              <span class="cockpit-mini-circuit-name">${esc(circuit.gpName || circuit.name || "GRAND PRIX")}</span>
              <span class="cockpit-mini-pts-val">${pts} / ${targetPts} XP</span>
            </div>
            <div class="cockpit-mini-goal-track" role="progressbar" aria-valuemin="0" aria-valuemax="${targetPts}" aria-valuenow="${Math.min(targetPts, pts)}">
              <div class="cockpit-mini-goal-fill" style="width:${pct}%;"></div>
            </div>
          `;
        }

        const miniLabel = document.getElementById("cockpitMiniCircuitLabel");
        if (miniLabel) miniLabel.textContent = (circuit.circuitName || circuit.name || "TIME CIRCUIT").toUpperCase();

        const miniSvg = document.getElementById("cockpitMiniCircuitSvg");
        const basePath = document.getElementById("cockpitMiniBasePath");
        const neutralTrack = document.getElementById("cockpitMiniNeutralTrack");
        const paintedWrap = document.getElementById("cockpitMiniPaintedArcs");
        const sfLine = document.getElementById("cockpitMiniSfLine");
        const nodesWrap = document.getElementById("cockpitMiniNodes");
        if (basePath && nodesWrap) {
          basePath.setAttribute("d", circuit.path);
          if (neutralTrack) neutralTrack.setAttribute("d", circuit.path);
          if (sfLine && circuit.sf) {
            sfLine.setAttribute("x1", circuit.sf.x1);
            sfLine.setAttribute("y1", circuit.sf.y1);
            sfLine.setAttribute("x2", circuit.sf.x2);
            sfLine.setAttribute("y2", circuit.sf.y2);
          }
          const totalLen = basePath.getTotalLength();
          const activeTask = getActiveTask();
          const activeModeKey = activeTask ? normalizeDriveMode(activeTask.driveMode || activeTask.category, activeTask.tab) : "CRUISE";
          const activeModeColor = (DRIVE_MODE_SPECS[activeModeKey] && DRIVE_MODE_SPECS[activeModeKey].accent) || "#00D2BE";

          const now = new Date();
          const hoursFloat = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
          const lapProgress = (((hoursFloat - 5) + 24) % 24) / 24;
          const todayKey = state.activeDateKey || getLocalDateKey();

          // Persist real-time recorded track color segments per day
          if (!state.trackTelemetryByDate || typeof state.trackTelemetryByDate !== "object") {
            state.trackTelemetryByDate = {};
          }
          if (!Array.isArray(state.trackTelemetryByDate[todayKey])) {
            state.trackTelemetryByDate[todayKey] = [];
          }
          const segs = state.trackTelemetryByDate[todayKey];
          if (state.timerRunning && activeTask) {
            const last = segs[segs.length - 1];
            // Extend existing continuous segment for the same task, or start a new one
            if (last && last.taskId === activeTask.id && last.color === activeModeColor && lapProgress >= last.endFrac && (lapProgress - last.endFrac) < 0.06) {
              last.endFrac = lapProgress;
            } else {
              // Ensure tiny visible lead trail immediately upon starting recording
              const seedStart = Math.max(0, lapProgress - 0.0007);
              segs.push({ taskId: activeTask.id, color: activeModeColor, startFrac: seedStart, endFrac: lapProgress });
            }
          }

          // Render painted real-time telemetry segments over neutral track
          if (paintedWrap) {
            let paintedHtml = "";
            segs.forEach(sg => {
              const sF = Math.max(0, Math.min(1, Number(sg.startFrac) || 0));
              const eF = Math.max(sF, Math.min(1, Number(sg.endFrac) || sF));
              const endLen = eF * totalLen;
              const rawLen = Math.max(0, endLen - sF * totalLen);
              const segLen = Math.max(0.5, rawLen);
              const startLen = Math.max(0, endLen - segLen);
              const offset = startLen;
              paintedHtml += `<path d="${circuit.path}" fill="none" stroke="${sg.color || "#00D2BE"}" stroke-width="6" stroke-linecap="butt" stroke-linejoin="round" stroke-dasharray="${segLen.toFixed(2)} ${totalLen.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" opacity="0.96" />`;
            });
            paintedWrap.innerHTML = paintedHtml;
          }

          const carWrap = document.getElementById("cockpitMiniCarMarker");
          const timeBadge = document.getElementById("cockpitMiniLiveTime");
          const carLen = totalLen * lapProgress;
          const carPt = basePath.getPointAtLength(carLen);
          const ptAhead = basePath.getPointAtLength((carLen + 2.5) % totalLen);
          const ptBehind = basePath.getPointAtLength((carLen - 2.5 + totalLen) % totalLen);
          const headingDeg = (Math.atan2(ptAhead.y - ptBehind.y, ptAhead.x - ptBehind.x) * 180) / Math.PI;
          const markerColor = (state.timerRunning && activeTask) ? activeModeColor : "var(--team-color)";
          const curZoomRatio = window._miniCircuitCurVb ? Math.max(0.15, Math.min(1, window._miniCircuitCurVb[2] / 498)) : 1;

          // Keep unrecorded minisector dots subtle/neutral; skip dot directly under live car marker to avoid double circles
          let dotsHtml = "";
          const skipDist = 5 + 7 * curZoomRatio;
          for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
            const dotFrac = lapIdx / 24;
            const pt = basePath.getPointAtLength(totalLen * dotFrac);
            if (carPt && Math.hypot(pt.x - carPt.x, pt.y - carPt.y) < skipDist) continue;
            const matchSeg = segs.find(sg => dotFrac >= (sg.startFrac - 0.005) && dotFrac <= (sg.endFrac + 0.005));
            const dotFill = matchSeg ? matchSeg.color : "rgba(15, 23, 42, 0.85)";
            const dotStroke = matchSeg ? "#ffffff" : "rgba(148, 163, 184, 0.45)";
            const r = matchSeg ? (1.8 + 2.0 * curZoomRatio) : (1.3 + 1.5 * curZoomRatio);
            const sw = (matchSeg ? 0.5 + 0.7 * curZoomRatio : 0.4 + 0.5 * curZoomRatio).toFixed(2);
            dotsHtml += `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r.toFixed(2)}" fill="${dotFill}" stroke="${dotStroke}" stroke-width="${sw}" />`;
          }
          nodesWrap.innerHTML = dotsHtml;

          if (timeBadge) {
            const days = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
            const dayStr = days[now.getDay()];
            const h12 = now.getHours() % 12 || 12;
            const mm = String(now.getMinutes()).padStart(2, "0");
            const ampm = now.getHours() >= 12 ? "PM" : "AM";
            timeBadge.textContent = `${dayStr} · ${h12}:${mm} ${ampm}`;
          }
          if (carWrap && carPt) {
            const scale = (0.34 + 0.82 * curZoomRatio).toFixed(2);
            carWrap.innerHTML = `
              <g transform="translate(${carPt.x.toFixed(1)} ${carPt.y.toFixed(1)}) rotate(${headingDeg.toFixed(1)}) scale(${scale})">
                <circle cx="0" cy="0" r="10.5" fill="${markerColor}" opacity="0.22" />
                <path d="M 7.5 0 L -5.5 -5.2 L -2.6 0 L -5.5 5.2 Z" fill="${markerColor}" stroke="#ffffff" stroke-width="1.35" stroke-linejoin="round" />
              </g>
            `;
          }

          // Smooth auto-zoom onto live car position while recording is active (~6.5x zoom so 1m trail is clearly visible)
          if (miniSvg && carPt) {
            const targetVb = state.timerRunning
              ? [carPt.x - 38, carPt.y - 21, 76, 42]
              : [76, 8, 498, 272];
            if (!window._miniCircuitCurVb) window._miniCircuitCurVb = [76, 8, 498, 272];
            const cur = window._miniCircuitCurVb;
            for (let i = 0; i < 4; i++) {
              cur[i] += (targetVb[i] - cur[i]) * 0.22;
            }
            miniSvg.setAttribute("viewBox", cur.map(v => v.toFixed(1)).join(" "));

            // Scale stroke widths proportionally to zoom so track & arrow stay crisp
            const zoomRatio = Math.max(0.15, Math.min(1, cur[2] / 498));
            const sBase = 4.2 + 9.8 * zoomRatio;
            const sNeutral = 1.4 + 2.6 * zoomRatio;
            const sPainted = 2.6 + 3.4 * zoomRatio;
            basePath.setAttribute("stroke-width", sBase.toFixed(2));
            if (neutralTrack) neutralTrack.setAttribute("stroke-width", sNeutral.toFixed(2));
            if (paintedWrap) {
              paintedWrap.querySelectorAll("path").forEach(el => el.setAttribute("stroke-width", sPainted.toFixed(2)));
            }
            if (sfLine) sfLine.setAttribute("stroke-width", (0.9 + 1.3 * zoomRatio).toFixed(2));
          }
        }
      }

      function renderCockpit() {
        const driver = getDriver();
        const task = getActiveTask();
        const activeCompoundSpec = TYRE_COMPOUNDS[state.selectedCompound] || TYRE_COMPOUNDS.SOFT;
        const modeKey = task ? normalizeDriveMode(task.driveMode || task.category, task.tab) : "CRUISE";
        const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
        const domain = task ? normalizeDomain(task.domain) : "";

        syncCockpitTrackLoop();
        renderCockpitTopLeftHud();
        const mcCard = document.getElementById("cockpitMiniCircuitCard");
        const mcBtn = document.getElementById("cockpitMiniCircuitToggleBtn");
        const isCircuitCollapsed = !!state.cockpitMiniCircuitCollapsed;
        if (mcCard) mcCard.classList.toggle("is-collapsed", isCircuitCollapsed);
        if (mcBtn) {
          mcBtn.textContent = isCircuitCollapsed ? "+" : "−";
          mcBtn.setAttribute("aria-expanded", isCircuitCollapsed ? "false" : "true");
          mcBtn.title = isCircuitCollapsed ? "Expand circuit map" : "Minimize circuit map";
        }

        const tlBtn = document.getElementById("cockpitTimelineToggleBtn");
        const tlStrip = document.getElementById("cockpitHeroCardsStrip");
        const isCollapsed = !!state.cockpitTimelineCollapsed;
        if (tlStrip) tlStrip.classList.toggle("is-collapsed", isCollapsed);
        if (tlBtn) {
          tlBtn.textContent = isCollapsed ? "‹ TIMELINE" : "TIMELINE ›";
          tlBtn.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
        }
        const heroStrip = document.getElementById("cockpitHeroCardsStrip");
        if (heroStrip) {
          const orderedScheduled = [];
          const seenTaskIds = new Set();
          for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
            const h = getHourFromLapIndex(lapIdx);
            const entries = getMinisectorEntries(h);
            for (const entry of entries) {
              if (!entry || !entry.taskId || seenTaskIds.has(entry.taskId)) continue;
              const matched = state.tasks.find(t => t.id === entry.taskId);
              if (matched) {
                seenTaskIds.add(entry.taskId);
                orderedScheduled.push({ task: matched, hourLabel: formatHour12(h) });
              }
            }
          }
          const queuedIds = ensurePitQueue();
          const queuedItems = [];
          for (const qId of queuedIds) {
            if (seenTaskIds.has(qId)) continue;
            const matched = state.tasks.find(t => t.id === qId);
            if (matched) {
              seenTaskIds.add(qId);
              queuedItems.push({ task: matched, hourLabel: "--" });
            }
          }
          const heroItems = [...queuedItems, ...orderedScheduled];

          const heroSig = heroItems.map(item => {
            const t = item.task;
            return `${t.id}:${item.hourLabel}:${t.title}:${getSessionTitle(t.id)}:${t.minutes}:${t.completed ? 1 : 0}:${t.tab || ""}:${t.driveMode || ""}:${isHydrationCard(t) ? getHydrationStatus().totalOz + getHydrationStatus().status : ""}`;
          }).join("|");

          if (heroStrip.dataset.heroSig !== heroSig) {
            heroStrip.dataset.heroSig = heroSig;
            heroStrip.innerHTML = heroItems.length
              ? heroItems.map((item, i) => {
                  const t = item.task;
                  const isAct = task && t.id === task.id;
                  let cardHtml = buildCardHtml(t, i, { showSessionTitle: true });
                  cardHtml = cardHtml.replace('data-action="inspect-card"', 'data-action="select-cockpit-task"');
                  if (isAct) {
                    cardHtml = cardHtml.replace('class="collectible-task-card"', 'class="collectible-task-card is-cockpit-active"');
                  }
                  const timeLabel = item.hourLabel || "QUEUE";
                  return `
                    <div class="cockpit-timeline-row${isAct ? " is-active-row" : ""}" data-task-id="${esc(t.id)}">
                      <div class="cockpit-timeline-axis">
                        <span class="cockpit-timeline-hour">${esc(timeLabel)}</span>
                        <span class="cockpit-timeline-dot"></span>
                      </div>
                      ${cardHtml}
                    </div>
                  `;
                }).join("")
              : `
                <div class="cockpit-timeline-row is-empty-row">
                  <div class="cockpit-timeline-axis">
                    <span class="cockpit-timeline-hour">OPEN</span>
                    <span class="cockpit-timeline-dot"></span>
                  </div>
                  <button type="button" class="cockpit-empty-slot-btn" data-action="scroll-strategy-section" data-target="strategy-battery-management">
                    <span class="cockpit-empty-slot-plus">+</span>
                    <span>ADD TASK CARD</span>
                  </button>
                </div>
              `;
          } else {
            const activeId = task ? task.id : "";
            heroStrip.querySelectorAll(".cockpit-timeline-row").forEach(rowEl => {
              const isAct = rowEl.dataset.taskId === activeId;
              rowEl.classList.toggle("is-active-row", isAct);
              const cardEl = rowEl.querySelector(".collectible-task-card");
              if (cardEl) cardEl.classList.toggle("is-cockpit-active", isAct);
            });
          }

          if (!heroStrip.dataset.arcBound) {
            heroStrip.dataset.arcBound = "1";
            let arcRaf = 0;
            const scheduleArc = () => {
              if (arcRaf) return;
              arcRaf = requestAnimationFrame(() => {
                arcRaf = 0;
                updateCockpitHeroArc();
                drawCockpitPerspectiveTrack(0);
              });
            };
            heroStrip.addEventListener("scroll", scheduleArc, { passive: true });
            window.addEventListener("resize", scheduleArc, { passive: true });
          }
        }
        const catVal = document.getElementById("cockpitCategoryVal");
        if (catVal) catVal.textContent = task ? `${modeSpec.label}${domain ? ` · ${domain}` : ""}` : "CRUISE";
        const progVal = document.getElementById("cockpitProgressVal");
        if (progVal) progVal.textContent = task ? formatModeTelemetryBadge(getTaskScaledTelemetry(task)) : formatModeTelemetryBadge(modeSpec);
        const engVal = document.getElementById("cockpitEngineerVal");
        if (engVal) engVal.textContent = driver.engineer;
        const cb = document.getElementById("cockpitCompoundBadge");
        if (cb) {
          cb.innerHTML = `
            ${renderTyreCompoundBadge(state.selectedCompound, 22)}
            <span class="mono-kicker">${activeCompoundSpec.name.toUpperCase()}</span>
          `;
        }

        const hasDuration = Boolean(task && !task.flexible && Number(task.minutes) > 0 && Number(state.timerInitialSec) > 0);
        const total = hasDuration ? Math.max(1, state.timerInitialSec) : 0;
        const elapsed = hasDuration
          ? Math.max(0, total - state.timerRemainingSec)
          : Math.max(0, state.timerRemainingSec);
        const pct = hasDuration ? Math.min(1, Math.max(0, elapsed / total)) : null;

        const dialErsPct = Math.max(0, Math.min(100, Number(state.ers) || 0));
        const dialErsColor = dialErsPct >= 75 ? "#10b981" : dialErsPct >= 35 ? "#38bdf8" : dialErsPct >= 15 ? "#f59e0b" : "#ef4444";
        const arcProgEl = document.getElementById("cockpitArcProgress");
        if (arcProgEl) {
          arcProgEl.setAttribute("stroke", dialErsColor);
          arcProgEl.style.strokeDashoffset = String(456 * (1 - dialErsPct / 100));
        }
        const curCentis = (state.timerRunning && !state.vscActive)
          ? Math.max(0, Math.min(99, Math.floor(((performance.now() - lastCockpitSecTickMs) % 1000) / 10)))
          : 0;
        document.getElementById("cockpitChronoDisplay").textContent = formatCockpitChrono(elapsed, curCentis);
        document.getElementById("cockpitDeltaDisplay").textContent = task
          ? (hasDuration ? `${modeSpec.label} · ${Math.round(pct * 100)}%` : modeSpec.label)
          : "SELECT A TASK";

        const hDrvPath = document.getElementById("haloDriverTextPath");
        if (hDrvPath) hDrvPath.textContent = (driver.lastName || driver.name || "").toUpperCase();
        const hDeltaPath = document.getElementById("haloDeltaTextPath");
        if (hDeltaPath) hDeltaPath.textContent = `${driver.tla} #${driver.number}`;
        const hModePath = document.getElementById("haloModeTextPath");
        if (hModePath) hModePath.textContent = task ? `${modeSpec.label} · ${formatModeTelemetryBadge(getTaskScaledTelemetry(task))}` : modeSpec.label;
        const hEngPath = document.getElementById("haloEngineerTextPath");
        if (hEngPath) hEngPath.textContent = "15";
        const hRpmArc = document.getElementById("haloRightRpmArc");
        if (hRpmArc) hRpmArc.style.strokeDashoffset = hasDuration ? String(220 * (1 - (state.timerRunning ? Math.max(0.25, pct) : 0.14))) : "220";
        const hErsBadge = document.getElementById("haloCenterErsBadge");
        if (hErsBadge) hErsBadge.textContent = `⚡ ${formatErsPercent(state.ers)}%`;
        const hDriverCode = document.getElementById("haloDriverCode");
        if (hDriverCode) hDriverCode.textContent = `${driver.tla} · #${driver.number}`;
        const hUpperBand = document.getElementById("haloCenterUpperBand");
        if (hUpperBand) hUpperBand.textContent = state.timerRunning ? "ACTIVE" : "STANDBY";

        const aeroBar1 = document.getElementById("haloAeroBar1");
        const aeroBar2 = document.getElementById("haloAeroBar2");
        if (aeroBar1) aeroBar1.setAttribute("fill", state.timerRunning ? "#38bdf8" : "rgba(255,255,255,0.28)");
        if (aeroBar2) aeroBar2.setAttribute("fill", state.timerRunning ? "#10b981" : "rgba(255,255,255,0.18)");

        const cx = 490, cy = 148;
        const polarArcPath = (r1, r2, aStartDeg, aEndDeg) => {
          const a1 = (aStartDeg * Math.PI) / 180, a2 = (aEndDeg * Math.PI) / 180;
          const x1 = cx + r1 * Math.cos(a1), y1 = cy + r1 * Math.sin(a1);
          const x2 = cx + r2 * Math.cos(a1), y2 = cy + r2 * Math.sin(a1);
          const x3 = cx + r2 * Math.cos(a2), y3 = cy + r2 * Math.sin(a2);
          const x4 = cx + r1 * Math.cos(a2), y4 = cy + r1 * Math.sin(a2);
          const sweep = aEndDeg > aStartDeg ? 1 : 0;
          const sweepBack = sweep ? 0 : 1;
          return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} A ${r2} ${r2} 0 0 ${sweep} ${x3.toFixed(1)} ${y3.toFixed(1)} L ${x4.toFixed(1)} ${y4.toFixed(1)} A ${r1} ${r1} 0 0 ${sweepBack} ${x1.toFixed(1)} ${y1.toFixed(1)} Z`;
        };

        const haloClippedStripPath = (side, r1, r2, cr = 4.5) => {
          const dirX = side === "right" ? 1 : -1;
          // Gentle green-line top & bottom silhouettes:
          // Top slopes gently down-outward from y=82 (at dx=85) to y=96 (at dx=152)
          // Bottom slopes gently up-outward from y=214 (at dx=85) to y=202 (at dx=152)
          const yTopAt = (dx) => 82 + ((dx - 85) / 67) * 14;
          const yBotAt = (dx) => 214 - ((dx - 85) / 67) * 12;

          const intersectCircleLine = (r, yFn) => {
            let y = yFn(r * 0.85);
            for (let k = 0; k < 5; k++) {
              const dy = y - cy;
              const dx = Math.sqrt(Math.max(1, r * r - dy * dy));
              y = yFn(dx);
            }
            const dy = y - cy;
            const dx = Math.sqrt(Math.max(1, r * r - dy * dy));
            return { x: cx + dirX * dx, y, deg: (Math.atan2(dy, dirX * dx) * 180) / Math.PI };
          };

          const p1T = intersectCircleLine(r1, yTopAt);
          const p1B = intersectCircleLine(r1, yBotAt);
          const p2T = intersectCircleLine(r2, yTopAt);
          const p2B = intersectCircleLine(r2, yBotAt);

          const ptAlong = (a, b, dist) => {
            const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
            const t = Math.min(0.45, dist / len);
            return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
          };
          const ptArc = (r, deg, dDeg) => {
            const rad = ((deg + dDeg) * Math.PI) / 180;
            return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
          };

          const dA1 = (cr / r1) * (180 / Math.PI);
          const dA2 = (cr / r2) * (180 / Math.PI);
          const sgn = side === "right" ? 1 : -1;

          const a1T = ptArc(r1, p1T.deg, sgn * dA1);
          const a1B = ptArc(r1, p1B.deg, -sgn * dA1);
          const a2B = ptArc(r2, p2B.deg, -sgn * dA2);
          const a2T = ptArc(r2, p2T.deg, sgn * dA2);

          const t1In = ptAlong(p1T, p2T, cr);
          const t2Out = ptAlong(p2T, p1T, cr);
          const b1In = ptAlong(p1B, p2B, cr);
          const b2Out = ptAlong(p2B, p1B, cr);

          const swIn = side === "right" ? 1 : 0;
          const swOut = side === "right" ? 0 : 1;

          return [
            `M ${t1In.x.toFixed(1)} ${t1In.y.toFixed(1)}`,
            `Q ${p1T.x.toFixed(1)} ${p1T.y.toFixed(1)} ${a1T.x.toFixed(1)} ${a1T.y.toFixed(1)}`,
            `A ${r1} ${r1} 0 0 ${swIn} ${a1B.x.toFixed(1)} ${a1B.y.toFixed(1)}`,
            `Q ${p1B.x.toFixed(1)} ${p1B.y.toFixed(1)} ${b1In.x.toFixed(1)} ${b1In.y.toFixed(1)}`,
            `L ${b2Out.x.toFixed(1)} ${b2Out.y.toFixed(1)}`,
            `Q ${p2B.x.toFixed(1)} ${p2B.y.toFixed(1)} ${a2B.x.toFixed(1)} ${a2B.y.toFixed(1)}`,
            `A ${r2} ${r2} 0 0 ${swOut} ${a2T.x.toFixed(1)} ${a2T.y.toFixed(1)}`,
            `Q ${p2T.x.toFixed(1)} ${p2T.y.toFixed(1)} ${t2Out.x.toFixed(1)} ${t2Out.y.toFixed(1)}`,
            `Z`
          ].join(" ");
        };

        const concentricBarsHtml = (side, litCount, fillOn, strokeOn) => {
          const rIn = 142.5, rOut = 165.5;
          return Array.from({ length: 10 }, (_, idx) => {
            const yTop = 192.5 - idx * 10.1;
            const yBot = yTop + 7.2;
            const yMid = (yTop + yBot) * 0.5;
            const dy = yMid - cy;
            const dxIn = Math.sqrt(Math.max(0, rIn * rIn - dy * dy));
            const dxOut = Math.sqrt(Math.max(0, rOut * rOut - dy * dy));
            const xLeft = side === "left" ? cx - dxOut : cx + dxIn;
            const xRight = side === "left" ? cx - dxIn : cx + dxOut;
            const lit = idx < litCount;
            return `<rect x="${xLeft.toFixed(1)}" y="${yTop.toFixed(1)}" width="${(xRight - xLeft).toFixed(1)}" height="7.2" rx="1.8" fill="${lit ? fillOn : "rgba(255,255,255,0.10)"}" stroke="${lit ? strokeOn : "rgba(255,255,255,0.14)"}" stroke-width="0.65" />`;
          }).join("");
        };

        const hLeftPod = document.getElementById("haloLeftPodGroup");
        if (hLeftPod) {
          const letters = "RECHARGE".split("");
          const labelStrip = `<path d="${haloClippedStripPath("left", 103, 129, 4.5)}" fill="url(#haloPodLabelGrad)" stroke="#38bdf8" stroke-width="1.2" stroke-linejoin="round" />`;
          const outerPod = `<path d="${haloClippedStripPath("left", 139, 169, 4.5)}" fill="rgba(10,16,28,0.86)" stroke="rgba(255,255,255,0.24)" stroke-width="1.15" stroke-linejoin="round" />`;
          const textEls = letters.map((ch, idx) => {
            const ty = 101 + idx * (96 / (letters.length - 1));
            const dy = ty - cy;
            const dx = Math.sqrt(Math.max(1, 116 * 116 - dy * dy));
            const tx = cx - dx;
            const skew = (Math.atan2(dy, dx) * 180) / Math.PI;
            return `<text x="0" y="0" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) skewX(${skew.toFixed(1)})" text-anchor="middle" dominant-baseline="central" fill="#38bdf8" fill-opacity="0.72" font-family="'IBM Plex Mono', monospace" font-weight="900" font-size="13">${ch}</text>`;
          }).join("");
          hLeftPod.innerHTML = outerPod + labelStrip + textEls;
        }

        const hRightPod = document.getElementById("haloRightPodGroup");
        if (hRightPod) {
          const letters = "DEPLOY".split("");
          const labelStrip = `<path d="${haloClippedStripPath("right", 103, 129, 4.5)}" fill="url(#haloPodLabelGrad)" stroke="#38bdf8" stroke-width="1.2" stroke-linejoin="round" />`;
          const outerPod = `<path d="${haloClippedStripPath("right", 139, 169, 4.5)}" fill="rgba(10,16,28,0.86)" stroke="rgba(255,255,255,0.24)" stroke-width="1.15" stroke-linejoin="round" />`;
          const textEls = letters.map((ch, idx) => {
            const ty = 105 + idx * (86 / (letters.length - 1));
            const dy = ty - cy;
            const dx = Math.sqrt(Math.max(1, 116 * 116 - dy * dy));
            const tx = cx + dx;
            const skew = -(Math.atan2(dy, dx) * 180) / Math.PI;
            return `<text x="0" y="0" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) skewX(${skew.toFixed(1)})" text-anchor="middle" dominant-baseline="central" fill="#38bdf8" fill-opacity="0.72" font-family="'IBM Plex Mono', monospace" font-weight="900" font-size="13">${ch}</text>`;
          }).join("");
          hRightPod.innerHTML = outerPod + labelStrip + textEls;
        }

        const hErsRadial = document.getElementById("haloErsRadialGroup");
        if (hErsRadial) {
          const litErs = Math.round((Math.max(0, Math.min(100, state.ers)) / 100) * 10);
          hErsRadial.innerHTML = concentricBarsHtml("left", litErs, "#38bdf8", "#7dd3fc");
        }

        const hPaceRadial = document.getElementById("haloPaceRadialGroup");
        if (hPaceRadial) {
          const litPace = hasDuration
            ? (state.timerRunning ? Math.max(2, Math.round(pct * 10)) : Math.max(1, Math.round(pct * 10)))
            : 0;
          hPaceRadial.innerHTML = concentricBarsHtml("right", litPace, "#10b981", "#34d399");
        }

        const hGearGrp = document.getElementById("haloCurvedGearGroup");
        if (hGearGrp) {
          const gearMap = { OVERTAKE: "8", BOOST: "7", CRUISE: "5", FUEL: "4", PREP: "3", COOLDOWN: "2", MEDIA: "1" };
          const activeGear = state.timerRunning ? (gearMap[modeKey] || "6") : "N";
          const gears = ["N", "1", "2", "3", "4", "5", "6", "7", "8"];
          const p0 = { x: 744, y: 150 }, p1 = { x: 834, y: 162 }, p2 = { x: 916, y: 188 };
          hGearGrp.innerHTML = gears.map((g, i) => {
            const t = i / (gears.length - 1);
            const u = 1 - t;
            const x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
            const y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
            const dx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
            const dy = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
            const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
            const isAct = g === activeGear;
            return `<g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${deg.toFixed(1)})">
              ${isAct ? `<rect x="-10" y="-11" width="20" height="20" rx="4" fill="var(--team-color)" />` : ""}
              <text x="0" y="3.5" text-anchor="middle" fill="${isAct ? "#ffffff" : "rgba(226,232,240,0.75)"}" font-family="'IBM Plex Mono', monospace" font-weight="800" font-size="13">${g}</text>
            </g>`;
          }).join("");
        }

        const shiftEl = document.getElementById("cockpitShiftLights");
        if (shiftEl) {
        const litCount = (hasDuration && state.timerRunning) ? Math.max(1, Math.round(pct * 15)) : 0;
        shiftEl.innerHTML = Array.from({ length: 15 }, (_, idx) => {
          let cls = "shift-led";
          if (idx < litCount) {
            cls += idx >= 12 ? " lit-red" : idx >= 8 ? " lit-amber" : " lit-green";
          }
          return `<span class="${cls}"></span>`;
        }).join("");
        }

        const sectors = (task && task.sectors) || [];
        if (sectors.length && !sectors.some(s => s.id === state.activeSectorId)) {
          state.activeSectorId = sectors[0].id;
        }
        const activeSec = sectors.find(s => s.id === state.activeSectorId) || sectors[0] || null;

        const hLeftSectors = document.getElementById("haloLeftSectorsGroup");
        const ersPct = Math.max(0, Math.min(100, Number(state.ers) || 0));
        const ersFormatted = formatErsPercent(ersPct);
        const ersColor = ersPct >= 75 ? "#10b981" : ersPct >= 35 ? "#38bdf8" : ersPct >= 15 ? "#f59e0b" : "#ef4444";
        const hLeftArc = document.getElementById("haloLeftEnergyArc");
        if (hLeftArc) {
          hLeftArc.setAttribute("stroke", ersColor);
          hLeftArc.style.strokeDashoffset = String(Math.max(0, 100 - ersPct));
        }
        if (hLeftSectors) {
          hLeftSectors.innerHTML = `
            <text fill="rgba(226, 232, 240, 0.90)" font-family="'IBM Plex Mono', monospace" font-weight="700" font-size="10.5" letter-spacing="0.8">
              <textPath href="#haloLeftEnergyLabelPath" startOffset="2%">ENERGY LEVEL</textPath>
            </text>
            <text fill="${ersColor}" font-family="'IBM Plex Mono', monospace" font-weight="800" font-size="12.5" letter-spacing="0.5">
              <textPath href="#haloLeftEnergyLabelPath" startOffset="98%" text-anchor="end">${ersFormatted}%</textPath>
            </text>`;
        }

        const hasActiveTask = Boolean(getActiveTask());
        if (!hasActiveTask && state.timerRunning) {
          state.timerRunning = false;
        }
        const startPauseBtn = document.getElementById("cockpitStartPauseBtn");
        if (startPauseBtn) {
          startPauseBtn.textContent = state.timerRunning ? "❚❚" : "▶";
          startPauseBtn.classList.toggle("is-locked", !hasActiveTask);
          startPauseBtn.disabled = !hasActiveTask;
          startPauseBtn.setAttribute("aria-disabled", hasActiveTask ? "false" : "true");
          startPauseBtn.title = hasActiveTask ? (state.timerRunning ? "Pause" : "Engage") : "Select a task card first";
        }
        const plusBtn = document.querySelector('[data-action="hud-add-5m"]');
        if (plusBtn) plusBtn.classList.toggle("is-locked", !hasActiveTask);
        const doneBtn = document.querySelector('[data-action="hud-complete-task"]');
        if (doneBtn) {
          doneBtn.classList.toggle("is-locked", !hasActiveTask);
          doneBtn.disabled = !hasActiveTask;
        }
        const startPauseLbl = document.getElementById("cockpitStartPauseLabel");
        if (startPauseLbl) startPauseLbl.textContent = state.timerRunning ? "PAUSE" : "ENGAGE";
        document.getElementById("railLiveDot").classList.toggle("active", state.timerRunning || state.sectorRecorderRunning);
      }

      function renderPaddock() {
        const team = getTeam();
        const driver = getDriver();

        const driverSecEl = document.getElementById("paddockDriverSection");
        const teamCarSecEl = document.getElementById("paddockTeamCarSection");
        if (driverSecEl) driverSecEl.style.display = "flex";
        if (teamCarSecEl) teamCarSecEl.style.display = "block";

        const HERO_BANNER_PALETTES = {
          mercedes: { bg: "linear-gradient(108deg, #031515 0%, #063d3a 42%, #00a19b 100%)", num: "rgba(2, 24, 24, 0.56)" },
          ferrari:  { bg: "linear-gradient(108deg, #2d0206 0%, #680510 42%, #e1061c 100%)", num: "rgba(45, 2, 6, 0.54)" },
          redbull:  { bg: "linear-gradient(108deg, #060b1d 0%, #0d1d4d 42%, #1d4ed8 100%)", num: "rgba(6, 11, 29, 0.54)" },
          mclaren:  { bg: "linear-gradient(108deg, #261002 0%, #7c2d07 42%, #ff8000 100%)", num: "rgba(38, 16, 2, 0.52)" }
        };
        const heroPal = HERO_BANNER_PALETTES[team.id] || HERO_BANNER_PALETTES.mercedes;
        if (driverSecEl) {
          driverSecEl.style.setProperty("--hero-bg", heroPal.bg);
          driverSecEl.style.setProperty("--hero-num-color", heroPal.num);
          driverSecEl.classList.remove("is-animating");
          void driverSecEl.offsetWidth;
          driverSecEl.classList.add("is-animating");
        }

        const nameParts = String(driver.name || "").trim().split(/\s+/);
        const firstName = nameParts.length > 1 ? nameParts.slice(0, -1).join(" ") : "";
        const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : (driver.name || "");
        const firstEl = document.getElementById("podiumDriverFirstName");
        if (firstEl) {
          firstEl.textContent = firstName;
          firstEl.style.display = firstName ? "block" : "none";
        }
        const lastEl = document.getElementById("podiumDriverName");
        if (lastEl) {
          lastEl.textContent = lastName;
          lastEl.classList.toggle("is-long", lastName.length >= 9);
        }

        document.getElementById("podiumWatermarkNum").textContent = String(driver.number);
        const podImg = document.getElementById("podiumDriverImg");
        const podFb = document.getElementById("podiumDriverFallback");
        podFb.textContent = `${driver.tla} #${driver.number}`;
        podImg.src = driver.img;
        podImg.onerror = function () { this.style.display = "none"; podFb.style.display = "block"; };
        podImg.onload = function () { this.style.display = "block"; podFb.style.display = "none"; };

        const teamLblEl = document.getElementById("podiumDriverTeamLabel");
        if (teamLblEl) teamLblEl.textContent = team.name;
        document.getElementById("podiumDriverTla").textContent = `${driver.number}`;
        document.getElementById("podiumDriverCountry").textContent = `${driver.flag ? `${driver.flag} ` : ""}${driver.country}`;
        document.getElementById("paddockStyleHeading").textContent = driver.drivingStyle;

        document.getElementById("paddockDrivingStyleBody").innerHTML = `
          <div class="f1-hero-stats-grid">
            ${(driver.telemetrySpectrum || []).map(spec => `
              <div class="f1-hero-stat-pill">
                <div class="f1-hero-stat-head">
                  <span>${esc(spec.axis)}</span>
                  <span>${spec.value}%</span>
                </div>
                <div class="f1-hero-stat-track">
                  <div class="f1-hero-stat-fill" style="width:${spec.value}%;"></div>
                </div>
              </div>
            `).join("")}
          </div>
        `;

        const teamLogo = document.getElementById("podiumTeamLogoImg");
        if (teamLogo) {
          teamLogo.src = team.logoUrl;
          teamLogo.style.display = "block";
        }
        const TEAM_HERO_PALETTES = {
          mercedes: "linear-gradient(180deg, #00d2be 0%, #008275 48%, #042826 100%)",
          ferrari:  "linear-gradient(180deg, #e81429 0%, #8f0815 48%, #2e0207 100%)",
          redbull:  "linear-gradient(180deg, #2563eb 0%, #163078 48%, #060d24 100%)",
          mclaren:  "linear-gradient(180deg, #ff8700 0%, #b54503 48%, #2c1002 100%)"
        };
        if (teamCarSecEl) {
          teamCarSecEl.style.setProperty("--team-hero-bg", TEAM_HERO_PALETTES[team.id] || TEAM_HERO_PALETTES.mercedes);
          teamCarSecEl.classList.remove("is-animating");
          void teamCarSecEl.offsetWidth;
          teamCarSecEl.classList.add("is-animating");
        }
        document.getElementById("podiumTeamFull").textContent = team.name;
        const driversLineEl = document.getElementById("podiumTeamDriversLine");
        if (driversLineEl) {
          driversLineEl.innerHTML = (team.drivers || []).map(d => esc(d.name)).join(' <span class="f1-hero-sep">|</span> ');
        }
        document.getElementById("podiumTeamPtsBadge").textContent = `${team.pts} XP`;
        document.getElementById("podiumChassisSpecText").textContent = team.chassis.toUpperCase();

        const podCar = document.getElementById("podiumCarImg");
        const podCarFb = document.getElementById("podiumCarFallback");
        podCar.src = team.carImg;
        podCar.onerror = function () { this.style.display = "none"; if (podCarFb) podCarFb.style.display = "block"; };
        podCar.onload = function () { this.style.display = "block"; if (podCarFb) podCarFb.style.display = "none"; };

        const podProfile = document.getElementById("podiumCarProfile");
        if (podProfile && team.carProfile) {
          podProfile.innerHTML = `
            <div class="f1-team-desc">${esc(team.carProfile.description)}</div>
            <div class="f1-team-traits-grid">
              <div class="f1-team-trait-box is-strength">
                <strong>STRENGTH</strong>
                ${esc(team.carProfile.strength)}
              </div>
              <div class="f1-team-trait-box is-weakness">
                <strong>WEAKNESS</strong>
                ${esc(team.carProfile.weakness)}
              </div>
            </div>
          `;
        }
      }

      const TEAM_CARD_PALETTES = {
        mercedes: {
          accent: "#0d9488",
          cardGrad: "linear-gradient(155deg, #5eead4 0%, #0d9488 50%, #115e59 100%)",
          cardDarkGrad: "linear-gradient(155deg, #0d9488 0%, #115e59 52%, #042f2e 100%)",
          cardGlow: "rgba(94, 234, 212, 0.45)",
          railGrad: "linear-gradient(165deg, #ccfbf1 0%, #2dd4bf 38%, #0d9488 74%, #99f6e4 100%)"
        },
        ferrari: {
          accent: "#dc2626",
          cardGrad: "linear-gradient(155deg, #f87171 0%, #dc2626 50%, #7f1d1d 100%)",
          cardDarkGrad: "linear-gradient(155deg, #dc2626 0%, #7f1d1d 52%, #240707 100%)",
          cardGlow: "rgba(248, 113, 113, 0.42)",
          railGrad: "linear-gradient(165deg, #ffc2c7 0%, #ff2e3d 38%, #dc0a1c 74%, #ff8a93 100%)"
        },
        redbull: {
          accent: "#2563eb",
          cardGrad: "linear-gradient(155deg, #60a5fa 0%, #2563eb 50%, #1e40af 100%)",
          cardDarkGrad: "linear-gradient(155deg, #2563eb 0%, #1e3a8a 52%, #0b1433 100%)",
          cardGlow: "rgba(147, 197, 253, 0.48)",
          railGrad: "linear-gradient(165deg, #e0f2fe 0%, #38bdf8 38%, #2563eb 74%, #93c5fd 100%)"
        },
        mclaren: {
          accent: "#ea580c",
          cardGrad: "linear-gradient(155deg, #fdba74 0%, #ea580c 50%, #7c2d12 100%)",
          cardDarkGrad: "linear-gradient(155deg, #ea580c 0%, #7c2d12 52%, #230d06 100%)",
          cardGlow: "rgba(253, 186, 116, 0.42)",
          railGrad: "linear-gradient(165deg, #ffe4b5 0%, #ff9924 38%, #ff6a00 74%, #ffd166 100%)"
        }
      };

      function renderFlatFlagSvg(flagEmoji) {
        switch (flagEmoji) {
          case "🇮🇹":
            return `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#009246"/><rect x="10" width="10" height="20" fill="#ffffff"/><rect x="20" width="10" height="20" fill="#ce2b37"/></svg>`;
          case "🇫🇷":
            return `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#ffffff"/><rect x="20" width="10" height="20" fill="#ef4135"/></svg>`;
          case "🇲🇨":
            return `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="10" fill="#ce1126"/><rect y="10" width="30" height="10" fill="#ffffff"/></svg>`;
          case "🇳🇱":
            return `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="6.67" fill="#ae1c28"/><rect y="6.67" width="30" height="6.67" fill="#ffffff"/><rect y="13.33" width="30" height="6.67" fill="#21468b"/></svg>`;
          case "🇧🇪":
            return `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="10" height="20" fill="#000000"/><rect x="10" width="10" height="20" fill="#fae042"/><rect x="20" width="10" height="20" fill="#ed2939"/></svg>`;
          case "🇬🇧":
            return `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#ffffff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="2.2"/><path d="M15 0V20M0 10H30" stroke="#ffffff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.6"/></svg>`;
          case "🇦🇺":
            return `<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#012169"/><rect width="15" height="10" fill="#012169"/><path d="M0 0L15 10M15 0L0 10" stroke="#ffffff" stroke-width="2.2"/><path d="M0 0L15 10M15 0L0 10" stroke="#c8102e" stroke-width="1.2"/><path d="M7.5 0V10M0 5H15" stroke="#ffffff" stroke-width="3.2"/><path d="M7.5 0V10M0 5H15" stroke="#c8102e" stroke-width="1.8"/><circle cx="7.5" cy="15" r="2" fill="#ffffff"/><circle cx="23" cy="5" r="1.2" fill="#ffffff"/><circle cx="20.5" cy="9" r="1.2" fill="#ffffff"/><circle cx="25.5" cy="9.5" r="1.2" fill="#ffffff"/><circle cx="23" cy="14.5" r="1.2" fill="#ffffff"/><circle cx="25" cy="11.8" r="0.8" fill="#ffffff"/></svg>`;
          default:
            return esc(flagEmoji || "");
        }
      }

      const flippedTeamCards = new Set();

      function renderLineupModal() {
        const activeTeam = getTeam();
        const activeDriver = getDriver();
        const body = document.getElementById("lineupPageBody") || document.getElementById("lineupModalBody");
        if (!body) return;
        const activePal = TEAM_CARD_PALETTES[activeTeam.id] || TEAM_CARD_PALETTES.mercedes;

        body.innerHTML = `
          <div class="glass-panel" style="padding:20px 22px;">
            <div class="mono-kicker" style="margin-bottom:8px;">TEAM &amp; CAR</div>
            <div class="lineup-team-grid">
              ${CONSTRUCTORS.map(c => {
                const pal = TEAM_CARD_PALETTES[c.id] || TEAM_CARD_PALETTES.mercedes;
                const isAct = c.id === activeTeam.id;
                const isFlipped = flippedTeamCards.has(c.id);
                const prof = c.carProfile || {};
                const cardStyle = `
                  --cat-accent:${pal.accent};
                  --card-grad:${pal.cardGrad};
                  --card-dark-grad:${pal.cardDarkGrad};
                  --card-glow:${pal.cardGlow};
                  --rail-grad:${pal.railGrad};
                `;
                return `
                  <div class="team-flip-wrap ${isFlipped ? "is-flipped" : ""}" data-team-id="${c.id}">
                    <div class="team-flip-inner">
                      <div
                        role="button"
                        tabindex="0"
                        class="team-flip-face team-flip-front collectible-task-card is-team-card ${isAct ? "is-lineup-active" : ""}"
                        style="${cardStyle}"
                        data-action="select-constructor"
                        data-team-id="${c.id}"
                        aria-label="Select ${esc(c.name)} (${esc(c.chassis)})"
                      >
                        <div class="tc-left">
                          <div class="tc-top-row">
                            ${isAct ? '<span class="tc-ers-pill tc-active-badge">● ACTIVE</span>' : '<span></span>'}
                            <button
                              type="button"
                              class="team-flip-btn"
                              data-action="toggle-team-flip"
                              data-team-id="${c.id}"
                              aria-label="Flip ${esc(c.name)} card to view specs"
                            >SPECS</button>
                          </div>
                          <div class="tc-art-stage">
                            <img class="tc-car-img" referrerpolicy="no-referrer" src="${esc(c.carImg)}" alt="${esc(c.name)} ${esc(c.chassis)}" onerror="this.style.display='none';" />
                          </div>
                          <div class="tc-footer-info" style="min-height:auto;">
                            <h4 class="tc-task-name">${esc(c.name)}</h4>
                          </div>
                        </div>
                        <div class="tc-holo-rail">
                          <span class="tc-rail-mode">${esc(c.chassis)}</span>
                          <span class="tc-rail-line" aria-hidden="true"></span>
                          <div class="tc-team-logo-badge">
                            <img class="tc-team-logo-mini" src="${esc(c.logoUrl)}" alt="${esc(c.name)} logo" onerror="this.parentElement.style.display='none';" />
                          </div>
                        </div>
                      </div>

                      <div
                        class="team-flip-face team-flip-back collectible-task-card is-team-card ${isAct ? "is-lineup-active" : ""}"
                        style="${cardStyle}"
                      >
                        <div class="team-back-header">
                          <div class="team-back-title-wrap">
                            <img class="tc-team-logo-mini" src="${esc(c.logoUrl)}" alt="" onerror="this.style.display='none';" />
                            <h4 class="team-back-title">${esc(c.name)}</h4>
                            <span class="team-back-chassis">${esc(c.chassis)}</span>
                          </div>
                          <button
                            type="button"
                            class="team-flip-btn"
                            data-action="toggle-team-flip"
                            data-team-id="${c.id}"
                            aria-label="Flip ${esc(c.name)} card back to front"
                          >↻ FRONT</button>
                        </div>

                        <p class="team-back-desc">${esc(prof.description || "")}</p>

                        <div class="team-back-traits">
                          <div class="team-back-trait is-strength">
                            <span class="team-back-trait-lbl">STRENGTH</span>
                            <span>${esc(prof.strength || "")}</span>
                          </div>
                          <div class="team-back-trait is-weakness">
                            <span class="team-back-trait-lbl">WEAKNESS</span>
                            <span>${esc(prof.weakness || "")}</span>
                          </div>
                        </div>

                        <div class="team-back-footer">
                          <span class="team-back-pts">${c.pts} CONSTRUCTOR XP</span>
                          <button
                            type="button"
                            class="team-back-select-btn ${isAct ? "is-active" : ""}"
                            data-action="select-constructor"
                            data-team-id="${c.id}"
                          >${isAct ? "● ACTIVE TEAM" : "SELECT TEAM"}</button>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </div>

          <div class="glass-panel" id="lineupDriverSection" style="padding:20px 22px; transition: border-color 0.25s ease;">
            <div class="mono-kicker" style="margin-bottom:10px;">DRIVER · CHOOSE YOUR DRIVER</div>
            <div class="lineup-driver-grid">
              ${activeTeam.drivers.map(d => {
                const isAct = d.id === activeDriver.id;
                const [firstName, ...restName] = String(d.name || "").split(" ");
                const lastName = restName.join(" ");
                return `
                  <button
                    type="button"
                    class="collectible-task-card is-driver-card ${isAct ? "is-lineup-active" : ""}"
                    style="
                      --cat-accent:${activePal.accent};
                      --card-grad:${activePal.cardGrad};
                      --card-dark-grad:${activePal.cardDarkGrad};
                      --card-glow:${activePal.cardGlow};
                      --rail-grad:${activePal.railGrad};
                    "
                    data-action="pick-driver"
                    data-driver-id="${d.id}"
                  >
                    <div class="tc-left">
                      ${isAct ? '<span class="tc-ers-pill tc-active-badge">● ACTIVE</span>' : ''}
                      <span class="tc-driver-bg-num" aria-hidden="true">${esc(String(d.number))}</span>
                      <div class="tc-art-stage">
                        <img class="tc-driver-img" referrerpolicy="no-referrer" src="${esc(d.img)}" alt="${esc(d.name)}" onerror="this.style.display='none';" />
                      </div>
                      <div class="tc-footer-info">
                        <h4 class="tc-task-name tc-driver-stacked-name">
                          <span class="tc-driver-first">${esc(firstName)}</span>
                          ${lastName ? `<span class="tc-driver-last${lastName.length >= 9 ? " is-long-name" : ""}">${esc(lastName)}</span>` : ""}
                        </h4>
                      </div>
                    </div>
                    <div class="tc-holo-rail">
                      <span class="tc-rail-mode">${esc(activeTeam.name)}</span>
                      <span class="tc-rail-line" aria-hidden="true"></span>
                      ${d.flag ? `<span class="tc-driver-rail-flag" aria-label="${esc(d.country || '')}">${renderFlatFlagSvg(d.flag)}</span>` : ""}
                    </div>
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }

      function openLineupModal() {
        GameSfx.panelOpen();
        switchView("lineup");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }

      function closeLineupModal() {
        GameSfx.panelClose();
        document.getElementById("lineupModalBackdrop").classList.remove("open");
        if (state.activeView === "lineup") switchView("paddock");
      }

      function resetSettingsConfirmUi() {
        const initial = document.getElementById("resetPromptInitial");
        const confirmBox = document.getElementById("resetConfirmBox");
        if (initial) initial.style.display = "flex";
        if (confirmBox) confirmBox.classList.remove("open");
      }

      function openSettingsModal() {
        GameSfx.panelOpen();
        resetSettingsConfirmUi();
        syncThemeAndChrome();
        document.getElementById("settingsModalBackdrop").classList.add("open");
      }

      function closeSettingsModal() {
        GameSfx.panelClose();
        resetSettingsConfirmUi();
        document.getElementById("settingsModalBackdrop").classList.remove("open");
      }

      function openCardInspector(taskId) {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;
        const modeKey = normalizeDriveMode(task.driveMode || task.category, task.tab);
        const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
        const domain = normalizeDomain(task.domain);
        const tagLabel = domain ? `${modeSpec.label} · ${domain}` : modeSpec.label;
        const sectors = task.sectors || [];

        document.getElementById("inspectorModalCard").innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px;">
            <span class="mono-kicker">CARD INSPECTOR</span>
            <button type="button" class="btn-hud btn-hud-sm" data-action="close-inspector">✕</button>
          </div>

          <div class="inspector-hero-card" style="border-radius:16px; padding:16px; border:1.5px solid ${modeSpec.border}; background:linear-gradient(155deg, ${modeSpec.surfaceTop}, ${modeSpec.surfaceBot});">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
              <span class="mode-badge-pill" style="font-family:var(--font-mono); font-size:11px; font-weight:800; padding:3px 9px; border-radius:999px; background:#ffffff; border:1px solid ${modeSpec.border}; color:${modeSpec.accent};">${esc(tagLabel)}</span>
              <span class="mono-kicker">${formatCardDuration(task.minutes)} · ${esc(formatModeTelemetryBadge(getTaskScaledTelemetry(task)))}</span>
            </div>

            <div style="font-size:32px; line-height:1.1; margin-bottom:4px;">${esc(task.emoji || "🏁")}</div>
            <h2 id="inspectorCardTitle" style="margin:0 0 12px; font-family:var(--font-display); font-size:24px; font-weight:700; ${task.completed ? "text-decoration:none;" : ""}">${esc(task.title)}</h2>

            <div style="display:flex; flex-direction:column; gap:8px;">
              ${sectors.map((sec, idx) => {
                const isRec = state.sectorRecorderRunning && state.activeTaskId === task.id && state.activeSectorId === sec.id;
                return `
                  <div class="sector-row-box" style="${isRec ? "border-color:var(--team-color);" : ""}">
                    <button type="button" class="sector-tick-btn" data-action="toggle-sector" data-task-id="${task.id}" data-sector-id="${sec.id}">
                      <span class="sector-checkbox-box ${sec.completed ? "checked" : ""}">${sec.completed ? "✓" : ""}</span>
                      <span style="color:${modeSpec.accent}; font-weight:800;">S${idx + 1}</span>
                      <span style="${sec.completed ? "" : ""}">${esc(sec.label)}</span>
                    </button>
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                      <span style="font-family:var(--font-mono); font-size:11.5px; font-weight:700; min-width:56px; text-align:right;">${formatSectorDuration(sec.recordedSec)}</span>
                      <button type="button" class="btn-hud btn-hud-sm ${isRec ? "btn-hud-accent" : ""}" data-action="inspector-toggle-sector-clock" data-task-id="${task.id}" data-sector-id="${sec.id}">${isRec ? "❚❚ REC" : "⏱ REC"}</button>
                      <button type="button" class="btn-hud btn-hud-sm" data-action="record-sector-time" data-task-id="${task.id}" data-sector-id="${sec.id}" data-add-sec="60">+1M</button>
                      <button type="button" class="btn-hud btn-hud-sm" data-action="record-sector-time" data-task-id="${task.id}" data-sector-id="${sec.id}" data-add-sec="300">+5M</button>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>

            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-top:16px; padding-top:12px; border-top:1px solid rgba(15,23,42,0.12);">
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn-hud btn-hud-sm btn-hud-accent" data-action="inspector-launch-cockpit" data-task-id="${task.id}">ENGAGE</button>
                <button type="button" class="btn-hud btn-hud-sm" data-action="inspector-complete" data-task-id="${task.id}">${task.completed ? "UNDO" : "COMPLETE"}</button>
              </div>
              <div style="display:flex; gap:8px;">
                <button type="button" class="btn-hud btn-hud-sm" data-action="inspector-edit" data-task-id="${task.id}">EDIT</button>
                <button type="button" class="btn-hud btn-hud-sm" data-action="inspector-delete" data-task-id="${task.id}" style="color:#dc2626;">DELETE</button>
              </div>
            </div>
          </div>
        `;
        document.getElementById("cardInspectorBackdrop").classList.add("open");
      }

      function closeCardInspector() {
        GameSfx.panelClose();
        document.getElementById("cardInspectorBackdrop").classList.remove("open");
      }

      let activeCircuitSlotTaskId = null;

      function getTaskAssignedHours(taskId) {
        const hours = [];
        for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
          const h = getHourFromLapIndex(lapIdx);
          if (getMinisectorEntries(h).some(e => e.taskId === taskId)) {
            hours.push(h);
          }
        }
        return hours;
      }

      function ensurePitQueue() {
        if (!Array.isArray(state.pitQueue)) state.pitQueue = [];
        const validIds = new Set(state.tasks.map(t => t.id));
        state.pitQueue = state.pitQueue.filter(id => validIds.has(id));
        return state.pitQueue;
      }

      function bindPitQueueDrag(panel) {
        const list = panel.querySelector(".day-timeline-list");
        if (!list) return;
        const rows = Array.from(list.querySelectorAll(".day-timeline-row.is-queue-row"));
        if (rows.length < 2) return;

        rows.forEach(row => {
          row.addEventListener("touchmove", ev => {
            if (ev.target.closest("button")) return;
            ev.preventDefault();
          }, { passive: false });

          row.addEventListener("pointerdown", e => {
            if (e.button !== 0 && e.pointerType === "mouse") return;
            if (e.target.closest("button")) return;

            e.preventDefault();
            const pointerId = e.pointerId;
            const startY = e.clientY;
            const startScrollY = window.scrollY;
            const fromIdx = Number(row.dataset.queueIdx);
            let dragging = false;
            let toIdx = fromIdx;
            let rowCenters = [];
            let shiftStep = 0;

            const activateDrag = () => {
              if (dragging) return;
              dragging = true;
              const anchor = list.closest(".strategy-section-anchor");
              if (anchor) anchor.classList.remove("slide-from-right", "slide-from-left");
              const viewPanel = list.closest(".view-panel");
              if (viewPanel) viewPanel.classList.remove("is-switching-in");
              list.classList.add("is-reordering");
              rows.forEach(r => {
                r.style.animation = "none";
                r.style.transform = "";
              });
              const rects = rows.map(r => r.getBoundingClientRect());
              rowCenters = rects.map(rc => rc.top + rc.height / 2);
              const computedGap = parseFloat(getComputedStyle(list).rowGap || getComputedStyle(list).gap || "10") || 10;
              shiftStep = rects[fromIdx].height + computedGap;
              row.classList.add("is-hold-dragging");
              row.style.transform = "translate3d(0, 0px, 0) scale(1.02)";
              if (navigator.vibrate) {
                try { navigator.vibrate(14); } catch {}
              }
              GameSfx.tap();
            };

            const holdTimer = setTimeout(activateDrag, 140);

            try { row.setPointerCapture(pointerId); } catch {}

            const onMove = ev => {
              if (ev.pointerId !== pointerId) return;
              ev.preventDefault();
              const dy = (ev.clientY - startY) + (window.scrollY - startScrollY);
              if (!dragging && Math.abs(dy) > 4) {
                clearTimeout(holdTimer);
                activateDrag();
              }
              if (!dragging) return;

              row.style.transform = `translate3d(0, ${dy}px, 0) scale(1.02)`;

              const curCenter = rowCenters[fromIdx] + dy;
              let nextIdx = fromIdx;
              if (curCenter > rowCenters[fromIdx]) {
                for (let i = fromIdx + 1; i < rowCenters.length; i++) {
                  if (curCenter > rowCenters[i]) nextIdx = i;
                }
              } else {
                for (let i = fromIdx - 1; i >= 0; i--) {
                  if (curCenter < rowCenters[i]) nextIdx = i;
                }
              }
              toIdx = Math.max(0, Math.min(rows.length - 1, nextIdx));

              rows.forEach((r, i) => {
                if (i === fromIdx) return;
                if (fromIdx < toIdx && i > fromIdx && i <= toIdx) {
                  r.style.transform = `translate3d(0, ${-shiftStep}px, 0)`;
                } else if (fromIdx > toIdx && i >= toIdx && i < fromIdx) {
                  r.style.transform = `translate3d(0, ${shiftStep}px, 0)`;
                } else {
                  r.style.transform = "";
                }
              });
            };

            const finish = ev => {
              if (ev.pointerId !== pointerId) return;
              clearTimeout(holdTimer);
              window.removeEventListener("pointermove", onMove);
              window.removeEventListener("pointerup", finish);
              window.removeEventListener("pointercancel", finish);
              try { row.releasePointerCapture(pointerId); } catch {}
              row.classList.remove("is-hold-dragging");
              list.classList.remove("is-reordering");
              rows.forEach(r => {
                r.style.transform = "";
                r.style.animation = "";
              });

              if (dragging && toIdx !== fromIdx) {
                const q = ensurePitQueue();
                const [moved] = q.splice(fromIdx, 1);
                if (moved !== undefined) {
                  q.splice(toIdx, 0, moved);
                  GameSfx.confirm();
                  saveState();
                  renderPitQueue();
                  if (state.activeView === "cockpit") renderCockpit();
                }
              }
            };

            window.addEventListener("pointermove", onMove, { passive: false });
            window.addEventListener("pointerup", finish);
            window.addEventListener("pointercancel", finish);
          });
        });
      }

      function renderPitQueue() {
        if (typeof renderCircuitMap === "function") renderCircuitMap();
      }

      (function bindEditModalDelete() {
        const delBtn = document.getElementById("taskModalDeleteBtn");
        if (!delBtn) return;
        delBtn.addEventListener("click", () => {
          if (!editingTaskId) return;
          if (delBtn.dataset.confirm !== "1") {
            delBtn.dataset.confirm = "1";
            delBtn.classList.add("is-confirm");
            delBtn.textContent = "CONFIRM DELETE";
            return;
          }
          const idToDelete = editingTaskId;
          delBtn.dataset.confirm = "0";
          delBtn.classList.remove("is-confirm");
          delBtn.textContent = "🗑 DELETE";
          if (typeof closeTaskModal === "function") closeTaskModal();
          deleteTaskById(idToDelete);
        });
      })();

      function deleteTaskById(taskId) {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;
        pushUndoSnapshot();
        state.tasks = state.tasks.filter(t => t.id !== taskId);
        if (Array.isArray(state.pitQueue)) {
          state.pitQueue = state.pitQueue.filter(id => id !== taskId);
        }
        for (let h = 0; h < 24; h++) {
          if (Array.isArray(state.minisectors[h])) {
            state.minisectors[h] = getMinisectorEntries(h).filter(e => e.taskId !== taskId);
          }
        }
        if (state.activeTaskId === taskId) state.activeTaskId = null;
        if (typeof closeCircuitSlotOverlay === "function") closeCircuitSlotOverlay();
        saveState();
        GameSfx.panelClose();
        renderStrategy();
        renderCircuitMap();
        if (state.activeView === "cockpit") renderCockpit();
        showToast(`DELETED "${task.title.toUpperCase()}"`, { undo: true });
      }

      let slotOverlayState = { taskId: null, mins: 30, mode: "plan", flipped: false, backView: "subtasks", step: "overview", wizStep: 1, repeatFreq: "none", repeatDays: [], confirmDelete: false };
      function formatHistoryDateLabel(dateKey) {
        if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey || "";
        const [y, m, d] = dateKey.split("-").map(Number);
        const dt = new Date(y, m - 1, d);
        const todayKey = state.activeDateKey || getLocalDateKey();
        const [ty, tm, td] = todayKey.split("-").map(Number);
        const todayDt = new Date(ty, tm - 1, td);
        const diffDays = Math.round((todayDt - dt) / 86400000);
        const shortFmt = dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
        if (diffDays === 0) return `TODAY · ${shortFmt.toUpperCase()}`;
        if (diffDays === 1) return `YESTERDAY · ${shortFmt.toUpperCase()}`;
        if (diffDays > 1 && diffDays < 7) return `LAST ${dt.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase()} · ${shortFmt.toUpperCase()}`;
        return shortFmt.toUpperCase();
      }
      function getTaskHistoryEntries(task) {
        if (!task) return [];
        const history = state.raceHistory || {};
        const entries = [];
        const keys = Object.keys(history).sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
        for (const dk of keys) {
          const log = history[dk];
          if (!log || !Array.isArray(log.completedTasks)) continue;
          const matches = log.completedTasks.filter(ct => ct && (ct.id ? ct.id === task.id : ct.title === task.title));
          for (const m of matches) {
            const sTitle = (m.sessionTitle && String(m.sessionTitle).trim()) || m.title || task.title;
            entries.push({
              dateKey: dk,
              dateLabel: formatHistoryDateLabel(dk),
              sessionTitle: sTitle,
              minutes: Number(m.minutes) || Number(task.minutes) || 0
            });
          }
        }
        // Include current-session live completion if not already synced into raceHistory for today
        const todayKey = state.activeDateKey || getLocalDateKey();
        if (task.completed && !entries.some(e => e.dateKey === todayKey)) {
          entries.unshift({
            dateKey: todayKey,
            dateLabel: formatHistoryDateLabel(todayKey),
            sessionTitle: getSessionTitle(task.id) || task.title,
            minutes: Number(task.minutes) || 0
          });
        }
        return entries;
      }
      const REPEAT_DAY_ORDER = [
        { key: "mon", label: "M", short: "Mon" },
        { key: "tue", label: "T", short: "Tue" },
        { key: "wed", label: "W", short: "Wed" },
        { key: "thu", label: "T", short: "Thu" },
        { key: "fri", label: "F", short: "Fri" },
        { key: "sat", label: "S", short: "Sat" },
        { key: "sun", label: "S", short: "Sun" }
      ];
      function formatRepeatSummary(freq, days) {
        const dArr = Array.isArray(days) ? days : [];
        if (freq === "daily" || dArr.length === 7) return "Repeats every day";
        if (freq === "weekdays" || (dArr.length === 5 && ["mon","tue","wed","thu","fri"].every(k => dArr.includes(k)))) return "Repeats weekdays (Mon–Fri)";
        if (freq === "none" || !dArr.length) return "Does not repeat";
        const labels = REPEAT_DAY_ORDER.filter(d => dArr.includes(d.key)).map(d => d.short);
        return `Repeats ${labels.join(", ")}`;
      }
      function inferRepeatFreq(days) {
        const dArr = Array.isArray(days) ? days : [];
        if (!dArr.length) return "none";
        if (dArr.length === 7) return "daily";
        if (dArr.length === 5 && ["mon","tue","wed","thu","fri"].every(k => dArr.includes(k))) return "weekdays";
        return "weekly";
      }
      let slotDeleteConfirmTimer = null;

      function openCircuitSlotOverlay(taskId, forceStep) {
        if (typeof spotlightTourIdx !== "undefined" && spotlightTourIdx >= 0 && SPOTLIGHT_TOUR_STEPS[spotlightTourIdx]?.id === "tap-card-prompt") {
          const nextIdx = SPOTLIGHT_TOUR_STEPS.findIndex(s => s.id === "task-cards");
          if (nextIdx >= 0) {
            spotlightTourIdx = nextIdx;
            setTimeout(() => renderSpotlightStep(), 10);
          }
        }
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;
        activeCircuitSlotTaskId = task.id;
        const backdropNow = document.getElementById("circuitSlotBackdrop");
        const isAlreadyOpenSameTask = Boolean(
          backdropNow &&
          backdropNow.classList.contains("open") &&
          slotOverlayState &&
          slotOverlayState.taskId === task.id
        );
        if (!isAlreadyOpenSameTask || slotOverlayState.taskId !== task.id) {
          const nextStep = forceStep || "overview";
          const savedRep = task.repeat && typeof task.repeat === "object" ? task.repeat : null;
          const savedDays = savedRep && Array.isArray(savedRep.days) ? savedRep.days.slice() : [];
          const savedFreq = savedRep && savedRep.freq ? savedRep.freq : inferRepeatFreq(savedDays);
          slotOverlayState = {
            taskId: task.id,
            wizStep: 1,
            mins: 30,
            mode: task.completed ? "done" : "plan",
            repeatFreq: savedFreq,
            repeatDays: savedDays,
            flipped: false,
            backView: "subtasks",
            step: nextStep,
            playUnstack: nextStep === "overview",
            confirmDelete: false
          };
        } else if (forceStep) {
          slotOverlayState.step = forceStep;
          slotOverlayState.playUnstack = false;
          slotOverlayState.confirmDelete = false;
        } else {
          slotOverlayState.playUnstack = false;
        }
        const taskModeKey = normalizeDriveMode(task.driveMode || task.category, task.tab);
        const taskModeSpec = DRIVE_MODE_SPECS[taskModeKey] || DRIVE_MODE_SPECS.CRUISE;
        const taskColor = taskModeSpec.accent || "#38bdf8";
        let taskTextColor = "#090a0d";
        const hexMatch = /^#([0-9a-f]{6})$/i.exec(taskColor);
        if (hexMatch) {
          const rC = parseInt(hexMatch[1].slice(0, 2), 16);
          const gC = parseInt(hexMatch[1].slice(2, 4), 16);
          const bC = parseInt(hexMatch[1].slice(4, 6), 16);
          const lum = (0.299 * rC + 0.587 * gC + 0.114 * bC) / 255;
          taskTextColor = lum < 0.62 ? "#ffffff" : "#090a0d";
        }
        const activeCircuit = getActiveCircuit();
        const assignedHours = getTaskAssignedHours(task.id);
        const durMins = Math.max(5, Number(slotOverlayState.mins) || Number(task.minutes) || 30);
        const spanHours = Math.ceil(durMins / 60);
        const modeVerb = slotOverlayState.mode === "done" ? "LOG FINISHED" : "ADD TO-DO";
        const spanLabel = spanHours > 1 ? ` · SPANS ${spanHours}H` : ` · ${formatCardDuration(durMins)}`;
        const assignedText = assignedHours.length
          ? `PLACED: ${assignedHours.map(h => formatHour12(h)).join(", ")} · TAP TO ${modeVerb}`
          : `TAP AN HOUR TO ${modeVerb}${spanLabel}`;
        const durChips = [5, 15, 30, 60, 120];
        const pitQueue = ensurePitQueue();
        const queueIdx = pitQueue.indexOf(task.id);
        const isQueued = queueIdx >= 0;

        const modalCard = document.getElementById("circuitSlotModalCard");
        if (!modalCard) return;

        const sectorsArr = getSessionSectors(task.id);
        const sectorsDone = sectorsArr.filter(s => s.completed).length;
        const backGrad = taskModeSpec.cardGrad || "linear-gradient(155deg, #334155 0%, #0f172a 100%)";
        const backGlow = taskModeSpec.cardGlow || "rgba(255, 255, 255, 0.25)";

        const formatRepeatLabel = (freq, days) => {
          const dArr = Array.isArray(days) ? days.filter(Boolean) : [];
          if (freq === "daily" || dArr.length === 7) return "DAILY";
          if (freq === "weekdays" || (dArr.length === 5 && ["mon","tue","wed","thu","fri"].every(k => dArr.includes(k)))) return "WEEKDAYS";
          if (dArr.length === 2 && dArr.includes("sat") && dArr.includes("sun")) return "WEEKENDS";
          if (freq === "none" || !dArr.length) return "";
          const dayShortNum = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
          if (typeof dArr[0] === "number") {
            return dArr.map(d => dayShortNum[d] || "").filter(Boolean).join("/");
          }
          return REPEAT_DAY_ORDER
            .filter(d => dArr.includes(d.key))
            .map(d => d.short.toUpperCase())
            .join("/");
        };

        const schedRows = (() => {
          if (Array.isArray(task.schedules) && task.schedules.length > 0) {
            return task.schedules.map(sc => {
              if (sc.anytime || sc.startHour === null || sc.startHour === undefined) {
                return {
                  id: sc.id,
                  rangeText: "ANYTIME",
                  repeatText: formatRepeatLabel(sc.freq, sc.days)
                };
              }
              const sH = Number(sc.startHour) || 0;
              const spanH = Math.max(1, Math.ceil((Number(sc.mins) || 60) / 60));
              const eH = (sH + spanH) % 24;
              return {
                id: sc.id,
                rangeText: `${formatHour12(sH)} – ${formatHour12(eH)}`,
                repeatText: formatRepeatLabel(sc.freq, sc.days)
              };
            });
          }
          // Legacy fallback derived from today's minisectors + tomorrow's spillover
          const lapOrder = [];
          for (let li = 0; li < 24; li++) {
            const hr = getHourFromLapIndex(li);
            const ents = getMinisectorEntries(hr);
            if (ents.some(e => e.taskId === task.id)) lapOrder.push(li);
          }
          let spillHours = 0;
          if (lapOrder.includes(23) && state.daySpillover) {
            const tKey = state.activeDateKey || getLocalDateKey();
            const [ty, tm, td] = tKey.split("-").map(Number);
            const nextDt = new Date(ty, tm - 1, td + 1);
            const nextKey = `${nextDt.getFullYear()}-${String(nextDt.getMonth() + 1).padStart(2, "0")}-${String(nextDt.getDate()).padStart(2, "0")}`;
            const spList = Array.isArray(state.daySpillover[nextKey]) ? state.daySpillover[nextKey] : [];
            spList.forEach(sp => {
              if (sp && sp.taskId === task.id) {
                spillHours += Math.ceil((Math.max(0, Number(sp.minutes) || 0)) / 60);
              }
            });
          }
          const ranges = [];
          let rStart = null;
          let rPrev = null;
          lapOrder.forEach(li => {
            if (rStart === null) { rStart = li; rPrev = li; return; }
            if (li === rPrev + 1) { rPrev = li; return; }
            ranges.push({ s: rStart, e: rPrev + 1 });
            rStart = li; rPrev = li;
          });
          if (rStart !== null) {
            const extra = rPrev === 23 ? spillHours : 0;
            ranges.push({ s: rStart, e: rPrev + 1 + extra });
          }
          const rep = task.repeat && typeof task.repeat === "object" ? task.repeat : null;
          const repeatText = rep ? formatRepeatLabel(rep.freq, rep.days) : "";
          return ranges.map((r, idx) => {
            const sH = getHourFromLapIndex(r.s % 24);
            const eH = getHourFromLapIndex(r.e % 24);
            return {
              id: `__legacy_${idx}__`,
              startHour: sH,
              spanHours: r.e - r.s,
              rangeText: `${formatHour12(sH)} – ${formatHour12(eH)}`,
              repeatText
            };
          });
        })();

        const scheduleBadgeHtml = schedRows.length
          ? `<div class="card-overview-schedule-badge">
              ${schedRows.map(r => `
                <div class="card-overview-schedule-row">
                  <span class="card-overview-schedule-time">${esc(r.rangeText)}</span>
                  ${r.repeatText ? `<span class="card-overview-schedule-repeat">${esc(r.repeatText)}</span>` : ""}
                  <button type="button" class="card-overview-schedule-rm" data-action="card-delete-schedule" data-task-id="${esc(task.id)}" data-sched-id="${esc(r.id)}" data-start-hour="${r.startHour != null ? r.startHour : ""}" data-span-hours="${r.spanHours != null ? r.spanHours : ""}" aria-label="Delete schedule ${esc(r.rangeText)}" title="Delete schedule">×</button>
                </div>
              `).join("")}
            </div>`
          : "";

        const cardPreviewHtml = `
          <div class="circuit-slot-card-preview is-static-front">
            <div class="circuit-slot-flip-front">${buildCardHtml(task, 0, { includeSessionInput: true, hideSubtaskCount: true })}</div>
          </div>
        `;

        if (slotOverlayState.step !== "slot") {
          modalCard.classList.add("is-overview-mode");
          modalCard.innerHTML = `
            <div class="circuit-slot-header">
              <button type="button" class="wiz-nav-btn card-overview-float-btn" data-action="circuit-slot-edit-task" data-task-id="${task.id}" aria-label="Edit card" title="Edit card">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
              </button>
              <button type="button" class="wiz-nav-btn card-overview-close-btn" data-action="close-circuit-slot" aria-label="Close overlay">✕</button>
            </div>
            <div class="card-overview-stage ${slotOverlayState.playUnstack ? "is-unstacking" : ""}">
              <div class="card-overview-hero-wrap">${cardPreviewHtml}${scheduleBadgeHtml}</div>
              ${isHydrationCard(task) ? (() => {
                const hyd = getHydrationStatus();
                const caps = [];
                let remGoal = HYDRATION_GOAL_OZ;
                while (remGoal > 0) {
                  const c = Math.min(HYDRATION_TUMBLER_OZ, remGoal);
                  caps.push(c);
                  remGoal -= c;
                }
                let drunkLeft = Math.max(0, Math.min(HYDRATION_GOAL_OZ, Number(hyd.totalOz) || 0));
                const tumblersHtml = caps.map((cap, idx) => {
                  const drunkHere = Math.min(cap, drunkLeft);
                  drunkLeft -= drunkHere;
                  const fillPct = Math.max(0, Math.min(100, ((cap - drunkHere) / cap) * 100));
                  return `<div class="hydrate-drag-tumbler" data-tumbler-idx="${idx}" data-tumbler-cap="${cap}" role="slider" aria-label="Tumbler ${idx + 1}" aria-valuemin="0" aria-valuemax="${cap}" aria-valuenow="${Math.round(cap - drunkHere)}">
                    <div class="hydrate-drag-water ${hyd.goalMet ? "is-goal-met" : ""}" style="height:${fillPct.toFixed(1)}%;">
                      <div class="hydrate-drag-meniscus"></div>
                    </div>
                  </div>`;
                }).join("");
                return `
              <div class="card-overview-back-card" style="--back-grad:${backGrad}; --back-glow:${backGlow}; --back-accent:${taskColor};">
                <div class="card-overview-back-head">
                  <span class="card-overview-back-label">HYDRATE</span>
                  ${hyd.totalOz > 0 || hyd.lastLoggedAt ? `<button type="button" class="card-overview-history-btn" data-action="hydration-reset" aria-label="Reset tumblers" title="Refill all">↺</button>` : ""}
                </div>
                <div class="hydrate-tumblers-stage" id="hydrateTumblersStage" data-goal-oz="${HYDRATION_GOAL_OZ}">
                  <div class="hydrate-tumblers-row">${tumblersHtml}</div>
                  <div class="hydrate-minimal-oz" id="hydrateMinimalOz">${Math.round(hyd.totalOz)}<span>/ ${HYDRATION_GOAL_OZ} OZ</span></div>
                </div>
                <div class="card-overview-actions">
                  <button type="button" class="card-cta-btn is-box-slot" data-action="circuit-slot-open-picker" data-task-id="${task.id}">
                    <span class="card-cta-title">${schedRows.length ? "ADD SCHEDULE" : "CREATE SCHEDULE"}</span>
                    <span class="card-cta-arrow">→</span>
                  </button>
                </div>
              </div>`;
              })() : `
              ${(() => {
                const isHist = slotOverlayState.backView === "history";
                const histEntries = getTaskHistoryEntries(task);
                const actionsHtml = `
                <div class="card-overview-actions">
                  <button type="button" class="card-cta-btn is-grid-up ${isQueued ? "is-queued" : ""}" data-action="circuit-slot-toggle-queue" data-task-id="${task.id}">
                    <span class="card-cta-title">${isQueued ? `IN QUEUE · P${queueIdx + 1}` : "QUEUE NOW"}</span>
                    <span class="card-cta-arrow">${isQueued ? "✓" : "⚡"}</span>
                  </button>
                  <button type="button" class="card-cta-btn is-box-slot" data-action="circuit-slot-open-picker" data-task-id="${task.id}">
                    <span class="card-cta-title">${schedRows.length ? "ADD SCHEDULE" : "CREATE SCHEDULE"}</span>
                    <span class="card-cta-arrow">→</span>
                  </button>
                </div>`;
                return `
              <div class="card-overview-flip-scene">
                <div class="card-overview-flipper ${isHist ? "is-history-flipped" : ""}" id="cardOverviewFlipper">
                  <div class="card-overview-back-card is-face-front" style="--back-grad:${backGrad}; --back-glow:${backGlow}; --back-accent:${taskColor};">
                    <div class="card-overview-back-head">
                      <span class="card-overview-back-label">SUBTASKS${sectorsArr.length ? ` · ${sectorsDone}/${sectorsArr.length}` : ""}</span>
                      <button type="button" class="card-overview-history-btn" data-action="circuit-slot-toggle-history" data-task-id="${task.id}">HISTORY</button>
                    </div>
                    <div class="circuit-slot-back-box card-overview-subtasks-box">
                      <div class="session-subtask-add-row">
                        <input type="text" class="session-subtask-input" id="sessionSubtaskInput" data-task-id="${task.id}" placeholder="Add subtask for this session..." maxlength="80" autocomplete="off" />
                        <button type="button" class="session-subtask-add-btn" data-action="session-subtask-add" data-task-id="${task.id}" aria-label="Add subtask">+</button>
                      </div>
                      ${sectorsArr.length ? sectorsArr.map((s, idx) => `
                        <div class="session-subtask-row ${s.completed ? "is-done" : ""}" data-action="session-subtask-toggle" data-task-id="${task.id}" data-sub-id="${esc(s.id)}">
                          <span class="session-subtask-check">${s.completed ? "✓" : ""}</span>
                          <span class="session-subtask-label">${esc(s.label || s.title || s.name || `Subtask ${idx + 1}`)}</span>
                          <button type="button" class="session-subtask-del" data-action="session-subtask-del" data-task-id="${task.id}" data-sub-id="${esc(s.id)}" aria-label="Remove subtask">×</button>
                        </div>
                      `).join("") : `<div class="circuit-slot-back-empty">NO SUBTASKS FOR THIS SESSION</div>`}
                    </div>
                    ${actionsHtml}
                  </div>
                  <div class="card-overview-back-card is-face-back" style="--back-grad:${backGrad}; --back-glow:${backGlow}; --back-accent:${taskColor};">
                    <div class="card-overview-back-head">
                      <span class="card-overview-back-label">HISTORY${histEntries.length ? ` · ${histEntries.length}` : ""}</span>
                      <button type="button" class="card-overview-history-btn is-active" data-action="circuit-slot-toggle-history" data-task-id="${task.id}">← SUBTASKS</button>
                    </div>
                    <div class="circuit-slot-back-box card-overview-subtasks-box">
                      ${histEntries.length ? `<div class="card-history-list">${histEntries.map(h => `
                        <div class="card-history-row">
                          <div class="card-history-main">
                            <span class="card-history-title">${esc(h.sessionTitle)}</span>
                            <span class="card-history-date">${esc(h.dateLabel)}</span>
                          </div>
                          ${h.minutes ? `<span class="card-history-dur">${esc(formatCardDuration(h.minutes))}</span>` : ""}
                        </div>
                      `).join("")}</div>` : `<div class="circuit-slot-back-empty">NO HISTORY YET<br>COMPLETE THIS CARD TO LOG IT</div>`}
                    </div>
                  </div>
                </div>
              </div>`;
              })()}` }
            </div>
          `;
        } else {
          modalCard.classList.remove("is-overview-mode");
          modalCard.innerHTML = `
            <div class="circuit-slot-header">
              <div style="display:flex; align-items:center; gap:10px;">
                <div style="min-width:0;"><div class="mono-kicker" style="font-size:9.5px; letter-spacing:0.06em; margin-bottom:1px;">CREATE SCHEDULE</div><h3 id="circuitSlotTitle" style="margin:0; font-family:var(--font-display); font-size:18px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(task.emoji || "🏁")} ${esc(getTaskRunTitle(task))}</h3></div>
              </div>
              <div style="display:flex; align-items:center; gap:8px;">
                <button type="button" class="wiz-nav-btn" data-action="close-circuit-slot" aria-label="Close overlay" style="width:32px; height:32px; padding:0; justify-content:center;">✕</button>
              </div>
            </div>
            ${(() => {
              const hasRepeatStep = slotOverlayState.mode === "plan";
              const maxSteps = hasRepeatStep ? 4 : 3;
              const wiz = Math.max(1, Math.min(maxSteps, Number(slotOverlayState.wizStep) || 1));
              slotOverlayState.wizStep = wiz;
              const prevWiz = Math.max(1, Math.min(maxSteps, Number(slotOverlayState.prevWizStep) || wiz));
              const fillPct = maxSteps === 4 ? ((wiz - 1) / 3) * 100 : ((wiz - 1) / 2) * 100;
              const prevFillPct = maxSteps === 4 ? ((prevWiz - 1) / 3) * 100 : ((prevWiz - 1) / 2) * 100;
              const stageAnimCls = slotOverlayState.wizDir === "next"
                ? "is-anim-right"
                : slotOverlayState.wizDir === "prev"
                  ? "is-anim-left"
                  : (slotOverlayState.wizAnimateOpen ? "is-anim-fade" : "");
              const snapped = Math.max(15, Math.round(durMins / 15) * 15);
              const spH = Math.min(9, Math.floor(snapped / 60));
              const spM = snapped >= 600 ? 45 : (snapped % 60);
              const spMText = String(spM).padStart(2, "0");

              const progressHtml = `
                <div class="wiz-progress ${hasRepeatStep ? "is-4-steps" : ""}" role="navigation" aria-label="Time slot steps">
                  <div class="wiz-progress-track"><div class="wiz-progress-fill" data-target-width="${fillPct}%" style="width:${prevFillPct}%;"></div></div>
                  <button type="button" class="wiz-step-dot-btn ${wiz === 1 ? "is-active" : wiz > 1 ? "is-done" : ""}" data-action="circuit-slot-wiz-goto" data-wiz-step="1" data-task-id="${task.id}">
                    <span class="wiz-step-dot">${wiz > 1 ? "✓" : "1"}</span>
                    <span class="wiz-step-dot-lbl">Status</span>
                  </button>
                  <button type="button" class="wiz-step-dot-btn ${wiz === 2 ? "is-active" : wiz > 2 ? "is-done" : ""}" data-action="circuit-slot-wiz-goto" data-wiz-step="2" data-task-id="${task.id}">
                    <span class="wiz-step-dot">${wiz > 2 ? "✓" : "2"}</span>
                    <span class="wiz-step-dot-lbl">Duration</span>
                  </button>
                  <button type="button" class="wiz-step-dot-btn ${wiz === 3 ? "is-active" : wiz > 3 ? "is-done" : ""}" data-action="circuit-slot-wiz-goto" data-wiz-step="3" data-task-id="${task.id}">
                    <span class="wiz-step-dot">${wiz > 3 ? "✓" : "3"}</span>
                    <span class="wiz-step-dot-lbl">Time Slot</span>
                  </button>
                  ${hasRepeatStep ? `
                  <button type="button" class="wiz-step-dot-btn ${wiz === 4 ? "is-active" : ""}" data-action="circuit-slot-wiz-goto" data-wiz-step="4" data-task-id="${task.id}">
                    <span class="wiz-step-dot">4</span>
                    <span class="wiz-step-dot-lbl">Repeat</span>
                  </button>` : ""}
                </div>
              `;

              let stageHtml = "";
              if (wiz === 1) {
                stageHtml = `
                  <div class="wiz-stage ${stageAnimCls}">
                    <h4 class="wiz-prompt-title">What's the status?</h4>
                    <p class="wiz-prompt-sub">Plan this task or log it as already done</p>
                    <div class="wiz-status-grid">
                      <button type="button" class="wiz-status-card ${slotOverlayState.mode === "done" ? "is-active" : ""}" data-action="circuit-slot-set-mode" data-mode="done" data-task-id="${task.id}">
                        <span class="wiz-status-icon">✅</span>
                        <span class="wiz-status-name">FINISHED</span>
                        <span class="wiz-status-desc">Already done — log it</span>
                      </button>
                      <button type="button" class="wiz-status-card ${slotOverlayState.mode === "plan" ? "is-active" : ""}" data-action="circuit-slot-set-mode" data-mode="plan" data-task-id="${task.id}">
                        <span class="wiz-status-icon">📋</span>
                        <span class="wiz-status-name">TO-DO</span>
                        <span class="wiz-status-desc">Plan it on your circuit</span>
                      </button>
                    </div>
                  </div>
                `;
              } else if (wiz === 2) {
                stageHtml = `
                  <div class="wiz-stage ${stageAnimCls}">
                    <h4 class="wiz-prompt-title">How long?</h4>
                    <p class="wiz-prompt-sub">${slotOverlayState.mode === "done" ? "FINISHED" : "TO-DO"}</p>
                    <div class="wiz-spinner-box">
                      <div class="dur-spinner-wrap" role="group" aria-label="Duration Hour and Minute Spinner">
                        <div class="dur-spinner-col">
                          <span class="dur-spinner-lbl">Hour</span>
                          <button type="button" class="dur-spinner-btn" data-action="circuit-slot-spin-dur" data-part="h" data-dir="1" data-task-id="${task.id}" aria-label="Increase hour">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
                          </button>
                          <div class="dur-spinner-val" id="durSpinHour">${spH}</div>
                          <button type="button" class="dur-spinner-btn" data-action="circuit-slot-spin-dur" data-part="h" data-dir="-1" data-task-id="${task.id}" aria-label="Decrease hour">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                        </div>
                        <span class="dur-spinner-colon">:</span>
                        <div class="dur-spinner-col">
                          <span class="dur-spinner-lbl">Minute</span>
                          <button type="button" class="dur-spinner-btn" data-action="circuit-slot-spin-dur" data-part="m" data-dir="1" data-task-id="${task.id}" aria-label="Increase minutes">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
                          </button>
                          <div class="dur-spinner-val" id="durSpinMin">${spMText}</div>
                          <button type="button" class="dur-spinner-btn" data-action="circuit-slot-spin-dur" data-part="m" data-dir="-1" data-task-id="${task.id}" aria-label="Decrease minutes">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
              } else if (wiz === 3) {
                stageHtml = `<div class="wiz-stage is-map-stage ${stageAnimCls}"><div class="circuit-slot-map-frame" style="flex-direction:column; align-items:stretch;">
                  <div class="circuit-slot-step3-head">
                    <div class="circuit-slot-step-label"><span class="circuit-slot-step-num">3</span>${esc(slotOverlayState.pickedStartHour === "anytime" ? "ANYTIME (NO SPECIFIC TIME)" : assignedText)}</div>
                    <div style="display:inline-flex; align-items:center; gap:6px;">
                      <button type="button" class="circuit-slot-subtle-btn is-anytime-btn ${slotOverlayState.pickedStartHour === "anytime" ? "is-active" : ""}" data-action="circuit-slot-pick-anytime" data-task-id="${task.id}">ANYTIME</button>
                      ${assignedHours.length ? `<button type="button" class="circuit-slot-subtle-btn" data-action="circuit-slot-clear-task" data-task-id="${task.id}">CLEAR</button>` : ""}
                    </div>
                  </div>
                  <svg id="circuitSlotSvg" class="circuit-slot-svg" viewBox="56 -18 540 314" preserveAspectRatio="xMidYMid meet" aria-label="24-Hour Time Circuit Hour Picker">
                    <defs>
                      <filter id="circuitSlotGlow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="2.5" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <path id="circuitSlotTrackPath" d="${activeCircuit.path}" fill="none" stroke="#1e293b" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" />
                    <path id="circuitSlotSector1" d="${activeCircuit.path}" fill="none" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round" opacity="0.92" />
                    <path id="circuitSlotSector2" d="${activeCircuit.path}" fill="none" stroke="#0284c7" stroke-width="3.5" stroke-linecap="round" opacity="0.92" />
                    <path id="circuitSlotSector3" d="${activeCircuit.path}" fill="none" stroke="#d97706" stroke-width="3.5" stroke-linecap="round" opacity="0.92" />
                    ${activeCircuit.sf ? `<line x1="${activeCircuit.sf.x1}" y1="${activeCircuit.sf.y1}" x2="${activeCircuit.sf.x2}" y2="${activeCircuit.sf.y2}" stroke="#f8fafc" stroke-width="3" stroke-dasharray="4 3" />` : ""}
                    <g id="circuitSlotNodes"></g>
                  </svg>
                  <div class="circuit-slot-legend" style="gap:8px;">
                    <span class="circuit-slot-legend-box"><span class="circuit-slot-legend-dot" style="background:#dc2626;"></span>MORNING · 5AM–12PM</span>
                    <span class="circuit-slot-legend-box"><span class="circuit-slot-legend-dot" style="background:#0284c7;"></span>AFTERNOON · 12PM–7PM</span>
                    <span class="circuit-slot-legend-box"><span class="circuit-slot-legend-dot" style="background:#d97706;"></span>NIGHT · 7PM–5AM</span>
                  </div>
                </div></div>`;
              } else {
                const rFreq = slotOverlayState.repeatFreq || "none";
                const rDays = Array.isArray(slotOverlayState.repeatDays) ? slotOverlayState.repeatDays : [];
                const freqOpts = [
                  { id: "none", label: "ONCE" },
                  { id: "daily", label: "DAILY" },
                  { id: "weekdays", label: "WEEKDAYS" },
                  { id: "weekly", label: "CUSTOM" }
                ];
                stageHtml = `
                  <div class="wiz-stage ${stageAnimCls}">
                    <h4 class="wiz-prompt-title">Does it repeat?</h4>
                    <p class="wiz-prompt-sub">Choose how often this to-do shows up</p>
                    <div class="wiz-repeat-freq-grid" role="group" aria-label="Repeat frequency">
                      ${freqOpts.map(opt => `
                        <button type="button" class="wiz-repeat-freq-btn ${rFreq === opt.id ? "is-active" : ""}" data-action="circuit-slot-repeat-freq" data-freq="${opt.id}" data-task-id="${task.id}">${opt.label}</button>
                      `).join("")}
                    </div>
                    <div class="wiz-repeat-days-wrap" role="group" aria-label="Select repeat days">
                      ${REPEAT_DAY_ORDER.map(d => {
                        const active = rDays.includes(d.key);
                        return `<button type="button" class="wiz-repeat-day-btn ${active ? "is-active" : ""}" data-action="circuit-slot-repeat-day" data-day="${d.key}" data-task-id="${task.id}" aria-pressed="${active}" aria-label="${d.short}" title="${d.short}">${d.label}</button>`;
                      }).join("")}
                    </div>
                    <div class="wiz-repeat-summary" id="wizRepeatSummary">${esc(formatRepeatSummary(rFreq, rDays))}</div>
                  </div>
                `;
              }

              const footerLeft = wiz > 1
                ? `<button type="button" class="wiz-nav-btn" data-action="circuit-slot-wiz-goto" data-wiz-step="${wiz - 1}" data-task-id="${task.id}">← BACK</button>`
                : `<button type="button" class="wiz-nav-btn" data-action="circuit-slot-back-overview" data-task-id="${task.id}">← BACK</button>`;
              const footerRight = wiz < maxSteps
                ? `<button type="button" class="circuit-slot-confirm-btn" data-action="circuit-slot-wiz-goto" data-wiz-step="${wiz + 1}" data-task-id="${task.id}">NEXT →</button>`
                : `<button type="button" class="circuit-slot-confirm-btn" data-action="circuit-slot-confirm" data-task-id="${task.id}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>CONFIRM</span></button>`;

              return `${progressHtml}${stageHtml}<div class="circuit-slot-footer">${footerLeft}${footerRight}</div>`;
            })()}
          `;
        }

        const backdrop = document.getElementById("circuitSlotBackdrop");
        if (backdrop) {
          backdrop.classList.add("open");
          backdrop.setAttribute("aria-hidden", "false");
        }

        if (slotOverlayState.step !== "slot") {
          slotOverlayState.playUnstack = false;
        }
        if (slotOverlayState.step === "slot") {
          requestAnimationFrame(() => {
            const fillEl = modalCard.querySelector(".wiz-progress-fill");
            if (fillEl && fillEl.dataset.targetWidth) {
              requestAnimationFrame(() => {
                fillEl.style.width = fillEl.dataset.targetWidth;
              });
            }
            slotOverlayState.wizDir = null;
            slotOverlayState.wizAnimateOpen = false;
            slotOverlayState.prevWizStep = slotOverlayState.wizStep || 1;
            if ((slotOverlayState.wizStep || 1) === 3) renderCircuitSlotSvgNodes(task, taskColor, taskTextColor);
          });
        }
      }

