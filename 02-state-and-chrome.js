      let state = (() => {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) {
            return createDefaultState();
          }
          const parsed = JSON.parse(raw);
          const merged = { ...createDefaultState(), ...parsed };
          if (typeof parsed.ftueCompleted !== "boolean") {
            merged.ftueCompleted = true;
          }
          if (merged.activeView === "dashboard") merged.activeView = "cockpit";
          if (!["strategy", "cockpit", "paddock", "championship"].includes(merged.activeView)) merged.activeView = "paddock";
          if (!["DRIVE", "RECHARGE"].includes(merged.deckTab)) merged.deckTab = "DRIVE";
          if (!VALID_DECK_FILTERS.includes(merged.deckFilter)) merged.deckFilter = "ALL";
          if (typeof merged.audioEnabled !== "boolean") merged.audioEnabled = true;
          if (!TYRE_COMPOUNDS[merged.selectedCompound]) merged.selectedCompound = "SOFT";
          if (!Array.isArray(merged.hours) || merged.hours.length !== 24) {
            merged.hours = createDefaultState().hours;
          } else {
            merged.hours = merged.hours.map(c => TYRE_COMPOUNDS[c] ? c : null);
          }
          if (typeof merged.vscActive !== "boolean") merged.vscActive = false;
          if (typeof merged.ersLastTickAt !== "number" || !Number.isFinite(merged.ersLastTickAt)) merged.ersLastTickAt = Date.now();
          if (typeof merged.selectedMinisectorHour !== "number" || merged.selectedMinisectorHour < 0 || merged.selectedMinisectorHour > 23) merged.selectedMinisectorHour = 9;
          if (!Array.isArray(merged.minisectors) || merged.minisectors.length !== 24) {
            merged.minisectors = createDefaultState().minisectors;
          } else {
            merged.minisectors = merged.minisectors.map(slot => Array.isArray(slot) ? slot : []);
            if (
              merged.minisectors[9].length === 1 && merged.minisectors[9][0] === "t-ship-brief" &&
              merged.minisectors[12].length === 1 && merged.minisectors[12][0] === "t-eating" &&
              merged.minisectors[14].length === 1 && merged.minisectors[14][0] === "t-skill-drill" &&
              merged.minisectors[21].length === 1 && merged.minisectors[21][0] === "t-meditation"
            ) {
              merged.minisectors = Array.from({ length: 24 }, () => []);
            }
          }
          if (typeof parsed.radioMinimized !== "boolean") merged.radioMinimized = true;
          if (Array.isArray(merged.tasks)) {
            merged.tasks = merged.tasks.map(t => {
              const mode = normalizeDriveMode(t.driveMode || t.category, t.tab);
              return {
                ...t,
                driveMode: mode,
                tab: isRechargeMode(mode) ? "recovery" : "strategy",
                domain: normalizeDomain(t.domain)
              };
            });
          } else {
            merged.tasks = createDefaultState().tasks;
          }
          if (!parsed.premadeTasksV6) {
            const legacyIds = new Set([
              "t-ship-brief", "t-skill-drill", "t-stint-review", "t-eating",
              "t-hydration", "t-shower", "t-brush-teeth", "t-meditation",
              "t-media-watch", "t-sleep-nap",
              "t-update-f1-app", "t-declutter-bedroom", "t-cook-rice", "t-facial-wash",
              "t-sleep", "t-nap", "t-walk", "t-family-time",
              "t-walk-outside", "t-friends-family",
              "t-study-exam", "t-finish-assignment", "t-attend-lecture", "t-review-notes",
              "t-flashcards", "t-organize-desk", "t-meal", "t-coffee-snack",
              "t-power-nap", "t-music-podcast", "t-watch-show"
            ]);
            const freshDefaults = createDefaultState().tasks;
            const freshIds = new Set(freshDefaults.map(t => t.id));
            const customTasks = Array.isArray(merged.tasks)
              ? merged.tasks.filter(t => t && !legacyIds.has(t.id) && !freshIds.has(t.id))
              : [];
            merged.tasks = [...freshDefaults, ...customTasks];
            if (!merged.tasks.some(t => t.id === merged.activeTaskId)) {
              merged.activeTaskId = null;
              merged.activeSectorId = null;
              merged.timerRemainingSec = 20 * 60;
              merged.timerInitialSec = 20 * 60;
            }
            merged.premadeTasksV6 = true;
          }
          return merged;
        } catch (_e) {
          return createDefaultState();
        }
      })();

      // Synthesized Web Audio sound effects (no external audio URLs)
      const GameSfx = (() => {
        let ctx = null;
        let lastPlayMs = 0;

        function isEnabled() {
          return Boolean(typeof state !== "undefined" && state && state.audioEnabled !== false);
        }

        function getContext() {
          if (typeof window === "undefined") return null;
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return null;

          try {
            if (!ctx) {
              ctx = new AudioCtx();
            }
            if (ctx.state === "suspended") {
              ctx.resume().catch(() => {});
            }
            return ctx;
          } catch (_err) {
            return null;
          }
        }

        function canTrigger(minGapMs) {
          if (!isEnabled()) return false;
          const now = Date.now();
          if (now - lastPlayMs < (minGapMs || 45)) return false;
          lastPlayMs = now;
          return true;
        }

        function playBleep(freqStart, freqEnd, durationSec, gainPeak, type) {
          const audioCtx = getContext();
          if (!audioCtx) return;

          try {
            const now = audioCtx.currentTime;
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();

            osc.type = type || "triangle";
            osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
            if (freqEnd && freqEnd !== freqStart) {
              osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
            }

            const peak = Math.min(0.06, Math.max(0.005, gainPeak || 0.032));
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.006, durationSec * 0.25));
            gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start(now);
            osc.stop(now + durationSec + 0.015);
          } catch (_err) {}
        }

        function playNoiseWhoosh(durationSec, freqStart, freqEnd, gainPeak) {
          const audioCtx = getContext();
          if (!audioCtx) return;

          try {
            const sampleRate = audioCtx.sampleRate || 44100;
            const length = Math.max(1, Math.floor(sampleRate * durationSec));
            const buffer = audioCtx.createBuffer(1, length, sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
              data[i] = (Math.random() * 2 - 1) * 0.7;
            }

            const now = audioCtx.currentTime;
            const src = audioCtx.createBufferSource();
            src.buffer = buffer;

            const filter = audioCtx.createBiquadFilter();
            filter.type = "bandpass";
            filter.Q.setValueAtTime(1.6, now);
            filter.frequency.setValueAtTime(Math.max(80, freqStart), now);
            filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), now + durationSec);

            const gain = audioCtx.createGain();
            const peak = Math.min(0.08, Math.max(0.005, gainPeak || 0.045));
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(peak, now + durationSec * 0.35);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(audioCtx.destination);

            src.start(now);
            src.stop(now + durationSec + 0.02);
          } catch (_err) {}
        }

        return {
          cardLift() {
            if (!canTrigger(60)) return;
            playBleep(300, 640, 0.085, 0.036, "sine");
            playNoiseWhoosh(0.075, 650, 1500, 0.03);
          },
          cardWhoosh() {
            if (!canTrigger(75)) return;
            playNoiseWhoosh(0.1, 480, 1850, 0.05);
            playBleep(380, 520, 0.065, 0.016, "sine");
          },
          cardPlace() {
            if (!canTrigger(60)) return;
            playBleep(410, 165, 0.085, 0.042, "triangle");
            playBleep(210, 105, 0.06, 0.032, "sine");
          },
          tap() {
            if (!canTrigger(50)) return;
            playBleep(680, 440, 0.042, 0.028, "triangle");
          },
          nav() {
            if (!canTrigger(65)) return;
            playBleep(520, 760, 0.06, 0.032, "sine");
          },
          subtab() {
            if (!canTrigger(55)) return;
            playBleep(620, 820, 0.048, 0.026, "triangle");
          },
          panelOpen() {
            if (!canTrigger(75)) return;
            playBleep(440, 660, 0.065, 0.03, "sine");
          },
          panelClose() {
            if (!canTrigger(75)) return;
            playBleep(580, 360, 0.055, 0.026, "sine");
          },
          confirm() {
            if (!canTrigger(90)) return;
            playBleep(587.33, 587.33, 0.055, 0.032, "triangle");
            setTimeout(() => {
              if (isEnabled()) playBleep(880, 880, 0.075, 0.032, "sine");
            }, 60);
          },
          toggle(active) {
            if (!canTrigger(70)) return;
            if (active) {
              playBleep(560, 840, 0.065, 0.032, "triangle");
            } else {
              playBleep(660, 420, 0.06, 0.028, "triangle");
            }
          },
          radioPing() {
            if (!canTrigger(85)) return;
            playBleep(784, 784, 0.045, 0.028, "sine");
            setTimeout(() => {
              if (isEnabled()) playBleep(1046.5, 1046.5, 0.055, 0.028, "sine");
            }, 52);
          },
          audioStateChanged(enabled) {
            if (enabled) {
              playBleep(587.33, 880, 0.065, 0.03, "sine");
            }
          }
        };
      })();

      let editingTaskId = null;
      let newTaskTab = "strategy";
      let toastTimer = null;
      let radioAnimTimer = null;
      let radioModeTimer = null;
      let ftueStep = 0;

      function saveState() {
        try {
          syncTodayToRaceHistory();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_e) {}
      }

      let undoSnapshot = null;

      function pushUndoSnapshot() {
        try {
          undoSnapshot = {
            minisectors: JSON.parse(JSON.stringify(state.minisectors || {})),
            tasks: JSON.parse(JSON.stringify(state.tasks || [])),
            score: state.score,
            ers: state.ers,
            ersWasted: state.ersWasted || 0,
            selectedMinisectorHour: state.selectedMinisectorHour
          };
        } catch (_e) {
          undoSnapshot = null;
        }
      }

      function restoreUndoSnapshot() {
        if (!undoSnapshot) return false;
        state.minisectors = undoSnapshot.minisectors;
        state.tasks = undoSnapshot.tasks;
        state.score = undoSnapshot.score;
        state.ers = undoSnapshot.ers;
        state.ersWasted = undoSnapshot.ersWasted;
        state.selectedMinisectorHour = undoSnapshot.selectedMinisectorHour;
        undoSnapshot = null;
        return true;
      }

      function buildFillArcSvg(cx, cy, r, usedMins, color) {
        if (!usedMins || usedMins <= 0) return "";
        const frac = Math.max(0, Math.min(1, usedMins / 60));
        const circ = 2 * Math.PI * r;
        const dash = frac * circ;
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="none" stroke="${color}" stroke-width="2.6" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-linecap="butt" transform="rotate(-90 ${cx.toFixed(1)} ${cy.toFixed(1)})" style="pointer-events:none;" />`;
      }

      function getCurrentClockMeta() {
        const now = new Date();
        const h = now.getHours();
        const m = now.getMinutes();
        const hr12 = h % 12 === 0 ? 12 : h % 12;
        const ampm = h < 12 ? "AM" : "PM";
        const label = `${hr12}:${String(m).padStart(2, "0")} ${ampm}`;
        const lapFrac = ((getLapIndex(h) + m / 60) % 24) / 24;
        return { h, m, label, lapFrac };
      }

      function buildNowMarkerSvg(pathEl, totalLen) {
        const nowMeta = getCurrentClockMeta();
        const pt = pathEl.getPointAtLength(totalLen * nowMeta.lapFrac);
        return `
          <g class="circuit-now-marker" style="pointer-events:none;">
            <title>Current time: ${nowMeta.label}</title>
            <circle class="circuit-now-pulse" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="7.5" fill="rgba(34, 211, 238, 0.3)" stroke="#22d3ee" stroke-width="1.3" />
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.8" fill="#22d3ee" stroke="#090a0d" stroke-width="1.6" />
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="1.9" fill="#ffffff" />
          </g>
        `;
      }

      function showToast(msg, opts) {
        const el = document.getElementById("hudToast");
        if (!el) return;
        const withUndo = Boolean(opts && opts.undo && undoSnapshot);
        if (withUndo) {
          el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="hud-toast-undo-btn" data-action="undo-last-action">UNDO</button>`;
        } else {
          el.textContent = msg;
        }
        el.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.remove("show"), withUndo ? 7000 : 2200);
      }

      function getTeam() {
        return CONSTRUCTORS.find(c => c.id === state.teamId) || CONSTRUCTORS[0];
      }

      function getDriver() {
        const team = getTeam();
        return team.drivers.find(d => d.id === state.driverId) || team.drivers[0];
      }

      function getActiveTask() {
        if (!state.activeTaskId) return null;
        return state.tasks.find(t => t.id === state.activeTaskId) || null;
      }

      function getCompoundSetsUsed(compKey) {
        const spec = TYRE_COMPOUNDS[compKey];
        const maxH = spec ? spec.maxHours : 12;
        let gapIdx = -1;
        for (let i = 0; i < 24; i++) {
          if (state.hours[getHourFromLapIndex(i)] !== compKey) {
            gapIdx = i;
            break;
          }
        }
        if (gapIdx === -1) return Math.ceil(24 / maxH);
        let blocks = 0;
        let runLen = 0;
        for (let offset = 1; offset <= 24; offset++) {
          const h = getHourFromLapIndex((gapIdx + offset) % 24);
          if (state.hours[h] === compKey) {
            runLen += 1;
            if (runLen === 1) blocks += 1;
            else if (runLen > maxH) {
              blocks += 1;
              runLen = 1;
            }
          } else {
            runLen = 0;
          }
        }
        return blocks;
      }

      function getMinisectorEntries(hour) {
        const raw = (state.minisectors && state.minisectors[hour]) || [];
        return raw
          .map(item => {
            if (typeof item === "string") {
              const t = state.tasks.find(x => x.id === item);
              if (!t) return null;
              return { taskId: item, minutes: Math.min(60, Math.max(5, Number(t.minutes) || 30)) };
            }
            if (item && typeof item === "object" && item.taskId) {
              const t = state.tasks.find(x => x.id === item.taskId);
              if (!t) return null;
              return { taskId: item.taskId, minutes: Math.min(60, Math.max(1, Number(item.minutes) || 30)) };
            }
            return null;
          })
          .filter(Boolean);
      }

      function getAllocatedTyreCount() {
        if (!Array.isArray(state.hours)) return 0;
        return state.hours.filter(c => Boolean(c && TYRE_COMPOUNDS[c])).length;
      }

      function requireFullTyreStrategyOrWarn() {
        return true;
      }

      function computeTaskTyreMultiplier(taskId) {
        const slices = [];
        let totalAlloc = 0;
        for (let h = 0; h < 24; h++) {
          const entries = getMinisectorEntries(h);
          for (const e of entries) {
            if (e.taskId === taskId) {
              const compKey = state.hours && state.hours[h];
              const mult = compKey ? getEffectiveTyreMult(compKey) : 1.0;
              slices.push({ minutes: e.minutes, mult });
              totalAlloc += e.minutes;
            }
          }
        }
        if (totalAlloc > 0) {
          return slices.reduce((acc, s) => acc + (s.minutes / totalAlloc) * s.mult, 0);
        }
        const nowHour = new Date().getHours();
        const curComp = state.hours && state.hours[nowHour];
        return curComp ? getEffectiveTyreMult(curComp) : 1.0;
      }

      function applyTaskCompletionTelemetry(task, isCompleting, overrideMinutes) {
        const scaled = getTaskScaledTelemetry(task, overrideMinutes);
        const mult = computeTaskTyreMultiplier(task.id);
        const hoursFactor = Math.max(5, Number(task.minutes) || 30) / 60;
        const basePts = scaled.points > 0 ? Math.max(1, Math.round(scaled.points * mult / 1)) : 0;
        // Exact per-hour calculation weighted by slotted tyres
        const tyrePts = scaled.points > 0 ? Math.max(1, Math.round(scaled.points * mult)) : 0;
        const ersDelta = scaled.ersDelta;
        let awardedPts = tyrePts;
        let wastedErs = 0;

        if (isCompleting) {
          if (ersDelta > 0) {
            const room = Math.max(0, 100 - state.ers);
            wastedErs = Math.max(0, ersDelta - room);
            if (room === 0) awardedPts = 0;
            state.ersWasted = Math.max(0, (Number(state.ersWasted) || 0) + wastedErs);
          }
          task._lastAwardedPts = awardedPts;
          task._lastWastedErs = wastedErs;
          task._lastErsDelta = ersDelta;
          state.score = Math.max(0, state.score + awardedPts);
          state.ers = Math.min(100, Math.max(0, state.ers + ersDelta));
        } else {
          const revertPts = task._lastAwardedPts !== undefined ? task._lastAwardedPts : tyrePts;
          const revertWasted = task._lastWastedErs || 0;
          const revertErs = task._lastErsDelta !== undefined ? task._lastErsDelta : ersDelta;
          state.score = Math.max(0, state.score - revertPts);
          state.ers = Math.min(100, Math.max(0, state.ers - revertErs));
          state.ersWasted = Math.max(0, (Number(state.ersWasted) || 0) - revertWasted);
        }
        return { ...scaled, points: awardedPts, ersDelta, wastedErs };
      }

      function formatHour12(h) {
        const hr = ((h % 24) + 24) % 24;
        if (hr === 0) return "12AM";
        if (hr < 12) return `${hr}AM`;
        if (hr === 12) return "12PM";
        return `${hr - 12}PM`;
      }

      function formatCardDuration(mins) {
        const total = Math.max(5, Math.round(Number(mins) || 0));
        const h = Math.floor(total / 60);
        const m = total % 60;
        if (h > 0 && m > 0) return `${h}H ${m}M`;
        if (h > 0) return `${h}H`;
        return `${m}M`;
      }

      function formatCockpitChrono(sec, centis = 0) {
        const total = Math.max(0, Math.floor(sec));
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        const cs = Math.max(0, Math.min(99, Math.floor(centis)));
        return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}:${String(cs).padStart(2, "0")}`;
      }

      let lastCockpitSecTickMs = performance.now();

      function formatSectorDuration(sec) {
        const total = Math.max(0, Math.floor(Number(sec) || 0));
        const m = Math.floor(total / 60);
        const s = total % 60;
        return m > 0 ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
      }

      function esc(str) {
        return String(str || "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      }

      function syncThemeAndChrome() {
        const team = getTeam();
        const driver = getDriver();
        const activeTask = getActiveTask();
        const modeKey = activeTask ? normalizeDriveMode(activeTask.driveMode || activeTask.category, activeTask.tab) : "CRUISE";
        const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;

        const root = document.documentElement;
        root.style.setProperty("--team-color", team.color);
        root.style.setProperty("--team-color-soft", `${team.color}33`);
        root.style.setProperty("--team-color-border", `${team.color}99`);
        root.style.setProperty("--podium-grad", team.podiumGrad);

        const sbImg = document.getElementById("sidebarDriverImg");
        const sbFb = document.getElementById("sidebarDriverFallback");
        sbFb.textContent = driver.tla;
        sbImg.src = driver.img;
        const mobImg = document.getElementById("mobileNavDriverImg");
        if (mobImg) mobImg.src = driver.img;
        sbImg.onerror = function () { this.style.display = "none"; sbFb.style.display = "block"; };
        sbImg.onload = function () { this.style.display = "block"; sbFb.style.display = "none"; };

        document.getElementById("sidebarDriverBadge").textContent = `#${driver.number} ${driver.tla}`;
        document.getElementById("sidebarDriverName").textContent = driver.name;
        document.getElementById("sidebarDriverTeamSub").textContent = team.name;

        const audioBtn = document.getElementById("audioToggleBtn");
        const audioIcon = document.getElementById("audioToggleIcon");
        const audioLabel = document.getElementById("audioToggleLabel");
        const isAudioOn = state.audioEnabled !== false;
        if (audioBtn) audioBtn.setAttribute("aria-pressed", String(isAudioOn));
        if (audioIcon) audioIcon.textContent = isAudioOn ? "🔊" : "🔇";
        if (audioLabel) audioLabel.textContent = isAudioOn ? "AUDIO ON" : "MUTED";

        const isDark = state.theme === "dark";
        document.body.classList.toggle("theme-dark", isDark);
        const themeBtn = document.getElementById("themeToggleBtn");
        const themeIcon = document.getElementById("themeToggleIcon");
        const themeLabel = document.getElementById("themeToggleLabel");
        if (themeBtn) themeBtn.setAttribute("aria-pressed", String(isDark));
        if (themeIcon) themeIcon.textContent = isDark ? "🌙" : "☀️";
        if (themeLabel) themeLabel.textContent = isDark ? "DARK MODE" : "LIGHT MODE";
        if (typeof drawCockpitPerspectiveTrack === "function") drawCockpitPerspectiveTrack(0);

        const isVsc = Boolean(state.vscActive);
        const vscRailBtn = document.getElementById("vscToggleBtn");
        const vscStatusText = document.getElementById("vscLiveStatusText");
        const vscSubText = document.getElementById("vscLiveSubText");
        const vscStratBtn = document.getElementById("strategyVscBtn");
        const vscBanner = document.getElementById("vscStatusBanner");
        if (vscRailBtn) {
          vscRailBtn.classList.toggle("is-vsc-active", isVsc);
          vscRailBtn.setAttribute("aria-pressed", String(isVsc));
        }
        if (vscStatusText) vscStatusText.textContent = isVsc ? "DEPLOYED" : "STANDBY";
        if (vscSubText) { vscSubText.textContent = isVsc ? "PAUSED" : ""; vscSubText.style.display = isVsc ? "block" : "none"; }
        if (vscStratBtn) {
          vscStratBtn.classList.toggle("is-vsc-active", isVsc);
          vscStratBtn.setAttribute("aria-pressed", String(isVsc));
          vscStratBtn.textContent = isVsc ? "⚠ VSC · DEPLOYED" : "⚠ VSC · OFF";
        }
        if (vscBanner) vscBanner.classList.toggle("active", isVsc);

        const ersLabel = document.getElementById("ersGaugeLabel");
        if (ersLabel) ersLabel.textContent = `Energy ${formatErsPercent(state.ers)}% · ${modeSpec.label} (${formatErsDelta(modeSpec.ersDelta)})`;
        const deployBtn = document.getElementById("cockpitDeployErsBtn");
        if (deployBtn) deployBtn.textContent = `⚡ DEPLOY -${modeSpec.deployCost}%`;
        const ersFill = document.getElementById("ersFillBar");
        if (ersFill) ersFill.style.width = `${state.ers}%`;
        const ersBar = document.getElementById("ersProgressBar");
        if (ersBar) ersBar.setAttribute("aria-valuenow", String(state.ers));

        const bayPercentLabel = document.getElementById("batteryBayPercentLabel");
        if (bayPercentLabel) bayPercentLabel.textContent = "ENERGY LEVEL";
        const bayValueNum = document.getElementById("batteryBayValueNum");
        if (bayValueNum) bayValueNum.textContent = formatErsPercent(state.ers);
        const bayMetaLabel = document.getElementById("batteryBayMetaLabel");
        if (bayMetaLabel) bayMetaLabel.textContent = `· ${getBatteryStatusLabel(state.ers)}`;
        const bayFill = document.getElementById("batteryBayFillBar");
        if (bayFill) bayFill.style.width = `${state.ers}%`;
        const bayBar = document.getElementById("batteryBayProgressBar");
        if (bayBar) bayBar.setAttribute("aria-valuenow", String(state.ers));
        const wastedTotal = Math.max(0, Number(state.ersWasted) || 0);
        const wastedRow = document.getElementById("batteryWastedRow");
        const wastedLabel = document.getElementById("batteryWastedLabel");
        const wastedFill = document.getElementById("batteryWastedFillBar");
        if (wastedRow) wastedRow.classList.toggle("active", wastedTotal > 0);
        if (wastedLabel) wastedLabel.textContent = `⚠ ENERGY OVERFLOW · ${wastedTotal}% HARVEST WASTED`;
        if (wastedFill) wastedFill.style.width = `${Math.min(100, wastedTotal)}%`;
        renderLapGoalCard();
        if (typeof renderInAppCoach === "function") renderInAppCoach();
      }

      const TYRE_RHYTHM_PRESETS = [
        { id: "early-bird", title: "Early Bird", tag: "MORNING", soft: [5, 6, 7, 8], medium: [9, 10, 11, 12, 13, 14, 15, 16] },
        { id: "balanced", title: "Balanced", tag: "MIDDAY", medium: [5, 6, 7, 8, 9, 10, 11, 12], soft: [13, 14, 15, 16] },
        { id: "night-owl", title: "Night Owl", tag: "LATE", medium: [17, 18, 19, 20, 21, 22, 23, 0], soft: [1, 2, 3, 4] }
      ];

      function buildTyrePresetHours(presetId) {
        const preset = TYRE_RHYTHM_PRESETS.find(p => p.id === presetId) || TYRE_RHYTHM_PRESETS[2];
        const hrs = Array(24).fill("HARD");
        preset.medium.forEach(h => { hrs[h] = "MEDIUM"; });
        preset.soft.forEach(h => { hrs[h] = "SOFT"; });
        return hrs;
      }

      function detectActiveTyrePreset(hoursArr) {
        if (!Array.isArray(hoursArr) || hoursArr.length !== 24) return null;
        for (const p of TYRE_RHYTHM_PRESETS) {
          const target = buildTyrePresetHours(p.id);
          if (target.every((c, i) => hoursArr[i] === c)) return p.id;
        }
        return null;
      }

      function formatShortHour24(h) {
        const hr = ((Number(h) % 24) + 24) % 24;
        if (hr === 0) return "12A";
        if (hr === 12) return "12P";
        return hr < 12 ? `${hr}A` : `${hr - 12}P`;
      }

      function getStintSegments24h(hoursArr) {
        const order = Array.from({ length: 24 }, (_, i) => (5 + i) % 24);
        const segs = [];
        for (const hr of order) {
          const raw = hoursArr && hoursArr[hr];
          const compound = (raw === "SOFT" || raw === "MEDIUM" || raw === "HARD") ? raw : "OPEN";
          const last = segs[segs.length - 1];
          if (last && last.compound === compound) {
            last.len += 1;
          } else {
            segs.push({ compound, startHour: hr, len: 1 });
          }
        }
        return segs;
      }

      function renderF1StintGraphic(hoursArr, opts) {
        const o = opts || {};
        const size = o.size || "md"; // "sm" | "md" | "lg"
        const badgePx = size === "lg" ? 30 : size === "sm" ? 19 : 23;
        const segs = getStintSegments24h(hoursArr);
        const showTicks = !!o.showTicks;
        const isDark = !!o.dark;
        const animate = !!o.animate;

        const barHtml = segs.map((seg, idx) => {
          const badge = seg.compound === "OPEN"
            ? `<svg width="${badgePx}" height="${badgePx}" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="#0f172a" stroke="#475569" stroke-width="5" stroke-dasharray="14 10"/><text x="40" y="42" text-anchor="middle" dominant-baseline="central" fill="#94a3b8" font-family="'Chakra Petch', sans-serif" font-size="36" font-weight="700">?</text></svg>`
            : renderTyreCompoundBadge(seg.compound, badgePx);
          const title = seg.compound === "OPEN"
            ? `${formatShortHour24(seg.startHour)} · Unset (${seg.len}h)`
            : `${seg.compound} · ${formatShortHour24(seg.startHour)} (${seg.len}h)`;
          return `
            <div class="f1-stint-seg" style="--seg-idx:${idx}; flex:${seg.len} 0 0;" title="${esc(title)}">
              <span class="f1-stint-seg-badge">${badge}</span>
              <span class="f1-stint-seg-bar is-${seg.compound}"></span>
            </div>
          `;
        }).join("");

        const ticksHtml = showTicks
          ? `<div class="f1-stint-ticks ${isDark ? "is-dark" : ""} ${animate ? "is-animating" : ""}">${segs.map((seg, idx) => `<span class="f1-stint-tick" style="--seg-idx:${idx}; flex:${seg.len} 0 0;">${seg.len >= 2 || size === "lg" ? `${formatShortHour24(seg.startHour)} · ${seg.len}H` : ""}</span>`).join("")}</div>`
          : "";

        return `
          <div class="f1-stint-track-wrap">
            <div class="f1-stint-capsule is-${size} ${animate ? "is-animating" : ""}" role="img" aria-label="24-hour focus tyre stint strategy">
              ${barHtml}
            </div>
            ${ticksHtml}
          </div>
        `;
      }

      let tyreCustomizerOpen = false;

      const DRIVER_QUIRKS = {
        antonelli: {
          badge: "EDGE PUSHER",
          pitch: "Kimi wants to push the margin — squeeze one quick task into your spare time.",
          line: "Bono, 20 min spare before the next one. Let's use it.",
          hint: "Unlocks Gap Closer badge",
          trophyId: "badge-gap-closer",
          badgeName: "GAP CLOSER",
          pickTasks: (tasks) => tasks.filter(t => !t.completed && (Number(t.minutes) || 30) <= 30)
        },
        russell: {
          badge: "CHECKLIST PURIST",
          pitch: "George wants clean prep — pick a big task and break it into subtasks.",
          line: "Marcus, let's map this one out step by step.",
          hint: "Unlocks Checklist Pro badge",
          trophyId: "badge-checklist-pro",
          badgeName: "CHECKLIST PRO",
          pickTasks: (tasks) => tasks.filter(t => !t.completed && (!t.sectors || t.sectors.length === 0) && (t.driveMode === "OVERTAKE" || t.driveMode === "BOOST"))
        },
        verstappen: {
          badge: "NO-MERCY GRINDER",
          pitch: "Max goes straight for P1 — knock out your toughest OVERTAKE card first.",
          line: "GP, give me the toughest one on the board first.",
          hint: "Unlocks P1 Attack badge",
          trophyId: "badge-p1-attack",
          badgeName: "P1 ATTACK",
          pickTasks: (tasks) => tasks.filter(t => !t.completed && t.driveMode === "OVERTAKE")
        },
        hamilton: {
          badge: "LONG-STINT MASTER",
          pitch: "Lewis builds rhythm over distance — lock in for one of your longest blocks.",
          line: "Riccardo, tyres are still good. I'm staying out.",
          hint: "Unlocks Iron Stint badge",
          trophyId: "badge-iron-stint",
          badgeName: "IRON STINT",
          pickTasks: (tasks) => tasks.filter(t => !t.completed && t.tab !== "recovery").slice().sort((a, b) => (b.minutes || 0) - (a.minutes || 0))
        },
        leclerc: {
          badge: "QUALI MERCHANT",
          pitch: "Charles went flat-out — grab a quick cool-down recharge before the next lap.",
          line: "Bryan, flyer done. Ready for a cool-down lap?",
          hint: "Unlocks Cool Recovery badge",
          trophyId: "badge-cool-recovery",
          badgeName: "COOL RECOVERY",
          pickTasks: (tasks) => tasks.filter(t => !t.completed && t.tab === "recovery")
        },
        piastri: {
          badge: "ICE-COLD",
          pitch: "Oscar never panics — pick one calm task and reset your day cleanly.",
          line: "Tom, missed that slot. No drama, move it up?",
          hint: "Unlocks Ice Reset badge",
          trophyId: "badge-ice-reset",
          badgeName: "ICE RESET",
          pickTasks: (tasks) => tasks.filter(t => !t.completed && (t.driveMode === "BOOST" || t.driveMode === "CRUISE"))
        },
        norris: {
          badge: "FLOW SEEKER",
          pitch: "Lando thrives on smooth rhythm — ease in with a light card first.",
          line: "Will, let's ease in and find a rhythm first.",
          hint: "Unlocks Flow State badge",
          trophyId: "badge-flow-state",
          badgeName: "FLOW STATE",
          pickTasks: (tasks) => tasks.filter(t => !t.completed && (t.driveMode === "CRUISE" || t.driveMode === "MEDIA"))
        },
        hadjar: {
          badge: "MOMENTUM RIDER",
          pitch: "Isack rides the hype — grab a quick next win and keep your streak rolling.",
          line: "Pierre, feeling good. Line up the next one!",
          hint: "Unlocks Back-to-Back badge",
          trophyId: "badge-back-to-back",
          badgeName: "BACK-TO-BACK",
          pickTasks: (tasks) => tasks.filter(t => !t.completed).slice().sort((a, b) => (a.minutes || 30) - (b.minutes || 30))
        }
      };

      function getDriverQuirk(driverObj) {
        const d = driverObj || getDriver();
        return DRIVER_QUIRKS[d && d.id] || DRIVER_QUIRKS.antonelli;
      }

      let activeQuirkTaskId = null;

      function getSuggestedQuirkTasks(quirk) {
        const all = Array.isArray(state.tasks) ? state.tasks : [];
        let list = quirk.pickTasks ? quirk.pickTasks(all) : all.filter(t => !t.completed);
        if (!list.length) list = all.filter(t => !t.completed);
        return list.slice(0, 2);
      }

      function dismissQuirkRadio() {
        const card = document.getElementById("quirkChallengeCard");
        if (!card) return;
        card.classList.remove("is-open");
        setTimeout(() => {
          if (!card.classList.contains("is-open")) card.hidden = true;
        }, 240);
      }

      function showQuirkRadioCallout() {
        const card = document.getElementById("quirkChallengeCard");
        if (!card) return;
        const drv = getDriver();
        const q = getDriverQuirk(drv);
        const suggested = getSuggestedQuirkTasks(q);
        const isUnlocked = Array.isArray(state.unlockedTrophies) && state.unlockedTrophies.includes(q.trophyId);

        const avatarEl = document.getElementById("quirkDriverAvatar");
        const titleEl = document.getElementById("quirkChallengeTitle");
        const pitchEl = document.getElementById("quirkChallengePitch");
        const tasksEl = document.getElementById("quirkChallengeTasks");
        const rewardEl = document.getElementById("quirkChallengeReward");
        const claimBtn = document.getElementById("quirkChallengeClaimBtn");

        if (avatarEl) {
          avatarEl.innerHTML = `<img src="${esc(drv.img || "")}" alt="${esc(drv.name || "")}" onerror="this.style.opacity='0.2';" />`;
        }
        const subEl = document.getElementById("quirkChallengeSubtitle");
        if (titleEl) titleEl.textContent = q.badge;
        if (subEl) subEl.textContent = `#${drv.number} ${(drv.name || drv.lastName || "").toUpperCase()}`;
        if (pitchEl) pitchEl.textContent = q.pitch;

        if (tasksEl) {
          tasksEl.innerHTML = suggested.length
            ? suggested.map((t, i) => {
                let cardMarkup = buildCardHtml(t, i);
                cardMarkup = cardMarkup.replace('data-action="inspect-card"', 'data-action="pick-quirk-task"');
                return `<div class="quirk-card-scale-slot ${activeQuirkTaskId === t.id ? "is-quirk-active" : ""}">${cardMarkup}</div>`;
              }).join("")
            : `<div class="quirk-task-meta" style="grid-column:1 / -1; padding:6px 2px;">All tasks completed — add a card in Strategy.</div>`;
        }

        if (rewardEl) {
          rewardEl.classList.toggle("is-unlocked", isUnlocked);
          rewardEl.textContent = isUnlocked ? `✓ ${q.badgeName} UNLOCKED` : `🏆 UNLOCKS: ${q.badgeName}`;
        }
        if (claimBtn) {
          claimBtn.hidden = !activeQuirkTaskId;
        }

        card.hidden = false;
        requestAnimationFrame(() => {
          card.querySelectorAll(".quirk-card-scale-slot").forEach(slot => {
            const w = slot.getBoundingClientRect().width;
            if (w > 20) slot.style.setProperty("--quirk-card-scale", (w / 232).toFixed(4));
          });
          card.classList.add("is-open");
        });
      }

      function pickQuirkTask(taskId) {
        const task = (state.tasks || []).find(t => t.id === taskId);
        if (!task) return;
        activeQuirkTaskId = task.id;
        GameSfx.tap();
        showQuirkRadioCallout();
      }

      function claimQuirkBadge() {
        const task = (state.tasks || []).find(t => t.id === activeQuirkTaskId);
        if (!task) {
          showToast("PICK A CARD FIRST");
          return;
        }
        const q = getDriverQuirk(getDriver());
        if (task.sectors && task.sectors.length) {
          state.activeSectorId = task.sectors[0].id;
        }
        const durSec = Math.max(60, (Number(task.minutes) || 30) * 60);
        state.activeTaskId = task.id;
        state.timerInitialSec = durSec;
        state.timerRemainingSec = durSec;
        state.timerRunning = true;
        activeQuirkTaskId = null;
        dismissQuirkRadio();
        GameSfx.confirm();
        syncThemeAndChrome();
        saveState();
        switchView("cockpit");
        if (typeof triggerAutoRadio === "function") {
          triggerAutoRadio("task_start", task, true);
        }
        showToast(`${q.badge} · ${task.title.toUpperCase()} ENGAGED`);
      }

      function renderFtueStage() {
        const stage = document.getElementById("ftue-fullscreen-stage");
        if (!stage) return;

        const total = FTUE_FEATURE_FLYERS.length;
        const slide = FTUE_FEATURE_FLYERS[ftueStep] || FTUE_FEATURE_FLYERS[0];
        const isLast = ftueStep === total - 1;
        const mercTeam = CONSTRUCTORS.find(c => c.id === "mercedes") || CONSTRUCTORS[0];
        const antonelliDriver = (mercTeam.drivers && mercTeam.drivers[0]) || getDriver();
        const mclarenTeam = CONSTRUCTORS.find(c => c.id === "mclaren") || CONSTRUCTORS[3];
        const rbTeam = CONSTRUCTORS.find(c => c.id === "redbull") || CONSTRUCTORS[2];
        const maxDriver = (rbTeam.drivers && rbTeam.drivers[0]) || getDriver();

        stage.setAttribute("data-slide-theme", state.teamId || slide.themeKey || "mercedes");

        document.getElementById("ftueProgressBars").innerHTML = Array.from({ length: total }, (_, idx) => {
          const cls = idx === ftueStep
            ? "ftue-progress-seg is-active"
            : idx < ftueStep
              ? "ftue-progress-seg is-done"
              : "ftue-progress-seg";
          return `<span class="${cls}"></span>`;
        }).join("");

        const prevBtn = document.getElementById("ftuePrevBtn");
        const nextBtn = document.getElementById("ftueNextBtn");
        prevBtn.style.visibility = ftueStep === 0 ? "hidden" : "visible";
        nextBtn.textContent = isLast ? "LIGHTS OUT & AWAY WE GO" : "NEXT →";
        nextBtn.classList.toggle("ftue-launch-btn", isLast);

        const curTeam = getTeam();
        const curDriver = getDriver();
        const allocatedTyres = getAllocatedTyreCount();
        let visualPanelHtml = "";

        let leftShowcaseHtml = "";
        let activePills = slide.pills || [];

        if (slide.mode === "pick-team") {
          leftShowcaseHtml = `
            <div class="ftue-car-showcase" style="--team-color:${curTeam.color};">
              <div class="ftue-car-showcase-top">
                <div class="ftue-car-showcase-brand">
                  <img class="ftue-team-logo" src="${esc(curTeam.logoUrl)}" alt="${esc(curTeam.name)}" onerror="this.style.display='none';" />
                  <span>${esc(curTeam.name)}</span>
                </div>
                <span class="ftue-car-chassis-pill">${esc(curTeam.chassis || "2026")}</span>
              </div>
              <img class="ftue-car-hero-img" src="${esc(curTeam.carImg || "")}" alt="${esc(curTeam.name)} car" onerror="this.style.opacity='0';" />
            </div>
          `;
          activePills = [curTeam.name.toUpperCase(), curTeam.chassis || "2026 SPEC", `${curTeam.pts || 0} XP`];
          visualPanelHtml = `
            <div class="ftue-setup-grid">
              ${CONSTRUCTORS.map(c => {
                const isAct = c.id === state.teamId;
                return `
                  <button type="button" class="ftue-team-btn ftue-team-car-card ${isAct ? "is-active" : ""}" style="--ftue-c:${c.color};" data-action="ftue-pick-team" data-team-id="${c.id}">
                    <div class="ftue-team-card-head">
                      <span class="ftue-team-card-brand">
                        <img class="ftue-team-logo" src="${esc(c.logoUrl)}" alt="${esc(c.name)}" onerror="this.style.display='none';" />
                        <span>${esc(c.name)}</span>
                      </span>
                      <span class="ftue-team-card-chassis">${esc(c.chassis || "")}</span>
                    </div>
                    <img class="ftue-team-mini-car" src="${esc(c.carImg || "")}" alt="${esc(c.name)} car" onerror="this.style.opacity='0';" />
                  </button>
                `;
              }).join("")}
            </div>
          `;
        } else if (slide.mode === "pick-driver") {
          const curQuirk = getDriverQuirk(curDriver);
          leftShowcaseHtml = `
            <div class="ftue-driver-spotlight" style="--team-color:${curTeam.color};">
              <div class="ftue-driver-spotlight-num">#${curDriver.number}</div>
              <img class="ftue-driver-spotlight-img" src="${esc(curDriver.img || "")}" alt="${esc(curDriver.name)}" onerror="this.style.opacity='0.2';" />
              <div class="ftue-driver-spotlight-meta">
                <div class="ftue-driver-spotlight-name">${esc(curDriver.name)}</div>
                <div class="ftue-driver-spotlight-sub">${esc(curDriver.flag || "")} ${esc(curDriver.tla || "")} · ENG ${esc(curDriver.engineer || "")}</div>
                <div class="ftue-driver-quirk-box">
                  <span class="ftue-driver-quirk-pill">${esc(curQuirk.badge)}</span>
                  <div class="ftue-driver-quirk-quote">"${esc(curQuirk.line)}"</div>
                  <div class="ftue-driver-quirk-hint">${esc(curQuirk.hint.toUpperCase())}</div>
                </div>
              </div>
            </div>
          `;
          activePills = [curTeam.name.toUpperCase(), curQuirk.badge, `ENG · ${curDriver.engineer || ""}`];
          visualPanelHtml = `
            <div class="ftue-driver-pick-grid" style="--team-color:${curTeam.color};">
              ${curTeam.drivers.map(d => {
                const isAct = d.id === state.driverId;
                const dq = getDriverQuirk(d);
                return `
                  <button type="button" class="ftue-driver-pic-card ${isAct ? "is-active" : ""}" data-action="ftue-pick-driver" data-driver-id="${d.id}">
                    <span class="ftue-driver-pic-num">#${d.number}</span>
                    <div class="ftue-driver-pic-wrap">
                      <img src="${esc(d.img || "")}" alt="${esc(d.name)}" onerror="this.style.opacity='0.2';" />
                    </div>
                    <div class="ftue-driver-pic-name">${esc(d.name)}</div>
                    <div class="ftue-driver-pic-meta">${esc(dq.badge)}</div>
                  </button>
                `;
              }).join("")}
            </div>
          `;
        } else if (slide.mode === "pick-tyres") {
          const activePreset = state.ftueTyrePreset || detectActiveTyrePreset(state.hours) || "night-owl";
          visualPanelHtml = `
            <div class="ftue-preset-stack">
              ${TYRE_RHYTHM_PRESETS.map(p => `
                <button type="button" class="ftue-preset-card is-stint-card ${activePreset === p.id ? "is-active" : ""}" data-action="ftue-pick-preset" data-preset="${p.id}">
                  <div class="ftue-preset-card-head">
                    <div class="ftue-preset-title">${esc(p.title)}</div>
                    <span class="ftue-preset-tag">${activePreset === p.id ? "✓ " : ""}${p.tag}</span>
                  </div>
                  ${renderF1StintGraphic(buildTyrePresetHours(p.id), { size: "sm", showTicks: true, dark: true })}
                </button>
              `).join("")}
            </div>
          `;
        } else if (slide.mode === "__unused_tyres__") {
          const badgesHtml = COMPOUND_ORDER.map(key => renderTyreCompoundBadge(key, 44)).join("");
          visualPanelHtml = `
            <div class="ftue-tyre-showcase" style="display:flex; flex-direction:column; gap:12px;">
              <div class="ftue-tyre-row">
                <span class="mono-kicker" style="color:#ffffff;">24H TYRE PLAN</span>
                <span class="mono-kicker" style="color:${allocatedTyres === 24 ? "#4ade80" : "#fbbf24"};">${allocatedTyres}/24H SET</span>
              </div>
              <div class="ftue-tyre-row" style="justify-content:flex-start; gap:12px;">
                ${badgesHtml}
              </div>
              <button type="button" class="btn-hud btn-hud-accent" data-action="ftue-apply-night-owl" style="width:100%; justify-content:center; padding:11px 14px;">
                ${allocatedTyres === 24 ? "✓ NIGHT OWL APPLIED · TAP TO RESET" : "★ APPLY NIGHT OWL (RECOMMENDED)"}
              </button>
              <div style="font-family:var(--font-mono); font-size:10px; color:#cbd5e1; line-height:1.45;">
                Hard 12AM–12PM · Soft 2–5PM &amp; 8–11PM · Medium transition hours. You can customize any hour later in Strategy.
              </div>
            </div>
          `;
        } else if (slide.mode === "make-task") {
          const modeOpts = [
            { key: "OVERTAKE", color: "#ff1e2d" },
            { key: "BOOST", color: "#ea580c" },
            { key: "CRUISE", color: "#eab308" },
            { key: "FUEL", color: "#16a34a" },
            { key: "PREP", color: "#2563eb" },
            { key: "COOLDOWN", color: "#7c3aed" }
          ];
          visualPanelHtml = `
            <div class="ftue-task-box">
              <div class="mono-kicker" style="color:#cbd5e1;">TASK NAME</div>
              <input type="text" id="ftueTaskTitleInput" class="ftue-task-input" placeholder="e.g. Study math, Laundry, Nap..." maxlength="60" />
              <div class="mono-kicker" style="color:#cbd5e1; margin-top:2px;">ENERGY MODE</div>
              <div class="ftue-mode-chips">
                ${modeOpts.map(m => `<button type="button" class="ftue-mode-chip ${ftueDraftMode === m.key ? "is-active" : ""}" style="--mc:${m.color};" data-action="ftue-pick-mode" data-mode="${m.key}">${m.key}</button>`).join("")}
              </div>
              <button type="button" class="btn-hud btn-hud-accent" data-action="ftue-add-task" style="width:100%; justify-content:center; padding:10px 14px; margin-top:2px;">
                + ADD TASK CARD TO DECK
              </button>
              ${ftueCreatedTitles.length ? `
                <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:2px;">
                  ${ftueCreatedTitles.slice(-4).map(t => `<span class="ftue-created-pill">✓ ${esc(t)}</span>`).join("")}
                </div>
              ` : ""}
            </div>
          `;
        } else {
          visualPanelHtml = `
            <div class="ftue-ready-card">
              <div class="ftue-ready-row"><span>TEAM &amp; DRIVER</span><strong>${esc(curTeam.name)} · ${esc(curDriver.lastName || curDriver.name)}</strong></div>
              <div class="ftue-ready-row"><span>TYRE PLAN</span><strong style="color:${allocatedTyres === 24 ? "#4ade80" : "#fbbf24"};">${allocatedTyres}/24H</strong></div>
              <div class="ftue-ready-row"><span>TASK CARDS</span><strong>${state.tasks.length} READY</strong></div>
              <div style="font-family:var(--font-mono); font-size:10px; color:#94a3b8; line-height:1.45; margin-top:2px;">
                Next: open any card to slot it onto the 24h Time Circuit, or tap Cockpit when you start a task live.
              </div>
            </div>
          `;
        }

        document.getElementById("ftueFlyerViewport").innerHTML = `
          <div class="ftue-flyer-canvas" key="${esc(slide.id)}-${ftueStep}">
            <div class="ftue-slide-grid">
              <div>
                <h2 class="ftue-hook-headline">${esc(slide.hookLine)}</h2>
                <p class="ftue-hook-tagline">${esc(slide.tagLine)}</p>
                ${leftShowcaseHtml}
              </div>
              ${visualPanelHtml}
            </div>

            <div class="ftue-pitwall-pills">
              ${activePills.map(p => `<div class="ftue-pitwall-pill">${esc(p)}</div>`).join("")}
            </div>
          </div>
        `;
      }

      function openFtueStage(startIndex) {
        ftueStep = Math.max(0, Math.min(FTUE_FEATURE_FLYERS.length - 1, Number(startIndex) || 0));
        renderFtueStage();
        const stage = document.getElementById("ftue-fullscreen-stage");
        if (stage) stage.classList.add("open");
      }

      const SPOTLIGHT_TOUR_STEPS = [
        {
          id: "battery",
          view: "strategy",
          strategySection: "strategy-battery-management",
          selector: "#circuitEnergyTile",
          title: "Energy Cards",
          body: "Your daily energy bar runs from 0% to 100%. Completing demanding tasks spends energy to earn XP, while rest and recovery refill it."
        },
        {
          id: "deploy-tab",
          view: "strategy",
          strategySection: "strategy-battery-management",
          deckTab: "DRIVE",
          selector: "#strategyDeckShowcase",
          title: "DEPLOY · Spend Energy, Score XP",
          bodyHtml: `
            <p class="spotlight-tour-body" style="margin-bottom:2px;">Your study and task cards. Each one spends energy to earn XP:</p>
            <div class="tour-mode-list">
              <div class="tour-mode-row"><span class="tour-mode-dot" style="background:#e10600;"></span><span class="tour-mode-tag tour-mode-overtake">OVERTAKE</span><span class="tour-mode-desc">High effort</span></div>
              <div class="tour-mode-row"><span class="tour-mode-dot" style="background:#ea580c;"></span><span class="tour-mode-tag tour-mode-boost">BOOST</span><span class="tour-mode-desc">Focused work</span></div>
              <div class="tour-mode-row"><span class="tour-mode-dot" style="background:#eab308;"></span><span class="tour-mode-tag tour-mode-cruise">CRUISE</span><span class="tour-mode-desc">Light tasks</span></div>
            </div>
          `
        },
        {
          id: "recharge-tab",
          view: "strategy",
          strategySection: "strategy-battery-management",
          deckTab: "RECHARGE",
          selector: "#strategyDeckShowcase",
          title: "RECHARGE · Refill Your Energy",
          bodyHtml: `
            <p class="spotlight-tour-body" style="margin-bottom:2px;">Recovery cards that restore your energy:</p>
            <div class="tour-mode-list">
              <div class="tour-mode-row"><span class="tour-mode-dot" style="background:#16a34a;"></span><span class="tour-mode-tag tour-mode-fuel">FUEL</span><span class="tour-mode-desc">Food &amp; drinks</span></div>
              <div class="tour-mode-row"><span class="tour-mode-dot" style="background:#2563eb;"></span><span class="tour-mode-tag tour-mode-prep">PREP</span><span class="tour-mode-desc">Hygiene &amp; reset</span></div>
              <div class="tour-mode-row"><span class="tour-mode-dot" style="background:#7c3aed;"></span><span class="tour-mode-tag tour-mode-cooldown">COOLDOWN</span><span class="tour-mode-desc">Sleep &amp; rest</span></div>
              <div class="tour-mode-row"><span class="tour-mode-dot" style="background:#db2777;"></span><span class="tour-mode-tag tour-mode-media">MEDIA</span><span class="tour-mode-desc">Music &amp; shows</span></div>
            </div>
          `
        },
        {
          id: "tap-new-card-prompt",
          view: "strategy",
          strategySection: "strategy-battery-management",
          pulse: true,
          tapOnly: true,
          selector: "#strategyNewCardBtn",
          title: "TAP",
          body: ""
        },
        {
          id: "new-card",
          view: "strategy",
          strategySection: "strategy-battery-management",
          previewModal: "task-modal",
          selector: "#taskModalBackdrop .modal-card",
          title: "Create a Task Card",
          body: "Fill in a name, pick an icon, choose DEPLOY or RECHARGE, and select a mode to set how much energy the card uses or restores."
        },
        {
          id: "tap-card-prompt",
          view: "strategy",
          strategySection: "strategy-battery-management",
          deckTab: "DRIVE",
          pulse: true,
          tapOnly: true,
          selector: "#strategyCardsGrid > :first-child",
          title: "TAP",
          body: ""
        },
        {
          id: "task-cards",
          view: "strategy",
          strategySection: "strategy-battery-management",
          previewModal: "circuit-slot",
          dock: "bottom-left",
          selector: "#circuitSlotModalCard",
          title: "Place Task on Time Circuit",
          bodyHtml: `
            <p class="spotlight-tour-body" style="margin-bottom:4px;">This race track is your <strong>24-hour day</strong>, starting at <strong>5 AM</strong> (dashed line).</p>
            <div class="tour-sector-pills">
              <span class="tour-sector-pill"><span class="tour-sector-dot" style="background:#EF1A2D;"></span>Morning 5–12</span>
              <span class="tour-sector-pill"><span class="tour-sector-dot" style="background:#00AEEF;"></span>Afternoon 12–7</span>
              <span class="tour-sector-pill"><span class="tour-sector-dot" style="background:#FACC15;"></span>Night 7–5</span>
            </div>
            <p class="spotlight-tour-body" style="font-size:12px;">Pick <strong>TO-DO</strong> or <strong>FINISHED</strong>, set a duration, and tap an hour. Use <strong>EDIT</strong> to change the card.</p>
          `
        },
        {
          id: "tyre-stints",
          view: "strategy",
          strategySection: "strategy-tyre-stints",
          selector: "#strategy-tyre-stints",
          title: "Focus Tyres",
          bodyHtml: `
            <p class="spotlight-tour-body" style="margin-bottom:4px;">Match each hour to how hard you want to focus. Harder focus burns out faster, so it gives a shorter window and more XP.</p>
            <div class="tour-tire-list">
              <div class="tour-tire-row">
                <span class="tour-tire-badge tour-tire-s">S</span>
                <span><strong>Deep focus</strong></span>
                <span class="tour-tire-meta">3h · 1.5x XP</span>
              </div>
              <div class="tour-tire-row">
                <span class="tour-tire-badge tour-tire-m">M</span>
                <span><strong>Steady pace</strong></span>
                <span class="tour-tire-meta">6h · 1.2x XP</span>
              </div>
              <div class="tour-tire-row">
                <span class="tour-tire-badge tour-tire-h">H</span>
                <span><strong>Light pace</strong></span>
                <span class="tour-tire-meta">12h · 1.0x XP</span>
              </div>
            </div>
            <p class="spotlight-tour-body" style="font-size:12px; opacity:0.82;">Or tap <strong>★ NIGHT OWL</strong> to auto-fill all 24h.</p>
          `
        },
        {
          id: "day-circuit",
          view: "strategy",
          strategySection: "strategy-circuit-lap",
          selector: "#strategy-circuit-lap",
          title: "Time Circuit",
          body: "Tap any hour to inspect or remove what's logged there. The cyan dot marks right now, and − / + zooms the map."
        },
        {
          id: "team-driver",
          view: "lineup",
          selector: "#view-lineup",
          title: "Team & Driver",
          body: "Choose your team to set the app's colors and car, then select your driver underneath to personalize your race radio."
        },
        {
          id: "cockpit",
          view: "cockpit",
          selector: "#view-cockpit",
          title: "Cockpit",
          body: "Start the timer here while working on a task to track it live and record your XP and energy when you finish."
        }
      ];

      let spotlightTourIdx = -1;

      function positionSpotlightStep() {
        const layer = document.getElementById("spotlightTourLayer");
        const hole = document.getElementById("spotlightTourHole");
        const card = document.getElementById("spotlightTourCard");
        if (!layer || !hole || !card || spotlightTourIdx < 0 || spotlightTourIdx >= SPOTLIGHT_TOUR_STEPS.length) return;
        const step = SPOTLIGHT_TOUR_STEPS[spotlightTourIdx];
        const target = document.querySelector(step.selector);
        if (!target) {
          hole.style.left = "50%"; hole.style.top = "50%"; hole.style.width = "0px"; hole.style.height = "0px";
          card.style.left = `${Math.max(12, (window.innerWidth - 340) / 2)}px`;
          card.style.top = `${Math.max(24, (window.innerHeight - 180) / 2)}px`;
          return;
        }
        const rect = target.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) {
          hole.style.left = "50%"; hole.style.top = "50%"; hole.style.width = "0px"; hole.style.height = "0px";
          hole.classList.remove("is-pulse");
          card.style.left = `${Math.max(12, (window.innerWidth - 350) / 2)}px`;
          card.style.top = `${Math.max(24, (window.innerHeight - 180) / 2)}px`;
          return;
        }
        const pad = 8;
        const hLeft = Math.max(6, rect.left - pad);
        const hTop = Math.max(6, rect.top - pad);
        const hWidth = Math.min(window.innerWidth - hLeft - 6, rect.width + pad * 2);
        const hHeight = Math.min(window.innerHeight - hTop - 6, rect.height + pad * 2);
        hole.style.left = `${hLeft}px`;
        hole.style.top = `${hTop}px`;
        hole.style.width = `${Math.max(24, hWidth)}px`;
        hole.style.height = `${Math.max(24, hHeight)}px`;
        hole.classList.toggle("is-pulse", Boolean(step.pulse));

        const cardW = step.tapOnly ? (card.offsetWidth || 104) : Math.min(350, window.innerWidth - 24);
        const cardH = card.offsetHeight || (step.tapOnly ? 44 : 165);
        let cLeft = rect.left + rect.width / 2 - cardW / 2;
        cLeft = Math.max(12, Math.min(window.innerWidth - cardW - 12, cLeft));
        const spaceBelow = window.innerHeight - (rect.bottom + pad);
        const spaceAbove = rect.top - pad;
        let cTop;
        if (spaceBelow >= cardH + 18) {
          cTop = rect.bottom + pad + 12;
        } else if (spaceAbove >= cardH + 18) {
          cTop = rect.top - pad - cardH - 12;
        } else if (step.dock === "bottom-left") {
          cLeft = 16;
          cTop = Math.max(12, window.innerHeight - cardH - 16);
        } else {
          cLeft = Math.max(12, window.innerWidth - cardW - 16);
          cTop = Math.max(12, window.innerHeight - cardH - 16);
        }
        card.style.left = `${cLeft}px`;
        card.style.top = `${cTop}px`;
      }

      function renderSpotlightStep() {
        const layer = document.getElementById("spotlightTourLayer");
        const card = document.getElementById("spotlightTourCard");
        if (!layer || !card) return;
        if (spotlightTourIdx < 0 || spotlightTourIdx >= SPOTLIGHT_TOUR_STEPS.length) {
          layer.classList.remove("open");
          return;
        }
        const step = SPOTLIGHT_TOUR_STEPS[spotlightTourIdx];
        const isFirst = spotlightTourIdx === 0;
        const isLast = spotlightTourIdx === SPOTLIGHT_TOUR_STEPS.length - 1;

        if (step.view) {
          const panelEl = document.getElementById(`view-${step.view}`);
          if (state.activeView !== step.view || (panelEl && !panelEl.classList.contains("active"))) {
            switchView(step.view);
            window.scrollTo({ top: 0, behavior: "instant" });
          }
        }
        if (step.strategySection && typeof setMobileStrategySection === "function") {
          setMobileStrategySection(step.strategySection);
        }
        if (step.deckTab && (step.deckTab === "DRIVE" || step.deckTab === "RECHARGE")) {
          if (state.deckTab !== step.deckTab || state.deckFilter !== "ALL") {
            state.deckTab = step.deckTab;
            state.deckFilter = "ALL";
            deckPageIndex = 0;
            renderStrategy();
          }
        }
        // Show or hide live preview modals so the tour never explains hidden UI
        if (step.previewModal === "circuit-slot") {
          closeTaskModal();
          if (!document.getElementById("circuitSlotBackdrop")?.classList.contains("open")) {
            const demoTask = state.tasks.find(t => t.tab === "strategy") || state.tasks[0];
            if (demoTask && typeof openCircuitSlotOverlay === "function") {
              openCircuitSlotOverlay(demoTask.id);
            }
          }
        } else if (step.previewModal === "task-modal") {
          if (typeof closeCircuitSlotOverlay === "function") closeCircuitSlotOverlay();
          if (!document.getElementById("taskModalBackdrop")?.classList.contains("open")) {
            if (typeof openTaskModal === "function") openTaskModal(null, "strategy");
          }
        } else {
          if (typeof closeCircuitSlotOverlay === "function") closeCircuitSlotOverlay();
          closeTaskModal();
        }

        const countedSteps = SPOTLIGHT_TOUR_STEPS.filter(s => !s.tapOnly);
        const countedNum = SPOTLIGHT_TOUR_STEPS.slice(0, spotlightTourIdx + 1).filter(s => !s.tapOnly).length;
        card.classList.toggle("is-tap-only", Boolean(step.tapOnly));
        if (step.tapOnly) {
          card.innerHTML = `<button type="button" class="spotlight-tap-pill" data-action="spotlight-next"><span>↑</span><span>TAP</span></button>`;
        } else {
          card.innerHTML = `
            <div class="spotlight-tour-kicker">
              <span>GUIDED TOUR · ${countedNum} / ${countedSteps.length}</span>
              <button type="button" class="spotlight-skip-btn" data-action="spotlight-close">SKIP</button>
            </div>
            <h3 class="spotlight-tour-title">${esc(step.title)}</h3>
            ${step.bodyHtml ? step.bodyHtml : `<p class="spotlight-tour-body">${esc(step.body).replace(/\b(OVERTAKE|BOOST|CRUISE|FUEL|PREP|COOLDOWN|MEDIA)\b/g, m => `<span class="tour-mode-tag tour-mode-${m.toLowerCase()}">${m}</span>`)}</p>`}
            <div class="spotlight-tour-actions">
              <button type="button" class="btn-hud btn-hud-sm" data-action="spotlight-prev" style="visibility:${isFirst ? "hidden" : "visible"};">← PREV</button>
              <button type="button" class="btn-hud btn-hud-sm btn-hud-accent" data-action="spotlight-next">${isLast ? "FINISH" : "NEXT →"}</button>
            </div>
          `;
        }
        layer.classList.add("open");

        setTimeout(() => {
          const target = document.querySelector(step.selector);
          if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(positionSpotlightStep, 220);
        }, 60);
      }

      function startSpotlightTour(startIdx = 0) {
        const c = ensureCoachState();
        c.dismissed = true;
        c.active = false;
        renderInAppCoach();
        spotlightTourIdx = Math.max(0, Math.min(SPOTLIGHT_TOUR_STEPS.length - 1, startIdx));
        renderSpotlightStep();
      }

      function closeSpotlightTour() {
        spotlightTourIdx = -1;
        if (typeof closeCircuitSlotOverlay === "function") closeCircuitSlotOverlay();
        if (typeof closeTaskModal === "function") closeTaskModal();
        const layer = document.getElementById("spotlightTourLayer");
        if (layer) layer.classList.remove("open");
        const c = ensureCoachState();
        c.dismissed = true;
        c.active = false;
        saveState();
        renderInAppCoach();
      }

      window.addEventListener("resize", () => { if (spotlightTourIdx >= 0) positionSpotlightStep(); });
      window.addEventListener("scroll", () => { if (spotlightTourIdx >= 0) positionSpotlightStep(); }, { passive: true });

      function ensureCoachState() {
        if (!state.coach || typeof state.coach !== "object") {
          state.coach = {
            active: !state.ftueCompleted,
            minimized: false,
            dismissed: Boolean(state.ftueCompleted),
            pickedTeam: false,
            createdTask: false,
            placedTask: false
          };
        }
        return state.coach;
      }

      function getCoachSteps() {
        const c = ensureCoachState();
        let hasPlacedTask = Boolean(c.placedTask);
        if (!hasPlacedTask) {
          for (let h = 0; h < 24; h++) {
            if (getMinisectorEntries(h).length > 0) { hasPlacedTask = true; break; }
          }
        }
        return [
          {
            id: "team",
            title: "Pick your team & driver",
            desc: "Tap Driver & Team to choose your colors and race engineer.",
            done: Boolean(c.pickedTeam),
            action: "coach-go-team"
          },
          {
            id: "tyres",
            title: "Set your 24h tyre plan",
            desc: "In Strategy, tap ★ NIGHT OWL (or assign all 24 hours).",
            done: getAllocatedTyreCount() === 24,
            action: "coach-go-tyres"
          },
          {
            id: "task",
            title: "Create a task card",
            desc: "Name it, pick an icon, and set its energy cost or recharge.",
            done: Boolean(c.createdTask),
            action: "coach-go-new-task"
          },
          {
            id: "circuit",
            title: "Place a task on the time circuit",
            desc: "Tap any card → TO-DO or FINISHED → duration → tap an hour.",
            done: hasPlacedTask,
            action: "coach-go-circuit"
          }
        ];
      }

      function renderInAppCoach() {
        const el = document.getElementById("inAppCoach");
        if (!el) return;
        el.classList.add("is-hidden");
        el.style.display = "none";
        el.innerHTML = "";
        return;
        const c = ensureCoachState();
        const introOpen = document.getElementById("intro-splash")?.classList.contains("is-active") || false;
        const ftueOpen = document.getElementById("ftue-fullscreen-stage")?.classList.contains("open") || false;
        if (spotlightTourIdx >= 0 || introOpen || ftueOpen) {
          el.classList.add("is-hidden");
          return;
        }
        if (!c.active || c.dismissed) {
          el.classList.add("is-hidden");
          el.innerHTML = "";
          return;
        }
        const steps = getCoachSteps();
        const doneCount = steps.filter(s => s.done).length;
        const allDone = doneCount === steps.length;
        const firstPendingIdx = steps.findIndex(s => !s.done);
        el.classList.remove("is-hidden");

        if (c.minimized) {
          el.classList.add("is-minimized");
          el.innerHTML = `<button type="button" class="inapp-coach-pill-btn" data-action="coach-toggle-min"><span style="width:7px;height:7px;border-radius:999px;background:${allDone ? "#16a34a" : "var(--team-color, #e10600)"};"></span><span>GUIDE · ${doneCount}/${steps.length}</span></button>`;
          return;
        }

        el.classList.remove("is-minimized");
        el.innerHTML = `
          <div class="inapp-coach-head">
            <span class="inapp-coach-title">${allDone ? "✓ ALL SET · READY TO RACE" : `QUICK START · ${doneCount}/${steps.length}`}</span>
            <div style="display:flex; gap:4px;">
              <button type="button" class="inapp-coach-icon-btn" data-action="coach-toggle-min" aria-label="Minimize guide">−</button>
              <button type="button" class="inapp-coach-icon-btn" data-action="coach-dismiss" aria-label="Dismiss guide">✕</button>
            </div>
          </div>
          <div class="inapp-coach-list">
            ${steps.map((s, idx) => `
              <button type="button" class="inapp-coach-step ${s.done ? "is-done" : ""} ${idx === firstPendingIdx ? "is-current" : ""}" data-action="${s.action}">
                <span class="inapp-coach-badge">${s.done ? "✓" : idx + 1}</span>
                <div style="min-width:0;">
                  <div class="inapp-coach-step-title">${esc(s.title)}</div>
                  <div class="inapp-coach-step-desc">${esc(s.desc)}</div>
                </div>
              </button>
            `).join("")}
            ${allDone ? `<button type="button" class="btn-hud btn-hud-sm btn-hud-accent" data-action="coach-dismiss" style="width:100%; justify-content:center; margin-top:4px;">DONE · HIDE GUIDE</button>` : ""}
          </div>
        `;
      }

      function closeFtueStage(launchTour = true) {
        const stage = document.getElementById("ftue-fullscreen-stage");
        if (stage) stage.classList.remove("open");
        const c = ensureCoachState();
        if (launchTour && !c.dismissed) {
          setTimeout(() => startSpotlightTour(0), 320);
        } else {
          renderInAppCoach();
        }
      }

      function replayAppEntrance() {
        document.body.classList.remove("hud-entrance-active");
        void document.body.offsetWidth;
        document.body.classList.add("hud-entrance-active");
      }

      function finishFtueStage(skipped) {
        const c = ensureCoachState();
        if (!skipped) {
          c.dismissed = false;
          c.active = true;
        }
        state.ftueCompleted = true;
        saveState();
        GameSfx.confirm();
        syncThemeAndChrome();
        renderTeamRadio(false, null);
        switchView("paddock");
        replayAppEntrance();
        closeFtueStage(true);
        showToast(skipped ? "GARAGE READY" : "LIGHTS OUT & AWAY WE GO");
      }

