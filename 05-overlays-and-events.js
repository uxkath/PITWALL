      function closeCircuitSlotOverlay() {
        GameSfx.panelClose();
        activeCircuitSlotTaskId = null;
        if (slotOverlayState) {
          slotOverlayState.step = "overview";
          slotOverlayState.wizStep = 1;
          slotOverlayState.flipped = false;
          slotOverlayState.playUnstack = false;
          slotOverlayState.confirmDelete = false;
        }
        const el = document.getElementById("circuitSlotBackdrop");
        if (el) el.classList.remove("open");
      }

      let activeActualTimeTaskId = null;

      function renderCircuitSlotSvgNodes(task, taskColor, taskTextColor) {
        const pathEl = document.getElementById("circuitSlotTrackPath");
        const nodesWrap = document.getElementById("circuitSlotNodes");
        if (!pathEl || !nodesWrap || typeof pathEl.getTotalLength !== "function") return;
        const activeCircuit = getActiveCircuit();
        pathEl.setAttribute("d", activeCircuit.path);
        const totalLen = pathEl.getTotalLength();
        const seg1 = (totalLen * 7) / 24;
        const seg2 = (totalLen * 7) / 24;
        const seg3 = (totalLen * 10) / 24;
        const arc1 = document.getElementById("circuitSlotSector1");
        const arc2 = document.getElementById("circuitSlotSector2");
        const arc3 = document.getElementById("circuitSlotSector3");
        if (arc1) { arc1.setAttribute("d", activeCircuit.path); arc1.setAttribute("stroke-dasharray", `${seg1} ${totalLen}`); arc1.setAttribute("stroke-dashoffset", "0"); }
        if (arc2) { arc2.setAttribute("d", activeCircuit.path); arc2.setAttribute("stroke-dasharray", `${seg2} ${totalLen}`); arc2.setAttribute("stroke-dashoffset", `${-seg1}`); }
        if (arc3) { arc3.setAttribute("d", activeCircuit.path); arc3.setAttribute("stroke-dasharray", `${seg3} ${totalLen}`); arc3.setAttribute("stroke-dashoffset", `${-(seg1 + seg2)}`); }

        const assignedSet = new Set(getTaskAssignedHours(task.id));
        let nodesHtml = "";
        for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
          const h = getHourFromLapIndex(lapIdx);
          const pt = pathEl.getPointAtLength((totalLen * lapIdx) / 24);
          const isTaskHere = assignedSet.has(h);
          const c = getMinisectorColor(h);
          const entries = getMinisectorEntries(h);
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
          const r = isTaskHere ? 11.5 : (count > 0 ? (isPartial ? 8.8 : 9.6) : 8.2);
          const fillGaugeR = r + 1.4;
          const fillGaugeColor = isFull ? "#ef4444" : "#22c55e";
          const tyreRingR = r + 4.0;
          const haloR = compSpec ? tyreRingR + 3.4 : r + 5.8;
          const nodeFill = isTaskHere ? (taskColor || "#22d3ee") : c.fill;
          const nodeText = isTaskHere ? (taskTextColor || "#090a0d") : c.text;
          const nodeStroke = isTaskHere ? "#ffffff" : (compSpec ? "#0f172a" : c.stroke);
          const nodeStrokeW = isTaskHere ? 2.4 : (compSpec ? 1.4 : 1.5);
          nodesHtml += `
            <g class="minisector-node-group" data-action="circuit-slot-pick-hour" data-hour="${h}" data-task-id="${esc(task.id)}" style="cursor:pointer;" role="button" tabindex="0" aria-label="Place task at ${formatHour12(h)} · ${usedMins}/60m used">
              <title>${formatHour12(h)} · ${usedMins}m used · ${freeMins}m free${compSpec ? ` · ${compSpec.name}` : ""}${taskNames ? `
${taskNames}` : ""}</title>
              ${isTaskHere ? `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${haloR.toFixed(1)}" fill="none" stroke="#ffffff" stroke-width="1.8" opacity="0.92" filter="url(#circuitSlotGlow)" />` : ""}
              ${compSpec ? `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${tyreRingR.toFixed(1)}" fill="none" stroke="${compSpec.ringColor}" stroke-width="2.2" opacity="0.92" />` : ""}
              <circle class="ms-dot" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${r}" fill="${nodeFill}" stroke="${nodeStroke}" stroke-width="${nodeStrokeW}" />
              ${buildFillArcSvg(pt.x, pt.y, fillGaugeR, usedMins, fillGaugeColor)}
              <text x="${pt.x.toFixed(1)}" y="${(pt.y + 0.5).toFixed(1)}" text-anchor="middle" dominant-baseline="central" fill="${nodeText}" font-family="'IBM Plex Mono', monospace" font-size="${isTaskHere ? 8.5 : 7.5}" font-weight="800" style="pointer-events:none;">${h}</text>
            </g>
          `;
        }
        nodesHtml += buildNowMarkerSvg(pathEl, totalLen);
        nodesWrap.innerHTML = nodesHtml;
      }

      function slotTaskAtHour(taskId, startHour, durationMinutes, replaceExisting) {
        if (replaceExisting) {
          for (let h = 0; h < 24; h++) {
            if (Array.isArray(state.minisectors[h])) {
              state.minisectors[h] = getMinisectorEntries(h).filter(e => e.taskId !== taskId);
            }
          }
        }
        let remaining = Math.max(1, Math.round(Number(durationMinutes) || 30));
        const startLapIdx = getLapIndex(startHour);
        let addedCount = 0;
        let lastHour = startHour;
        for (let lapIdx = startLapIdx; lapIdx < 24 && remaining > 0; lapIdx++) {
          const targetHour = getHourFromLapIndex(lapIdx);
          const existing = getMinisectorEntries(targetHour);
          const used = existing.reduce((sum, e) => sum + e.minutes, 0);
          const free = Math.max(0, 60 - used);
          if (free > 0 && !existing.some(e => e.taskId === taskId)) {
            const slice = Math.min(remaining, free);
            state.minisectors[targetHour] = [...existing, { taskId, minutes: slice }];
            remaining -= slice;
            lastHour = targetHour;
            addedCount += 1;
          }
        }
        if (remaining > 0) {
          recordDaySpillover(taskId, remaining, 5);
        } else if (state.daySpillover && typeof state.daySpillover === "object") {
          const tmrKey = getNextDateKey();
          if (Array.isArray(state.daySpillover[tmrKey])) {
            state.daySpillover[tmrKey] = state.daySpillover[tmrKey].filter(x => x && x.taskId !== taskId);
          }
        }
        return { addedCount, lastHour, spilloverMins: remaining };
      }

      function getNextDateKey(baseKey) {
        const k = baseKey || state.activeDateKey || getLocalDateKey();
        const [y, m, d] = k.split("-").map(Number);
        const dt = new Date(y, m - 1, d + 1);
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      }
      function recordDaySpillover(taskId, mins, startHour) {
        if (!state.daySpillover || typeof state.daySpillover !== "object") state.daySpillover = {};
        const tmrKey = getNextDateKey();
        if (!Array.isArray(state.daySpillover[tmrKey])) state.daySpillover[tmrKey] = [];
        // Replace existing entry for same task on tomorrow
        state.daySpillover[tmrKey] = state.daySpillover[tmrKey].filter(x => x && x.taskId !== taskId);
        if (mins > 0) {
          state.daySpillover[tmrKey].push({ taskId, minutes: mins, startHour: 5 });
        }
      }

      function computeHourPreviewTelemetry(task, startHour, actualMinutes) {
        const scaled = getTaskScaledTelemetry(task, actualMinutes);
        const mins = Math.max(1, Math.round(Number(actualMinutes) || 30));
        let remaining = mins;
        let weighted = 0;
        let counted = 0;
        const startLapIdx = getLapIndex(startHour);
        for (let lapIdx = startLapIdx; lapIdx < 24 && remaining > 0; lapIdx++) {
          const h = getHourFromLapIndex(lapIdx);
          const slice = Math.min(remaining, 60);
          const compKey = state.hours && state.hours[h];
          const mult = compKey ? getEffectiveTyreMult(compKey) : 1.0;
          weighted += slice * mult;
          counted += slice;
          remaining -= slice;
        }
        const avgMult = counted > 0 ? weighted / counted : 1.0;
        const pts = scaled.points > 0 ? Math.max(1, Math.round(scaled.points * avgMult)) : 0;
        return { points: pts, ersDelta: scaled.ersDelta, mult: avgMult };
      }

      function updateActualTimePreview() {
        const task = state.tasks.find(t => t.id === activeActualTimeTaskId);
        if (!task) return;
        const minsEl = document.getElementById("actualTimeMinsInput");
        const hourEl = document.getElementById("actualTimeHourSelect");
        const prevEl = document.getElementById("actualTimePreview");
        if (!minsEl || !hourEl || !prevEl) return;
        const mins = Math.max(1, Math.min(1440, Number(minsEl.value) || 30));
        const hour = Math.max(0, Math.min(23, Number(hourEl.value) || 0));
        const res = computeHourPreviewTelemetry(task, hour, mins);
        const compKey = state.hours && state.hours[hour];
        const compName = compKey && TYRE_COMPOUNDS[compKey] ? TYRE_COMPOUNDS[compKey].name.toUpperCase() : "NO TYRE";
        const ersSign = res.ersDelta >= 0 ? "+" : "";
        prevEl.innerHTML = `${res.points > 0 ? `+${res.points} XP · ` : ""}${ersSign}${res.ersDelta}% ENERGY <span style="opacity:0.7;">(${compName} ${Number(res.mult.toFixed(2))}X)</span>`;
      }

      function openActualTimeModal(taskId, suggestedMinutes, suggestedHour) {
        const task = state.tasks.find(t => t.id === taskId);
        if (!task) return;
        activeActualTimeTaskId = task.id;
        const assignedHours = getTaskAssignedHours(task.id);
        const defaultHour = (suggestedHour !== undefined && suggestedHour !== null)
          ? Number(suggestedHour)
          : (assignedHours.length ? assignedHours[0] : new Date().getHours());
        const defaultMins = (suggestedMinutes !== undefined && suggestedMinutes !== null)
          ? Math.max(1, Math.round(suggestedMinutes))
          : Math.max(5, Number(task.actualMinutes || task.minutes) || 30);

        const hourOptions = Array.from({ length: 24 }, (_, idx) => {
          const h = getHourFromLapIndex(idx);
          const compKey = state.hours && state.hours[h];
          const compLabel = compKey && TYRE_COMPOUNDS[compKey] ? ` · ${TYRE_COMPOUNDS[compKey].code}` : "";
          return `<option value="${h}" ${h === defaultHour ? "selected" : ""}>${formatHour12(h)}${compLabel}</option>`;
        }).join("");

        const card = document.getElementById("actualTimeModalCard");
        if (!card) return;
        card.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px;">
            <div>
              <div class="mono-kicker" style="color:#94a3b8;">LOG COMPLETED STINT</div>
              <h3 id="actualTimeTitle" style="margin:2px 0 0; font-family:var(--font-display); font-size:18px; font-weight:700; color:#f8fafc;">${esc(task.emoji || "🏁")} ${esc(task.title)}</h3>
            </div>
            <button type="button" class="btn-hud btn-hud-sm" data-action="close-actual-time">✕</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:12px;">
            <div>
              <label class="mono-kicker" style="display:block; margin-bottom:4px; color:#cbd5e1;">ACTUAL DURATION (MINUTES)</label>
              <div style="display:flex; gap:6px; align-items:center;">
                <button type="button" class="btn-hud btn-hud-sm" data-action="actual-time-nudge" data-delta="-5">-5M</button>
                <input type="number" id="actualTimeMinsInput" class="hud-input" min="1" max="1440" value="${defaultMins}" style="text-align:center; font-family:var(--font-mono); font-weight:700;" />
                <button type="button" class="btn-hud btn-hud-sm" data-action="actual-time-nudge" data-delta="5">+5M</button>
                <button type="button" class="btn-hud btn-hud-sm" data-action="actual-time-nudge" data-delta="15">+15M</button>
              </div>
            </div>

            <div>
              <label class="mono-kicker" style="display:block; margin-bottom:4px; color:#cbd5e1;">START HOUR ON TIME CIRCUIT (PAST OR NOW)</label>
              <select id="actualTimeHourSelect" class="hud-input" style="font-family:var(--font-mono); font-weight:700;">${hourOptions}</select>
            </div>

            <label style="display:flex; align-items:center; gap:8px; font-size:12px; color:#cbd5e1; cursor:pointer;">
              <input type="checkbox" id="actualTimeSlotCircuit" checked style="accent-color:var(--team-color);" />
              <span>Place / update on Time Circuit at this hour</span>
            </label>

            <div style="padding:10px 12px; border-radius:10px; background:rgba(30,41,59,0.75); border:1px solid rgba(148,163,184,0.22); text-align:center;">
              <div class="mono-kicker" style="color:#94a3b8; font-size:9.5px; margin-bottom:2px;">ESTIMATED RECORD IMPACT</div>
              <div id="actualTimePreview" style="font-family:var(--font-mono); font-size:13px; font-weight:700; color:#38bdf8;"></div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:8px;">
              <button type="button" class="btn-hud btn-hud-sm" data-action="close-actual-time">CANCEL</button>
              <button type="button" class="btn-hud btn-hud-sm btn-hud-accent" data-action="confirm-actual-time">MARK DONE</button>
            </div>
          </div>
        `;

        const minsInput = document.getElementById("actualTimeMinsInput");
        const hourSelect = document.getElementById("actualTimeHourSelect");
        if (minsInput) minsInput.addEventListener("input", updateActualTimePreview);
        if (hourSelect) hourSelect.addEventListener("change", updateActualTimePreview);
        updateActualTimePreview();

        document.getElementById("actualTimeBackdrop").classList.add("open");
      }

      function closeActualTimeModal() {
        activeActualTimeTaskId = null;
        const el = document.getElementById("actualTimeBackdrop");
        if (el) el.classList.remove("open");
      }

      let currentRadioOverride = null;
      let lastAutoRadioAt = 0;
      let lastAutoRadioKey = "";

      function buildContextualRadioMessage(eventType, task) {
        const driver = getDriver();
        const engName = (driver.engineer || "PITWALL").split(" ").pop();
        const taskTitle = task && task.title ? task.title.toUpperCase() : "THIS STINT";
        const modeKey = task ? normalizeDriveMode(task.driveMode || task.category, task.tab) : "CRUISE";
        const isRecharge = task && (task.tab === "RECHARGE" || modeKey === "FUEL" || modeKey === "PREP" || modeKey === "COOLDOWN" || modeKey === "MEDIA");

        const p = {
          verstappen: {
            startEng: `${engName}: MAX, LIGHTS OUT ON "${taskTitle}". ${isRecharge ? "RECHARGE LAP—ACTUALLY REST PROPERLY." : "CLEAR AIR, NO DISTRACTIONS, ATTACK THE CORE."}`,
            startDrv: isRecharge ? "FINE, RECHARGING THE ****ING BATTERY. DON'T BOTHER ME." : "COPY GP. HEAD DOWN, THIS ****ING TASK IS DONE.",
            completeEng: `${engName}: CHEQUERED FLAG ON "${taskTitle}"! MEGA STINT, MAX.`,
            completeDrv: "SIMPLY LOVELY! CLEAN EXECUTION, ZERO ****ING WASTED TIME.",
            vscEng: `${engName}: VSC DEPLOYED. HOLD YOUR LAP, STEP BACK AND BREATHE.`,
            vscDrv: "UGHH, VSC?! FINE, QUICK RESET THEN BACK TO FULL PUSH."
          },
          leclerc: {
            startEng: `${engName}: CHARLES, GREEN LIGHT FOR "${taskTitle}". TRUST YOUR PACE AND BREATHE.`,
            startDrv: "OKAY BRYAN, NO OVERTHINKING THIS TIME. I'M LOCKED IN.",
            completeEng: `${engName}: P1 ON "${taskTitle}", CHARLES! BRILLIANT FOCUS.`,
            completeDrv: "YES! FINALLY CLEAN EXECUTION—THANK YOU FOR KEEPING ME CALM, BRYAN.",
            vscEng: `${engName}: VSC OUT, CHARLES. FREEZE THE CLOCK, TAKE A SIP OF WATER.`,
            vscDrv: "COPY BRYAN. GOOD MOMENT TO RESET MY HEAD BEFORE PUSHING AGAIN."
          },
          russell: {
            startEng: `${engName}: GEORGE, COMMENCING "${taskTitle}". PROTECT YOUR FOCUS CORRIDOR.`,
            startDrv: "SPLENDID, MARCUS. SILENCING DISTRACTIONS AND EXECUTING WITH PRECISION.",
            completeEng: `${engName}: TEXTBOOK FINISH ON "${taskTitle}", GEORGE. WELL MANAGED.`,
            completeDrv: "EXCELLENT NEWS, MARCUS. THAT FELT REMARKABLY COMPOSED.",
            vscEng: `${engName}: VIRTUAL SAFETY CAR—A PRIME OPPORTUNITY FOR A BRIEF MENTAL RESET.`,
            vscDrv: "INDEED, MARCUS. RECALIBRATING BEFORE WE RESUME FULL PACE."
          },
          antonelli: {
            startEng: `${engName}: KIMI, "${taskTitle}" IS LIVE! ONE SECTOR AT A TIME, SMOOTH RHYTHM.`,
            startDrv: "COPY BONO! EYES ON THE APEX, LET'S BUILD MOMENTUM!",
            completeEng: `${engName}: MEGA JOB ON "${taskTitle}", KIMI! GREAT DISCIPLINE.`,
            completeDrv: "LET'S GO BONO!! WHAT'S NEXT ON THE STRATEGY BOARD?",
            vscEng: `${engName}: VSC DEPLOYED, KIMI. KEEP THE TYRES WARM AND REST YOUR EYES.`,
            vscDrv: "ROGER BONO, TAKING A QUICK BREATHER NOW!"
          },
          hamilton: {
            startEng: `${engName}: LEWIS, DIALING INTO "${taskTitle}". SMOOTH FLOW, ZERO RUSH.`,
            startDrv: "COPY RICCARDO. TUNING OUT THE NOISE, FINDING MY GROOVE.",
            completeEng: `${engName}: BEAUTIFUL STINT ON "${taskTitle}", LEWIS. PURE COMPOSURE.`,
            completeDrv: "GRATEFUL FOR THE FLOW TODAY, RICCARDO. ONWARD.",
            vscEng: `${engName}: VSC DEPLOYED. USE THIS PAUSE TO STRETCH AND HYDRATE.`,
            vscDrv: "APPRECIATE THAT, RICCARDO. TAKING A CALM BREATH."
          },
          norris: {
            startEng: `${engName}: LANDO, "${taskTitle}" IS GREEN! JUST NAIL THE FIRST FIVE MINUTES.`,
            startDrv: "COPY WILL! NO SCROLLING, ACTUALLY DOING THE THING NOW.",
            completeEng: `${engName}: BOOM! "${taskTitle}" IS OFF THE BOARD, LANDO.`,
            completeDrv: "HAHA LET'S GO!! THAT FELT WAY BETTER ONCE I GOT ROLLING.",
            vscEng: `${engName}: VSC OUT, LANDO. QUICK RESET—DON'T LOSE YOUR PLACE.`,
            vscDrv: "ROGER WILL, STRETCHING FOR A SEC AND STAYING READY."
          },
          piastri: {
            startEng: `${engName}: OSCAR, "${taskTitle}" IS LIVE. CALM AND METHODICAL.`,
            startDrv: "ROGER TOM. NO DRAMA, STARTING NOW.",
            completeEng: `${engName}: "${taskTitle}" COMPLETE, OSCAR. CLINICAL WORK.`,
            completeDrv: "UNDERSTOOD. BANKING THE XP AND MOVING ON.",
            vscEng: `${engName}: VSC DEPLOYED. CLOCKS FROZEN, TAKE A BREATHER.`,
            vscDrv: "COPY TOM. STANDING BY."
          },
          hadjar: {
            startEng: `${engName}: ISACK, ATTACK "${taskTitle}" WITH CLEAN PRECISION!`,
            startDrv: "COPY PIERRE! FULL FOCUS, NO HESITATION.",
            completeEng: `${engName}: YES ISACK! "${taskTitle}" CLEARED WITH REAL PACE.`,
            completeDrv: "BOOM! THAT'S HOW WE CLEAR A SECTOR!",
            vscEng: `${engName}: VSC OUT, ISACK. HOLD FIRE AND RECOVER YOUR BREATH.`,
            vscDrv: "ROGER PIERRE, HOLDING POSITION."
          }
        }[driver.id] || null;

        if (!p) return null;
        if (eventType === "task_complete") return { eng: p.completeEng, drv: p.completeDrv };
        if (eventType === "vsc_on") return { eng: p.vscEng, drv: p.vscDrv };
        return { eng: p.startEng, drv: p.startDrv };
      }

      let pendingAutoRadio = null;
      function flushPendingAutoRadio() {
        if (!pendingAutoRadio) return;
        if (document.querySelector(".modal-backdrop.open")) return;
        const next = pendingAutoRadio;
        pendingAutoRadio = null;
        triggerAutoRadio(next.eventType, next.task, next.forceOpen);
      }

      if (typeof MutationObserver !== "undefined") {
        let radioObserverBound = false;
        const bindRadioModalObserver = () => {
          if (radioObserverBound) return;
          const backdrops = document.querySelectorAll(".modal-backdrop");
          if (!backdrops.length) return;
          radioObserverBound = true;
          const obs = new MutationObserver(() => {
            if (!document.querySelector(".modal-backdrop.open") && pendingAutoRadio) {
              setTimeout(flushPendingAutoRadio, 220);
            }
          });
          backdrops.forEach(b => obs.observe(b, { attributes: true, attributeFilter: ["class"] }));
        };
        if (document.readyState === "loading") {
          document.addEventListener("DOMContentLoaded", bindRadioModalObserver);
        } else {
          bindRadioModalObserver();
        }
      }

      function triggerAutoRadio(eventType, task, forceOpen = false) {
        if (document.querySelector(".modal-backdrop.open")) {
          pendingAutoRadio = { eventType, task, forceOpen };
          return;
        }
        const now = Date.now();
        const key = `${eventType}:${task ? task.id : "none"}`;
        const cooldown = forceOpen ? 12000 : 45000;
        if (now - lastAutoRadioAt < cooldown && lastAutoRadioKey === key) return;
        if (!forceOpen && now - lastAutoRadioAt < 45000) return;

        const contextual = buildContextualRadioMessage(eventType, task);
        if (!contextual) return;

        lastAutoRadioAt = now;
        lastAutoRadioKey = key;
        currentRadioOverride = contextual;

        const wasMinimized = state.radioMinimized;
        if (wasMinimized) {
          state.radioMinimized = false;
          saveState();
          renderTeamRadio(true, "expand");
        } else {
          renderTeamRadio(true, null);
        }
        GameSfx.radioPing();
      }

      function renderTeamRadio(animatePulse, transitionMode) {
        const team = getTeam();
        const driver = getDriver();
        const scripts = RADIO_SCRIPTS[driver.id] || RADIO_SCRIPTS.antonelli;
        const msg = currentRadioOverride || scripts[state.radioIndex % scripts.length];

        const pill = document.getElementById("radioMinimizedPill");
        const card = document.getElementById("teamRadioBox");

        pill.style.display = state.radioMinimized ? "inline-flex" : "none";
        card.style.display = state.radioMinimized ? "none" : "flex";

        clearTimeout(radioModeTimer);
        if (transitionMode === "expand" && !state.radioMinimized) {
          card.classList.remove("is-expanding");
          void card.offsetWidth;
          card.classList.add("is-expanding");
          radioModeTimer = setTimeout(() => {
            card.classList.remove("is-expanding");
          }, 360);
        } else if (transitionMode === "minimize" && state.radioMinimized) {
          pill.classList.remove("is-returning");
          void pill.offsetWidth;
          pill.classList.add("is-returning");
          radioModeTimer = setTimeout(() => {
            pill.classList.remove("is-returning");
          }, 280);
        }

        const numStr = String(driver.number || 12);
        document.getElementById("radioPillNumber").textContent = numStr;
        document.getElementById("radioPillDriver").textContent = driver.lastName;
        document.getElementById("radioDriverNumber").textContent = numStr;
        document.getElementById("radioDriverSurname").textContent = driver.lastName;
        document.getElementById("radioTeamCrest").innerHTML = `
          <img src="${esc(team.logoUrl)}" alt="${esc(team.name)} 2026 logo" onerror="this.style.display='none';" />
        `;

        const pillBars = document.getElementById("radioPillBars");
        if (!pillBars.children.length) {
          pillBars.innerHTML = [7, 12, 14, 10, 13, 8].map((h, i) =>
            `<span class="f1-wave-bar" style="--pill-h:${h}px; --bar-delay:${i * 75}ms;"></span>`
          ).join("");
        }

        const barsWrap = document.getElementById("radioWaveformBars");
        if (!barsWrap.children.length) {
          barsWrap.innerHTML = WAVE_PROFILE.map((h, i) =>
            `<span class="f1-wave-bar" style="--bar-h:${h}px; --bar-delay:${(i % 7) * 55}ms;"></span>`
          ).join("");
        }

        document.getElementById("radioFeedLines").innerHTML = msg.order === "drv-first"
          ? `
            <div class="f1-quote-driver">"${esc(msg.drv)}"</div>
            <div class="f1-quote-engineer">"${esc(msg.eng)}"</div>
          `
          : `
            <div class="f1-quote-engineer">"${esc(msg.eng)}"</div>
            <div class="f1-quote-driver">"${esc(msg.drv)}"</div>
          `;

        if (animatePulse) {
          card.classList.remove("is-transmitting");
          pill.classList.remove("is-transmitting");
          void card.offsetWidth;
          card.classList.add("is-transmitting");
          pill.classList.add("is-transmitting");
          clearTimeout(radioAnimTimer);
          radioAnimTimer = setTimeout(() => {
            card.classList.remove("is-transmitting");
            pill.classList.remove("is-transmitting");
          }, 2600);
        }
      }

      const TASK_MODAL_MODE_OPTIONS = {
        DRIVE: [
          { value: "OVERTAKE", text: "OVERTAKE (+20 XP · ⚡ -18%)" },
          { value: "BOOST", text: "BOOST (+14 XP · ⚡ -12%)" },
          { value: "CRUISE", text: "CRUISE (+8 XP · ⚡ -5%)" }
        ],
        RECHARGE: [
          { value: "FUEL", text: "FUEL (🔋 +15%)" },
          { value: "PREP", text: "PREP (🔋 +12%)" },
          { value: "COOLDOWN", text: "COOLDOWN (🔋 +18%)" },
          { value: "MEDIA", text: "MEDIA (🔋 +10%)" }
        ]
      };

      function setTaskModalDomainVisible(visible) {
        const wrap = document.getElementById("taskDomainFieldWrap");
        const btn = document.getElementById("taskShowDomainBtn");
        if (wrap) wrap.style.display = visible ? "block" : "none";
        if (btn) btn.style.display = visible ? "none" : "inline-flex";
      }

      function setTaskModalSectorsVisible(visible) {
        const wrap = document.getElementById("taskSectorsFieldWrap");
        const btn = document.getElementById("taskShowSectorsBtn");
        if (wrap) wrap.style.display = visible ? "block" : "none";
        if (btn) btn.style.display = visible ? "none" : "inline-flex";
      }

      document.getElementById("taskShowDomainBtn")?.addEventListener("click", () => {
        GameSfx.tap();
        setTaskModalDomainVisible(true);
        document.getElementById("taskInputDomain")?.focus();
      });

      document.getElementById("taskHideDomainBtn")?.addEventListener("click", () => {
        GameSfx.tap();
        const inp = document.getElementById("taskInputDomain");
        if (inp) inp.value = "";
        setTaskModalDomainVisible(false);
      });

      document.getElementById("taskShowSectorsBtn")?.addEventListener("click", () => {
        GameSfx.tap();
        setTaskModalSectorsVisible(true);
        document.getElementById("taskInputSector1")?.focus();
      });

      document.getElementById("taskHideSectorsBtn")?.addEventListener("click", () => {
        GameSfx.tap();
        ["taskInputSector1", "taskInputSector2", "taskInputSector3"].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.value = "";
        });
        setTaskModalSectorsVisible(false);
      });

      function setTaskModalCardType(typeKey, preferredMode) {
        const isRec = typeKey === "RECHARGE";
        const resolvedType = isRec ? "RECHARGE" : "DRIVE";
        document.querySelectorAll("#taskModalTypeTabs [data-task-type]").forEach(btn => {
          const active = btn.dataset.taskType === resolvedType;
          btn.classList.toggle("active", active);
          btn.setAttribute("aria-selected", active ? "true" : "false");
        });
        const sel = document.getElementById("taskInputDriveMode");
        if (sel) {
          const opts = TASK_MODAL_MODE_OPTIONS[resolvedType];
          sel.innerHTML = opts.map(o => `<option value="${o.value}">${o.text}</option>`).join("");
          const validPreferred = preferredMode && opts.some(o => o.value === preferredMode);
          sel.value = validPreferred ? preferredMode : (isRec ? "FUEL" : "CRUISE");
        }
        if (!editingTaskId) {
          const titleEl = document.getElementById("taskModalTitle");
          if (titleEl) titleEl.textContent = "Create Task Card";
        }
      }

      document.getElementById("taskModalTypeTabs")?.addEventListener("click", e => {
        const btn = e.target.closest("[data-task-type]");
        if (!btn) return;
        GameSfx.subtab();
        setTaskModalCardType(btn.dataset.taskType, null);
      });

      function openTaskModal(taskId, defaultTab) {
        if (typeof spotlightTourIdx !== "undefined" && spotlightTourIdx >= 0 && SPOTLIGHT_TOUR_STEPS[spotlightTourIdx]?.id === "tap-new-card-prompt") {
          const nextIdx = SPOTLIGHT_TOUR_STEPS.findIndex(s => s.id === "new-card");
          if (nextIdx >= 0) {
            spotlightTourIdx = nextIdx;
            setTimeout(() => renderSpotlightStep(), 10);
          }
        }
        GameSfx.panelOpen();
        editingTaskId = taskId || null;
        newTaskTab = defaultTab || "strategy";
        const titleEl = document.getElementById("taskModalTitle");
        if (editingTaskId) {
          const t = state.tasks.find(x => x.id === editingTaskId);
          if (!t) return;
          const modeKey = normalizeDriveMode(t.driveMode || t.category, t.tab);
          const cardType = isRechargeMode(modeKey) ? "RECHARGE" : "DRIVE";
          titleEl.textContent = "Edit Task Card";
          const delBtn = document.getElementById("taskModalDeleteBtn");
          if (delBtn) { delBtn.style.display = "inline-flex"; delBtn.dataset.confirm = "0"; delBtn.textContent = "🗑 DELETE"; }
          document.getElementById("taskInputTitle").value = t.title;
          document.getElementById("taskInputEmoji").value = t.emoji || "🏁";
          setTaskModalCardType(cardType, modeKey);
          const normDom = normalizeDomain(t.domain);
          document.getElementById("taskInputDomain").value = normDom;
          setTaskModalDomainVisible(Boolean(normDom));

          const secs = t.sectors || [];
          document.getElementById("taskInputSector1").value = secs[0] ? secs[0].label : "";
          document.getElementById("taskInputSector2").value = secs[1] ? secs[1].label : "";
          document.getElementById("taskInputSector3").value = secs[2] ? secs[2].label : "";
          setTaskModalSectorsVisible(secs.length > 0);
        } else {
          const isRec = newTaskTab === "recovery" || state.deckTab === "RECHARGE";
          titleEl.textContent = "Create Task Card";
          const delBtn = document.getElementById("taskModalDeleteBtn");
          if (delBtn) { delBtn.style.display = "none"; delBtn.dataset.confirm = "0"; delBtn.textContent = "🗑 DELETE"; }
          document.getElementById("taskModalForm").reset();
          document.getElementById("taskInputEmoji").value = isRec ? "💧" : "⚡";
          setTaskModalCardType(isRec ? "RECHARGE" : "DRIVE", isRec ? "FUEL" : "CRUISE");
          document.getElementById("taskInputDomain").value = "";
          setTaskModalDomainVisible(false);
          ["taskInputSector1", "taskInputSector2", "taskInputSector3"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = "";
          });
          setTaskModalSectorsVisible(false);

        }
        document.getElementById("taskModalBackdrop").classList.add("open");
      }

      function closeTaskModal() {
        GameSfx.panelClose();
        document.getElementById("taskModalBackdrop").classList.remove("open");
        editingTaskId = null;
      }

      document.getElementById("taskModalForm").addEventListener("submit", e => {
        e.preventDefault();
        const title = document.getElementById("taskInputTitle").value.trim();
        if (!title) return;
        const emoji = ((document.getElementById("taskInputEmoji")?.value) || "🏁").trim() || "🏁";
        const chosenMode = normalizeDriveMode((document.getElementById("taskInputDriveMode")?.value) || "CRUISE", null);
        const domain = normalizeDomain((document.getElementById("taskInputDomain")?.value) || "GENERAL");
        const rechargeCard = isRechargeMode(chosenMode);
        const resolvedTab = rechargeCard ? "recovery" : "strategy";
        const existingTaskForDur = editingTaskId ? state.tasks.find(x => x.id === editingTaskId) : null;
        const isFlexible = existingTaskForDur
          ? Boolean(existingTaskForDur.flexible || !(Number(existingTaskForDur.minutes) > 0))
          : true;
        const minutes = existingTaskForDur
          ? (isFlexible ? 0 : (Number(existingTaskForDur.minutes) || 0))
          : 0;
        const lines = [
          document.getElementById("taskInputSector1")?.value || "",
          document.getElementById("taskInputSector2")?.value || "",
          document.getElementById("taskInputSector3")?.value || ""
        ]
          .map(s => s.trim())
          .filter(Boolean);

        if (editingTaskId) {
          const t = state.tasks.find(x => x.id === editingTaskId);
          if (t) {
            const prevSectors = t.sectors || [];
            t.title = title;
            t.emoji = emoji;
            t.driveMode = chosenMode;
            t.domain = domain;
            t.tab = resolvedTab;
            t.minutes = minutes;
            t.flexible = isFlexible;
            t.sectors = lines.map((label, idx) => ({
              id: prevSectors[idx] ? prevSectors[idx].id : `sec-${t.id}-${idx}-${Date.now()}`,
              label,
              completed: prevSectors[idx] ? prevSectors[idx].completed : false,
              recordedSec: prevSectors[idx] ? prevSectors[idx].recordedSec : 0
            }));
          }
          GameSfx.confirm();
          showToast("CARD UPDATED");
        } else {
          const id = `t-${Date.now()}`;
          ensureCoachState().createdTask = true;
          state.tasks.unshift({
            id,
            tab: resolvedTab,
            emoji,
            title,
            driveMode: chosenMode,
            domain,
            minutes,
            flexible: isFlexible,
            completed: false,
            sectors: lines.map((label, idx) => ({
              id: `sec-${id}-${idx}`,
              label,
              completed: false,
              recordedSec: 0
            }))
          });
          GameSfx.confirm();
          showToast("CARD CREATED");
        }

        saveState();
        closeTaskModal();
        switchView(state.activeView);
      });

      const cockpitTaskSelectEl = document.getElementById("cockpitTaskSelect");
      if (cockpitTaskSelectEl) cockpitTaskSelectEl.addEventListener("change", e => {
        const chosen = state.tasks.find(t => t.id === e.target.value);
        if (chosen) {
          GameSfx.tap();
          state.activeTaskId = chosen.id;
          if (chosen.sectors && chosen.sectors.length) state.activeSectorId = chosen.sectors[0].id;
          state.timerRunning = false;
          state.timerInitialSec = chosen.minutes * 60;
          state.timerRemainingSec = chosen.minutes * 60;
          syncThemeAndChrome();
          saveState();
          renderCockpit();
        }
      });

      // Backdrop click dismissal for modals
      ["taskModalBackdrop", "cardInspectorBackdrop", "circuitSlotBackdrop", "actualTimeBackdrop", "lineupModalBackdrop", "settingsModalBackdrop"].forEach(backdropId => {
        const el = document.getElementById(backdropId);
        if (!el) return;
        el.addEventListener("click", ev => {
          if (ev.target !== el) return;
          if (backdropId === "taskModalBackdrop") closeTaskModal();
          else if (backdropId === "cardInspectorBackdrop") closeCardInspector();
          else if (backdropId === "circuitSlotBackdrop") closeCircuitSlotOverlay();
          else if (backdropId === "actualTimeBackdrop") closeActualTimeModal();
          else if (backdropId === "lineupModalBackdrop") closeLineupModal();
          else if (backdropId === "settingsModalBackdrop") closeSettingsModal();
        });
      });

      let suppressNextCardClick = false;

      document.addEventListener("click", e => {
        const trigger = e.target.closest("[data-action]");
        if (!trigger) return;
        const action = trigger.dataset.action;

        switch (action) {
          case "replay-ftue":
            GameSfx.panelOpen();
            openFtueStage(0);
            break;

          case "ftue-back":
            if (ftueStep > 0) {
              GameSfx.subtab();
              ftueStep -= 1;
              renderFtueStage();
            }
            break;

          case "ftue-pick-team": {
            const ctor = CONSTRUCTORS.find(c => c.id === trigger.dataset.teamId);
            if (ctor) {
              GameSfx.confirm();
              state.teamId = ctor.id;
              state.driverId = ctor.drivers[0].id;
              saveState();
              syncThemeAndChrome();
              renderFtueStage();
            }
            break;
          }

          case "ftue-pick-driver": {
            const team = getTeam();
            const drv = team.drivers.find(d => d.id === trigger.dataset.driverId);
            if (drv) {
              GameSfx.confirm();
              state.driverId = drv.id;
              saveState();
              syncThemeAndChrome();
              renderFtueStage();
            }
            break;
          }

          case "ftue-apply-night-owl": {
            GameSfx.confirm();
            const plan = Array(24).fill("MEDIUM");
            for (let h = 0; h < 12; h++) plan[h] = "HARD";
            [14, 15, 16, 20, 21, 22].forEach(h => { plan[h] = "SOFT"; });
            state.hours = plan;
            saveState();
            renderFtueStage();
            showToast("NIGHT OWL STINTS SET (24/24H)");
            break;
          }

          case "ftue-pick-mode": {
            ftueDraftMode = trigger.dataset.mode || "BOOST";
            GameSfx.tap();
            renderFtueStage();
            break;
          }

          case "ftue-add-task": {
            const inp = document.getElementById("ftueTaskTitleInput");
            const title = (inp ? inp.value : "").trim();
            if (!title) {
              showToast("ENTER A TASK NAME FIRST");
              if (inp) inp.focus();
              break;
            }
            const recharge = isRechargeMode(ftueDraftMode);
            const emojiMap = { OVERTAKE: "🏁", BOOST: "⚡", CRUISE: "🚗", FUEL: "💧", PREP: "🧰", COOLDOWN: "🌙" };
            const newTask = {
              id: `t-${Date.now()}`,
              title,
              emoji: emojiMap[ftueDraftMode] || "⚡",
              driveMode: ftueDraftMode,
              domain: "",
              tab: recharge ? "recovery" : "strategy",
              minutes: recharge ? 15 : 30,
              completed: false,
              flexible: false,
              sectors: []
            };
            state.tasks.unshift(newTask);
            ensureCoachState().createdTask = true;
            ftueCreatedTitles.push(title);
            GameSfx.confirm();
            saveState();
            renderFtueStage();
            showToast(`ADDED "${title.toUpperCase()}"`);
            break;
          }

          case "spotlight-start":
            document.getElementById("settingsModalBackdrop")?.classList.remove("open");
            startSpotlightTour(0);
            break;

          case "spotlight-prev":
            if (spotlightTourIdx > 0) {
              spotlightTourIdx -= 1;
              GameSfx.tap();
              renderSpotlightStep();
            }
            break;

          case "spotlight-next":
            if (spotlightTourIdx < SPOTLIGHT_TOUR_STEPS.length - 1) {
              spotlightTourIdx += 1;
              GameSfx.tap();
              renderSpotlightStep();
            } else {
              GameSfx.confirm();
              closeSpotlightTour();
              showToast("TOUR COMPLETE · YOU'RE READY TO RACE");
            }
            break;

          case "spotlight-close":
            GameSfx.tap();
            closeSpotlightTour();
            break;

          case "coach-toggle-min": {
            const c = ensureCoachState();
            c.minimized = !c.minimized;
            saveState();
            renderInAppCoach();
            break;
          }

          case "coach-dismiss": {
            const c = ensureCoachState();
            c.active = false;
            c.dismissed = true;
            saveState();
            renderInAppCoach();
            break;
          }

          case "coach-go-team": {
            switchView("lineup");
            showToast("PICK A TEAM & DRIVER");
            break;
          }

          case "coach-go-tyres": {
            switchView("strategy");
            setTimeout(() => {
              const el = document.querySelector('[data-action="auto-fill-night-owl"]');
              if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 120);
            showToast("TAP ★ NIGHT OWL OR FILL ALL 24H");
            break;
          }

          case "coach-go-new-task": {
            switchView("strategy");
            openTaskModal(null, "strategy");
            break;
          }

          case "coach-go-circuit": {
            switchView("strategy");
            setTimeout(() => {
              const el = document.getElementById("view-strategy");
              if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 100);
            showToast("TAP ANY TASK CARD TO PLACE IT ON THE TIME CIRCUIT");
            break;
          }

          case "preview-quirk-radio":
            GameSfx.tap();
            showQuirkRadioCallout();
            break;

          case "dismiss-quirk-radio":
            dismissQuirkRadio();
            break;

          case "pick-quirk-task":
            pickQuirkTask(trigger.dataset.taskId);
            break;

          case "claim-quirk-badge":
            claimQuirkBadge();
            break;

          case "accept-quirk-radio":
            executeQuirkRadioAction();
            break;

          case "ftue-pick-preset": {
            const preset = trigger.dataset.preset || "night-owl";
            state.ftueTyrePreset = preset;
            state.hours = buildTyrePresetHours(preset);
            GameSfx.tap();
            saveState();
            renderFtueStage();
            break;
          }

          case "apply-tyre-preset": {
            const preset = trigger.dataset.preset || "night-owl";
            state.ftueTyrePreset = preset;
            state.hours = buildTyrePresetHours(preset);
            state.stintStartHour = null;
            GameSfx.confirm();
            saveState();
            renderStrategy();
            const pObj = TYRE_RHYTHM_PRESETS.find(p => p.id === preset);
            if (pObj) showToast(`${pObj.title.toUpperCase()} STINTS APPLIED`);
            break;
          }

          case "toggle-tyre-customizer": {
            tyreCustomizerOpen = !tyreCustomizerOpen;
            GameSfx.tap();
            renderStrategy();
            break;
          }

          case "ftue-next":
            if (ftueStep < FTUE_FEATURE_FLYERS.length - 1) {
              GameSfx.subtab();
              ftueStep += 1;
              renderFtueStage();
            } else {
              const overlay = document.getElementById("ftueLightsOutOverlay");
              const pods = overlay ? Array.from(overlay.querySelectorAll(".f1-gantry-pod")) : [];
              const lbl = document.getElementById("f1GantryLabel");
              if (overlay && pods.length === 5) {
                pods.forEach(p => p.classList.remove("is-lit"));
                if (lbl) lbl.textContent = "GET READY...";
                overlay.classList.add("is-active");
                const beep = (freq, dur) => {
                  try {
                    if (state.audioEnabled === false) return;
                    const ac = new (window.AudioContext || window.webkitAudioContext)();
                    const osc = ac.createOscillator();
                    const g = ac.createGain();
                    osc.type = "square";
                    osc.frequency.value = freq;
                    g.gain.setValueAtTime(0.06, ac.currentTime);
                    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
                    osc.connect(g); g.connect(ac.destination);
                    osc.start(); osc.stop(ac.currentTime + dur);
                  } catch (_e) {}
                };
                pods.forEach((pod, idx) => {
                  setTimeout(() => {
                    pod.classList.add("is-lit");
                    beep(420, 0.12);
                    if (idx === 4 && lbl) lbl.textContent = "HOLD...";
                  }, 180 + idx * 290);
                });
                setTimeout(() => {
                  pods.forEach(p => p.classList.remove("is-lit"));
                  if (lbl) lbl.textContent = "LIGHTS OUT!";
                  beep(880, 0.28);
                }, 180 + 5 * 290 + 380);
                setTimeout(() => {
                  overlay.classList.remove("is-active");
                  finishFtueStage(false);
        setTimeout(() => showQuirkRadioCallout(), 900);
                }, 180 + 5 * 290 + 820);
              } else {
                finishFtueStage(false);
              }
            }
            break;

          case "ftue-skip":
            GameSfx.panelClose();
            finishFtueStage(true);
            break;

          case "nav":
            if (trigger.dataset.view === "strategy" && state.activeView === "strategy" && trigger.id === "railStrategyNavBtn") {
              const subnav = document.getElementById("strategySubnavDropdown");
              if (subnav) {
                const nextOpen = !subnav.classList.contains("open");
                subnav.classList.toggle("open", nextOpen);
                trigger.classList.toggle("is-expanded", nextOpen);
                GameSfx.subtab();
                break;
              }
            }
            GameSfx.nav();
            switchView(trigger.dataset.view);
            break;

          case "circuit-zoom-in":
            adjustCircuitZoom(0.35);
            break;

          case "circuit-zoom-out":
            adjustCircuitZoom(-0.35);
            break;

          case "circuit-zoom-reset":
            resetCircuitZoom();
            break;

          case "select-mobile-strategy":
            GameSfx.subtab();
            setMobileStrategySection(trigger.dataset.target);
            break;

          case "scroll-strategy-section":
            GameSfx.subtab();
            scrollToStrategySection(trigger.dataset.target);
            break;

          case "select-minisector": {
            const h = Number(trigger.dataset.hour);
            if (!Number.isNaN(h) && h >= 0 && h < 24) {
              GameSfx.tap();
              state.selectedMinisectorHour = h;
              saveState();
              renderCircuitMap();
            }
            break;
          }

          case "scroll-to-tyres": {
            GameSfx.tap();
            scrollToStrategySection("strategy-tyre-stints");
            break;
          }

          case "filter-circuit-picker":
            if (trigger.dataset.filter) {
              GameSfx.tap();
              const chosen = trigger.dataset.filter;
              if (chosen === "NONE" || circuitPickerFilter === chosen) {
                circuitPickerFilter = null;
              } else {
                circuitPickerFilter = chosen;
              }
              renderCircuitMap();
            }
            break;

          case "assign-minisector-task": {
            if (!requireFullTyreStrategyOrWarn()) break;
            const h = Number(trigger.dataset.hour);
            const sel = document.getElementById("minisectorTaskAssignSelect");
            const taskId = trigger.dataset.taskId || (sel ? sel.value : null);
            const task = taskId ? state.tasks.find(t => t.id === taskId) : null;
            if (!Number.isNaN(h) && h >= 0 && h < 24 && task) {
              pushUndoSnapshot();
              let remaining = Math.max(5, Number(task.minutes) || 30);
              const startLapIdx = getLapIndex(h);
              let addedCount = 0;
              let lastHour = h;
              for (let lapIdx = startLapIdx; lapIdx < 24 && remaining > 0; lapIdx++) {
                const targetHour = getHourFromLapIndex(lapIdx);
                const existing = getMinisectorEntries(targetHour);
                const used = existing.reduce((sum, e) => sum + e.minutes, 0);
                const free = Math.max(0, 60 - used);
                if (lapIdx === startLapIdx && free === 0) {
                  showToast(`${formatHour12(targetHour)} FULL (60/60M)`);
                  break;
                }
                if (free > 0 && !existing.some(e => e.taskId === taskId)) {
                  const slice = Math.min(remaining, free);
                  state.minisectors[targetHour] = [...existing, { taskId, minutes: slice }];
                  remaining -= slice;
                  lastHour = targetHour;
                  addedCount += 1;
                }
              }
              if (remaining > 0) {
                recordDaySpillover(taskId, remaining, 5);
              }
              if (addedCount > 0) {
                GameSfx.confirm();
                saveState();
                renderCircuitMap();
                const spillNote = remaining > 0 ? ` · ${formatCardDuration(remaining)} → TOMORROW` : "";
                showToast(addedCount > 1
                  ? `SLOTTED ${formatHour12(h)} – ${formatHour12(lastHour)}${spillNote}`
                  : `SLOTTED AT ${formatHour12(h)}${spillNote}`, { undo: true });
              }
            }
            break;
          }

          case "unassign-minisector-task": {
            const h = Number(trigger.dataset.hour);
            const taskId = trigger.dataset.taskId;
            if (taskId && Number.isFinite(h)) {
              const existing = getMinisectorEntries(h);
              const removedEntry = existing.find(e => e.taskId === taskId);
              if (removedEntry) {
                pushUndoSnapshot();
                state.minisectors[h] = existing.filter(e => e.taskId !== taskId);
                const tObj = state.tasks.find(x => x.id === taskId);
                if (window._timelineUndoTimer) {
                  clearTimeout(window._timelineUndoTimer);
                  window._timelineUndoTimer = null;
                }
                window._timelineRemovedSlot = {
                  hour: h,
                  taskId,
                  entry: { ...removedEntry },
                  title: tObj ? (tObj.title || "Task") : "Task"
                };
                window._timelineUndoTimer = setTimeout(() => {
                  window._timelineRemovedSlot = null;
                  window._timelineUndoTimer = null;
                  renderCircuitMap();
                }, 5000);
                GameSfx.tap();
                saveState();
                renderCircuitMap();
                if (activeCircuitSlotTaskId === taskId) openCircuitSlotOverlay(taskId);
              }
            }
            break;
          }

          case "undo-timeline-remove": {
            const snap = window._timelineRemovedSlot;
            if (snap) {
              if (window._timelineUndoTimer) {
                clearTimeout(window._timelineUndoTimer);
                window._timelineUndoTimer = null;
              }
              const hr = snap.hour;
              const existing = getMinisectorEntries(hr);
              if (!existing.some(e => e.taskId === snap.taskId)) {
                state.minisectors[hr] = [...existing, snap.entry];
              }
              window._timelineRemovedSlot = null;
              GameSfx.tap();
              saveState();
              renderCircuitMap();
              if (activeCircuitSlotTaskId === snap.taskId) openCircuitSlotOverlay(snap.taskId);
            }
            break;
          }

          case "undo-last-action": {
            if (restoreUndoSnapshot()) {
              GameSfx.tap();
              saveState();
              syncThemeAndChrome();
              renderCircuitMap();
              switchView(state.activeView);
              if (activeCircuitSlotTaskId && document.getElementById("circuitSlotBackdrop")?.classList.contains("open")) {
                openCircuitSlotOverlay(activeCircuitSlotTaskId);
              }
              showToast("UNDONE");
            }
            break;
          }

          case "toggle-vsc":
            applyPassiveErsDrain(false);
            state.vscActive = !state.vscActive;
            state.ersLastTickAt = Date.now();
            if (state.vscActive) {
              state.timerRunning = false;
              state.sectorRecorderRunning = false;
            }
            GameSfx.toggle(!state.vscActive);
            saveState();
            syncThemeAndChrome();
            if (state.activeView === "cockpit") renderCockpit();
            if (state.vscActive) triggerAutoRadio("vsc_on", getActiveTask(), false);
            showToast(state.vscActive ? "VSC DEPLOYED · RECORDING PAUSED" : "GREEN FLAG · TRACK LIVE");
            break;

          case "switch-deck-tab":
            if (trigger.dataset.tab === "DRIVE" || trigger.dataset.tab === "RECHARGE") {
              GameSfx.subtab();
              state.deckTab = trigger.dataset.tab;
              state.deckFilter = "ALL";
              deckPageIndex = 0;
              saveState();
              renderStrategy();
            }
            break;

          case "filter-deck":
            if (VALID_DECK_FILTERS.includes(trigger.dataset.filter)) {
              GameSfx.subtab();
              state.deckFilter = trigger.dataset.filter;
              deckPageIndex = 0;
              saveState();
              renderStrategy();
            }
            break;

          case "deck-page-prev":
            if (deckPageIndex > 0) {
              GameSfx.subtab();
              deckPageIndex -= 1;
              deckPageAnimDir = "prev";
              renderStrategy();
            }
            break;

          case "deck-page-next":
            GameSfx.subtab();
            deckPageIndex += 1;
            deckPageAnimDir = "next";
            renderStrategy();
            break;

          case "deck-page-goto": {
            const p = Number(trigger.dataset.page);
            if (!Number.isNaN(p) && p >= 0) {
              GameSfx.subtab();
              deckPageIndex = p;
              renderStrategy();
            }
            break;
          }

          case "open-lineup-modal":
            openLineupModal();
            break;

          case "close-lineup-modal":
            closeLineupModal();
            break;

          case "circuit-date-step": {
            const delta = Number(trigger.dataset.delta) || 0;
            const curKey = window.circuitViewDateKey || state.activeDateKey || getLocalDateKey();
            const [y, m, d] = curKey.split("-").map(Number);
            const dt = new Date(y, m - 1, d + delta);
            window.circuitViewDateKey = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
            GameSfx.tap();
            renderCircuitMap();
            break;
          }

          case "circuit-date-today": {
            window.circuitViewDateKey = state.activeDateKey || getLocalDateKey();
            GameSfx.tap();
            renderCircuitMap();
            break;
          }

          case "prev-champ-month": {
            champViewMonth -= 1;
            if (champViewMonth < 0) { champViewMonth = 11; champViewYear -= 1; }
            renderChampionship();
            break;
          }

          case "next-champ-month": {
            champViewMonth += 1;
            if (champViewMonth > 11) { champViewMonth = 0; champViewYear += 1; }
            renderChampionship();
            break;
          }

          case "select-champ-date": {
            const dk = trigger.dataset.dateKey;
            if (dk) {
              champSelectedDateKey = dk;
              renderChampionship();
            }
            break;
          }

          case "finish-race-day": {
            GameSfx.confirm();
            const dk = state.activeDateKey || getLogicalRaceDateKey();
            syncTodayToRaceHistory();
            const logicalToday = getLogicalRaceDateKey();
            const nextKey = logicalToday > dk ? logicalToday : getNextDateKey(dk);
            resetDailyTelemetryForNewDay(nextKey);
            champSelectedDateKey = nextKey;
            saveState();
            syncThemeAndChrome();
            if (typeof renderStrategy === "function") renderStrategy();
            if (typeof renderCockpit === "function") renderCockpit();
            renderChampionship();
            showToast(`😴 ${dk} SAVED · ${nextKey} READY`);
            break;
          }

          case "toggle-team-flip": {
            const tid = trigger.dataset.teamId;
            if (tid) {
              if (flippedTeamCards.has(tid)) {
                flippedTeamCards.delete(tid);
              } else {
                flippedTeamCards.add(tid);
              }
              const wrap = document.querySelector(`.team-flip-wrap[data-team-id="${tid}"]`);
              if (wrap) {
                wrap.classList.toggle("is-flipped", flippedTeamCards.has(tid));
              }
              GameSfx.cardWhoosh();
            }
            break;
          }

          case "select-constructor": {
            const ctor = CONSTRUCTORS.find(c => c.id === trigger.dataset.teamId);
            if (ctor) {
              GameSfx.confirm();
              state.teamId = ctor.id;
              state.driverId = ctor.drivers[0].id;
              ensureCoachState().pickedTeam = true;
              currentRadioOverride = null; state.radioIndex = 0;
              saveState();
              syncThemeAndChrome();
              if (state.activeView === "paddock") renderPaddock();
              if (state.activeView === "lineup" || document.getElementById("lineupModalBackdrop").classList.contains("open")) renderLineupModal();
              if (document.getElementById("ftue-fullscreen-stage").classList.contains("open")) renderFtueStage();
              renderTeamRadio(false, null);
              if (state.activeView === "lineup" || document.getElementById("lineupModalBackdrop").classList.contains("open")) {
                requestAnimationFrame(() => {
                  const drvSec = document.getElementById("lineupDriverSection");
                  if (drvSec) {
                    drvSec.scrollIntoView({ behavior: "smooth", block: "center" });
                    drvSec.classList.remove("driver-section-highlight");
                    void drvSec.offsetWidth;
                    drvSec.classList.add("driver-section-highlight");
                    setTimeout(() => drvSec.classList.remove("driver-section-highlight"), 2600);
                  }
                });
                showToast(`${ctor.name.toUpperCase()} SELECTED · CHOOSE A DRIVER`);
              }
            }
            break;
          }

          case "pick-driver": {
            const team = getTeam();
            const chosenDriver = team.drivers.find(d => d.id === trigger.dataset.driverId);
            if (chosenDriver) {
              GameSfx.confirm();
              state.driverId = chosenDriver.id;
              currentRadioOverride = null; state.radioIndex = 0;
              saveState();
              syncThemeAndChrome();
              if (state.activeView === "paddock") renderPaddock();
              if (state.activeView === "lineup" || document.getElementById("lineupModalBackdrop").classList.contains("open")) renderLineupModal();
              if (document.getElementById("ftue-fullscreen-stage").classList.contains("open")) renderFtueStage();
              renderTeamRadio(false, null);
              showToast(`${chosenDriver.name.toUpperCase()} (#${chosenDriver.number})`);
              const lineupModal = document.getElementById("lineupModalBackdrop");
              if (lineupModal && lineupModal.classList.contains("open")) {
                lineupModal.classList.remove("open");
              }
              if (state.activeView === "lineup" && !document.getElementById("ftue-fullscreen-stage").classList.contains("open")) {
                switchView("paddock");
              }
            }
            break;
          }

          case "select-compound":
            if (TYRE_COMPOUNDS[trigger.dataset.compound]) {
              GameSfx.tap();
              state.selectedCompound = trigger.dataset.compound;
              state.stintStartHour = null;
              saveState();
              renderStrategy();
              if (state.activeView === "cockpit") renderCockpit();
            }
            break;

          case "auto-fill-stints": {
            GameSfx.confirm();
            const circuit = typeof getCircuit === "function" ? getCircuit() : null;
            const softMult = circuit && circuit.tyreMults ? (circuit.tyreMults.SOFT || 1.5) : 1.5;
            const plan = softMult >= 1.55
              ? [
                  ...Array(3).fill("SOFT"),
                  ...Array(3).fill("SOFT"),
                  ...Array(6).fill("MEDIUM"),
                  ...Array(12).fill("HARD")
                ]
              : [
                  ...Array(3).fill("SOFT"),
                  ...Array(6).fill("MEDIUM"),
                  ...Array(3).fill("SOFT"),
                  ...Array(12).fill("HARD")
                ];
            state.stintStartHour = null;
            state.hours = Array(24).fill(null);
            for (let lapIdx = 0; lapIdx < 24; lapIdx++) {
              const h = getHourFromLapIndex(lapIdx);
              state.hours[h] = plan[lapIdx];
            }
            saveState();
            syncThemeAndChrome();
            renderStrategy();
            if (state.activeView === "cockpit") renderCockpit();
            showToast("★ RECOMMENDED 24H FOCUS TYRES LOADED");
            break;
          }

          case "auto-fill-night-owl": {
            // 12h HARD (12AM–12PM), 2x3h SOFT (2–5PM, 8–11PM), 6h MEDIUM (12–2PM, 5–8PM, 11PM–12AM)
            const plan = Array(24).fill("MEDIUM");
            for (const h of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) plan[h] = "HARD";
            for (const h of [14, 15, 16, 20, 21, 22]) plan[h] = "SOFT";
            state.hours = plan;
            state.stintStartHour = null;
            saveState();
            syncThemeAndChrome();
            renderStrategy();
            if (state.activeView === "cockpit") renderCockpit();
            GameSfx.confirm();
            showToast("NIGHT OWL STINTS SET (24/24H)");
            break;
          }

          case "clear-stint-selection":
            GameSfx.tap();
            state.stintStartHour = null;
            state.hours = Array(24).fill(null);
            saveState();
            renderStrategy();
            showToast("FOCUS TYRES CLEARED");
            break;

          case "click-hour-slot": {
            const h = Number(trigger.dataset.hour);
            if (state.stintStartHour === null) {
              if (state.hours[h]) {
                state.hours[h] = null;
                saveState();
                renderStrategy();
                GameSfx.tap();
                showToast(`REMOVED ${formatHour12(h)}`);
                break;
              }
              GameSfx.tap();
              state.stintStartHour = h;
              renderStrategy();
            } else {
              const spec = TYRE_COMPOUNDS[state.selectedCompound] || TYRE_COMPOUNDS.SOFT;
              const limit = spec.maxHours;
              const usedSets = getCompoundSetsUsed(state.selectedCompound);
              if (usedSets >= spec.maxSets) {
                state.stintStartHour = null;
                renderStrategy();
                GameSfx.tap();
                showToast(`NO ${spec.name.toUpperCase()} SETS LEFT (${spec.maxSets}/${spec.maxSets} USED)`);
                break;
              }
              const startIdx = getLapIndex(state.stintStartHour);
              const endIdx = getLapIndex(h);
              const span = endIdx >= startIdx
                ? (endIdx - startIdx + 1)
                : (24 - startIdx + endIdx + 1);
              const count = Math.min(limit, span);
              for (let i = 0; i < count; i++) {
                state.hours[getHourFromLapIndex((startIdx + i) % 24)] = state.selectedCompound;
              }
              state.stintStartHour = null;
              saveState();
              renderStrategy();
              GameSfx.confirm();
              showToast(`${spec.name.toUpperCase()} (${count}H · ${spec.paceLabel})`);
            }
            break;
          }

          case "inspect-card":
            if (suppressNextCardClick) return;
            if (e.target.closest("button")) return;
            try { GameSfx.panelOpen(); } catch (_e) {}
            openCircuitSlotOverlay(trigger.dataset.taskId);
            break;

          case "open-actual-time": {
            const tId = trigger.dataset.taskId;
            closeCircuitSlotOverlay();
            if (tId) openActualTimeModal(tId, null, null);
            break;
          }

          case "close-actual-time":
            closeActualTimeModal();
            break;

          case "actual-time-nudge": {
            const inp = document.getElementById("actualTimeMinsInput");
            const delta = Number(trigger.dataset.delta) || 0;
            if (inp) {
              inp.value = String(Math.max(1, Math.min(1440, (Number(inp.value) || 0) + delta)));
              updateActualTimePreview();
            }
            break;
          }

          case "confirm-actual-time": {
            const task = state.tasks.find(t => t.id === activeActualTimeTaskId);
            if (!task) break;
            pushUndoSnapshot();
            const mins = Math.max(1, Math.min(1440, Number(document.getElementById("actualTimeMinsInput")?.value) || task.minutes || 30));
            const startHour = Math.max(0, Math.min(23, Number(document.getElementById("actualTimeHourSelect")?.value) || 0));
            const shouldSlot = Boolean(document.getElementById("actualTimeSlotCircuit")?.checked);
            if (shouldSlot) {
              slotTaskAtHour(task.id, startHour, mins, true);
              state.selectedMinisectorHour = startHour;
            }
            task.actualMinutes = mins;
            task.completed = true;
            const modeSpec = applyTaskCompletionTelemetry(task, true, mins);
            closeActualTimeModal();
            GameSfx.confirm();
            syncThemeAndChrome();
            saveState();
            switchView(state.activeView);
            if (state.activeView === "cockpit") renderCockpit();
            triggerAutoRadio("task_complete", task, true);
            showToast(modeSpec.wastedErs > 0
              ? `${modeSpec.label} (${formatCardDuration(mins)}) +${modeSpec.points} XP · ${modeSpec.wastedErs}% WASTED`
              : `${modeSpec.label} (${formatCardDuration(mins)}) AT ${formatHour12(startHour)} · ${formatModeTelemetryBadge(modeSpec, modeSpec.points)}`, { undo: true });
            break;
          }

          case "circuit-slot-open-picker": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            if (tId) {
              const titleInp = document.getElementById("cardSessionTitleInput");
              if (titleInp && titleInp.dataset.taskId === tId) {
                setSessionTitle(tId, titleInp.value);
                saveState();
              }
              GameSfx.tap();
              openCircuitSlotOverlay(tId, "slot");
            }
            break;
          }

          case "circuit-slot-back-overview": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            if (tId) {
              GameSfx.tap();
              openCircuitSlotOverlay(tId, "overview");
            }
            break;
          }

          case "circuit-slot-toggle-queue": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const task = tId ? state.tasks.find(t => t.id === tId) : null;
            if (task) {
              const titleInp = document.getElementById("cardSessionTitleInput");
              if (titleInp && titleInp.dataset.taskId === tId) setSessionTitle(tId, titleInp.value);
              const q = ensurePitQueue();
              const idx = q.indexOf(tId);
              if (idx >= 0) {
                q.splice(idx, 1);
                GameSfx.tap();
                showToast("REMOVED FROM PIT LANE QUEUE");
              } else {
                q.push(tId);
                GameSfx.confirm();
                showToast(`GRIDDED P${q.length} · READY IN COCKPIT`);
              }
              saveState();
              renderPitQueue();
              if (state.activeView === "cockpit") renderCockpit();
              openCircuitSlotOverlay(tId, "overview");
            }
            break;
          }

          case "circuit-slot-delete-task": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            if (!tId) break;
            if (slotOverlayState.taskId === tId && slotOverlayState.confirmDelete) {
              if (slotDeleteConfirmTimer) clearTimeout(slotDeleteConfirmTimer);
              slotOverlayState.confirmDelete = false;
              deleteTaskById(tId);
            } else {
              slotOverlayState.taskId = tId;
              slotOverlayState.confirmDelete = true;
              GameSfx.tap();
              openCircuitSlotOverlay(tId);
              if (slotDeleteConfirmTimer) clearTimeout(slotDeleteConfirmTimer);
              slotDeleteConfirmTimer = setTimeout(() => {
                if (slotOverlayState.taskId === tId && slotOverlayState.confirmDelete) {
                  slotOverlayState.confirmDelete = false;
                  const modal = document.getElementById("circuitSlotBackdrop");
                  if (modal && modal.classList.contains("open")) openCircuitSlotOverlay(tId);
                }
              }, 4000);
            }
            break;
          }

          case "timeline-quick-toggle-done": {
            e.stopPropagation();
            const taskId = trigger.dataset.taskId;
            const task = taskId ? state.tasks.find(t => t.id === taskId) : null;
            if (!task) break;
            pushUndoSnapshot();
            const nextDone = !task.completed;
            task.completed = nextDone;
            const mins = Math.max(1, Number(task.actualMinutes || task.minutes) || 30);
            const modeSpec = applyTaskCompletionTelemetry(task, nextDone, mins);
            GameSfx.confirm();
            syncThemeAndChrome();
            saveState();
            renderCircuitMap();
            if (state.activeView === "cockpit") renderCockpit();
            if (nextDone) triggerAutoRadio("task_complete", task, true);
            showToast(nextDone
              ? `✓ ${task.title.toUpperCase()} DONE · ${formatModeTelemetryBadge(modeSpec, modeSpec.points)}`
              : `↩ ${task.title.toUpperCase()} MARKED TO-DO`, { undo: true });
            break;
          }

          case "pit-queue-remove": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const q = ensurePitQueue();
            const idx = q.indexOf(tId);
            if (idx >= 0) {
              q.splice(idx, 1);
              GameSfx.tap();
              saveState();
              renderPitQueue();
              if (state.activeView === "cockpit") renderCockpit();
              showToast("REMOVED FROM PIT LANE QUEUE");
            }
            break;
          }

          case "pit-queue-launch": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            if (tId && state.tasks.some(t => t.id === tId)) {
              state.activeTaskId = tId;
              GameSfx.confirm();
              saveState();
              switchView("cockpit");
              showToast("LIVE IN COCKPIT");
            }
            break;
          }

          case "hydration-add": {
            e.stopPropagation();
            const oz = Number(trigger.dataset.oz) || HYDRATION_TUMBLER_OZ;
            logHydrationOz(oz);
            break;
          }

          case "session-subtask-add": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const inp = document.getElementById("sessionSubtaskInput");
            if (tId && inp && addSessionSubtask(tId, inp.value)) {
              GameSfx.tap();
              openCircuitSlotOverlay(tId, "overview");
              const nextInp = document.getElementById("sessionSubtaskInput");
              if (nextInp) nextInp.focus();
            }
            break;
          }

          case "session-subtask-toggle": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const sId = trigger.dataset.subId;
            if (tId && sId) {
              GameSfx.tap();
              toggleSessionSubtask(tId, sId);
              openCircuitSlotOverlay(tId, "overview");
            }
            break;
          }

          case "session-subtask-del": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const sId = trigger.dataset.subId;
            if (tId && sId) {
              GameSfx.tap();
              removeSessionSubtask(tId, sId);
              openCircuitSlotOverlay(tId, "overview");
            }
            break;
          }

          case "hydration-reset":
            e.stopPropagation();
            resetHydrationToday();
            break;

          case "close-circuit-slot":
            closeCircuitSlotOverlay();
            break;

          case "circuit-slot-flip": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            if (tId) {
              slotOverlayState.taskId = tId;
              slotOverlayState.flipped = !slotOverlayState.flipped;
              const previewEl = document.querySelector(".circuit-slot-card-preview");
              if (previewEl) {
                previewEl.classList.toggle("is-flipped", slotOverlayState.flipped);
                const flipBtn = document.querySelector('.circuit-slot-actions [data-action="circuit-slot-flip"]');
                if (flipBtn) flipBtn.textContent = slotOverlayState.flipped ? "FRONT" : "SUBTASKS";
              } else {
                openCircuitSlotOverlay(tId);
              }
              GameSfx.tap();
            }
            break;
          }

          case "circuit-slot-edit-task": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            closeCircuitSlotOverlay();
            if (tId) {
              GameSfx.panelOpen();
              openTaskModal(tId, null);
            }
            break;
          }

          case "circuit-slot-open-inspector": {
            const tId = trigger.dataset.taskId;
            closeCircuitSlotOverlay();
            if (tId) {
              GameSfx.panelOpen();
              openCardInspector(tId);
            }
            break;
          }

          case "circuit-slot-set-dur": {
            e.stopPropagation();
            const mins = Number(trigger.dataset.mins);
            const tId = trigger.dataset.taskId;
            if (!Number.isNaN(mins) && mins >= 5 && tId) {
              slotOverlayState.taskId = tId;
              slotOverlayState.mins = mins;
              GameSfx.tap();
              openCircuitSlotOverlay(tId);
            }
            break;
          }

          case "circuit-slot-spin-dur": {
            e.stopPropagation();
            const part = trigger.dataset.part;
            const dir = Number(trigger.dataset.dir) || 0;
            const tId = trigger.dataset.taskId;
            if (!dir || !tId) break;
            const snapped = Math.max(15, Math.round((Number(slotOverlayState.mins) || 30) / 15) * 15);
            let h = Math.min(9, Math.floor(snapped / 60));
            let m = snapped >= 600 ? 45 : (snapped % 60);
            const minOpts = [0, 15, 30, 45];
            if (part === "h") {
              h = (h + dir + 10) % 10;
              if (h === 0 && m === 0) m = 15;
            } else if (part === "m") {
              const idx = Math.max(0, minOpts.indexOf(m));
              m = minOpts[(idx + dir + 4) % 4];
              if (h === 0 && m === 0) m = dir > 0 ? 15 : 45;
            }
            slotOverlayState.taskId = tId;
            slotOverlayState.mins = h * 60 + m;
            GameSfx.tap();
            const hEl = document.getElementById("durSpinHour");
            const mEl = document.getElementById("durSpinMin");
            const spinCls = dir > 0 ? "is-spin-up" : "is-spin-down";
            if (hEl && mEl) {
              if (hEl.textContent !== String(h)) {
                hEl.textContent = String(h);
                hEl.classList.remove("is-spin-up", "is-spin-down");
                void hEl.offsetWidth;
                hEl.classList.add(spinCls);
              }
              const nextMText = String(m).padStart(2, "0");
              if (mEl.textContent !== nextMText) {
                mEl.textContent = nextMText;
                mEl.classList.remove("is-spin-up", "is-spin-down");
                void mEl.offsetWidth;
                mEl.classList.add(spinCls);
              }
            } else {
              openCircuitSlotOverlay(tId);
            }
            break;
          }

          case "circuit-slot-wiz-goto": {
            e.stopPropagation();
            const maxSteps = slotOverlayState.mode === "plan" ? 4 : 3;
            const stepNum = Math.max(1, Math.min(maxSteps, Number(trigger.dataset.wizStep) || 1));
            const tId = trigger.dataset.taskId;
            if (tId) {
              const curStep = Number(slotOverlayState.wizStep) || 1;
              slotOverlayState.prevWizStep = curStep;
              slotOverlayState.wizDir = stepNum > curStep ? "next" : (stepNum < curStep ? "prev" : null);
              slotOverlayState.taskId = tId;
              slotOverlayState.wizStep = stepNum;
              GameSfx.tap();
              openCircuitSlotOverlay(tId);
            }
            break;
          }

          case "circuit-slot-confirm": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const task = state.tasks.find(item => item.id === tId);
            if (task) {
              if (slotOverlayState.mins >= 15) task.minutes = slotOverlayState.mins;
              if (slotOverlayState.mode === "plan") {
                const days = Array.isArray(slotOverlayState.repeatDays) ? slotOverlayState.repeatDays.slice() : [];
                const freq = slotOverlayState.repeatFreq || inferRepeatFreq(days);
                const minsVal = Math.max(5, Number(slotOverlayState.mins) || Number(task.minutes) || 30);
                const pickedHr = slotOverlayState.pickedStartHour;
                const isAnytime = pickedHr === "anytime" || (pickedHr == null && true);
                if (!Array.isArray(task.schedules)) task.schedules = [];
                const dayKey = days.slice().sort().join(",");
                if (typeof pickedHr === "number" && Number.isFinite(pickedHr)) {
                  const dup = task.schedules.some(sc =>
                    !sc.anytime &&
                    Number(sc.startHour) === pickedHr &&
                    Number(sc.mins) === minsVal &&
                    (sc.freq || "none") === freq &&
                    (Array.isArray(sc.days) ? sc.days.slice().sort().join(",") : "") === dayKey
                  );
                  if (!dup) {
                    task.schedules.push({
                      id: `sch_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                      startHour: pickedHr,
                      anytime: false,
                      mins: minsVal,
                      freq,
                      days
                    });
                  }
                } else if (isAnytime) {
                  const dup = task.schedules.some(sc =>
                    sc.anytime &&
                    (sc.freq || "none") === freq &&
                    (Array.isArray(sc.days) ? sc.days.slice().sort().join(",") : "") === dayKey
                  );
                  if (!dup) {
                    task.schedules.push({
                      id: `sch_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                      startHour: null,
                      anytime: true,
                      mins: minsVal,
                      freq,
                      days
                    });
                  }
                }
                slotOverlayState.pickedStartHour = null;
                task.repeat = freq === "none" ? { freq: "none", days: [] } : { freq, days };
              }
              saveState();
              renderStrategy();
              if (state.activeView === "cockpit") renderCockpit();
            }
            GameSfx.confirm();
            closeCircuitSlotOverlay();
            if (typeof showToast === "function") {
              const repTxt = (slotOverlayState.mode === "plan" && slotOverlayState.repeatFreq && slotOverlayState.repeatFreq !== "none")
                ? ` · ${formatRepeatSummary(slotOverlayState.repeatFreq, slotOverlayState.repeatDays).toUpperCase()}`
                : "";
              showToast(`SAVED · ${formatCardDuration(slotOverlayState.mins || 30)}${repTxt}`);
            }
            break;
          }


          case "card-delete-schedule": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const schedId = trigger.dataset.schedId || "";
            const task = state.tasks.find(item => item.id === tId);
            if (task) {
              pushUndoSnapshot();
              let clearStart = null;
              let clearSpan = 0;
              if (schedId && !schedId.startsWith("__legacy__") && Array.isArray(task.schedules)) {
                const idx = task.schedules.findIndex(sc => sc && sc.id === schedId);
                if (idx >= 0) {
                  const sc = task.schedules[idx];
                  if (!sc.anytime && sc.startHour !== null && sc.startHour !== undefined) {
                    clearStart = Number(sc.startHour);
                    clearSpan = Math.max(1, Math.ceil((Number(sc.mins) || 60) / 60));
                  }
                  task.schedules.splice(idx, 1);
                }
                if (task.schedules.length === 0) {
                  task.repeat = { freq: "none", days: [] };
                } else {
                  const last = task.schedules[task.schedules.length - 1];
                  task.repeat = (last.freq && last.freq !== "none") ? { freq: last.freq, days: Array.isArray(last.days) ? last.days.slice() : [] } : { freq: "none", days: [] };
                }
              } else {
                const ds = trigger.dataset.startHour;
                const dspan = trigger.dataset.spanHours;
                if (ds !== "" && dspan !== "") {
                  clearStart = Number(ds);
                  clearSpan = Math.max(1, Number(dspan));
                }
                task.repeat = { freq: "none", days: [] };
              }
              if (clearStart !== null && Number.isFinite(clearStart) && clearSpan > 0) {
                const sLap = getLapIndex(clearStart);
                for (let li = sLap; li < sLap + clearSpan; li++) {
                  if (li < 24) {
                    const hr = getHourFromLapIndex(li);
                    state.minisectors[hr] = getMinisectorEntries(hr).filter(en => en.taskId !== tId);
                  } else if (state.daySpillover && typeof state.daySpillover === "object") {
                    const tmrKey = getNextDateKey();
                    if (Array.isArray(state.daySpillover[tmrKey])) {
                      state.daySpillover[tmrKey] = state.daySpillover[tmrKey].filter(x => x && x.taskId !== tId);
                    }
                  }
                }
              }
              GameSfx.tap();
              saveState();
              renderCircuitMap();
              openCircuitSlotOverlay(tId);
            }
            break;
          }

          case "circuit-slot-toggle-history": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            if (tId) {
              slotOverlayState.taskId = tId;
              const nextHist = slotOverlayState.backView !== "history";
              slotOverlayState.backView = nextHist ? "history" : "subtasks";
              GameSfx.tap();
              const flipper = document.getElementById("cardOverviewFlipper");
              if (flipper) {
                flipper.classList.toggle("is-history-flipped", nextHist);
              } else {
                openCircuitSlotOverlay(tId);
              }
            }
            break;
          }

          case "circuit-slot-repeat-freq": {
            e.stopPropagation();
            const freq = trigger.dataset.freq || "none";
            const tId = trigger.dataset.taskId;
            if (tId) {
              slotOverlayState.taskId = tId;
              slotOverlayState.repeatFreq = freq;
              if (freq === "none") slotOverlayState.repeatDays = [];
              else if (freq === "daily") slotOverlayState.repeatDays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
              else if (freq === "weekdays") slotOverlayState.repeatDays = ["mon", "tue", "wed", "thu", "fri"];
              else if (freq === "weekly" && (!slotOverlayState.repeatDays || !slotOverlayState.repeatDays.length)) {
                slotOverlayState.repeatDays = ["mon", "wed", "fri"];
              }
              GameSfx.tap();
              openCircuitSlotOverlay(tId);
            }
            break;
          }

          case "circuit-slot-repeat-day": {
            e.stopPropagation();
            const day = trigger.dataset.day;
            const tId = trigger.dataset.taskId;
            if (tId && day) {
              slotOverlayState.taskId = tId;
              const cur = Array.isArray(slotOverlayState.repeatDays) ? slotOverlayState.repeatDays.slice() : [];
              const idx = cur.indexOf(day);
              if (idx >= 0) cur.splice(idx, 1);
              else cur.push(day);
              slotOverlayState.repeatDays = cur;
              slotOverlayState.repeatFreq = inferRepeatFreq(cur);
              GameSfx.tap();
              openCircuitSlotOverlay(tId);
            }
            break;
          }

          case "circuit-slot-set-mode": {
            e.stopPropagation();
            const mode = trigger.dataset.mode === "done" ? "done" : "plan";
            const tId = trigger.dataset.taskId;
            if (tId) {
              slotOverlayState.taskId = tId;
              slotOverlayState.mode = mode;
              if (mode !== "plan" && (slotOverlayState.wizStep || 1) > 3) slotOverlayState.wizStep = 3;
              GameSfx.tap();
              openCircuitSlotOverlay(tId);
            }
            break;
          }

          case "circuit-slot-clear-task": {
            const tId = trigger.dataset.taskId;
            if (tId) {
              pushUndoSnapshot();
              for (let h = 0; h < 24; h++) {
                if (Array.isArray(state.minisectors[h])) {
                  state.minisectors[h] = getMinisectorEntries(h).filter(e => e.taskId !== tId);
                }
              }
              GameSfx.tap();
              saveState();
              renderCircuitMap();
              openCircuitSlotOverlay(tId);
              showToast("REMOVED FROM CIRCUIT", { undo: true });
            }
            break;
          }

          case "circuit-slot-pick-anytime": {
            e.stopPropagation();
            const taskId = trigger.dataset.taskId;
            if (taskId) {
              slotOverlayState.pickedStartHour = "anytime";
              GameSfx.tap();
              if (slotOverlayState.mode === "plan") {
                slotOverlayState.prevWizStep = Number(slotOverlayState.wizStep) || 3;
                slotOverlayState.wizDir = "next";
                slotOverlayState.wizStep = 4;
              }
              openCircuitSlotOverlay(taskId);
            }
            break;
          }

          case "circuit-slot-pick-hour": {
            e.stopPropagation();
            const h = Number(trigger.dataset.hour);
            const taskId = trigger.dataset.taskId;
            const task = taskId ? state.tasks.find(t => t.id === taskId) : null;
            if (!Number.isNaN(h) && h >= 0 && h < 24 && task) {
              const hourEntries = getMinisectorEntries(h);
              if (hourEntries.some(e => e.taskId === taskId)) {
                pushUndoSnapshot();
                let clearedHours = 0;
                for (let hr = 0; hr < 24; hr++) {
                  const existing = getMinisectorEntries(hr);
                  const next = existing.filter(e => e.taskId !== taskId);
                  if (next.length !== existing.length) {
                    state.minisectors[hr] = next;
                    clearedHours += 1;
                  }
                }
                GameSfx.tap();
                saveState();
                renderCircuitMap();
                openCircuitSlotOverlay(taskId);
                showToast(clearedHours > 1 ? `REMOVED ALL ${clearedHours}H SLICES` : `REMOVED FROM ${formatHour12(h)}`, { undo: true });
                break;
              }
              const logMins = Math.max(5, Number(slotOverlayState.mins) || Number(task.minutes) || 30);
              const isDoneMode = slotOverlayState.mode === "done";
              pushUndoSnapshot();
              let remaining = logMins;
              const startLapIdx = getLapIndex(h);
              let addedCount = 0;
              let lastHour = h;
              for (let lapIdx = startLapIdx; lapIdx < 24 && remaining > 0; lapIdx++) {
                const targetHour = getHourFromLapIndex(lapIdx);
                const existing = getMinisectorEntries(targetHour);
                const used = existing.reduce((sum, e) => sum + e.minutes, 0);
                const free = Math.max(0, 60 - used);
                if (lapIdx === startLapIdx && free === 0) {
                  undoSnapshot = null;
                  showToast(`${formatHour12(targetHour)} FULL (60/60M)`);
                  break;
                }
                if (free > 0 && !existing.some(e => e.taskId === taskId)) {
                  const slice = Math.min(remaining, free);
                  state.minisectors[targetHour] = [...existing, { taskId, minutes: slice }];
                  remaining -= slice;
                  lastHour = targetHour;
                  addedCount += 1;
                }
              }
              if (remaining > 0) {
                recordDaySpillover(taskId, remaining, 5);
              }
              if (addedCount > 0) {
                slotOverlayState.pickedStartHour = h;
                state.selectedMinisectorHour = h;
                if (isDoneMode) {
                  if (task.completed) applyTaskCompletionTelemetry(task, false);
                  task.actualMinutes = logMins;
                  task.completed = true;
                  const modeSpec = applyTaskCompletionTelemetry(task, true, logMins);
                  GameSfx.confirm();
                  syncThemeAndChrome();
                  saveState();
                  renderCircuitMap();
                  switchView(state.activeView);
                  openCircuitSlotOverlay(taskId);
                  triggerAutoRadio("task_complete", task, true);
                  showToast(`DONE · ${formatCardDuration(logMins)} AT ${formatHour12(h)} · +${modeSpec.points} XP`, { undo: true });
                } else {
                  GameSfx.confirm();
                  saveState();
                  renderCircuitMap();
                  openCircuitSlotOverlay(taskId);
                  const spillTxt = remaining > 0 ? ` · ${formatCardDuration(remaining)} → TOMORROW` : "";
                  showToast(addedCount > 1
                    ? `SLOTTED ${formatHour12(h)} – ${formatHour12(lastHour)}${spillTxt}`
                    : `SLOTTED AT ${formatHour12(h)}${spillTxt}`, { undo: true });
                }
              }
            }
            break;
          }

          case "close-inspector":
            closeCardInspector();
            break;

          case "select-active-sector": {
            e.stopPropagation();
            const task = state.tasks.find(t => t.id === trigger.dataset.taskId);
            const sec = task && task.sectors && task.sectors.find(s => s.id === trigger.dataset.sectorId);
            if (sec) {
              GameSfx.tap();
              state.activeSectorId = sec.id;
              saveState();
              renderCockpit();
            }
            break;
          }

          case "toggle-sector": {
            e.stopPropagation();
            const task = state.tasks.find(t => t.id === trigger.dataset.taskId);
            const sec = task && task.sectors && task.sectors.find(s => s.id === trigger.dataset.sectorId);
            if (sec) {
              sec.completed = !sec.completed;
              if (sec.completed) GameSfx.confirm();
              else GameSfx.tap();
              state.score = Math.max(0, state.score + (sec.completed ? 5 : -5));
              syncThemeAndChrome();
              saveState();
              if (document.getElementById("cardInspectorBackdrop").classList.contains("open")) openCardInspector(task.id);
              if (activeCircuitSlotTaskId === task.id && document.getElementById("circuitSlotBackdrop")?.classList.contains("open")) openCircuitSlotOverlay(task.id);
              switchView(state.activeView);
            }
            break;
          }

          case "record-sector-time": {
            e.stopPropagation();
            const task = state.tasks.find(t => t.id === trigger.dataset.taskId);
            const sec = task && task.sectors && task.sectors.find(s => s.id === trigger.dataset.sectorId);
            const add = Number(trigger.dataset.addSec) || 60;
            if (sec) {
              GameSfx.tap();
              sec.recordedSec = (Number(sec.recordedSec) || 0) + add;
              state.activeTaskId = task.id;
              state.activeSectorId = sec.id;
              saveState();
              if (document.getElementById("cardInspectorBackdrop").classList.contains("open")) openCardInspector(task.id);
              switchView(state.activeView);
            }
            break;
          }

          case "inspector-toggle-sector-clock":
          case "cockpit-sector-rec": {
            e.stopPropagation();
            const tId = trigger.dataset.taskId;
            const sId = trigger.dataset.sectorId;
            const same = state.sectorRecorderRunning && state.activeTaskId === tId && state.activeSectorId === sId;
            state.activeTaskId = tId;
            state.activeSectorId = sId;
            state.sectorRecorderRunning = !same;
            GameSfx.toggle(state.sectorRecorderRunning);
            saveState();
            if (document.getElementById("cardInspectorBackdrop").classList.contains("open")) openCardInspector(tId);
            if (state.activeView === "cockpit") renderCockpit();
            break;
          }

          case "toggle-sector-recorder":
            state.sectorRecorderRunning = !state.sectorRecorderRunning;
            GameSfx.toggle(state.sectorRecorderRunning);
            saveState();
            renderCockpit();
            break;

          case "launch-task-hud":
          case "inspector-launch-cockpit": {
            e.stopPropagation();
            if (!requireFullTyreStrategyOrWarn()) break;
            const task = state.tasks.find(t => t.id === trigger.dataset.taskId);
            if (task) {
              const modeKey = normalizeDriveMode(task.driveMode || task.category, task.tab);
              const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
              GameSfx.toggle(true);
              closeCardInspector();
              state.activeTaskId = task.id;
              if (task.sectors && task.sectors.length) state.activeSectorId = task.sectors[0].id;
              state.timerInitialSec = task.minutes * 60;
              state.timerRemainingSec = task.minutes * 60;
              state.timerRunning = true;
              syncThemeAndChrome();
              saveState();
              switchView("cockpit");
              triggerAutoRadio("task_start", task, true);
              showToast(`${modeSpec.label} ENGAGED · ${formatModeTelemetryBadge(modeSpec)}`);
            }
            break;
          }

          case "inspector-complete": {
            const task = state.tasks.find(t => t.id === trigger.dataset.taskId);
            if (task) {
              if (!task.completed) {
                closeCardInspector();
                openActualTimeModal(task.id, null, null);
                break;
              }
              task.completed = false;
              const modeSpec = applyTaskCompletionTelemetry(task, false);
              task.actualMinutes = null;
              GameSfx.tap();
              syncThemeAndChrome();
              saveState();
              openCardInspector(task.id);
              switchView(state.activeView);
              showToast(`${modeSpec.label} UNDONE`);
            }
            break;
          }

          case "edit-task":
          case "inspector-edit":
            e.stopPropagation();
            closeCardInspector();
            openTaskModal(trigger.dataset.taskId, null);
            break;

          case "inspector-delete": {
            const idx = state.tasks.findIndex(t => t.id === trigger.dataset.taskId);
            if (idx >= 0) {
              GameSfx.tap();
              const removedId = state.tasks[idx].id;
              state.tasks.splice(idx, 1);
              if (Array.isArray(state.minisectors)) {
                state.minisectors = state.minisectors.map((_, idx) => getMinisectorEntries(idx).filter(e => e.taskId !== removedId));
              }
              saveState();
              closeCardInspector();
              switchView(state.activeView);
            }
            break;
          }

          case "open-new-task":
            openTaskModal(null, trigger.dataset.tab || "strategy");
            break;

          case "close-task-modal":
            closeTaskModal();
            break;

          case "deploy-ers": {
            const cur = getActiveTask();
            const modeKey = cur ? normalizeDriveMode(cur.driveMode || cur.category, cur.tab) : "CRUISE";
            const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
            const cost = modeSpec.deployCost || 10;
            GameSfx.tap();
            state.ers = Math.max(0, state.ers - cost);
            saveState();
            syncThemeAndChrome();
            showToast(`${modeSpec.label} DEPLOY -${cost}% · ENERGY ${formatErsPercent(state.ers)}%`);
            break;
          }

          case "recharge-ers":
            GameSfx.subtab();
            state.ers = Math.min(100, state.ers + 15);
            saveState();
            syncThemeAndChrome();
            showToast(`RECHARGE +15% · ENERGY ${formatErsPercent(state.ers)}%`);
            break;

          case "select-cockpit-task": {
            const chosen = state.tasks.find(t => t.id === trigger.dataset.taskId);
            if (chosen) {
              GameSfx.tap();
              state.activeTaskId = chosen.id;
              if (chosen.sectors && chosen.sectors.length) state.activeSectorId = chosen.sectors[0].id;
              state.timerRunning = false;
              state.sectorRecorderRunning = false;
              const chosenHasDur = !chosen.flexible && Number(chosen.minutes) > 0;
              state.timerInitialSec = chosenHasDur ? chosen.minutes * 60 : 0;
              state.timerRemainingSec = chosenHasDur ? chosen.minutes * 60 : 0;
              saveState();
              renderCockpit();
            }
            break;
          }

          case "hud-toggle-run":
            if (!state.timerRunning && !getActiveTask()) {
              GameSfx.tap();
              showToast("SELECT A TASK CARD FIRST");
              break;
            }
            if (!state.timerRunning && !requireFullTyreStrategyOrWarn()) break;
            state.timerRunning = !state.timerRunning;
            GameSfx.toggle(state.timerRunning);
            saveState();
            renderCockpit();
            if (state.timerRunning) triggerAutoRadio("task_start", getActiveTask(), false);
            break;

          case "hud-add-5m":
            if (!getActiveTask()) {
              GameSfx.tap();
              showToast("SELECT A TASK CARD FIRST");
              break;
            }
            GameSfx.tap();
            state.timerRemainingSec += 300;
            state.timerInitialSec += 300;
            saveState();
            renderCockpit();
            break;

          case "hud-complete-task": {
            const cur = getActiveTask();
            if (cur) {
              state.timerRunning = false;
              state.sectorRecorderRunning = false;
              const curHasDur = !cur.flexible && Number(cur.minutes) > 0;
              const elapsedMins = !curHasDur
                ? Math.max(1, Math.round(state.timerRemainingSec / 60))
                : Math.max(1, Math.round((state.timerInitialSec - state.timerRemainingSec) / 60) || cur.minutes);
              openActualTimeModal(cur.id, elapsedMins, null);
            } else {
              GameSfx.tap();
              showToast("SELECT A TASK CARD FIRST");
            }
            break;
          }

          case "hud-reset-timer": {
            const cur = getActiveTask();
            GameSfx.tap();
            state.timerRunning = false;
            state.sectorRecorderRunning = false;
            const curHasDur = Boolean(cur && !cur.flexible && Number(cur.minutes) > 0);
            state.timerInitialSec = curHasDur ? cur.minutes * 60 : 0;
            state.timerRemainingSec = state.timerInitialSec;
            saveState();
            renderCockpit();
            break;
          }

          case "next-radio":
            dismissQuirkRadio(); {
            currentRadioOverride = null;
            const drv = getDriver();
            const list = RADIO_SCRIPTS[drv.id] || RADIO_SCRIPTS.antonelli;
            state.radioIndex = (state.radioIndex + 1) % list.length;
            saveState();
            renderTeamRadio(true, null);
            GameSfx.radioPing();
            break;
          }

          case "minimize-radio":
            state.radioMinimized = true;
            saveState();
            renderTeamRadio(false, "minimize");
            GameSfx.panelClose();
            break;

          case "expand-radio":
            state.radioMinimized = false;
            saveState();
            renderTeamRadio(true, "expand");
            GameSfx.panelOpen();
            break;

          case "toggle-theme":
            GameSfx.tap();
            state.theme = state.theme === "dark" ? "light" : "dark";
            saveState();
            syncThemeAndChrome();
            showToast(state.theme === "dark" ? "🌙 DARK MODE ENABLED" : "☀️ LIGHT MODE ENABLED");
            break;

          case "toggle-audio":
            state.audioEnabled = !(state.audioEnabled !== false);
            saveState();
            syncThemeAndChrome();
            GameSfx.audioStateChanged(state.audioEnabled);
            showToast(state.audioEnabled ? "AUDIO ENABLED" : "AUDIO MUTED");
            break;

          case "open-settings-modal":
            openSettingsModal();
            break;

          case "close-settings-modal":
            closeSettingsModal();
            break;

          case "export-backup-json": {
            try {
              saveState();
              const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `pitwall_backup_${getLocalDateKey()}.json`;
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(() => URL.revokeObjectURL(url), 1500);
              GameSfx.confirm();
              showToast("BACKUP EXPORTED");
            } catch (_e) {
              showToast("EXPORT FAILED");
            }
            break;
          }

          case "import-backup-json": {
            const inp = document.getElementById("backupJsonInput");
            if (inp) inp.click();
            break;
          }

          case "arm-reset-all": {
            GameSfx.tap();
            const initial = document.getElementById("resetPromptInitial");
            const confirmBox = document.getElementById("resetConfirmBox");
            if (initial) initial.style.display = "none";
            if (confirmBox) confirmBox.classList.add("open");
            break;
          }

          case "cancel-reset-all":
            GameSfx.tap();
            resetSettingsConfirmUi();
            break;

          case "confirm-reset-all":
            GameSfx.tap();
            closeSettingsModal();
            localStorage.removeItem(STORAGE_KEY);
            state = createDefaultState();
            state.ftueCompleted = false;
            saveState();
            switchView("paddock");
            renderTeamRadio(false, null);
            openFtueStage(0);
            showToast("ALL DATA RESET");
            break;

          case "toggle-cockpit-circuit": {
            GameSfx.tap();
            state.cockpitMiniCircuitCollapsed = !state.cockpitMiniCircuitCollapsed;
            saveState();
            renderCockpit();
            break;
          }
          case "toggle-cockpit-timeline": {
            GameSfx.tap();
            state.cockpitTimelineCollapsed = !state.cockpitTimelineCollapsed;
            saveState();
            renderCockpit();
            break;
          }
          case "pick-cockpit-video": {
            GameSfx.tap();
            const vInput = document.getElementById("cockpitTrackVideoInput");
            if (vInput) vInput.click();
            break;
          }
          case "clear-cockpit-video": {
            GameSfx.tap();
            removeCockpitBgVideo();
            showToast("TRACK VIDEO REMOVED");
            break;
          }
          case "toggle-cockpit-fullscreen": {
            GameSfx.tap();
            const cockpitPanel = document.getElementById("view-cockpit");
            if (cockpitPanel) cockpitPanel.classList.remove("is-switching-in");
            const active = document.body.classList.toggle("cockpit-fullscreen-active");
            const btn = document.getElementById("cockpitFullscreenBtn");
            if (btn) btn.textContent = active ? "✕ EXIT" : "⛶ FULLSCREEN";
            try {
              if (active && document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else if (!active && document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
              }
            } catch (_) {}
            break;
          }
        }
      });

      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && document.body.classList.contains("cockpit-fullscreen-active")) {
          document.body.classList.remove("cockpit-fullscreen-active");
          const btn = document.getElementById("cockpitFullscreenBtn");
          if (btn) btn.textContent = "⛶ FULLSCREEN";
        }
      });


      setInterval(() => {
        if (!state.timerRunning || state.vscActive || state.activeView !== "cockpit") return;
        const now = performance.now();
        const elapsedMs = (now - lastCockpitSecTickMs) % 1000;
        const centis = Math.max(0, Math.min(99, Math.floor(elapsedMs / 10)));
        const chronoEl = document.getElementById("cockpitChronoDisplay");
        if (chronoEl) {
          const totalSec = Math.max(1, state.timerInitialSec);
          const elapsedSec = Math.max(0, totalSec - state.timerRemainingSec);
          chronoEl.textContent = formatCockpitChrono(elapsedSec, centis);
        }

        const task = getActiveTask();
        const modeKey = task ? normalizeDriveMode(task.driveMode || task.category, task.tab) : "CRUISE";
        const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
        const isDeploy = modeSpec.umbrella === "DRIVE";
        const t = now / 1000;

        const highWave = Math.max(6, Math.min(10, Math.round(8.3 + 1.4 * Math.sin(t * 3.1) + 0.7 * Math.cos(t * 6.4))));
        const lowWave = Math.max(1, Math.min(4, Math.round(2.1 + 1.1 * Math.sin(t * 2.3 + 1.1))));

        const brakeLit = isDeploy ? lowWave : highWave;
        const throttleLit = isDeploy ? highWave : lowWave;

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

        const concentricLiveBars = (side, litCount, fillOn, strokeOn) => {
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

        const hErsRadial = document.getElementById("haloErsRadialGroup");
        if (hErsRadial) {
          hErsRadial.innerHTML = concentricLiveBars("left", brakeLit, "#38bdf8", "#7dd3fc");
        }

        const hPaceRadial = document.getElementById("haloPaceRadialGroup");
        if (hPaceRadial) {
          hPaceRadial.innerHTML = concentricLiveBars("right", throttleLit, "#10b981", "#34d399");
        }
      }, 55);

      applyPassiveErsDrain(true);
      setInterval(() => {
        applyPassiveErsDrain(false);
      }, 10000);
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden) applyPassiveErsDrain(true);
      });
      window.addEventListener("focus", () => applyPassiveErsDrain(true));
      window.addEventListener("beforeunload", () => {
        if (!state.vscActive) applyPassiveErsDrain(false);
        else { state.ersLastTickAt = Date.now(); saveState(); }
      });

      setInterval(() => {
        if (state.vscActive) return;
        let dirty = false;
        if (state.timerRunning) {
          dirty = true;
          lastCockpitSecTickMs = performance.now();
          const tickTask = getActiveTask();
          if (tickTask && (tickTask.flexible || !(Number(tickTask.minutes) > 0))) {
            state.timerRemainingSec += 1;
          } else if (state.timerRemainingSec > 0) {
            state.timerRemainingSec -= 1;
          } else {
            const cur = getActiveTask();
            state.timerRunning = false;
            if (cur) {
              cur.completed = true;
              const modeSpec = applyTaskCompletionTelemetry(cur, true);
              showToast(modeSpec.wastedErs > 0
                ? `STINT COMPLETE · ${modeSpec.label} +${modeSpec.points} XP · ${modeSpec.wastedErs}% HARVEST WASTED`
                : `STINT COMPLETE · ${modeSpec.label} · ${formatModeTelemetryBadge(modeSpec, modeSpec.points)}`);
            } else {
              state.score += 12;
              state.ers = Math.max(0, state.ers - 5);
              showToast("STINT COMPLETE · +12 XP");
            }
            syncThemeAndChrome();
          }
        }
        if (state.sectorRecorderRunning) {
          const curTask = getActiveTask();
          const curSec = curTask && curTask.sectors && curTask.sectors.find(s => s.id === state.activeSectorId);
          if (curSec) {
            curSec.recordedSec = (Number(curSec.recordedSec) || 0) + 1;
            dirty = true;
          } else {
            state.sectorRecorderRunning = false;
            dirty = true;
          }
        }
        if (dirty) {
          saveState();
          document.getElementById("railLiveDot").classList.toggle("active", state.timerRunning || state.sectorRecorderRunning);
          if (state.activeView === "cockpit") renderCockpit();
          if (document.getElementById("cardInspectorBackdrop").classList.contains("open") && state.sectorRecorderRunning) {
            const inspTask = getActiveTask();
            if (inspTask) openCardInspector(inspTask.id);
          }
        }
      }, 1000);

      let introOpened = false;
      let autoOpenTimer = null;

      function openGarageWallIntro() {
        if (introOpened) return;
        introOpened = true;
        clearTimeout(autoOpenTimer);

        const vInput = document.getElementById("cockpitTrackVideoInput");
        if (vInput) {
          vInput.addEventListener("change", () => {
            const file = vInput.files && vInput.files[0];
            if (!file) return;
            applyCockpitBgVideo(file);
            saveCockpitVideoBlob(file);
            showToast("🎬 TRACK VIDEO LOADED");
            vInput.value = "";
          });
        }
        loadCockpitVideoBlob().then(blob => {
          if (blob) applyCockpitBgVideo(blob);
        });
        document.addEventListener("pointerdown", () => {
          const bgV = document.getElementById("cockpitBgVideo");
          if (bgV && bgV.classList.contains("is-active") && bgV.paused) {
            tryPlayCockpitVideo(bgV);
          }
        }, { passive: true });

        const splash = document.getElementById("intro-splash");
        if (!splash) return;

        if (state.ftueCompleted === false) {
          renderFtueStage();
          const ftueEl = document.getElementById("ftue-fullscreen-stage");
          if (ftueEl) ftueEl.classList.add("open");
        }

        splash.classList.add("is-opening");

        setTimeout(() => {
          document.body.classList.remove("garage-unlit");
          document.body.classList.add("garage-lights-booting");
          if (state.ftueCompleted !== false) {
            replayAppEntrance();
          }
          if (state.ftueCompleted === false) {
            openFtueStage(ftueStep);
          }
        }, 320);

        setTimeout(() => {
          splash.classList.add("is-hidden");
          splash.classList.remove("is-opening");
          if (state.ftueCompleted === false) {
            openFtueStage(ftueStep);
          }
        }, 1220);

        setTimeout(() => {
          document.body.classList.remove("garage-lights-booting");
        }, 1750);
      }

      window.addEventListener("DOMContentLoaded", () => {
        ensureDailyRollover();
        saveState();
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "hidden") saveState();
        });
        window.addEventListener("beforeunload", () => saveState());
        const taskFlexToggle = document.getElementById("taskInputFlexible");
        if (taskFlexToggle) {
          taskFlexToggle.addEventListener("change", () => {
            const off = taskFlexToggle.checked;
            const hEl = document.getElementById("taskInputHours");
            const mEl = document.getElementById("taskInputMinutes");
            if (hEl) { hEl.disabled = off; hEl.style.opacity = off ? "0.45" : "1"; }
            if (mEl) { mEl.disabled = off; mEl.style.opacity = off ? "0.45" : "1"; }
          });
        }
        const backupInp = document.getElementById("backupJsonInput");
        if (backupInp) {
          backupInp.addEventListener("change", () => {
            const file = backupInp.files && backupInp.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              try {
                const parsed = JSON.parse(String(reader.result || "{}"));
                if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.tasks)) {
                  showToast("INVALID BACKUP FILE");
                  return;
                }
                state = Object.assign(state, parsed);
                ensureDailyRollover();
                saveState();
                syncThemeAndChrome();
                renderStrategy();
                renderCockpit();
                renderPaddock();
                renderChampionship();
                GameSfx.confirm();
                showToast("BACKUP RESTORED");
              } catch (_e) {
                showToast("INVALID BACKUP FILE");
              } finally {
                backupInp.value = "";
              }
            };
            reader.readAsText(file);
          });
        }
        syncThemeAndChrome();
        renderTeamRadio(false, null);
        initCircuitPanZoom();
        applyCircuitTransform();
        window.addEventListener("resize", () => {
          applyCircuitTransform();
          const newCols = getDeckColsCount();
          if (newCols !== lastDeckCols && state.activeView === "strategy") {
            renderStrategy();
          }
        });

        suppressNextCardClick = false;
        let isDeckDraggingCard = false;

        (() => {
          const grid = document.getElementById("strategyCardsGrid");
          if (!grid) return;
          let touchStartX = 0;
          let touchStartY = 0;
          grid.addEventListener("touchstart", ev => {
            if (isDeckDraggingCard || ev.touches.length !== 1) return;
            touchStartX = ev.touches[0].clientX;
            touchStartY = ev.touches[0].clientY;
          }, { passive: true });
          grid.addEventListener("touchend", ev => {
            if (isDeckDraggingCard || ev.changedTouches.length !== 1) return;
            const dx = ev.changedTouches[0].clientX - touchStartX;
            const dy = ev.changedTouches[0].clientY - touchStartY;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
              if (dx < 0) {
                deckPageIndex += 1;
                deckPageAnimDir = "next";
              } else if (deckPageIndex > 0) {
                deckPageIndex -= 1;
                deckPageAnimDir = "prev";
              }
              GameSfx.subtab();
              renderStrategy();
            }
          }, { passive: true });

          // Long-press to drag & reorder task cards with smooth lift + FLIP nudge
          let holdTimer = null;
          let dragCardEl = null;
          let dragTaskId = null;
          let dragGhostEl = null;
          let offsetX = 0;
          let offsetY = 0;
          let pressX = 0;
          let pressY = 0;
          let activePtrId = null;
          let lastSwapTime = 0;
          let pageFlipTimer = null;
          let pageFlipDir = null;

          function cancelHoldTimer() {
            if (holdTimer) {
              clearTimeout(holdTimer);
              holdTimer = null;
            }
          }

          function clearPageFlipHover() {
            if (pageFlipTimer) {
              clearTimeout(pageFlipTimer);
              pageFlipTimer = null;
            }
            pageFlipDir = null;
            document.querySelectorAll(".deck-arrow-btn.is-drop-page-target").forEach(b => b.classList.remove("is-drop-page-target"));
          }

          function triggerCrossPageFlip(dir) {
            const activeTab = state.deckTab === "RECHARGE" ? "RECHARGE" : "DRIVE";
            const activeFilter = VALID_DECK_FILTERS.includes(state.deckFilter) ? state.deckFilter : "ALL";
            const filtered = state.tasks.filter(t => matchesDeckFilter(t, activeTab, activeFilter));
            const perPage = getDeckColsCount() * 2;
            const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
            const targetPage = dir === "prev" ? deckPageIndex - 1 : deckPageIndex + 1;
            if (targetPage < 0 || targetPage >= totalPages) return;

            const anchorIdx = dir === "prev"
              ? (targetPage * perPage + perPage - 1)
              : (targetPage * perPage);
            const anchorTask = filtered[Math.min(filtered.length - 1, Math.max(0, anchorIdx))];
            if (anchorTask && anchorTask.id !== dragTaskId) {
              const fromIdx = state.tasks.findIndex(t => t.id === dragTaskId);
              const toIdx = state.tasks.findIndex(t => t.id === anchorTask.id);
              if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
                const [moved] = state.tasks.splice(fromIdx, 1);
                state.tasks.splice(toIdx, 0, moved);
              }
            }

            deckPageIndex = targetPage;
            deckPageAnimDir = dir;
            renderStrategy();
            const newSlot = grid.querySelector(`.collectible-task-card[data-task-id="${dragTaskId}"]`);
            if (newSlot) {
              dragCardEl = newSlot;
              dragCardEl.classList.add("is-drag-placeholder");
            }
            GameSfx.cardWhoosh();
          }

          function cleanupStrayGhosts() {
            document.querySelectorAll(".deck-drag-ghost").forEach(el => el.remove());
          }

          function finishDrag(commit) {
            cancelHoldTimer();
            clearPageFlipHover();
            if (activePtrId !== null) {
              try {
                if (grid.hasPointerCapture && grid.hasPointerCapture(activePtrId)) {
                  grid.releasePointerCapture(activePtrId);
                }
              } catch (_e) {}
            }
            if (!isDeckDraggingCard) {
              dragCardEl = null;
              dragTaskId = null;
              activePtrId = null;
              document.body.style.touchAction = "";
              grid.style.touchAction = "";
              return;
            }
            isDeckDraggingCard = false;
            grid.style.touchAction = "";
            document.body.style.touchAction = "";

            const ghost = dragGhostEl;
            const slot = dragCardEl;
            dragGhostEl = null;
            dragCardEl = null;
            dragTaskId = null;
            activePtrId = null;

            if (ghost && slot && grid.contains(slot)) {
              const targetRect = slot.getBoundingClientRect();
              ghost.style.transition = "left 0.18s cubic-bezier(0.22, 1, 0.36, 1), top 0.18s cubic-bezier(0.22, 1, 0.36, 1), transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, opacity 0.18s ease";
              ghost.classList.remove("is-lifted");
              ghost.style.left = `${targetRect.left}px`;
              ghost.style.top = `${targetRect.top}px`;
              setTimeout(() => {
                ghost.remove();
                cleanupStrayGhosts();
                slot.classList.remove("is-drag-placeholder");
                if (commit) {
                  GameSfx.cardPlace();
                  saveState();
                  renderStrategy();
                }
              }, 185);
            } else {
              if (ghost) ghost.remove();
              cleanupStrayGhosts();
              if (slot) slot.classList.remove("is-drag-placeholder");
              if (commit) {
                GameSfx.cardPlace();
                saveState();
                renderStrategy();
              }
            }

            setTimeout(() => {
              suppressNextCardClick = false;
            }, 220);
          }

          grid.addEventListener("contextmenu", ev => {
            if (isDeckDraggingCard || holdTimer) {
              ev.preventDefault();
            }
          });

          grid.addEventListener("pointerdown", ev => {
            if (ev.button !== undefined && ev.button !== 0) return;
            const card = ev.target.closest(".collectible-task-card");
            if (!card || !grid.contains(card)) return;
            cancelHoldTimer();
            dragCardEl = card;
            dragTaskId = card.dataset.taskId;
            pressX = ev.clientX;
            pressY = ev.clientY;
            activePtrId = ev.pointerId;

            holdTimer = setTimeout(() => {
              holdTimer = null;
              if (!dragCardEl || !grid.contains(dragCardEl)) return;
              isDeckDraggingCard = true;
              suppressNextCardClick = true;
              cleanupStrayGhosts();
              grid.style.touchAction = "none";
              document.body.style.touchAction = "none";
              try {
                if (grid.setPointerCapture) grid.setPointerCapture(activePtrId);
              } catch (_e) {}

              const rect = dragCardEl.getBoundingClientRect();
              offsetX = pressX - rect.left;
              offsetY = pressY - rect.top;

              dragGhostEl = dragCardEl.cloneNode(true);
              dragGhostEl.classList.add("deck-drag-ghost");
              dragGhostEl.style.width = `${rect.width}px`;
              dragGhostEl.style.height = `${rect.height}px`;
              dragGhostEl.style.left = `${rect.left}px`;
              dragGhostEl.style.top = `${rect.top}px`;
              document.body.appendChild(dragGhostEl);

              // Trigger smooth lift on next frame
              requestAnimationFrame(() => {
                if (dragGhostEl) dragGhostEl.classList.add("is-lifted");
              });

              dragCardEl.classList.add("is-drag-placeholder");
              GameSfx.cardLift();
              if (navigator.vibrate) {
                try { navigator.vibrate(18); } catch (_e) {}
              }
            }, 360);
          });

          window.addEventListener("pointermove", ev => {
            if (activePtrId === null || ev.pointerId !== activePtrId) return;
            if (!isDeckDraggingCard) {
              if (holdTimer && Math.hypot(ev.clientX - pressX, ev.clientY - pressY) > 8) {
                cancelHoldTimer();
              }
              return;
            }
            if (ev.pointerType === "mouse" && (ev.buttons & 1) === 0) {
              finishDrag(true);
              return;
            }
            ev.preventDefault();
            if (dragGhostEl) {
              dragGhostEl.style.left = `${ev.clientX - offsetX}px`;
              dragGhostEl.style.top = `${ev.clientY - offsetY}px`;
            }

            const now = Date.now();
            if (now - lastSwapTime < 130) return;

            const hovered = document.elementFromPoint(ev.clientX, ev.clientY);
            const arrowBtn = hovered ? hovered.closest("[data-action='deck-page-prev'], [data-action='deck-page-next']") : null;
            const gridRect = grid.getBoundingClientRect();
            const nearLeftEdge = ev.clientX <= gridRect.left + 26 && ev.clientY >= gridRect.top && ev.clientY <= gridRect.bottom;
            const nearRightEdge = ev.clientX >= gridRect.right - 26 && ev.clientY >= gridRect.top && ev.clientY <= gridRect.bottom;

            let desiredDir = null;
            if (arrowBtn && !arrowBtn.disabled) {
              desiredDir = arrowBtn.dataset.action === "deck-page-prev" ? "prev" : "next";
            } else if (nearLeftEdge) {
              desiredDir = "prev";
            } else if (nearRightEdge) {
              desiredDir = "next";
            }

            if (desiredDir) {
              const targetBtn = document.querySelector(`[data-action="deck-page-${desiredDir}"]`);
              if (targetBtn && !targetBtn.disabled) {
                if (pageFlipDir !== desiredDir) {
                  clearPageFlipHover();
                  pageFlipDir = desiredDir;
                  targetBtn.classList.add("is-drop-page-target");
                  pageFlipTimer = setTimeout(() => {
                    const dirToFlip = pageFlipDir;
                    clearPageFlipHover();
                    if (isDeckDraggingCard && dirToFlip) {
                      triggerCrossPageFlip(dirToFlip);
                    }
                  }, 420);
                }
                return;
              }
            }
            if (pageFlipDir) clearPageFlipHover();

            const targetCard = hovered ? hovered.closest("#strategyCardsGrid .collectible-task-card") : null;
            if (!targetCard || targetCard === dragCardEl) return;

            const targetTaskId = targetCard.dataset.taskId;
            if (!targetTaskId || targetTaskId === dragTaskId) return;

            const fromIdx = state.tasks.findIndex(t => t.id === dragTaskId);
            const toIdx = state.tasks.findIndex(t => t.id === targetTaskId);
            if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

            lastSwapTime = now;

            // FLIP First: record positions of all sibling cards before DOM move
            const siblings = Array.from(grid.children);
            const firstRects = new Map();
            siblings.forEach(el => {
              if (el !== dragCardEl) {
                firstRects.set(el, el.getBoundingClientRect());
              }
            });

            // Reorder in state.tasks
            const [moved] = state.tasks.splice(fromIdx, 1);
            state.tasks.splice(toIdx, 0, moved);

            // Mirror reorder in DOM
            const domFrom = siblings.indexOf(dragCardEl);
            const domTo = siblings.indexOf(targetCard);
            if (domFrom < domTo) {
              grid.insertBefore(dragCardEl, targetCard.nextSibling);
            } else {
              grid.insertBefore(dragCardEl, targetCard);
            }

            // FLIP Invert: snap siblings back to their old visual positions
            siblings.forEach(el => {
              if (el === dragCardEl) return;
              const first = firstRects.get(el);
              if (!first) return;
              const last = el.getBoundingClientRect();
              const dx = first.left - last.left;
              const dy = first.top - last.top;
              if (dx !== 0 || dy !== 0) {
                el.style.transition = "none";
                el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
              }
            });

            // Force reflow then FLIP Play: smoothly nudge siblings into their new spots
            void grid.offsetWidth;
            siblings.forEach(el => {
              if (el === dragCardEl) return;
              if (el.style.transform) {
                el.style.transition = "transform 0.26s cubic-bezier(0.22, 1, 0.36, 1)";
                el.style.transform = "translate3d(0, 0, 0)";
              }
            });

            GameSfx.cardWhoosh();
          }, { passive: false });

          window.addEventListener("pointerup", ev => {
            if (activePtrId === null || ev.pointerId !== activePtrId) return;
            finishDrag(isDeckDraggingCard);
          });

          window.addEventListener("pointercancel", ev => {
            if (activePtrId === null || ev.pointerId !== activePtrId) return;
            finishDrag(isDeckDraggingCard);
          });

          grid.addEventListener("lostpointercapture", () => {
            if (isDeckDraggingCard) finishDrag(true);
          });

          window.addEventListener("blur", () => {
            if (isDeckDraggingCard || holdTimer) finishDrag(isDeckDraggingCard);
          });
        })();
        setMobileStrategySection(state.mobileStrategySection || "strategy-battery-management", false);
        switchView(state.activeView || "paddock");
        if (state.ftueCompleted !== false) {
          replayAppEntrance();
        }
        if (state.ftueCompleted === false) {
          renderFtueStage();
          const ftueEl = document.getElementById("ftue-fullscreen-stage");
          if (ftueEl) ftueEl.classList.add("open");
        }
        saveState();

        const splash = document.getElementById("intro-splash");
        if (splash) {
          splash.addEventListener("click", openGarageWallIntro);
          splash.addEventListener("keydown", ev => {
            if (ev.key === "Enter" || ev.key === " ") {
              ev.preventDefault();
              openGarageWallIntro();
            }
          });
          autoOpenTimer = setTimeout(openGarageWallIntro, 2000);
        }
      });
  
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && ev.target && ev.target.id === "sessionSubtaskInput") {
          ev.preventDefault();
          const tId = ev.target.dataset.taskId;
          if (tId && addSessionSubtask(tId, ev.target.value)) {
            GameSfx.tap();
            openCircuitSlotOverlay(tId, "overview");
            const nextInp = document.getElementById("sessionSubtaskInput");
            if (nextInp) nextInp.focus();
          }
        }
      });

      document.addEventListener("input", (ev) => {
        const el = ev.target;
        if (el && el.id === "cardSessionTitleInput") {
          const tId = el.dataset.taskId;
          if (tId) {
            setSessionTitle(tId, el.value);
            saveState();
            if (typeof renderCircuitMap === "function") renderCircuitMap();
            if (state.activeView === "cockpit" && typeof renderCockpit === "function") renderCockpit();
          }
        }
      });

      setInterval(() => {
        if (typeof ensureDailyRollover === "function" && ensureDailyRollover()) {
          if (typeof syncThemeAndChrome === "function") syncThemeAndChrome();
          if (typeof renderCockpit === "function") renderCockpit();
          if (typeof renderChampionship === "function") renderChampionship();
        }
        if (typeof renderStrategy === "function") renderStrategy();
        if (typeof renderCircuitForecast === "function") renderCircuitForecast();
        if (slotOverlayState && slotOverlayState.taskId && document.getElementById("circuitSlotBackdrop")?.classList.contains("open")) {
          const openTask = state.tasks.find(x => x.id === slotOverlayState.taskId);
          if (isHydrationCard(openTask)) openCircuitSlotOverlay(openTask.id, slotOverlayState.step);
        }
      }, 60000);


      // Interactive drag-down water level on Hydration tumblers
      (function bindHydrationTumblerDrag() {
        let activeTumbler = null;
        const updateFromPointer = (ev, saveNow) => {
          if (!activeTumbler) return;
          const rect = activeTumbler.getBoundingClientRect();
          if (!rect.height) return;
          const y = Math.max(0, Math.min(rect.height, ev.clientY - rect.top));
          // Top = full (100%), Bottom = empty (0%)
          const fillRatio = 1 - (y / rect.height);
          const waterEl = activeTumbler.querySelector(".hydrate-drag-water");
          if (waterEl) waterEl.style.height = `${(fillRatio * 100).toFixed(1)}%`;
          const stage = activeTumbler.closest("#hydrateTumblersStage");
          if (!stage) return;
          let drunkTotal = 0;
          stage.querySelectorAll(".hydrate-drag-tumbler").forEach(el => {
            const cap = Number(el.dataset.tumblerCap) || HYDRATION_TUMBLER_OZ;
            const w = el.querySelector(".hydrate-drag-water");
            const pct = w ? (parseFloat(w.style.height) || 0) : 0;
            const rem = (pct / 100) * cap;
            drunkTotal += (cap - rem);
          });
          drunkTotal = Math.max(0, Math.min(HYDRATION_GOAL_OZ, Math.round(drunkTotal)));
          const ozEl = document.getElementById("hydrateMinimalOz");
          if (ozEl) ozEl.innerHTML = `${drunkTotal}<span>/ ${HYDRATION_GOAL_OZ} OZ</span>`;
          if (saveNow) {
            const h = ensureHydrationState();
            const increased = drunkTotal > (Number(h.totalOz) || 0);
            h.totalOz = drunkTotal;
            h.refills = Math.floor(drunkTotal / HYDRATION_TUMBLER_OZ);
            if (increased) h.lastLoggedAt = Date.now();
            else if (drunkTotal === 0) h.lastLoggedAt = 0;
            saveState();
            if (typeof renderAll === "function") renderAll();
          }
        };
        document.addEventListener("pointerdown", ev => {
          const t = ev.target && ev.target.closest ? ev.target.closest(".hydrate-drag-tumbler") : null;
          if (!t) return;
          ev.preventDefault();
          ev.stopPropagation();
          activeTumbler = t;
          activeTumbler.classList.add("is-dragging");
          try { activeTumbler.setPointerCapture(ev.pointerId); } catch (_) {}
          updateFromPointer(ev, false);
        });
        document.addEventListener("pointermove", ev => {
          if (!activeTumbler) return;
          ev.preventDefault();
          updateFromPointer(ev, false);
        });
        const finishDrag = ev => {
          if (!activeTumbler) return;
          updateFromPointer(ev, true);
          activeTumbler.classList.remove("is-dragging");
          activeTumbler = null;
        };
        document.addEventListener("pointerup", finishDrag);
        document.addEventListener("pointercancel", finishDrag);
      })();


      document.addEventListener("change", (ev) => {
        if (ev.target && ev.target.id === "circuitDateInput" && ev.target.value) {
          window.circuitViewDateKey = ev.target.value;
          GameSfx.tap();
          renderCircuitMap();
        }
      });
