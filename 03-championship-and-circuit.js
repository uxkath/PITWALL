      const TROPHIES = [
        { id: "badge-gap-closer", icon: "⚡", name: "Gap Closer", desc: "Complete a quick task during spare time (Edge Pusher challenge)." },
        { id: "badge-checklist-pro", icon: "☑️", name: "Checklist Pro", desc: "Break a big task into subtasks (Checklist Purist challenge)." },
        { id: "badge-p1-attack", icon: "🥇", name: "P1 Attack", desc: "Take on your toughest OVERTAKE task (No-Mercy Grinder challenge)." },
        { id: "badge-iron-stint", icon: "⏱️", name: "Iron Stint", desc: "Stay out and finish a long focus block (Long-Stint Master challenge)." },
        { id: "badge-cool-recovery", icon: "❄️", name: "Cool Recovery", desc: "Recharge right after an intense push (Quali Merchant challenge)." },
        { id: "badge-ice-reset", icon: "🧊", name: "Ice Reset", desc: "Calmly recover and knock out a task (Ice-Cold challenge)." },
        { id: "badge-flow-state", icon: "🌊", name: "Flow State", desc: "Ease into rhythm with a steady task (Flow Seeker challenge)." },
        { id: "badge-back-to-back", icon: "🔥", name: "Back-to-Back", desc: "Keep rolling straight into the next task (Momentum Rider challenge)." },
        { id: "first-flag", icon: "🏁", name: "First Checkered Flag", desc: "Reach a circuit's target XP in a single race day." },
        { id: "grand-slam", icon: "👑", name: "Grand Slam", desc: "Hit target XP, run 2+ tyre compounds, and clear all 3 sectors in one day." },
        { id: "win-silverstone", icon: "🇬🇧", name: "British GP Winner", desc: "Reach target XP at Silverstone GP (200 XP)." },
        { id: "win-monza", icon: "🇮🇹", name: "Monza Speed Demon", desc: "Reach target XP at Monza (180 XP)." },
        { id: "win-monaco", icon: "🇲🇨", name: "Prince of Monaco", desc: "Reach target XP at Monaco (220 XP)." },
        { id: "win-spa", icon: "🇧🇪", name: "King of Spa", desc: "Reach target XP at Spa-Francorchamps (240 XP)." },
        { id: "ers-master", icon: "🔋", name: "Energy Master", desc: "Finish a Podium day with ≥25% energy and 0% wasted overflow." },
        { id: "hat-trick", icon: "🔥", name: "Hat-Trick Streak", desc: "Log 3 or more Podium finishes in your season history." }
      ];

      function getLocalDateKey(d) {
        const dt = d || new Date();
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, "0");
        const day = String(dt.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
      }

      function getNextDateKey(dateKey) {
        const parts = String(dateKey || "").split("-").map(Number);
        const dt = (parts.length === 3 && parts.every(n => !Number.isNaN(n)))
          ? new Date(parts[0], parts[1] - 1, parts[2] + 1)
          : new Date(Date.now() + 86400000);
        return getLocalDateKey(dt);
      }

      const DAY_RESET_HOUR = 5; // 5:00 AM default rollover

      function getLogicalRaceDateKey(d) {
        const dt = d ? new Date(d.getTime()) : new Date();
        if (dt.getHours() < DAY_RESET_HOUR) {
          dt.setDate(dt.getDate() - 1);
        }
        return getLocalDateKey(dt);
      }

      function buildCurrentDaySnapshot(dateKey) {
        const circuit = getActiveCircuit();
        const team = getTeam();
        const driver = getDriver();
        const pts = Math.max(0, Number(state.score) || 0);
        const targetPts = circuit.targetPts || 200;
        const uniqueCompounds = new Set((state.hours || []).filter(c => c && TYRE_COMPOUNDS[c])).size;
        const sectorRanges = [[0, 7], [7, 14], [14, 24]];
        let sectorsCleared = 0;
        for (const [sStart, sEnd] of sectorRanges) {
          for (let offset = sStart; offset < sEnd; offset++) {
            const h = getHourFromLapIndex(offset);
            const entries = getMinisectorEntries(h);
            if (entries.some(e => {
              const t = state.tasks.find(x => x.id === e.taskId);
              return t && t.completed;
            })) {
              sectorsCleared += 1;
              break;
            }
          }
        }
        const podium = pts >= targetPts;
        const grandSlam = podium && uniqueCompounds >= 2 && sectorsCleared === 3;
        const completedTasks = (state.tasks || [])
          .filter(t => t.completed)
          .map(t => ({ id: t.id, title: t.title, sessionTitle: getSessionTitle(t.id) || "", minutes: Number(t.minutes) || 30, emoji: t.emoji || "🏁", mode: normalizeDriveMode(t.driveMode || t.category, t.tab) }));
        return {
          dateKey,
          circuitId: circuit.id,
          teamId: team.id,
          driverId: driver.id,
          score: pts,
          targetPts,
          ers: Math.round(Number(state.ers) || 0),
          ersWasted: Math.round(Number(state.ersWasted) || 0),
          compoundsUsed: uniqueCompounds,
          sectorsCleared,
          podium,
          grandSlam,
          completedTasks
        };
      }

      function evaluateTrophies() {
        if (!Array.isArray(state.unlockedTrophies)) state.unlockedTrophies = [];
        const unlocked = new Set(state.unlockedTrophies);
        const allLogs = Object.values(state.raceHistory || {});
        const podiumCount = allLogs.filter(x => x && x.podium).length;

        for (const log of allLogs) {
          if (!log) continue;
          if (log.podium) {
            unlocked.add("first-flag");
            if (log.circuitId === "silverstone") unlocked.add("win-silverstone");
            if (log.circuitId === "monza") unlocked.add("win-monza");
            if (log.circuitId === "monaco") unlocked.add("win-monaco");
            if (log.circuitId === "spa") unlocked.add("win-spa");
            if ((Number(log.ers) || 0) >= 25 && (Number(log.ersWasted) || 0) === 0) unlocked.add("ers-master");
          }
          if (log.grandSlam) unlocked.add("grand-slam");
        }
        if (podiumCount >= 3) unlocked.add("hat-trick");
        state.unlockedTrophies = Array.from(unlocked);
      }

      function syncTodayToRaceHistory() {
        if (!state || typeof state !== "object") return;
        if (!state.raceHistory || typeof state.raceHistory !== "object") state.raceHistory = {};
        const todayKey = state.activeDateKey || getLocalDateKey();
        state.activeDateKey = todayKey;
        const snap = buildCurrentDaySnapshot(todayKey);
        const hasActivity = snap.score > 0 || snap.completedTasks.length > 0 || snap.compoundsUsed > 0;
        if (hasActivity || state.raceHistory[todayKey]) {
          state.raceHistory[todayKey] = snap;
        }
        evaluateTrophies();
      }

      function resetDailyTelemetryForNewDay(nextDateKey) {
        state.activeDateKey = nextDateKey;
        state.score = 0;
        state.ers = 50;
        state.ersWasted = 0;
        state.hours = Array(24).fill(null);
        state.minisectors = Array.from({ length: 24 }, () => []);
        state.timerRunning = false;
        state.sectorRecorderRunning = false;
        state.stintStartHour = null;
        state.pitQueue = [];
        state.sessionTitles = {};
        state.sessionSectors = {};
        state.dailyGoalNote = "";
        state.hydration = { dateKey: nextDateKey, totalOz: 0, refills: 0, lastLoggedAt: 0 };
        if (Array.isArray(state.tasks)) {
          state.tasks.forEach(t => {
            t.completed = false;
            t.recordedSec = 0;
            if (Array.isArray(t.sectors)) {
              t.sectors.forEach(s => { s.completed = false; s.recordedSec = 0; });
            }
          });
        }
      }

      function ensureDailyRollover() {
        // Default reset is 5:00 AM (12:00 AM - 4:59 AM still counts as the previous day).
        // If the user already tapped FINISH RACE DAY early, activeDateKey is ahead of
        // logicalTodayKey, so `<` prevents rolling back or double-resetting.
        const logicalTodayKey = getLogicalRaceDateKey();
        if (!state.activeDateKey) {
          state.activeDateKey = logicalTodayKey;
          return false;
        }
        if (state.activeDateKey < logicalTodayKey) {
          syncTodayToRaceHistory();
          resetDailyTelemetryForNewDay(logicalTodayKey);
          champSelectedDateKey = logicalTodayKey;
          saveState();
          return true;
        }
        return false;
      }

      let champViewYear = new Date().getFullYear();
      let champViewMonth = new Date().getMonth();
      let champSelectedDateKey = getLogicalRaceDateKey();

      function renderChampionship() {
        ensureDailyRollover();
        syncTodayToRaceHistory();

        const history = state.raceHistory || {};
        const logs = Object.values(history);
        const seasonPts = logs.reduce((acc, l) => acc + (Number(l && l.score) || 0), 0);
        const podiums = logs.filter(l => l && l.podium).length;

        // Compute current podium streak
        const sortedKeys = Object.keys(history).sort();
        let streak = 0;
        for (let i = sortedKeys.length - 1; i >= 0; i--) {
          if (history[sortedKeys[i]] && history[sortedKeys[i]].podium) streak += 1;
          else break;
        }

        const unlockedSet = new Set(state.unlockedTrophies || []);
        const kpiGrid = document.getElementById("champKpiGrid");
        if (kpiGrid) {
          kpiGrid.innerHTML = `
            <div class="champ-kpi-card">
              <div class="mono-kicker">SEASON XP</div>
              <div style="font-family:var(--font-display); font-size:24px; font-weight:700; margin-top:4px;">${seasonPts} XP</div>
            </div>
            <div class="champ-kpi-card">
              <div class="mono-kicker">PODIUM FINISHES</div>
              <div style="font-family:var(--font-display); font-size:24px; font-weight:700; margin-top:4px;">${podiums} 🏁</div>
            </div>
            <div class="champ-kpi-card">
              <div class="mono-kicker">PODIUM STREAK</div>
              <div style="font-family:var(--font-display); font-size:24px; font-weight:700; margin-top:4px;">${streak} DAY${streak === 1 ? "" : "S"}</div>
            </div>
            <div class="champ-kpi-card">
              <div class="mono-kicker">AWARDS UNLOCKED</div>
              <div style="font-family:var(--font-display); font-size:24px; font-weight:700; margin-top:4px;">${unlockedSet.size} / ${TROPHIES.length} 🏆</div>
            </div>
          `;
        }

        const calContainer = document.getElementById("champCalendarContainer");
        const todayKey = state.activeDateKey || getLocalDateKey();
        if (calContainer) {
          const monthDate = new Date(champViewYear, champViewMonth, 1);
          const monthTitle = monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" }).toUpperCase();
          const firstDow = monthDate.getDay();
          const daysInMonth = new Date(champViewYear, champViewMonth + 1, 0).getDate();

          let cellsHtml = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]
            .map(d => `<div class="champ-cal-dow">${d}</div>`)
            .join("");

          for (let i = 0; i < firstDow; i++) {
            cellsHtml += `<div class="champ-cal-cell is-empty"></div>`;
          }

          for (let day = 1; day <= daysInMonth; day++) {
            const dk = `${champViewYear}-${String(champViewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const log = history[dk];
            const isToday = dk === todayKey;
            const isSel = dk === champSelectedDateKey;
            const cSpec = log && CIRCUITS[log.circuitId];
            let cls = "champ-cal-cell";
            if (isToday) cls += " is-today";
            if (isSel) cls += " is-selected";
            if (log && log.podium) cls += " is-podium";
            else if (log && (log.score > 0 || (log.completedTasks && log.completedTasks.length))) cls += " is-partial";

            cellsHtml += `
              <button type="button" class="${cls}" data-action="select-champ-date" data-date-key="${dk}">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; width:100%;">
                  <span style="font-family:var(--font-mono); font-size:11px; font-weight:800; color:var(--text-primary);">${day}</span>
                  <span style="font-size:12px;">${log ? (cSpec ? cSpec.flag : "🏎️") : ""}</span>
                </div>
                <div style="font-family:var(--font-mono); font-size:9.5px; font-weight:700; color:var(--text-secondary); margin-top:4px;">
                  ${log ? `${log.score}P${log.podium ? " 🏁" : ""}` : (isToday ? "LIVE" : "")}
                </div>
              </button>
            `;
          }

          calContainer.innerHTML = `
            <div class="champ-cal-header">
              <div>
                <div class="mono-kicker">SCHEDULE &amp; RACE LOG</div>
                <h2 style="margin:2px 0 0; font-family:var(--font-display); font-size:20px; font-weight:700;">${monthTitle}</h2>
              </div>
              <div style="display:flex; align-items:center; gap:6px;">
                <button type="button" class="btn-hud btn-hud-sm" data-action="prev-champ-month">◀ PREV</button>
                <button type="button" class="btn-hud btn-hud-sm" data-action="next-champ-month">NEXT ▶</button>
              </div>
            </div>
            <div class="champ-cal-grid">${cellsHtml}</div>
          `;
        }

        const detailEl = document.getElementById("champDayDetail");
        if (detailEl) {
          const selLog = history[champSelectedDateKey];
          const [sy, sm, sd] = String(champSelectedDateKey || todayKey).split("-").map(Number);
          const selDateObj = (sy && sm && sd) ? new Date(sy, sm - 1, sd) : new Date();
          const dowKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
          const selDowKey = dowKeys[selDateObj.getDay()];
          const selDateNice = selDateObj.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
          const spillList = (state.daySpillover && Array.isArray(state.daySpillover[champSelectedDateKey])) ? state.daySpillover[champSelectedDateKey] : [];
          const spillIds = new Set(spillList.map(x => x && x.taskId).filter(Boolean));
          const repeatTasks = (state.tasks || []).filter(t => {
            if (spillIds.has(t.id)) return true;
            if (!t.repeat || typeof t.repeat !== "object") return false;
            if (t.repeat.freq === "daily") return true;
            if (t.repeat.freq === "weekdays") return ["mon","tue","wed","thu","fri"].includes(selDowKey);
            return Array.isArray(t.repeat.days) && t.repeat.days.includes(selDowKey);
          });
          const schedHtml = repeatTasks.length ? `
            <div style="margin-top:12px;">
              <div class="mono-kicker" style="margin-bottom:8px;">SCHEDULED TASKS</div>
              <div class="cal-schedule-cards-grid">
                ${repeatTasks.map((rt, idx) => {
                  const hrs = getTaskAssignedHours(rt.id);
                  const slotTxt = hrs.length ? hrs.map(h => formatHour12(h)).join(", ") : "";
                  return `<div class="cal-schedule-card-item">
                    ${slotTxt ? `<div class="cal-schedule-card-time">${esc(slotTxt)}</div>` : ""}
                    ${buildCardHtml(rt, idx, { showSessionTitle: true })}
                  </div>`;
                }).join("")}
              </div>
            </div>` : "";
          if (!selLog) {
            detailEl.innerHTML = `
              <div style="padding:14px 16px; border-radius:12px; border:1px solid var(--border-subtle); background:rgba(255,255,255,0.72);">
                <div class="mono-kicker">${esc(selDateNice)} · ${champSelectedDateKey}</div>
                ${schedHtml || `<div style="font-family:var(--font-mono); font-size:11px; color:var(--text-secondary); margin-top:6px;">No tasks scheduled or logged on this day.</div>`}
              </div>
            `;
          } else {
            const cSpec = CIRCUITS[selLog.circuitId] || CIRCUITS.silverstone;
            const tSpec = CONSTRUCTORS.find(c => c.id === selLog.teamId);
            detailEl.innerHTML = `
              <div style="padding:14px 16px; border-radius:12px; border:1px solid var(--border-subtle); background:rgba(255,255,255,0.82);">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:8px;">
                  <div>
                    <div class="mono-kicker">${esc(selDateNice)} · ${cSpec.flag} ${cSpec.name.toUpperCase()}</div>
                    <div style="font-family:var(--font-display); font-size:17px; font-weight:700; margin-top:2px;">
                      ${selLog.score} / ${selLog.targetPts} XP · ${tSpec ? `${tSpec.name} ${tSpec.chassis}` : "Pitwall"}
                    </div>
                  </div>
                  <span class="forecast-badge ${selLog.podium ? "is-good" : "is-warn"}">${selLog.grandSlam ? "👑 GRAND SLAM" : (selLog.podium ? "🏁 PODIUM" : "XP LOGGED")}</span>
                </div>
                <div style="font-family:var(--font-mono); font-size:10.5px; color:var(--text-secondary); margin-bottom:8px;">
                  ENDING ERS: ${formatErsPercent(selLog.ers)}% · OVERFLOW WASTED: ${selLog.ersWasted}% · COMPOUNDS: ${selLog.compoundsUsed} · SECTORS: ${selLog.sectorsCleared}/3
                </div>
                ${(selLog.completedTasks && selLog.completedTasks.length) ? `
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    ${selLog.completedTasks.map(ct => `<span style="font-family:var(--font-mono); font-size:10px; font-weight:700; padding:3px 8px; border-radius:999px; background:rgba(15,23,42,0.06);">${esc(ct.emoji)} ${esc(ct.sessionTitle || ct.title)}</span>`).join("")}
                  </div>
                ` : `<div style="font-family:var(--font-mono); font-size:10px; color:var(--text-muted);">No completed tasks logged yet.</div>`}
                ${schedHtml}
              </div>
            `;
          }
        }

        const badgeEl = document.getElementById("champTrophyCountBadge");
        if (badgeEl) badgeEl.textContent = `${unlockedSet.size} / ${TROPHIES.length} UNLOCKED`;

        const trophyGrid = document.getElementById("champTrophyGrid");
        if (trophyGrid) {
          trophyGrid.innerHTML = TROPHIES.map(tr => {
            const isUnlocked = unlockedSet.has(tr.id);
            return `
              <div class="champ-trophy-card ${isUnlocked ? "unlocked" : ""}">
                <div style="font-size:24px; line-height:1;">${tr.icon}</div>
                <div style="min-width:0;">
                  <div style="font-family:var(--font-display); font-size:14px; font-weight:700; color:var(--text-primary);">${esc(tr.name)}</div>
                  <div style="font-size:11px; color:var(--text-secondary); line-height:1.35; margin-top:2px;">${esc(tr.desc)}</div>
                  <div class="mono-kicker" style="margin-top:5px; color:${isUnlocked ? "#a16207" : "var(--text-muted)"};">${isUnlocked ? "✓ UNLOCKED" : "LOCKED"}</div>
                </div>
              </div>
            `;
          }).join("");
        }
      }

      let lastRenderedView = null;

      function updateRailActiveIndicator() {
        const indicator = document.getElementById("railActiveIndicator");
        const activeBtn = document.querySelector(".rail-nav-list .nav-item-btn.active");
        if (!indicator || !activeBtn) return;
        indicator.style.transform = `translateY(${activeBtn.offsetTop}px)`;
        indicator.style.height = `${activeBtn.offsetHeight}px`;
        indicator.classList.add("is-visible");
      }

      function switchView(viewName) {
        const valid = ["strategy", "cockpit", "paddock", "championship", "lineup"];
        const target = valid.includes(viewName) ? viewName : "paddock";
        const isChangingTab = lastRenderedView !== null && lastRenderedView !== target;
        lastRenderedView = target;
        state.activeView = target;
        document.body.classList.toggle("is-cockpit-view", target === "cockpit");
        saveState();

        if (isChangingTab) {
          document.body.classList.remove("hud-entrance-active");
          window.scrollTo(0, 0);
          document.documentElement.scrollTop = 0;
          document.body.scrollTop = 0;
          const mainScrollEl = document.querySelector(".main-scroll, .app-main, main");
          if (mainScrollEl) mainScrollEl.scrollTop = 0;
          requestAnimationFrame(() => {
            window.scrollTo(0, 0);
            document.documentElement.scrollTop = 0;
            if (mainScrollEl) mainScrollEl.scrollTop = 0;
          });
        }

        document.querySelectorAll(".view-panel").forEach(panel => {
          const isTarget = panel.id === `view-${target}`;
          panel.classList.toggle("active", isTarget);
          panel.classList.remove("is-switching-in");
          if (isTarget && isChangingTab) {
            void panel.offsetWidth;
            panel.classList.add("is-switching-in");
          }
        });

        document.querySelectorAll("[data-action='nav']").forEach(btn => {
          const isMatch = btn.dataset.view === target || (target === "lineup" && btn.dataset.view === "paddock");
          btn.classList.toggle("active", isMatch);
        });

        const subnav = document.getElementById("strategySubnavDropdown");
        const stratBtn = document.getElementById("railStrategyNavBtn");
        if (subnav && stratBtn) {
          const isStrat = target === "strategy";
          subnav.classList.toggle("open", isStrat);
          stratBtn.classList.toggle("is-expanded", isStrat);
        }

        requestAnimationFrame(updateRailActiveIndicator);
        if (target === "cockpit") { requestAnimationFrame(updateCockpitHeroArc); requestAnimationFrame(syncCockpitTrackLoop); } else { syncCockpitTrackLoop(); }

        syncThemeAndChrome();
        if (target === "strategy") renderStrategy();
        if (target === "cockpit") renderCockpit();
        if (target === "paddock") renderPaddock();
        if (target === "lineup") renderLineupModal();
        if (target === "championship") renderChampionship();
      }

      function setMobileStrategySection(targetId, persist = true, animate = persist) {
        const valid = ["strategy-battery-management", "strategy-tyre-stints", "strategy-circuit-lap"];
        const prevId = state.mobileStrategySection || "strategy-battery-management";
        const resolved = valid.includes(targetId) ? targetId : "strategy-battery-management";
        const prevIdx = valid.indexOf(prevId);
        const nextIdx = valid.indexOf(resolved);
        const slideClass = (animate && prevIdx !== -1 && nextIdx !== -1 && nextIdx !== prevIdx)
          ? (nextIdx > prevIdx ? "slide-from-right" : "slide-from-left")
          : "";

        state.mobileStrategySection = resolved;
        document.querySelectorAll(".strategy-mobile-btn, .rail-subnav-btn").forEach(btn => {
          btn.classList.toggle("active", btn.dataset.target === resolved);
        });
        document.querySelectorAll("#view-strategy .strategy-section-anchor").forEach(sec => {
          sec.classList.remove("slide-from-left", "slide-from-right");
          const isActive = sec.id === resolved;
          sec.classList.toggle("is-mobile-active", isActive);
          if (isActive && slideClass) {
            void sec.offsetWidth;
            sec.classList.add(slideClass);
          }
        });
        if (persist) saveState();
      }

      function scrollToStrategySection(targetId) {
        if (state.activeView !== "strategy") {
          switchView("strategy");
        }
        setMobileStrategySection(targetId, true, true);
        if (window.scrollY > 120) {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }

      function buildCardHtml(task, cardIdx = 0, opts = null) {
        const isHyd = isHydrationCard(task);
        const hyd = isHyd ? getHydrationStatus() : null;
        const modeKey = normalizeDriveMode(task.driveMode || task.category, task.tab);
        const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
        const scaled = getTaskScaledTelemetry(task);
        const durStr = (task.flexible && !task.completed && !task.actualMinutes) ? "FLEX" : formatCardDuration(task.actualMinutes || task.minutes).toUpperCase();
        const ptsNum = isHyd ? String(hyd.refills) : (scaled.points > 0 ? String(scaled.points) : "0");
        const ptsLbl = isHyd ? "REFILL" : "XP";
        const ersIcon = isHyd ? "💧" : (scaled.ersDelta >= 0 ? "🔋" : "⚡");
        const ersPct = isHyd
          ? (hyd.status === "READY" ? "18 OZ" : (hyd.status === "RUNNING HOT" ? "HOT" : hyd.status))
          : `${scaled.ersDelta >= 0 ? `+${scaled.ersDelta}` : scaled.ersDelta}%`;
        const sectors = isHyd ? [] : getSessionSectors(task.id);
        const doneSectors = sectors.filter(s => s.completed).length;
        const stepBadge = isHyd
          ? (hyd.goalMet ? `${hyd.totalOz} OZ · ✓` : `${hyd.totalOz}/${HYDRATION_GOAL_OZ} OZ`)
          : (sectors.length > 0 ? `${doneSectors}/${sectors.length}` : "");
        const includeSessionInput = Boolean(opts && opts.includeSessionInput && !isHyd);
        const showStepBadge = stepBadge && !(opts && opts.hideSubtaskCount && !isHyd);
        const customTitle = opts && opts.showSessionTitle ? getSessionTitle(task.id) : "";
        const displayTitle = customTitle || task.title;

        return `
          <article
            class="collectible-task-card"
            style="
              --cat-accent:${modeSpec.accent};
              --cat-border:${modeSpec.border};
              --cat-surface-top:${modeSpec.surfaceTop};
              --cat-surface-bot:${modeSpec.surfaceBot};
              --cat-spine-bg:${modeSpec.spineBg};
              --card-grad:${modeSpec.cardGrad};
              --card-dark-grad:${modeSpec.cardDarkGrad};
              --card-glow:${modeSpec.cardGlow};
              --rail-grad:${modeSpec.railGrad};
            "
            data-action="inspect-card"
            data-task-id="${task.id}"
          >
            <div class="tc-left">
              <span class="tc-ers-pill" title="Energy">${ersIcon}${esc(ersPct)}</span>
              <div class="tc-art-stage">
                <span class="tc-art-emoji" aria-hidden="true">${esc(task.emoji || "🏁")}</span>
              </div>
              <div class="tc-footer-info">
                ${includeSessionInput ? `<div class="card-session-title-wrap" onclick="event.stopPropagation();" onpointerdown="event.stopPropagation();"><input type="text" class="card-session-title-input" id="cardSessionTitleInput" data-task-id="${task.id}" placeholder="Session Title" value="${esc(getSessionTitle(task.id))}" maxlength="80" autocomplete="off" /></div>` : ""}
                ${!includeSessionInput && customTitle ? `<div class="tc-session-kicker">${esc(task.title)}</div>` : ""}
                <h4 class="tc-task-name">${esc(displayTitle)}</h4>
                ${showStepBadge ? `<div class="tc-stats-line"><span class="tc-stat-chip">${esc(stepBadge)}</span></div>` : ""}
              </div>
            </div>
            <div class="tc-holo-rail" aria-hidden="true">
              <span class="tc-rail-emblem"></span>
              <span class="tc-rail-mode">${esc(modeSpec.label)}</span>
              <span class="tc-rail-line"></span>
              <div class="tc-rail-pts">
                <span class="tc-rail-pts-val">${esc(ptsNum)}</span>
                <span class="tc-rail-pts-lbl">${esc(ptsLbl)}</span>
              </div>
            </div>
          </article>
        `;
      }

      function matchesDeckFilter(task, tabKey, filterKey) {
        const modeKey = normalizeDriveMode(task.driveMode || task.category, task.tab);
        const spec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
        if (spec.umbrella !== tabKey) return false;
        if (!filterKey || filterKey === "ALL") return true;
        return modeKey === filterKey;
      }

      const LAP_START_HOUR = 5; // 5:00 AM

      function getLapIndex(hour) {
        return ((Number(hour) - LAP_START_HOUR) % 24 + 24) % 24;
      }

      function getHourFromLapIndex(lapIdx) {
        return (LAP_START_HOUR + lapIdx) % 24;
      }

      function getSectorMeta(hour) {
        const idx = getLapIndex(hour);
        if (idx < 7) return { num: 1, name: "SECTOR 1 · MORNING (5AM–11AM)", short: "S1 · MORNING", color: "#EF1A2D" };
        if (idx < 14) return { num: 2, name: "SECTOR 2 · AFTERNOON (12PM–6PM)", short: "S2 · AFTERNOON", color: "#00AEEF" };
        return { num: 3, name: "SECTOR 3 · NIGHT (7PM–4AM)", short: "S3 · NIGHT", color: "#FFD100" };
      }

      function getMinisectorColor(hour) {
        const entries = getMinisectorEntries(hour);
        const assigned = entries.map(e => state.tasks.find(t => t.id === e.taskId)).filter(Boolean);
        if (!assigned.length) return { fill: "rgba(255,255,255,0.92)", stroke: "#64748b", text: "#0f172a" };
        const primaryTask = assigned[0];
        const modeKey = normalizeDriveMode(primaryTask.driveMode || primaryTask.category, primaryTask.tab);
        const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
        const textColor = modeKey === "CRUISE" ? "#0f172a" : "#ffffff";
        return { fill: modeSpec.accent, stroke: "#ffffff", text: textColor };
      }

      const PASSIVE_ERS_DRAIN_PER_MIN = 0.5;

      function formatErsPercent(val) {
        const clamped = Math.max(0, Math.min(100, Number(val) || 0));
        const rounded = Math.round(clamped * 10) / 10;
        return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
      }

      function applyPassiveErsDrain(forceRender) {
        if (typeof state === "undefined" || !state) return false;
        const now = Date.now();
        if (typeof state.ersLastTickAt !== "number" || !Number.isFinite(state.ersLastTickAt)) {
          state.ersLastTickAt = now;
          return false;
        }
        if (state.vscActive) {
          state.ersLastTickAt = now;
          return false;
        }
        const elapsedMs = now - state.ersLastTickAt;
        if (elapsedMs < 1000) return false;
        const drain = (elapsedMs / 60000) * PASSIVE_ERS_DRAIN_PER_MIN;
        if (drain <= 0) return false;
        const prev = Math.max(0, Math.min(100, Number(state.ers) || 0));
        const next = Math.max(0, Math.round((prev - drain) * 1000) / 1000);
        state.ersLastTickAt = now;
        if (next === prev) {
          saveState();
          return false;
        }
        const prevDisp = formatErsPercent(prev);
        const nextDisp = formatErsPercent(next);
        state.ers = next;
        saveState();
        if (forceRender || nextDisp !== prevDisp) {
          if (typeof syncThemeAndChrome === "function") syncThemeAndChrome();
          if (typeof renderCircuitForecastStrip === "function") renderCircuitForecastStrip();
          if (state.activeView === "cockpit" && typeof renderCockpit === "function") renderCockpit();
        }
        return true;
      }

      function renderLapGoalCard() {
        const el = document.getElementById("lapGoalCard");
        if (!el) return;

        const circuit = getActiveCircuit();
        const targetPts = circuit.targetPts || 200;
        const pts = Math.max(0, Number(state.score) || 0);
        const pct = Math.min(100, Math.round((pts / targetPts) * 100));
        const ptsDone = pts >= targetPts;

        const uniqueCompounds = new Set((state.hours || []).filter(c => c && TYRE_COMPOUNDS[c]));
        const twoCompoundsDone = uniqueCompounds.size >= 2;

        const sectorRanges = [[0, 7], [7, 14], [14, 24]];
        let sectorsCleared = 0;
        for (const [sStart, sEnd] of sectorRanges) {
          let hasCompleted = false;
          for (let offset = sStart; offset < sEnd; offset++) {
            const h = getHourFromLapIndex(offset);
            const entries = getMinisectorEntries(h);
            if (entries.some(e => {
              const t = state.tasks.find(x => x.id === e.taskId);
              return t && t.completed;
            })) {
              hasCompleted = true;
              break;
            }
          }
          if (hasCompleted) sectorsCleared += 1;
        }
        const sweepDone = sectorsCleared === 3;
        const checkeredFlag = ptsDone && twoCompoundsDone && sweepDone;

        el.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <span style="font-family:var(--font-display); font-size:14px; font-weight:700; color:var(--text-primary);">Daily Lap Goal</span>
            <div style="display:flex; align-items:center; gap:8px;">
              ${checkeredFlag ? `<span class="lap-goal-pill is-checkered" style="padding:3px 9px;">🏁 LAP COMPLETE</span>` : ""}
              <span class="mono-kicker" style="color:var(--text-primary); font-size:11.5px;">${pts} / ${targetPts} XP</span>
            </div>
          </div>
          <div class="lap-goal-track" role="progressbar" aria-valuemin="0" aria-valuemax="${targetPts}" aria-valuenow="${Math.min(targetPts, pts)}">
            <div class="lap-goal-fill" style="width:${pct}%;"></div>
          </div>
          <div class="lap-goal-badges">
            <div class="lap-goal-pill ${ptsDone ? "is-done" : ""}">
              <span>${ptsDone ? "✓" : "○"} PODIUM</span>
              <span>${pts}/${targetPts}</span>
            </div>
            <div class="lap-goal-pill ${twoCompoundsDone ? "is-done" : ""}">
              <span>${twoCompoundsDone ? "✓" : "○"} COMPOUNDS</span>
              <span>${uniqueCompounds.size}/2</span>
            </div>
            <div class="lap-goal-pill ${sweepDone ? "is-done" : ""}">
              <span>${sweepDone ? "✓" : "○"} SECTORS</span>
              <span>${sectorsCleared}/3</span>
            </div>
          </div>
        `;
      }

      let circuitPickerFilter = null;

      function renderCircuitForecast() {
        const strip = document.getElementById("circuitForecastStrip");
        if (!strip) return;

        const circuit = getActiveCircuit();
        const targetPts = circuit.targetPts || 200;
        const team = getTeam();
        const matchup = getCarCircuitMatchup(team, circuit);

        let simPtsFloat = Math.max(0, Number(state.score) || 0);
        let simErsFloat = Math.max(0, Math.min(100, Number(state.ers) || 0));
        let simWastedFloat = Math.max(0, Number(state.ersWasted) || 0);
        let depletedAt = null;
        let hasSlotted = false;

        for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
          const h = getHourFromLapIndex(lapIdx);
          const entries = getMinisectorEntries(h);
          const compKey = state.hours && state.hours[h];
          const tyreMult = compKey ? getEffectiveTyreMult(compKey) : 1.0;

          for (const entry of entries) {
            hasSlotted = true;
            const t = state.tasks.find(x => x.id === entry.taskId);
            if (!t || t.completed) continue;

            const mKey = normalizeDriveMode(t.driveMode || t.category, t.tab);
            const mSpec = DRIVE_MODE_SPECS[mKey] || DRIVE_MODE_SPECS.CRUISE;
            const sliceHours = entry.minutes / 60;
            const atkBoost = (mKey === "OVERTAKE" || mKey === "BOOST") ? matchup.overtakeFactor : 1.0;
            const slicePts = mSpec.points * sliceHours * tyreMult * circuit.deployPtsMult * matchup.deployPtsFactor * atkBoost;
            const hydSim = typeof getHydrationStatus === "function" ? getHydrationStatus() : { drainFactor: 1.0, rechargeFactor: 1.0 };
            const ersMult = mSpec.ersDelta >= 0
              ? (circuit.rechargeMult * matchup.rechargeFactor * hydSim.rechargeFactor)
              : (circuit.drainMult * matchup.drainFactor * hydSim.drainFactor);
            const sliceErs = mSpec.ersDelta * sliceHours * ersMult;

            if (sliceErs > 0) {
              const room = Math.max(0, 100 - simErsFloat);
              const wasted = Math.max(0, sliceErs - room);
              simWastedFloat += wasted;
              if (room > 0) simPtsFloat += slicePts;
              simErsFloat = Math.min(100, simErsFloat + sliceErs);
            } else {
              simPtsFloat += slicePts;
              const nextErs = simErsFloat + sliceErs;
              if (nextErs <= 0 && depletedAt === null) depletedAt = h;
              simErsFloat = Math.max(0, nextErs);
            }
          }
        }

        const simPts = Math.round(simPtsFloat);
        const simErs = Math.round(simErsFloat);
        const simWasted = Math.round(simWastedFloat);

        const ptsDiff = targetPts - simPts;
        let ptsBadge = "";
        if (hasSlotted) {
          ptsBadge = simPts >= targetPts
            ? `<span class="forecast-badge is-good">PODIUM</span>`
            : `<span class="forecast-badge is-warn">-${ptsDiff} XP</span>`;
        }

        let ersBadge = "";
        if (hasSlotted) {
          if (depletedAt !== null) {
            ersBadge = `<span class="forecast-badge is-bad">${formatHour12(depletedAt)}</span>`;
          } else if (simWasted > 0) {
            ersBadge = `<span class="forecast-badge is-warn">${simWasted}% WASTED</span>`;
          } else if (simErs < 25) {
            ersBadge = `<span class="forecast-badge is-warn">LOW</span>`;
          } else {
            ersBadge = `<span class="forecast-badge is-good">OPTIMAL</span>`;
          }
        }

        const liveErs = Math.max(0, Math.min(100, Number(state.ers) || 0));
        const wastedTotal = Math.max(0, Number(state.ersWasted) || 0);
        const todayKey = state.activeDateKey || getLocalDateKey();
        const activeViewDateKey = window.circuitViewDateKey || todayKey;
        const isViewingToday = activeViewDateKey === todayKey;
        const viewLog = !isViewingToday ? (state.raceHistory && state.raceHistory[activeViewDateKey]) : null;
        const viewCircuit = viewLog && CIRCUITS[viewLog.circuitId] ? CIRCUITS[viewLog.circuitId] : circuit;
        const viewPts = isViewingToday ? simPts : (viewLog ? (Number(viewLog.score) || 0) : 0);
        const viewTarget = isViewingToday ? targetPts : (viewLog ? (Number(viewLog.targetPts) || targetPts) : targetPts);
        const viewDiff = Math.max(0, viewTarget - viewPts);
        const viewBadge = isViewingToday
          ? ptsBadge
          : (viewLog && viewLog.podium
              ? `<span class="forecast-badge is-good">🏁 PODIUM</span>`
              : `<span class="forecast-badge is-warn">-${viewDiff} XP</span>`);
        const gpLabel = `${viewCircuit.flag || "🏁"} ${viewCircuit.name.toUpperCase()} · ${isViewingToday ? "XP GOAL TODAY" : "XP GOAL"}`;

        strip.innerHTML = `
          <div class="circuit-forecast-tile">
            <div>
              <div class="mono-kicker">${gpLabel}</div>
              <div style="font-family:var(--font-display); font-size:17px; font-weight:700; margin-top:1px;">${viewPts} / ${viewTarget} <span style="font-size:11px; font-weight:700; color:var(--text-secondary);">XP</span></div>
            </div>
            ${viewBadge}
          </div>
        `;

        const energySlot = document.getElementById("energyManagementBarSlot");
        if (energySlot) {
          energySlot.innerHTML = `
          <div class="circuit-forecast-tile is-energy-tile" id="circuitEnergyTile">
            <div class="energy-tile-top">
              <div>
                <div class="mono-kicker" id="batteryBayPercentLabel">ENERGY LEVEL</div>
                <div style="font-family:var(--font-display); font-size:17px; font-weight:700; margin-top:1px;" id="energyTileValueRow"><span id="batteryBayValueNum">${formatErsPercent(liveErs)}</span>% <span style="font-family:var(--font-mono); font-size:10px; font-weight:600; color:var(--text-secondary);" id="batteryBayMetaLabel">· ${getBatteryStatusLabel(liveErs)}</span></div>
              </div>
              ${ersBadge}
            </div>
            <div class="battery-main-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${liveErs}" id="batteryBayProgressBar">
              <div class="battery-main-fill" id="batteryBayFillBar" style="width:${liveErs}%;"></div>
            </div>
            <div class="battery-wasted-row${wastedTotal > 0 ? " active" : ""}" id="batteryWastedRow">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                <span class="mono-kicker" id="batteryWastedLabel" style="color:#b91c1c;">⚠ ENERGY OVERFLOW · ${wastedTotal}% HARVEST WASTED</span>
                <span class="mono-kicker" style="color:#991b1b;">ENERGY FULL · DEPLOY TO USE</span>
              </div>
              <div class="battery-wasted-track" aria-hidden="true">
                <div class="battery-wasted-fill" id="batteryWastedFillBar" style="width:${Math.min(100, wastedTotal)}%;"></div>
              </div>
            </div>
          </div>`;
        }

        // Sync inline date navigator label
        const dateLblEl = document.getElementById("circuitDateLabel");
        const dateInpEl = document.getElementById("circuitDateInput");
        const dateTodayBtn = document.getElementById("circuitDateTodayBtn");
        if (dateLblEl) {
          const [vy, vm, vd] = activeViewDateKey.split("-").map(Number);
          const vDt = new Date(vy, vm - 1, vd);
          const [ty, tm, td] = todayKey.split("-").map(Number);
          const tDt = new Date(ty, tm - 1, td);
          const diffDays = Math.round((vDt - tDt) / 86400000);
          const shortNice = vDt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase();
          dateLblEl.textContent = diffDays === 0 ? `TODAY · ${shortNice}` : diffDays === -1 ? `YESTERDAY · ${shortNice}` : diffDays === 1 ? `TOMORROW · ${shortNice}` : shortNice;
        }
        if (dateInpEl && dateInpEl.value !== activeViewDateKey) dateInpEl.value = activeViewDateKey;
        if (dateTodayBtn) dateTodayBtn.style.display = isViewingToday ? "none" : "inline-flex";
      }

      const CIRCUIT_BASE_VB = { cx: 328, cy: 132, w: 516, h: 296 };
      const circuitPanZoom = {
        scale: 1,
        tx: 0,
        ty: 0,
        pointers: new Map(),
        lastDist: 0,
        dragMoved: false
      };

      function getCircuitBaseDimensions(vp) {
        const vpW = (vp && vp.clientWidth > 0) ? vp.clientWidth : CIRCUIT_BASE_VB.w;
        const vpH = (vp && vp.clientHeight > 0) ? vp.clientHeight : CIRCUIT_BASE_VB.h;
        const vpAspect = vpW / vpH;
        const baseAspect = CIRCUIT_BASE_VB.w / CIRCUIT_BASE_VB.h;
        if (vpAspect < baseAspect) {
          return { baseW: CIRCUIT_BASE_VB.w, baseH: CIRCUIT_BASE_VB.w / vpAspect };
        }
        return { baseW: CIRCUIT_BASE_VB.h * vpAspect, baseH: CIRCUIT_BASE_VB.h };
      }

      function applyCircuitTransform() {
        const svg = document.getElementById("dayCircuitSvg");
        const vp = document.getElementById("circuitSvgViewport");
        const resetBtn = document.getElementById("circuitZoomResetBtn");
        if (!svg || !vp) return;
        const { baseW, baseH } = getCircuitBaseDimensions(vp);
        const vbW = baseW / circuitPanZoom.scale;
        const vbH = baseH / circuitPanZoom.scale;
        const maxTx = Math.max(45, (CIRCUIT_BASE_VB.w - vbW) / 2 + 55);
        const maxTy = Math.max(35, (CIRCUIT_BASE_VB.h - vbH) / 2 + 45);
        circuitPanZoom.tx = Math.max(-maxTx, Math.min(maxTx, circuitPanZoom.tx));
        circuitPanZoom.ty = Math.max(-maxTy, Math.min(maxTy, circuitPanZoom.ty));
        const vbX = CIRCUIT_BASE_VB.cx + circuitPanZoom.tx - (vbW / 2);
        const vbY = CIRCUIT_BASE_VB.cy + circuitPanZoom.ty - (vbH / 2);
        svg.style.transform = "";
        svg.setAttribute("viewBox", `${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}`);
        if (resetBtn) resetBtn.textContent = `${Math.round(circuitPanZoom.scale * 100)}%`;
      }

      function adjustCircuitZoom(delta) {
        circuitPanZoom.scale = Math.max(1, Math.min(3.0, circuitPanZoom.scale + delta));
        if (circuitPanZoom.scale === 1) {
          circuitPanZoom.tx = 0;
          circuitPanZoom.ty = 0;
        }
        applyCircuitTransform();
      }

      function resetCircuitZoom() {
        circuitPanZoom.scale = 1;
        circuitPanZoom.tx = 0;
        circuitPanZoom.ty = 0;
        applyCircuitTransform();
      }

      function initCircuitPanZoom() {
        const vp = document.getElementById("circuitSvgViewport");
        if (!vp || vp.dataset.panZoomBound === "1") return;
        vp.dataset.panZoomBound = "1";

        vp.addEventListener("pointerdown", e => {
          circuitPanZoom.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
          circuitPanZoom.dragMoved = false;
          if (circuitPanZoom.pointers.size === 2) {
            const pts = Array.from(circuitPanZoom.pointers.values());
            circuitPanZoom.lastDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          }
        });

        vp.addEventListener("pointermove", e => {
          const prev = circuitPanZoom.pointers.get(e.pointerId);
          if (!prev) return;
          const dx = e.clientX - prev.x;
          const dy = e.clientY - prev.y;
          circuitPanZoom.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

          if (circuitPanZoom.pointers.size === 2) {
            const pts = Array.from(circuitPanZoom.pointers.values());
            const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
            if (circuitPanZoom.lastDist > 0) {
              const ratio = dist / circuitPanZoom.lastDist;
              circuitPanZoom.scale = Math.max(1, Math.min(3.0, circuitPanZoom.scale * ratio));
              applyCircuitTransform();
            }
            circuitPanZoom.lastDist = dist;
            circuitPanZoom.dragMoved = true;
            vp.classList.add("is-dragging");
          } else if (circuitPanZoom.pointers.size === 1) {
            const svg = document.getElementById("dayCircuitSvg");
            if (Math.hypot(dx, dy) > 2.5) {
              circuitPanZoom.dragMoved = true;
              vp.classList.add("is-dragging");
            }
            if (svg) {
              const { baseW, baseH } = getCircuitBaseDimensions(vp);
              const vbW = baseW / circuitPanZoom.scale;
              const vbH = baseH / circuitPanZoom.scale;
              circuitPanZoom.tx -= dx * (vbW / Math.max(1, vp.clientWidth));
              circuitPanZoom.ty -= dy * (vbH / Math.max(1, vp.clientHeight));
            }
            applyCircuitTransform();
          }
        });

        const endPtr = e => {
          circuitPanZoom.pointers.delete(e.pointerId);
          if (circuitPanZoom.pointers.size < 2) circuitPanZoom.lastDist = 0;
          if (circuitPanZoom.pointers.size === 0) {
            setTimeout(() => {
              vp.classList.remove("is-dragging");
              circuitPanZoom.dragMoved = false;
            }, 40);
          }
        };
        vp.addEventListener("pointerup", endPtr);
        vp.addEventListener("pointercancel", endPtr);
        vp.addEventListener("wheel", e => {
          e.preventDefault();
          adjustCircuitZoom(e.deltaY < 0 ? 0.18 : -0.18);
        }, { passive: false });
      }

      function renderCircuitMap() {
        renderCircuitForecast();
        renderLapGoalCard();
        const selHour = Math.max(0, Math.min(23, Number(state.selectedMinisectorHour) || 0));
        const filledSummaryEl = document.getElementById("circuitFilledSummary");
        const _todayKeyFs = state.activeDateKey || getLocalDateKey();
        const _viewKeyFs = window.circuitViewDateKey || _todayKeyFs;
        if (filledSummaryEl && _viewKeyFs !== _todayKeyFs) {
          const _log = (state.raceHistory && state.raceHistory[_viewKeyFs]) || null;
          const [vy, vm, vd] = _viewKeyFs.split("-").map(Number);
          const vDt = new Date(vy, vm - 1, vd);
          const dowKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
          const dowKey = dowKeys[vDt.getDay()];
          const vNice = vDt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }).toUpperCase();
          const spillList = (state.daySpillover && Array.isArray(state.daySpillover[_viewKeyFs])) ? state.daySpillover[_viewKeyFs] : [];
          const spillIds = new Set(spillList.map(x => x && x.taskId).filter(Boolean));
          const scheduled = (state.tasks || []).filter(t => {
            if (spillIds.has(t.id)) return true;
            if (!t.repeat || typeof t.repeat !== "object") return false;
            if (t.repeat.freq === "daily") return true;
            if (t.repeat.freq === "weekdays") return ["mon","tue","wed","thu","fri"].includes(dowKey);
            return Array.isArray(t.repeat.days) && t.repeat.days.includes(dowKey);
          });
          const completed = (_log && Array.isArray(_log.completedTasks)) ? _log.completedTasks : [];
          const compHtml = completed.length ? `
            <div style="margin-bottom:14px;">
              <div class="mono-kicker" style="margin-bottom:8px;">COMPLETED</div>
              <div class="cal-schedule-cards-grid">
                ${completed.map((ct, i) => {
                  const found = (state.tasks || []).find(x => (ct.id && x.id === ct.id) || x.title === ct.title);
                  if (found) return `<div class="cal-schedule-card-item">${buildCardHtml(found, i, { showSessionTitle: true })}</div>`;
                  return `<div class="cal-schedule-row"><span>${esc(ct.emoji || "🏁")} <strong>${esc(ct.sessionTitle || ct.title)}</strong></span></div>`;
                }).join("")}
              </div>
            </div>` : "";
          const schedHtml = scheduled.length ? `
            <div>
              <div class="mono-kicker" style="margin-bottom:8px;">SCHEDULED</div>
              <div class="cal-schedule-cards-grid">
                ${scheduled.map((rt, i) => {
                  const sp = spillList.find(x => x && x.taskId === rt.id);
                  const badge = sp ? `5AM · ${formatCardDuration(sp.minutes)} OVERNIGHT` : "";
                  return `<div class="cal-schedule-card-item">${badge ? `<div class="cal-schedule-card-time">${esc(badge)}</div>` : ""}${buildCardHtml(rt, i, { showSessionTitle: true })}</div>`;
                }).join("")}
              </div>
            </div>` : "";
          const totalCount = completed.length + scheduled.length;
          filledSummaryEl.innerHTML = `
            <div class="circuit-filled-head">
              <span class="mono-kicker">TIMELINE · ${esc(vNice)}</span>
              <span class="mono-kicker">${totalCount} ITEM${totalCount === 1 ? "" : "S"}</span>
            </div>
            <div style="padding:12px;">
              ${(compHtml || schedHtml) || `<div style="padding:18px 8px; text-align:center; font-family:var(--font-mono); font-size:11px; color:var(--text-secondary);">No tasks scheduled or logged for ${esc(vNice)}.</div>`}
            </div>
          `;
        } else if (filledSummaryEl) {
          const filledHours = [];
          for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
            const h = getHourFromLapIndex(lapIdx);
            const entries = getMinisectorEntries(h);
            const used = entries.reduce((sum, e) => sum + e.minutes, 0);
            if (used > 0) filledHours.push({ h, used, count: entries.length });
          }
          if (filledHours.length === 0) {
            filledSummaryEl.innerHTML = `<div class="circuit-filled-summary-head"><span>FILLED HOURS · 0/24</span><span>ALL 24H FREE</span></div>`;
          } else {
            const totalMins = filledHours.reduce((s, item) => s + item.used, 0);
            filledSummaryEl.innerHTML = `
              <div class="circuit-filled-summary-head">
                <span>FILLED HOURS · ${filledHours.length}/24</span>
                <span>${formatCardDuration(totalMins)} LOGGED</span>
              </div>
              <div class="circuit-filled-pills">
                ${filledHours.map(item => {
                  const pct = Math.min(100, Math.round((item.used / 60) * 100));
                  const barColor = item.used >= 60 ? "#ef4444" : "#22c55e";
                  return `
                    <button type="button" class="circuit-filled-pill ${item.h === selHour ? "is-selected" : ""} ${item.used >= 60 ? "is-full" : ""}" data-action="select-minisector" data-hour="${item.h}" title="Jump to ${formatHour12(item.h)}">
                      <span>${formatHour12(item.h)} · ${item.used}/60m</span>
                      <span class="circuit-filled-bar"><span style="width:${pct}%; background:${barColor};"></span></span>
                    </button>
                  `;
                }).join("")}
              </div>
            `;
          }
        }
        const secMeta = getSectorMeta(selHour);

        const sectorPillsEl = document.getElementById("circuitSectorPills");
        if (sectorPillsEl) {
          const sectorRanges = [[0, 7], [7, 14], [14, 24]];
          const sCounts = sectorRanges.map(([sStart, sEnd]) => {
            let count = 0;
            for (let offset = sStart; offset < sEnd; offset++) {
              const h = getHourFromLapIndex(offset);
              count += getMinisectorEntries(h).length;
            }
            return count;
          });
          sectorPillsEl.innerHTML = [
            { num: 1, start: 5, label: "AM", bg: "#EF1A2D", text: "#ffffff" },
            { num: 2, start: 12, label: "PM", bg: "#00AEEF", text: "#090a0d" },
            { num: 3, start: 19, label: "NIGHT", bg: "#FFD100", text: "#090a0d" }
          ].map(s => `
            <button
              type="button"
              class="circuit-sector-pill ${secMeta.num === s.num ? "active" : ""}"
              style="background:${s.bg}; color:${s.text};"
              data-action="select-minisector"
              data-hour="${s.start}"
            >${s.label}</button>
          `).join("");
        }

        const activeCircuit = getActiveCircuit();
        const legendEl = document.getElementById("circuitTyreLegend");
        if (legendEl) {
          const fmtMult = (m) => Number(m.toFixed(2)).toString();
          legendEl.innerHTML = `
            <span style="display:inline-flex; align-items:center; gap:5px;"><span style="width:9px; height:9px; border-radius:999px; border:2.5px solid #EF4444; display:inline-block;"></span>SOFTS (${fmtMult(getEffectiveTyreMult("SOFT"))}X)</span>
            <span style="display:inline-flex; align-items:center; gap:5px;"><span style="width:9px; height:9px; border-radius:999px; border:2.5px solid #FACC15; display:inline-block;"></span>MEDIUMS (${fmtMult(getEffectiveTyreMult("MEDIUM"))}X)</span>
            <span style="display:inline-flex; align-items:center; gap:5px;"><span style="width:9px; height:9px; border-radius:999px; border:2.5px solid #F8FAFC; display:inline-block;"></span>HARDS (${fmtMult(getEffectiveTyreMult("HARD"))}X)</span>
          `;
        }

        const pathEl = document.getElementById("f1CircuitTrackPath");
        const nodesWrap = document.getElementById("circuitMinisectorNodes");
        if (pathEl && nodesWrap && typeof pathEl.getTotalLength === "function") {
          pathEl.setAttribute("d", activeCircuit.path);
          const sfLineEl = document.getElementById("circuitStartFinishLine");
          if (sfLineEl && activeCircuit.sf) {
            sfLineEl.setAttribute("x1", activeCircuit.sf.x1);
            sfLineEl.setAttribute("y1", activeCircuit.sf.y1);
            sfLineEl.setAttribute("x2", activeCircuit.sf.x2);
            sfLineEl.setAttribute("y2", activeCircuit.sf.y2);
          }
          const totalLen = pathEl.getTotalLength();
          const seg1 = (totalLen * 7) / 24;
          const seg2 = (totalLen * 7) / 24;
          const seg3 = (totalLen * 10) / 24;
          const arc1 = document.getElementById("circuitSectorArc1");
          const arc2 = document.getElementById("circuitSectorArc2");
          const arc3 = document.getElementById("circuitSectorArc3");
          if (arc1) { arc1.setAttribute("d", activeCircuit.path); arc1.setAttribute("stroke-dasharray", `${seg1} ${totalLen}`); arc1.setAttribute("stroke-dashoffset", "0"); }
          if (arc2) { arc2.setAttribute("d", activeCircuit.path); arc2.setAttribute("stroke-dasharray", `${seg2} ${totalLen}`); arc2.setAttribute("stroke-dashoffset", `${-seg1}`); }
          if (arc3) { arc3.setAttribute("d", activeCircuit.path); arc3.setAttribute("stroke-dasharray", `${seg3} ${totalLen}`); arc3.setAttribute("stroke-dashoffset", `${-(seg1 + seg2)}`); }

          let nodesHtml = "";
          for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
            const h = getHourFromLapIndex(lapIdx);
            const pt = pathEl.getPointAtLength((totalLen * lapIdx) / 24);
            const isSel = h === selHour;
            const _tKeyN = state.activeDateKey || getLocalDateKey();
            const _vKeyN = window.circuitViewDateKey || _tKeyN;
            const _isTodayN = _vKeyN === _tKeyN;
            const entries = _isTodayN
              ? getMinisectorEntries(h)
              : (() => {
                  const sl = (state.daySpillover && Array.isArray(state.daySpillover[_vKeyN])) ? state.daySpillover[_vKeyN] : [];
                  const out = [];
                  sl.forEach(sp => {
                    if (!sp || !sp.taskId) return;
                    let rem = Math.max(0, Number(sp.minutes) || 0);
                    let sLap = getLapIndex(Number(sp.startHour) || 5);
                    for (let li = sLap; li < 24 && rem > 0; li++) {
                      const hr = getHourFromLapIndex(li);
                      const slice = Math.min(rem, 60);
                      if (hr === h) out.push({ taskId: sp.taskId, minutes: slice });
                      rem -= slice;
                    }
                  });
                  return out;
                })();
            const c = _isTodayN
              ? getMinisectorColor(h)
              : (() => {
                  const assigned = entries.map(e => state.tasks.find(t => t.id === e.taskId)).filter(Boolean);
                  if (!assigned.length) return { fill: "rgba(255,255,255,0.92)", stroke: "#64748b", text: "#0f172a" };
                  const primaryTask = assigned[0];
                  const modeKey = normalizeDriveMode(primaryTask.driveMode || primaryTask.category, primaryTask.tab);
                  const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
                  const textColor = modeKey === "CRUISE" ? "#0f172a" : "#ffffff";
                  return { fill: modeSpec.accent, stroke: "#ffffff", text: textColor };
                })();
            const count = entries.length;
            const usedMins = entries.reduce((sum, e) => sum + e.minutes, 0);
            const isPartial = usedMins > 0 && usedMins < 60;
            const isFull = usedMins >= 60;
            const freeMins = Math.max(0, 60 - usedMins);
            const taskNames = entries.map(e => {
              const tObj = state.tasks.find(t => t.id === e.taskId);
              return tObj ? `${tObj.title} (${e.minutes}m)` : `${e.minutes}m`;
            }).join(", ");
            const compKey = state.hours && state.hours[h];
            const compSpec = compKey && TYRE_COMPOUNDS[compKey];
            const r = isSel ? 11.5 : (count > 0 ? (isPartial ? 8.8 : 9.6) : 7.8);
            const fillGaugeR = r + 1.4;
            const fillGaugeColor = isFull ? "#ef4444" : "#22c55e";
            const tyreRingR = r + 4.0;
            const haloR = compSpec ? tyreRingR + 3.4 : r + 6.2;
            nodesHtml += `
              <g class="minisector-node-group" data-action="select-minisector" data-hour="${h}" aria-label="Minisector ${formatHour12(h)} · ${usedMins}/60m used">
                <title>${formatHour12(h)} · ${usedMins}m used · ${freeMins}m free${compSpec ? ` · ${compSpec.name}` : ""}${taskNames ? `\n${taskNames}` : ""}</title>
                ${isSel ? `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${haloR.toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.9" filter="url(#circuitGlow)" />` : ""}
                ${compSpec ? `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${tyreRingR.toFixed(1)}" fill="none" stroke="${compSpec.ringColor}" stroke-width="2.2" opacity="0.92" />` : ""}
                <circle class="ms-dot" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r}" fill="${c.fill}" stroke="${compSpec ? "#0f172a" : (isSel ? "#ffffff" : c.stroke)}" stroke-width="${compSpec ? 1.4 : (isSel ? 2.5 : 1.5)}" />
                ${buildFillArcSvg(pt.x, pt.y, fillGaugeR, usedMins, fillGaugeColor)}
                <text x="${pt.x.toFixed(1)}" y="${(pt.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" fill="${c.text}" font-family="'IBM Plex Mono', monospace" font-size="${isSel ? 8.5 : 7.5}" font-weight="800" style="pointer-events:none;">${h}</text>
              </g>
            `;
          }
          const _tKeyNow = state.activeDateKey || getLocalDateKey();
          const _vKeyNow = window.circuitViewDateKey || _tKeyNow;
          if (_vKeyNow === _tKeyNow) {
            nodesHtml += buildNowMarkerSvg(pathEl, totalLen);
          }
          nodesWrap.innerHTML = nodesHtml;
        }
        applyCircuitTransform();

        if (filledSummaryEl) filledSummaryEl.style.display = "none";
        const drawer = document.getElementById("circuitMinisectorDrawer");
        if (drawer) {
          drawer.style.display = "block";
          const fmtShortHour = h => {
            const mod = ((h % 24) + 24) % 24;
            if (mod === 0) return "12 AM";
            if (mod === 12) return "12 PM";
            return mod < 12 ? `${mod} AM` : `${mod - 12} PM`;
          };
          const lapHours = Array.from({ length: 24 }, (_, idx) => (5 + idx) % 24);
          let totalUsedHours = 0;
          const items = [];
          let gapStart = null;
          let gapLen = 0;

          const flushGap = () => {
            if (gapLen <= 0 || gapStart === null) return;
            const endHr = (gapStart + gapLen) % 24;
            const rangeLabel = gapLen === 1
              ? fmtShortHour(gapStart)
              : `${fmtShortHour(gapStart)} – ${fmtShortHour(endHr)}`;
            items.push(`
              <div class="day-timeline-gap">
                <span>${rangeLabel}</span>
                <span class="day-timeline-gap-hint">${gapLen === 24 ? "OPEN · 24H" : `${gapLen}H OPEN`}</span>
              </div>
            `);
            gapStart = null;
            gapLen = 0;
          };

          const _todayKeyDr = state.activeDateKey || getLocalDateKey();
          const _viewKeyDr = window.circuitViewDateKey || _todayKeyDr;
          const _isTodayDr = _viewKeyDr === _todayKeyDr;

          if (!_isTodayDr) {
            const viewHours = Array.from({ length: 24 }, () => []);
            const spillList = (state.daySpillover && Array.isArray(state.daySpillover[_viewKeyDr])) ? state.daySpillover[_viewKeyDr] : [];
            spillList.forEach(sp => {
              if (!sp || !sp.taskId) return;
              let rem = Math.max(0, Number(sp.minutes) || 0);
              let startLap = getLapIndex(Number(sp.startHour) || 5);
              for (let lapIdx = startLap; lapIdx < 24 && rem > 0; lapIdx++) {
                const hr = getHourFromLapIndex(lapIdx);
                const slice = Math.min(rem, 60);
                viewHours[hr].push({ taskId: sp.taskId, minutes: slice, isSpillover: true });
                rem -= slice;
              }
            });

            lapHours.forEach(hr => {
              const entries = viewHours[hr];
              if (!entries.length) {
                if (gapStart === null) gapStart = hr;
                gapLen += 1;
                return;
              }
              flushGap();
              totalUsedHours += 1;
              entries.forEach(entry => {
                const t = state.tasks.find(x => x.id === entry.taskId);
                if (!t) return;
                const cardHtml = buildCardHtml(t, hr, { showSessionTitle: true });
                items.push(`
                  <div class="day-timeline-row is-card-row" data-hour="${hr}">
                    <span class="day-timeline-time">${fmtShortHour(hr)}</span>
                    <div class="day-timeline-card-wrap">
                      ${cardHtml}
                    </div>
                  </div>
                `);
              });
            });
            flushGap();

            // Repeating tasks scheduled for this weekday (excluding ones already shown via overnight spillover)
            const [vy, vm, vd] = _viewKeyDr.split("-").map(Number);
            const vDt = new Date(vy, vm - 1, vd);
            const dowKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
            const dowKey = dowKeys[vDt.getDay()];
            const spillIds = new Set(spillList.map(x => x && x.taskId).filter(Boolean));
            const repTasks = (state.tasks || []).filter(t => {
              if (spillIds.has(t.id)) return false;
              if (!t.repeat || typeof t.repeat !== "object") return false;
              if (t.repeat.freq === "daily") return true;
              if (t.repeat.freq === "weekdays") return ["mon","tue","wed","thu","fri"].includes(dowKey);
              return Array.isArray(t.repeat.days) && t.repeat.days.includes(dowKey);
            });
            if (repTasks.length) {
              items.push(`<div class="day-timeline-gap" style="margin-top:8px;"><span>REPEATING</span><span class="day-timeline-gap-hint">${repTasks.length} CARD${repTasks.length === 1 ? "" : "S"}</span></div>`);
              repTasks.forEach((rt, idx) => {
                items.push(`
                  <div class="day-timeline-row is-card-row">
                    <span class="day-timeline-time">↻</span>
                    <div class="day-timeline-card-wrap">${buildCardHtml(rt, idx, { showSessionTitle: true })}</div>
                  </div>
                `);
              });
            }

            // Completed tasks logged on this date in raceHistory
            const histLog = state.raceHistory && state.raceHistory[_viewKeyDr];
            const compList = (histLog && Array.isArray(histLog.completedTasks)) ? histLog.completedTasks : [];
            if (compList.length) {
              items.push(`<div class="day-timeline-gap" style="margin-top:8px;"><span>COMPLETED</span><span class="day-timeline-gap-hint">${compList.length} DONE</span></div>`);
              compList.forEach((ct, idx) => {
                const found = (state.tasks || []).find(x => (ct.id && x.id === ct.id) || x.title === ct.title);
                const inner = found
                  ? buildCardHtml(found, idx, { showSessionTitle: true })
                  : `<div class="cal-schedule-row"><span>${esc(ct.emoji || "🏁")} <strong>${esc(ct.sessionTitle || ct.title)}</strong></span></div>`;
                items.push(`
                  <div class="day-timeline-row is-card-row">
                    <span class="day-timeline-time">✓</span>
                    <div class="day-timeline-card-wrap is-task-done">${inner}</div>
                  </div>
                `);
              });
            }

            drawer.innerHTML = `
              <div class="circuit-drawer-head">
                <span class="mono-kicker">TIMELINE</span>
                <span class="mono-kicker">${totalUsedHours}/24H</span>
              </div>
              <div class="day-timeline-list">${items.join("")}</div>
            `;
            return;
          }

          const queueIds = ensurePitQueue();
          const _vKeyAny = window.circuitViewDateKey || (state.activeDateKey || getLocalDateKey());
          const [_ay, _am, _ad] = _vKeyAny.split("-").map(Number);
          const _anyDayKey = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][new Date(_ay, _am - 1, _ad).getDay()];
          state.tasks.forEach(t => {
            if (!t || !Array.isArray(t.schedules)) return;
            const matchesAnytime = t.schedules.some(sc => {
              if (!sc || (!sc.anytime && sc.startHour !== null && sc.startHour !== undefined)) return false;
              const fq = sc.freq || "none";
              const ds = Array.isArray(sc.days) ? sc.days : [];
              if (fq === "daily" || ds.length === 7) return true;
              if (fq === "weekdays") return ["mon", "tue", "wed", "thu", "fri"].includes(_anyDayKey);
              if (ds.includes(_anyDayKey)) return true;
              return fq === "none" && _vKeyAny === (state.activeDateKey || getLocalDateKey());
            });
            if (!matchesAnytime) return;
            const isDone = Boolean(t.completed);
            const cardHtml = buildCardHtml(t, 0, { showSessionTitle: true });
            items.push(`
              <div class="day-timeline-row is-card-row is-anytime-row" data-task-id="${esc(t.id)}">
                <span class="day-timeline-time is-queue-time">ANY</span>
                <div class="day-timeline-card-wrap${isDone ? " is-task-done" : ""}">
                  ${cardHtml}
                  <div class="day-timeline-card-actions">
                    <button type="button" class="day-timeline-card-btn is-icon is-check${isDone ? " is-done" : ""}" data-action="timeline-quick-toggle-done" data-task-id="${esc(t.id)}" aria-label="${isDone ? "Mark to-do" : "Mark finished"}" title="${isDone ? "Mark to-do" : "Mark finished"}">✓</button>
                    <button type="button" class="day-timeline-card-btn is-icon" data-action="launch-task-hud" data-task-id="${esc(t.id)}" aria-label="Start task" title="Start">▶</button>
                  </div>
                </div>
              </div>
            `);
          });

          queueIds.forEach((qId, qIdx) => {
            const t = state.tasks.find(x => x.id === qId);
            if (!t) return;
            const mk = normalizeDriveMode(t.driveMode || t.category, t.tab);
            const sp = DRIVE_MODE_SPECS[mk] || DRIVE_MODE_SPECS.CRUISE;
            const isDone = Boolean(t.completed);
            const durLabel = formatCardDuration(t.minutes);
            const cardHtml = buildCardHtml(t, qIdx, { showSessionTitle: true });
            items.push(`
              <div class="day-timeline-row is-queue-row is-card-row" data-task-id="${esc(t.id)}" data-queue-idx="${qIdx}" title="Hold and drag to reorder">
                <span class="day-timeline-time is-queue-time">--</span>
                <div class="day-timeline-card-wrap${isDone ? " is-task-done" : ""}">
                  ${cardHtml}
                  <div class="day-timeline-card-actions">
                    <button type="button" class="day-timeline-card-btn is-icon is-check${isDone ? " is-done" : ""}" data-action="timeline-quick-toggle-done" data-task-id="${esc(t.id)}" aria-label="${isDone ? "Mark to-do" : "Mark finished"}" title="${isDone ? "Mark to-do" : "Mark finished"}">✓</button>
                    <button type="button" class="day-timeline-card-btn is-icon" data-action="pit-queue-launch" data-task-id="${esc(t.id)}" aria-label="Start task" title="Start">▶</button>
                  </div>
                  <button type="button" class="day-timeline-card-corner-rm" data-action="pit-queue-remove" data-task-id="${esc(t.id)}" aria-label="Remove from queue" title="Remove">✕</button>
                </div>
              </div>
            `);
          });

          lapHours.forEach(hr => {
            const entries = getMinisectorEntries(hr);
            const pendingUndo = window._timelineRemovedSlot && window._timelineRemovedSlot.hour === hr
              ? window._timelineRemovedSlot
              : null;
            if (!entries.length && !pendingUndo) {
              if (gapStart === null) gapStart = hr;
              gapLen += 1;
              return;
            }
            if (!entries.length && pendingUndo) {
              flushGap();
              items.push(`
                <div class="day-timeline-row is-undo-row">
                  <span class="day-timeline-time">${fmtShortHour(hr)}</span>
                  <div class="day-timeline-undo-strip">
                    <span class="day-timeline-undo-label">${esc(pendingUndo.title)} removed</span>
                    <button type="button" class="day-timeline-undo-btn" data-action="undo-timeline-remove">UNDO</button>
                  </div>
                </div>
              `);
              return;
            }
            flushGap();
            totalUsedHours += 1;
            const totalMin = entries.reduce((sum, e) => sum + e.minutes, 0);
            entries.forEach(entry => {
              const t = state.tasks.find(x => x.id === entry.taskId);
              if (!t) return;
              const mk = normalizeDriveMode(t.driveMode || t.category, t.tab);
              const sp = DRIVE_MODE_SPECS[mk] || DRIVE_MODE_SPECS.CRUISE;
              const isDone = Boolean(entry.completed || entry.status === "done" || t.completed);
              const durLabel = entry.minutes >= 60
                ? `${Math.floor(entry.minutes / 60)}h${entry.minutes % 60 ? ` ${entry.minutes % 60}m` : ""}`
                : `${entry.minutes}m`;
              const cardHtml = buildCardHtml(t, hr, { showSessionTitle: true });
              items.push(`
                <div class="day-timeline-row is-card-row ${hr === selHour ? "is-selected" : ""}" data-action="select-minisector-hour" data-hour="${hr}">
                  <span class="day-timeline-time">${fmtShortHour(hr)}</span>
                  <div class="day-timeline-card-wrap${isDone ? " is-task-done" : ""}">
                    ${cardHtml}
                    <div class="day-timeline-card-actions">
                      <button type="button" class="day-timeline-card-btn is-icon is-check${isDone ? " is-done" : ""}" data-action="timeline-quick-toggle-done" data-task-id="${esc(t.id)}" aria-label="${isDone ? "Mark to-do" : "Mark finished"}" title="${isDone ? "Mark to-do" : "Mark finished"}">✓</button>
                      <button type="button" class="day-timeline-card-btn is-icon" data-action="launch-task-hud" data-task-id="${esc(t.id)}" aria-label="Start task" title="Start">▶</button>
                    </div>
                    <button type="button" class="day-timeline-card-corner-rm" data-action="unassign-minisector-task" data-hour="${hr}" data-task-id="${esc(t.id)}" aria-label="Remove task from schedule" title="Remove">✕</button>
                  </div>
                </div>
              `);
            });
          });
          flushGap();

          drawer.innerHTML = `
            <div class="day-timeline-panel">
              <div class="day-timeline-head">
                <span class="mono-kicker" style="font-weight:800;">TIMELINE</span>
                <span class="mono-kicker">${totalUsedHours}/24H</span>
              </div>
              <div class="day-timeline-list">${items.join("")}</div>
            </div>
          `;
          if (typeof bindPitQueueDrag === "function") bindPitQueueDrag(drawer);
        }
      }

