"use strict";

      const CONSTRUCTORS = [
        {
          id: "mercedes",
          name: "Mercedes",
          chassis: "W17",
          carProfile: {
            description: "Class-leading MGU-K efficiency and straight-line energy deployment; thrives on power-hungry circuits with heavy battery drain.",
            strength: "Long Straights & High-Drain Tracks (-20% ⚡ drain at Monza & Spa)",
            weakness: "Tight Low-Speed Street Corners (-5% Soft XP at Monaco)"
          },
          color: "#00D2BE",
          podiumGrad: "linear-gradient(145deg, rgba(255,255,255,0.85) 0%, rgba(230,252,248,0.82) 100%)",
          pts: 148,
          logoUrl: "https://media.formula1.com/image/upload/c_lfill,w_48/q_auto/v1740000001/common/f1/2026/mercedes/2026mercedeslogowhite.webp",
          carImg: "https://media.formula1.com/d_team_car_fallback_image.png/content/dam/fom-website/teams/2025/mercedes.png",
          drivers: [
            {
              id: "antonelli",
              name: "Kimi Antonelli",
              lastName: "ANTONELLI",
              tla: "ANT",
              number: 12,
              country: "Italy",
              flag: "🇮🇹",
              engineer: "BONO",
              strategist: "ROSIE WAIT",
              drivingStyle: "Late-Braking Apex Attack",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 88 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 84 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 76 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/mercedes/andant01/2026mercedesandant01right.webp"
            },
            {
              id: "russell",
              name: "George Russell",
              lastName: "RUSSELL",
              tla: "RUS",
              number: 63,
              country: "United Kingdom",
              flag: "🇬🇧",
              engineer: "MARCUS DUDLEY",
              strategist: "ROSIE WAIT",
              drivingStyle: "Precision Delta Execution",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 74 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 78 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 72 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/mercedes/georus01/2026mercedesgeorus01right.webp"
            }
          ]
        },
        {
          id: "ferrari",
          name: "Ferrari",
          chassis: "SF-26",
          carProfile: {
            description: "Razor-sharp mechanical traction and kerb-riding balance in technical corners; vulnerable to heavy energy depletion on long flat-out straights.",
            strength: "Technical & Balanced Circuits (+12% Deploy XP at Monaco & Silverstone)",
            weakness: "Long-Straight Battery Drain (+15% ⚡ drain at Monza & Spa)"
          },
          color: "#E8002D",
          podiumGrad: "linear-gradient(145deg, rgba(255,255,255,0.85) 0%, rgba(254,235,235,0.82) 100%)",
          pts: 142,
          logoUrl: "https://media.formula1.com/image/upload/c_lfill,w_48/q_auto/v1740000001/common/f1/2026/ferrari/2026ferrarilogowhite.webp",
          carImg: "https://media.formula1.com/d_team_car_fallback_image.png/content/dam/fom-website/teams/2025/ferrari.png",
          drivers: [
            {
              id: "leclerc",
              name: "Charles Leclerc",
              lastName: "LECLERC",
              tla: "LEC",
              number: 16,
              country: "Monaco",
              flag: "🇲🇨",
              engineer: "BRYAN BOZZI",
              strategist: "RAVI RAO",
              drivingStyle: "Knife-Edge Front Rotation",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 92 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 89 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 82 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/ferrari/chalec01/2026ferrarichalec01right.webp"
            },
            {
              id: "hamilton",
              name: "Lewis Hamilton",
              lastName: "HAMILTON",
              tla: "HAM",
              number: 44,
              country: "United Kingdom",
              flag: "🇬🇧",
              engineer: "RICCARDO ADAMI",
              strategist: "RAVI RAO",
              drivingStyle: "Progressive Stint Tactician",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 78 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 64 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 58 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/ferrari/lewham01/2026ferrarilewham01right.webp"
            }
          ]
        },
        {
          id: "redbull",
          name: "Red Bull",
          chassis: "RB22",
          carProfile: {
            description: "Aero-efficient downforce platform with relentless high-speed cornering stability and aggressive stint pace.",
            strength: "High-Speed Aero Sweeps (+10% Overtake & Boost XP)",
            weakness: "Slower Pit-Wall Energy Recovery (-10% 🔋 recharge gain)"
          },
          color: "#3671C6",
          podiumGrad: "linear-gradient(145deg, rgba(255,255,255,0.85) 0%, rgba(232,241,254,0.82) 100%)",
          pts: 136,
          logoUrl: "https://media.formula1.com/image/upload/c_lfill,w_48/q_auto/v1740000001/common/f1/2026/redbullracing/2026redbullracinglogowhite.webp",
          carImg: "https://media.formula1.com/d_team_car_fallback_image.png/content/dam/fom-website/teams/2025/red-bull-racing.png",
          drivers: [
            {
              id: "verstappen",
              name: "Max Verstappen",
              lastName: "VERSTAPPEN",
              tla: "VER",
              number: 3,
              country: "Netherlands",
              flag: "🇳🇱",
              engineer: "GP LAMBIASE",
              strategist: "HANNAH SCHMITZ",
              drivingStyle: "Relentless Front-End Authority",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 90 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 86 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 74 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/redbullracing/maxver01/2026redbullracingmaxver01right.webp"
            },
            {
              id: "hadjar",
              name: "Isack Hadjar",
              lastName: "HADJAR",
              tla: "HAD",
              number: 6,
              country: "France",
              flag: "🇫🇷",
              engineer: "PIERRE HAMELIN",
              strategist: "HANNAH SCHMITZ",
              drivingStyle: "High-Commitment Momentum Flow",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 85 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 83 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 79 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/redbullracing/isahad01/2026redbullracingisahad01right.webp"
            }
          ]
        },
        {
          id: "mclaren",
          name: "McLaren",
          chassis: "MCL40",
          carProfile: {
            description: "Versatile all-rounder with gentle thermal tyre management and rapid energy harvesting under braking.",
            strength: "Tyre & Harvest Efficiency (+15% 🔋 recharge & +10% Medium/Hard XP)",
            weakness: "Peak Straight-Line Top Speed (-5% Overtake XP at Monza)"
          },
          color: "#FF8000",
          podiumGrad: "linear-gradient(145deg, rgba(255,255,255,0.85) 0%, rgba(255,243,226,0.82) 100%)",
          pts: 139,
          logoUrl: "https://media.formula1.com/image/upload/c_lfill,w_48/q_auto/v1740000001/common/f1/2026/mclaren/2026mclarenlogowhite.webp",
          carImg: "https://media.formula1.com/d_team_car_fallback_image.png/content/dam/fom-website/teams/2025/mclaren.png",
          drivers: [
            {
              id: "norris",
              name: "Lando Norris",
              lastName: "NORRIS",
              tla: "NOR",
              number: 4,
              country: "United Kingdom",
              flag: "🇬🇧",
              engineer: "WILL JOSEPH",
              strategist: "RANDY SINGH",
              drivingStyle: "Fluid Mid-Corner Carry",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 72 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 68 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 54 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/mclaren/lannor01/2026mclarenlannor01right.webp"
            },
            {
              id: "piastri",
              name: "Oscar Piastri",
              lastName: "PIASTRI",
              tla: "PIA",
              number: 81,
              country: "Australia",
              flag: "🇦🇺",
              engineer: "TOM STALLARD",
              strategist: "RANDY SINGH",
              drivingStyle: "Composed Surgical Precision",
              telemetrySpectrum: [
                { axis: "ENTRY AGGRESSION", leftLabel: "Measured", rightLabel: "Late-Brake", value: 69 },
                { axis: "STINT RHYTHM", leftLabel: "Steady Build", rightLabel: "Sprint Burst", value: 62 },
                { axis: "THERMAL PROFILE", leftLabel: "Cool & Light", rightLabel: "High Load", value: 52 }
              ],
              img: "https://media.formula1.com/image/upload/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/v1740000001/common/f1/2026/mclaren/oscpia01/2026mclarenoscpia01right.webp"
            }
          ]
        }
      ];

      const TYRE_COMPOUNDS = {
        SOFT: { code: "S", name: "Soft", ringColor: "#E10600", maxHours: 4, maxSets: 1, paceMult: 1.5, paceLabel: "1.5x" },
        MEDIUM: { code: "M", name: "Medium", ringColor: "#FACC15", maxHours: 8, maxSets: 1, paceMult: 1.2, paceLabel: "1.2x" },
        HARD: { code: "H", name: "Hard", ringColor: "#F8FAFC", maxHours: 12, maxSets: 1, paceMult: 1.0, paceLabel: "1.0x" }
      };

      const COMPOUND_ORDER = ["SOFT", "MEDIUM", "HARD"];

      // Taxonomy & Color System:
      // - Umbrella Drive modes: OVERTAKE (Red #e10600), BOOST (Orange #ea580c), CRUISE (Yellow #eab308)
      // - Umbrella Recharge categories: FUEL (Green #16a34a), PREP (Blue #2563eb), COOLDOWN (Violet #7c3aed)
      const DRIVE_MODE_SPECS = {
        OVERTAKE: {
          umbrella: "DRIVE",
          label: "OVERTAKE",
          points: 20,
          ersDelta: -18,
          deployCost: 18,
          accent: "#ff1e2d",
          border: "rgba(255, 30, 45, 0.46)",
          surfaceTop: "rgba(255, 255, 255, 0.85)",
          surfaceBot: "rgba(254, 226, 226, 0.78)",
          spineBg: "rgba(255, 30, 45, 0.14)",
          cardGrad: "linear-gradient(155deg, #f87171 0%, #dc2626 50%, #7f1d1d 100%)",
          cardDarkGrad: "linear-gradient(155deg, #dc2626 0%, #7f1d1d 52%, #240707 100%)",
          cardGlow: "rgba(248, 113, 113, 0.42)",
          railGrad: "linear-gradient(165deg, #ffc2c7 0%, #ff2e3d 38%, #dc0a1c 74%, #ff8a93 100%)"
        },
        BOOST: {
          umbrella: "DRIVE",
          label: "BOOST",
          points: 14,
          ersDelta: -12,
          deployCost: 12,
          accent: "#ea580c",
          border: "rgba(234, 88, 12, 0.42)",
          surfaceTop: "rgba(255, 255, 255, 0.85)",
          surfaceBot: "rgba(255, 237, 213, 0.78)",
          spineBg: "rgba(234, 88, 12, 0.14)",
          cardGrad: "linear-gradient(155deg, #fdba74 0%, #ea580c 50%, #7c2d12 100%)",
          cardDarkGrad: "linear-gradient(155deg, #ea580c 0%, #7c2d12 52%, #230d06 100%)",
          cardGlow: "rgba(253, 186, 116, 0.42)",
          railGrad: "linear-gradient(165deg, #ffe4b5 0%, #ff9924 38%, #ff6a00 74%, #ffd166 100%)"
        },
        CRUISE: {
          umbrella: "DRIVE",
          label: "CRUISE",
          points: 8,
          ersDelta: -5,
          deployCost: 6,
          accent: "#d99b06",
          border: "rgba(217, 155, 6, 0.44)",
          surfaceTop: "rgba(255, 255, 255, 0.85)",
          surfaceBot: "rgba(254, 243, 199, 0.78)",
          spineBg: "rgba(217, 155, 6, 0.16)",
          cardGrad: "linear-gradient(155deg, #fde047 0%, #d99b06 50%, #713f12 100%)",
          cardDarkGrad: "linear-gradient(155deg, #ca8a04 0%, #713f12 52%, #1f1407 100%)",
          cardGlow: "rgba(253, 224, 71, 0.42)",
          railGrad: "linear-gradient(165deg, #fefce8 0%, #fde047 38%, #f59e0b 74%, #fef08a 100%)"
        },
        FUEL: {
          umbrella: "RECHARGE",
          label: "FUEL",
          points: 0,
          ersDelta: 15,
          deployCost: 10,
          accent: "#10b981",
          border: "rgba(16, 185, 129, 0.42)",
          surfaceTop: "rgba(255, 255, 255, 0.85)",
          surfaceBot: "rgba(209, 250, 229, 0.78)",
          spineBg: "rgba(16, 185, 129, 0.14)",
          cardGrad: "linear-gradient(155deg, #34d399 0%, #059669 50%, #064e3b 100%)",
          cardDarkGrad: "linear-gradient(155deg, #059669 0%, #065f46 52%, #052019 100%)",
          cardGlow: "rgba(110, 231, 183, 0.46)",
          railGrad: "linear-gradient(165deg, #a7f3d0 0%, #10b981 38%, #2dd4bf 72%, #6ee7b7 100%)"
        },
        PREP: {
          umbrella: "RECHARGE",
          label: "PREP",
          points: 0,
          ersDelta: 12,
          deployCost: 10,
          accent: "#2563eb",
          border: "rgba(37, 99, 235, 0.42)",
          surfaceTop: "rgba(255, 255, 255, 0.85)",
          surfaceBot: "rgba(219, 234, 254, 0.78)",
          spineBg: "rgba(37, 99, 235, 0.14)",
          cardGrad: "linear-gradient(155deg, #60a5fa 0%, #2563eb 50%, #1e40af 100%)",
          cardDarkGrad: "linear-gradient(155deg, #2563eb 0%, #1e3a8a 52%, #0b1433 100%)",
          cardGlow: "rgba(147, 197, 253, 0.48)",
          railGrad: "linear-gradient(165deg, #e0f2fe 0%, #38bdf8 38%, #2563eb 74%, #93c5fd 100%)"
        },
        COOLDOWN: {
          umbrella: "RECHARGE",
          label: "COOLDOWN",
          points: 0,
          ersDelta: 18,
          deployCost: 10,
          accent: "#8b5cf6",
          border: "rgba(139, 92, 246, 0.42)",
          surfaceTop: "rgba(255, 255, 255, 0.85)",
          surfaceBot: "rgba(237, 233, 254, 0.78)",
          spineBg: "rgba(139, 92, 246, 0.14)",
          cardGrad: "linear-gradient(155deg, #c4b5fd 0%, #8b5cf6 50%, #5b21b6 100%)",
          cardDarkGrad: "linear-gradient(155deg, #7c3aed 0%, #4c1d95 52%, #170a2e 100%)",
          cardGlow: "rgba(196, 181, 253, 0.48)",
          railGrad: "linear-gradient(165deg, #f3e8ff 0%, #a855f7 38%, #7c3aed 74%, #ddd6fe 100%)"
        },
        MEDIA: {
          umbrella: "RECHARGE",
          label: "MEDIA",
          points: 0,
          ersDelta: 10,
          deployCost: 10,
          accent: "#ec4899",
          border: "rgba(236, 72, 153, 0.42)",
          surfaceTop: "rgba(255, 255, 255, 0.85)",
          surfaceBot: "rgba(252, 231, 243, 0.78)",
          spineBg: "rgba(236, 72, 153, 0.14)",
          cardGrad: "linear-gradient(155deg, #f9a8d4 0%, #ec4899 50%, #9d174d 100%)",
          cardDarkGrad: "linear-gradient(155deg, #db2777 0%, #831843 52%, #240715 100%)",
          cardGlow: "rgba(249, 168, 212, 0.48)",
          railGrad: "linear-gradient(165deg, #fce7f3 0%, #f472b6 38%, #db2777 74%, #fde047 100%)"
        }
      };

      const ALLOWED_DOMAINS = ["WORK", "ACADEMIC", "PERSONAL"];
      const VALID_DECK_FILTERS = ["ALL", "OVERTAKE", "BOOST", "CRUISE", "FUEL", "PREP", "COOLDOWN", "MEDIA"];

      function normalizeDriveMode(mode, tab) {
        const upper = String(mode || "").toUpperCase();
        if (DRIVE_MODE_SPECS[upper]) return upper;
        if (upper === "RECHARGE") return "COOLDOWN";
        if (tab === "recovery") return "FUEL";
        return "CRUISE";
      }

      function normalizeDomain(domain) {
        return String(domain || "").toUpperCase().trim().slice(0, 24);
      }

      function isRechargeMode(modeKey) {
        const spec = DRIVE_MODE_SPECS[modeKey];
        return spec ? spec.umbrella === "RECHARGE" : false;
      }

      function formatErsDelta(delta) {
        const val = Number(delta) || 0;
        return val > 0 ? `+${val}%` : `${val}%`;
      }

      const CIRCUITS = {
        silverstone: {
          id: "silverstone",
          name: "British Grand Prix",
          gpName: "British GP",
          circuitName: "Silverstone Circuit",
          flag: "🇬🇧",
          targetPts: 200,
          drainMult: 1.0,
          rechargeMult: 1.0,
          deployPtsMult: 1.0,
          tyreMults: { SOFT: 1.5, MEDIUM: 1.2, HARD: 1.0 },
          traits: ["BALANCED", "HIGH_SPEED"],
          subtitle: "Balanced High-Speed · 1.0x ⚡ Drain",
          path: "M 233.4 50.2 Q 245.0 58.0 256.5 66.0 L 296.5 94.0 Q 308.0 102.0 307.3 116.0 L 306.7 130.0 Q 306.0 144.0 316.4 153.4 L 337.6 172.6 Q 348.0 182.0 335.6 188.5 L 310.4 201.5 Q 298.0 208.0 311.4 212.2 L 348.6 223.8 Q 362.0 228.0 372.9 219.2 L 479.1 132.8 Q 490.0 124.0 479.1 115.3 L 449.7 91.8 Q 440.0 84.0 443.2 72.0 L 444.8 66.0 Q 448.0 54.0 459.8 57.9 L 501.7 71.6 Q 515.0 76.0 523.1 87.4 L 543.9 116.6 Q 552.0 128.0 551.2 142.0 L 548.8 186.0 Q 548.0 200.0 535.1 205.4 L 502.9 218.6 Q 490.0 224.0 476.1 225.4 L 423.3 230.8 Q 412.0 232.0 404.0 240.0 L 400.0 244.0 Q 392.0 252.0 381.5 247.8 L 365.0 241.2 Q 352.0 236.0 340.4 243.9 L 319.6 258.1 Q 308.0 266.0 298.1 256.1 L 275.9 233.9 Q 266.0 224.0 253.2 218.3 L 104.8 151.7 Q 92.0 146.0 100.4 134.8 L 113.6 117.2 Q 122.0 106.0 132.8 97.1 L 158.2 76.1 Q 168.0 68.0 160.8 57.6 L 157.2 52.4 Q 150.0 42.0 160.9 35.7 L 175.9 27.0 Q 188.0 20.0 199.6 27.8 Z",
          sf: { x1: 255.2, y1: 43.1, x2: 234.8, y2: 72.9 }
        },
        monza: {
          id: "monza",
          name: "Italian Grand Prix",
          gpName: "Italian GP",
          circuitName: "Autodromo Nazionale Monza",
          flag: "🇮🇹",
          targetPts: 180,
          drainMult: 1.25,
          rechargeMult: 0.95,
          deployPtsMult: 1.1,
          tyreMults: { SOFT: 1.5, MEDIUM: 1.2, HARD: 1.0 },
          traits: ["LONG_STRAIGHTS", "HIGH_DRAIN"],
          subtitle: "Temple of Speed · 1.25x ⚡ Drain · +10% Deploy XP",
          path: "M 226.0 255.0 Q 240.0 256.0 254.0 256.0 L 458.1 256.0 Q 470.0 256.0 480.0 249.6 L 485.0 246.4 Q 495.0 240.0 506.9 239.5 L 531.0 238.6 Q 545.0 238.0 551.1 225.4 L 565.9 194.6 Q 572.0 182.0 561.7 172.6 L 525.3 139.4 Q 515.0 130.0 504.2 121.2 L 498.8 116.8 Q 488.0 108.0 476.0 100.9 L 422.1 69.1 Q 410.0 62.0 396.2 64.4 L 353.8 71.6 Q 340.0 74.0 327.9 81.1 L 277.1 110.9 Q 265.0 118.0 251.0 117.1 L 189.0 112.9 Q 175.0 112.0 163.9 120.5 L 156.1 126.5 Q 145.0 135.0 134.5 144.2 L 92.5 180.8 Q 82.0 190.0 85.2 203.6 L 91.8 232.4 Q 95.0 246.0 109.0 247.0 Z",
          sf: { x1: 240.5, y1: 238.0, x2: 239.5, y2: 274.0 }
        },
        monaco: {
          id: "monaco",
          name: "Monaco Grand Prix",
          gpName: "Monaco GP",
          circuitName: "Circuit de Monaco",
          flag: "🇲🇨",
          targetPts: 220,
          drainMult: 0.85,
          rechargeMult: 1.15,
          deployPtsMult: 1.0,
          tyreMults: { SOFT: 1.65, MEDIUM: 1.2, HARD: 1.0 },
          traits: ["STREET", "TECHNICAL"],
          subtitle: "Street Circuit · 0.85x ⚡ Drain · Soft 1.65x",
          path: "M 113.2 222.2 Q 120.0 210.0 131.4 201.9 L 193.6 158.1 Q 205.0 150.0 216.1 141.4 L 283.9 88.6 Q 295.0 80.0 308.4 76.1 L 401.6 48.9 Q 415.0 45.0 428.4 48.9 L 521.6 76.1 Q 535.0 80.0 524.4 89.2 L 485.6 122.8 Q 475.0 132.0 487.6 138.0 L 552.4 169.0 Q 565.0 175.0 557.4 186.8 L 527.6 233.2 Q 520.0 245.0 506.3 242.1 L 423.7 224.9 Q 410.0 222.0 397.4 228.0 L 332.6 259.0 Q 320.0 265.0 306.0 265.9 L 219.0 271.1 Q 205.0 272.0 191.2 269.9 L 108.8 257.1 Q 95.0 255.0 101.8 242.8 Z",
          sf: { x1: 107.6, y1: 197.0, x2: 132.4, y2: 223.0 }
        },
        spa: {
          id: "spa",
          name: "Belgian Grand Prix",
          gpName: "Belgian GP",
          circuitName: "Circuit de Spa-Francorchamps",
          flag: "🇧🇪",
          targetPts: 240,
          drainMult: 1.2,
          rechargeMult: 1.0,
          deployPtsMult: 1.05,
          tyreMults: { SOFT: 1.65, MEDIUM: 1.3, HARD: 1.0 },
          traits: ["LONG_STRAIGHTS", "HIGH_DRAIN", "ENDURANCE"],
          subtitle: "Endurance Power · 1.20x ⚡ Drain · Soft 1.65x",
          path: "M 129.0 222.4 Q 135.0 235.0 147.1 242.1 L 192.9 268.9 Q 205.0 276.0 217.0 268.8 L 303.0 217.2 Q 315.0 210.0 326.6 202.1 L 443.4 122.9 Q 455.0 115.0 449.4 102.2 L 435.6 70.8 Q 430.0 58.0 443.8 55.7 L 511.2 44.3 Q 525.0 42.0 534.6 52.2 L 565.4 84.8 Q 575.0 95.0 566.4 106.0 L 523.6 161.0 Q 515.0 172.0 504.4 181.1 L 455.6 222.9 Q 445.0 232.0 432.0 237.2 L 368.0 262.8 Q 355.0 268.0 344.1 259.3 L 255.9 188.7 Q 245.0 180.0 231.0 179.2 L 119.0 172.8 Q 105.0 172.0 111.0 184.6 Z",
          sf: { x1: 148.0, y1: 222.5, x2: 122.0, y2: 247.5 }
        }
      };

      // Day-of-week circuit rotation (0 = Sun, 1 = Mon, ..., 6 = Sat).
      // Swap any day to another key in CIRCUITS (e.g., 1: "monza") when its map is ready.
      const WEEKLY_CIRCUIT_SCHEDULE = {
        0: "silverstone", // Sunday
        1: "silverstone", // Monday
        2: "silverstone", // Tuesday
        3: "silverstone", // Wednesday
        4: "silverstone", // Thursday
        5: "silverstone", // Friday
        6: "silverstone"  // Saturday
      };

      function getActiveCircuit() {
        const dayIndex = new Date().getDay();
        const cid = WEEKLY_CIRCUIT_SCHEDULE[dayIndex] || "silverstone";
        return CIRCUITS[cid] || CIRCUITS.silverstone;
      }

      function getCarCircuitMatchup(team, circuit) {
        const tid = team ? team.id : "mercedes";
        const cid = circuit ? circuit.id : "silverstone";
        const isHighDrain = circuit && circuit.traits && circuit.traits.includes("HIGH_DRAIN");
        if (tid === "mercedes") {
          if (isHighDrain) return { badge: `${team.chassis} · ADVANTAGE (-20% ⚡ DRAIN)`, tone: "is-good", drainFactor: 0.8, rechargeFactor: 1.0, deployPtsFactor: 1.0, softFactor: 1.0, medHardFactor: 1.0, overtakeFactor: 1.0 };
          if (cid === "monaco") return { badge: `${team.chassis} · TIGHT CORNERS (-5% SOFT)`, tone: "is-warn", drainFactor: 1.0, rechargeFactor: 1.0, deployPtsFactor: 1.0, softFactor: 0.95, medHardFactor: 1.0, overtakeFactor: 1.0 };
          return { badge: `${team.chassis} · BALANCED MATCHUP`, tone: "is-neutral", drainFactor: 1.0, rechargeFactor: 1.0, deployPtsFactor: 1.0, softFactor: 1.0, medHardFactor: 1.0, overtakeFactor: 1.0 };
        }
        if (tid === "ferrari") {
          if (isHighDrain) return { badge: `${team.chassis} · BATTERY WEAKNESS (+15% ⚡ DRAIN)`, tone: "is-bad", drainFactor: 1.15, rechargeFactor: 1.0, deployPtsFactor: 1.0, softFactor: 1.0, medHardFactor: 1.0, overtakeFactor: 1.0 };
          return { badge: `${team.chassis} · TECH ADVANTAGE (+12% DEPLOY XP)`, tone: "is-good", drainFactor: 1.0, rechargeFactor: 1.0, deployPtsFactor: 1.12, softFactor: 1.0, medHardFactor: 1.0, overtakeFactor: 1.0 };
        }
        if (tid === "redbull") {
          return { badge: `${team.chassis} · +10% ATTACK / -10% 🔋`, tone: "is-good", drainFactor: 1.0, rechargeFactor: 0.9, deployPtsFactor: 1.0, softFactor: 1.0, medHardFactor: 1.0, overtakeFactor: 1.1 };
        }
        if (tid === "mclaren") {
          if (cid === "monza") return { badge: `${team.chassis} · +15% 🔋 / -5% OVERTAKE`, tone: "is-warn", drainFactor: 1.0, rechargeFactor: 1.15, deployPtsFactor: 1.0, softFactor: 1.0, medHardFactor: 1.1, overtakeFactor: 0.95 };
          return { badge: `${team.chassis} · +15% 🔋 / +10% MED-HARD`, tone: "is-good", drainFactor: 1.0, rechargeFactor: 1.15, deployPtsFactor: 1.0, softFactor: 1.0, medHardFactor: 1.1, overtakeFactor: 1.0 };
        }
        return { badge: "BALANCED", tone: "is-neutral", drainFactor: 1.0, rechargeFactor: 1.0, deployPtsFactor: 1.0, softFactor: 1.0, medHardFactor: 1.0, overtakeFactor: 1.0 };
      }

      function getEffectiveTyreMult(compKey) {
        const circuit = getActiveCircuit();
        const team = typeof getTeam === "function" ? getTeam() : null;
        const matchup = getCarCircuitMatchup(team, circuit);
        const base = (circuit.tyreMults && circuit.tyreMults[compKey]) || 1.0;
        if (compKey === "SOFT") return base * matchup.softFactor;
        if (compKey === "MEDIUM" || compKey === "HARD") return base * matchup.medHardFactor;
        return base;
      }

      const HYDRATION_GOAL_OZ = 70;
      const HYDRATION_TUMBLER_OZ = 18;
      const HYDRATION_HALF_OZ = 9;
      const HYDRATION_OPTIMAL_MS = 3 * 60 * 60 * 1000;
      const HYDRATION_NOMINAL_MS = 4.5 * 60 * 60 * 1000;

      function isHydrationCard(task) {
        if (!task) return false;
        return task.kind === "hydration" || task.id === "t-hydrate-stretch";
      }

      function ensureSessionTitles() {
        if (!state.sessionTitles || typeof state.sessionTitles !== "object") {
          state.sessionTitles = {};
        }
        return state.sessionTitles;
      }

      function getSessionTitle(taskId) {
        if (!taskId) return "";
        const map = ensureSessionTitles();
        return typeof map[taskId] === "string" ? map[taskId].trim() : "";
      }

      function setSessionTitle(taskId, value) {
        if (!taskId) return;
        const map = ensureSessionTitles();
        const cleaned = String(value || "").trim().slice(0, 80);
        if (cleaned) map[taskId] = cleaned;
        else delete map[taskId];
      }

      function ensureSessionSectors() {
        if (!state.sessionSectors || typeof state.sessionSectors !== "object") {
          state.sessionSectors = {};
        }
        return state.sessionSectors;
      }

      function getSessionSectors(taskId) {
        if (!taskId) return [];
        const map = ensureSessionSectors();
        return Array.isArray(map[taskId]) ? map[taskId] : [];
      }

      function addSessionSubtask(taskId, label) {
        const cleaned = String(label || "").trim().slice(0, 80);
        if (!taskId || !cleaned) return false;
        const map = ensureSessionSectors();
        if (!Array.isArray(map[taskId])) map[taskId] = [];
        map[taskId].push({
          id: `ss-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          label: cleaned,
          completed: false,
          recordedSec: 0
        });
        saveState();
        if (typeof renderCircuitMap === "function") renderCircuitMap();
        if (state.activeView === "cockpit" && typeof renderCockpit === "function") renderCockpit();
        return true;
      }

      function toggleSessionSubtask(taskId, subId) {
        const list = getSessionSectors(taskId);
        const item = list.find(x => x.id === subId);
        if (!item) return;
        item.completed = !item.completed;
        saveState();
        if (typeof renderCircuitMap === "function") renderCircuitMap();
        if (state.activeView === "cockpit" && typeof renderCockpit === "function") renderCockpit();
      }

      function removeSessionSubtask(taskId, subId) {
        const map = ensureSessionSectors();
        if (!Array.isArray(map[taskId])) return;
        map[taskId] = map[taskId].filter(x => x.id !== subId);
        if (!map[taskId].length) delete map[taskId];
        saveState();
        if (typeof renderCircuitMap === "function") renderCircuitMap();
        if (state.activeView === "cockpit" && typeof renderCockpit === "function") renderCockpit();
      }

      function getTaskRunTitle(task) {
        if (!task) return "";
        const custom = getSessionTitle(task.id);
        return custom || task.title || "";
      }

      function getHydrationDateKey() {
        if (typeof state === "object" && state && state.activeDateKey) {
          return state.activeDateKey;
        }
        const d = new Date();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${y}-${m}-${day}`;
      }

      function ensureHydrationState() {
        const today = getHydrationDateKey();
        if (!state.hydration || typeof state.hydration !== "object") {
          state.hydration = { dateKey: today, totalOz: 0, refills: 0, lastLoggedAt: 0 };
        }
        if (state.hydration.dateKey !== today) {
          state.hydration.dateKey = today;
          state.hydration.totalOz = 0;
          state.hydration.refills = 0;
        }
        state.hydration.totalOz = Math.max(0, Number(state.hydration.totalOz) || 0);
        state.hydration.refills = Math.max(0, Number(state.hydration.refills) || 0);
        state.hydration.lastLoggedAt = Math.max(0, Number(state.hydration.lastLoggedAt) || 0);
        return state.hydration;
      }

      function formatHydrationDuration(ms) {
        const totalMins = Math.max(0, Math.round(ms / 60000));
        const h = Math.floor(totalMins / 60);
        const m = totalMins % 60;
        if (h > 0 && m > 0) return `${h}H ${m}M`;
        if (h > 0) return `${h}H`;
        return `${m}M`;
      }

      function getHydrationStatus() {
        const h = ensureHydrationState();
        const goalMet = h.totalOz >= HYDRATION_GOAL_OZ;
        if (!h.lastLoggedAt) {
          return {
            ...h,
            goalMet,
            pct: Math.min(100, Math.round((h.totalOz / HYDRATION_GOAL_OZ) * 100)),
            status: "READY",
            badgeClass: "is-idle",
            drainFactor: 1.0,
            rechargeFactor: 1.0,
            timerText: "LOG 1ST REFILL",
            effectText: "BASELINE"
          };
        }
        const elapsed = Math.max(0, Date.now() - h.lastLoggedAt);
        if (elapsed <= HYDRATION_OPTIMAL_MS) {
          const left = HYDRATION_OPTIMAL_MS - elapsed;
          return {
            ...h,
            goalMet,
            pct: Math.min(100, Math.round((h.totalOz / HYDRATION_GOAL_OZ) * 100)),
            status: "OPTIMAL",
            badgeClass: "is-good",
            drainFactor: 0.9,
            rechargeFactor: 1.1,
            timerText: `${formatHydrationDuration(left)} COOL`,
            effectText: "-10% DRAIN · +10% RECHARGE"
          };
        }
        if (elapsed <= HYDRATION_NOMINAL_MS) {
          return {
            ...h,
            goalMet,
            pct: Math.min(100, Math.round((h.totalOz / HYDRATION_GOAL_OZ) * 100)),
            status: "NOMINAL",
            badgeClass: "is-warn",
            drainFactor: 1.0,
            rechargeFactor: 1.0,
            timerText: `${formatHydrationDuration(elapsed)} AGO`,
            effectText: "BASELINE"
          };
        }
        return {
          ...h,
          goalMet,
          pct: Math.min(100, Math.round((h.totalOz / HYDRATION_GOAL_OZ) * 100)),
          status: "RUNNING HOT",
          badgeClass: "is-bad",
          drainFactor: 1.1,
          rechargeFactor: 1.0,
          timerText: `${formatHydrationDuration(elapsed)} AGO`,
          effectText: "+10% DRAIN"
        };
      }

      function logHydrationOz(oz) {
        const h = ensureHydrationState();
        const addOz = Math.max(0, Number(oz) || 0);
        if (!addOz) return;
        h.totalOz = Math.round(h.totalOz + addOz);
        if (addOz >= HYDRATION_TUMBLER_OZ) h.refills += 1;
        h.lastLoggedAt = Date.now();
        saveState();
        if (typeof renderStrategy === "function") renderStrategy();
        renderCircuitForecast();
        if (typeof renderAll === "function") renderAll();
        if (slotOverlayState && slotOverlayState.taskId && document.getElementById("circuitSlotBackdrop")?.classList.contains("open")) {
          const openTask = state.tasks.find(x => x.id === slotOverlayState.taskId);
          if (isHydrationCard(openTask)) openCircuitSlotOverlay(openTask.id, slotOverlayState.step);
        }
        const st = getHydrationStatus();
        if (typeof showToast === "function") {
          showToast(
            st.goalMet
              ? `💧 +${addOz} oz logged (${st.totalOz}/${HYDRATION_GOAL_OZ} oz · Goal Met) · Cooling reset 3h`
              : `💧 +${addOz} oz logged (${st.totalOz}/${HYDRATION_GOAL_OZ} oz) · Optimal cooling 3h`
          );
        }
      }

      function resetHydrationToday() {
        const h = ensureHydrationState();
        h.totalOz = 0;
        h.refills = 0;
        h.lastLoggedAt = 0;
        saveState();
        if (typeof renderStrategy === "function") renderStrategy();
        renderCircuitForecast();
        if (typeof renderAll === "function") renderAll();
        if (slotOverlayState && slotOverlayState.taskId && document.getElementById("circuitSlotBackdrop")?.classList.contains("open")) {
          const openTask = state.tasks.find(x => x.id === slotOverlayState.taskId);
          if (isHydrationCard(openTask)) openCircuitSlotOverlay(openTask.id, slotOverlayState.step);
        }
        if (typeof showToast === "function") showToast("💧 Hydration log reset for today");
      }

      function getTaskScaledTelemetry(task, overrideMinutes) {
        const modeKey = normalizeDriveMode(task.driveMode || task.category, task.tab);
        const modeSpec = DRIVE_MODE_SPECS[modeKey] || DRIVE_MODE_SPECS.CRUISE;
        const effMins = overrideMinutes !== undefined && overrideMinutes !== null
          ? Number(overrideMinutes)
          : (task.actualMinutes !== undefined && task.actualMinutes !== null ? Number(task.actualMinutes) : Number(task.minutes));
        const hoursFactor = Math.max(1, effMins || 30) / 60;
        const circuit = getActiveCircuit();
        const team = typeof getTeam === "function" ? getTeam() : null;
        const matchup = getCarCircuitMatchup(team, circuit);
        const atkBoost = (modeKey === "OVERTAKE" || modeKey === "BOOST") ? matchup.overtakeFactor : 1.0;
        const ptsMult = circuit.deployPtsMult * matchup.deployPtsFactor * atkBoost;
        const points = modeSpec.points > 0 ? Math.max(1, Math.round(modeSpec.points * ptsMult)) : 0;
        const hydStatus = typeof getHydrationStatus === "function" ? getHydrationStatus() : { drainFactor: 1.0, rechargeFactor: 1.0 };
        const ersMult = modeSpec.ersDelta >= 0
          ? (circuit.rechargeMult * matchup.rechargeFactor * hydStatus.rechargeFactor)
          : (circuit.drainMult * matchup.drainFactor * hydStatus.drainFactor);
        const ersDelta = modeSpec.ersDelta >= 0
          ? Math.max(1, Math.round(modeSpec.ersDelta * ersMult))
          : Math.min(-1, Math.round(modeSpec.ersDelta * ersMult));
        return { ...modeSpec, points, ersDelta };
      }

      function formatModeTelemetryBadge(modeSpec, ptsOverride, ersOverride) {
        const ersVal = ersOverride !== undefined ? ersOverride : modeSpec.ersDelta;
        const ersStr = formatErsDelta(ersVal);
        const icon = ersVal >= 0 ? "🔋" : "⚡";
        const pts = ptsOverride !== undefined ? ptsOverride : modeSpec.points;
        if (!pts) return `${icon} ${ersStr}`;
        return `+${pts} XP · ${icon} ${ersStr}`;
      }

      function getBatteryStatusLabel(ers) {
        if (ers >= 75) return "HIGH CHARGE";
        if (ers >= 35) return "BALANCED";
        return "LOW CHARGE";
      }

      function renderTyreCompoundBadge(compoundKey, sizePx) {
        const spec = TYRE_COMPOUNDS[compoundKey];
        if (!spec) return "";
        const px = Number(sizePx) || 32;

        return `
          <svg
            class="tyre-compound-svg"
            width="${px}"
            height="${px}"
            viewBox="0 0 80 80"
            role="img"
            aria-label="${spec.name} (${spec.code}) tyre compound"
          >
            <circle cx="40" cy="40" r="38" fill="#090B0E" />
            <circle
              cx="40"
              cy="40"
              r="31.5"
              fill="none"
              stroke="${spec.ringColor}"
              stroke-width="6.5"
              stroke-linecap="round"
              stroke-dasharray="72 27 72 27"
              stroke-dashoffset="-14"
            />
            <text
              x="40"
              y="42"
              text-anchor="middle"
              dominant-baseline="central"
              fill="#FFFFFF"
              font-family="'Chakra Petch', 'Instrument Sans', sans-serif"
              font-size="37"
              font-weight="800"
              letter-spacing="-0.02em"
            >${spec.code}</text>
          </svg>
        `;
      }

      const RADIO_SCRIPTS = {
        antonelli: [
          { eng: "BONO: BREAK IT INTO SMALL SECTORS, KIMI. PROGRESS OVER PERFECTION.", drv: "COPY BONO! JUST FOCUS ON SECTOR ONE FIRST." },
          { drv: "BONO, HOW DO I STOP CHECKING MY PHONE MID-STINT?", eng: "BONO: FACE-DOWN IN THE GARAGE, KIMI. 20 MINUTES OF CLEAN AIR.", order: "drv-first" },
          { drv: "BONO, THIS TASK FEELS HEAVY. AM I PUSHING TOO HARD?", eng: "BONO: EASE OFF 5% AND KEEP IT SUSTAINABLE TO THE FLAG.", order: "drv-first" },
          { eng: "BONO: SIP SOME WATER ON THE STRAIGHTS. SMALL HABITS SAVE PACE.", drv: "GOOD CALL BONO, BOTTLE CHECKED—BACK ON IT!" }
        ],
        russell: [
          { eng: "DUDLEY: ONE SINGLE-TASK BLOCK BEATS THREE HALF-OPEN TABS, GEORGE.", drv: "SOUND STRATEGY, MARCUS. CLOSING TABS AND EXECUTING." },
          { drv: "MARCUS, NOTIFICATIONS ARE BREAKING MY FOCUS. PROTOCOL?", eng: "DUDLEY: SILENCE EVERYTHING FOR ONE STINT. PROTECT CLEAN AIR.", order: "drv-first" },
          { drv: "MARCUS, SHOULD WE WAIT FOR CLARITY OR START AN IMPERFECT DRAFT?", eng: "DUDLEY: DEPLOY THE FIRST DRAFT NOW. WE REFINE AERO AFTER.", order: "drv-first" },
          { eng: "DUDLEY: EXCELLENT DISCIPLINE ON THAT SECTION. RIGHT ON TARGET.", drv: "SPLENDID, MARCUS. MAINTAINING THIS EXACT CADENCE." }
        ],
        leclerc: [
          { eng: "BOZZI: FORGET LOST TIME EARLIER, CHARLES. THIS LAP STARTS NOW.", drv: "I AM STUPID FOR SCROLLING... RESETTING MY HEAD. PUSHING NOW." },
          { drv: "BRYAN, I'M BEHIND ON EVERYTHING. IT'S COMPLETELY ON ME.", eng: "BOZZI: STOP BLAMING YOURSELF. ONE SMALL WIN AT A TIME.", order: "drv-first" },
          { drv: "BRYAN, MY MIND IS RACING WITH FIVE TASKS AT ONCE.", eng: "BOZZI: ONLY DRIVE THE CORNER IN FRONT OF YOU, CHARLES.", order: "drv-first" },
          { eng: "BOZZI: DON'T OVERTHINK THE DETAILS—BUILD THE MAIN STRUCTURE FIRST.", drv: "COPY BRYAN. LESS DOUBT, MORE COMMITMENT." }
        ],
        hamilton: [
          { eng: "ADAMI: PROTECT YOUR ENERGY, LEWIS. SMOOTH FLOW BEATS RUSHING.", drv: "GOT IT RICCARDO. TUNING OUT THE NOISE NOW." },
          { drv: "RICCARDO, ENERGY FEELS FLAT TODAY. HOW DO WE FIND RHYTHM?", eng: "ADAMI: FIVE EASY MINUTES TO WARM THE TYRES. MOMENTUM FOLLOWS.", order: "drv-first" },
          { drv: "RICCARDO, SELF-DOUBT IS CREEPING IN MID-STINT.", eng: "ADAMI: TRUST YOUR PREPARATION AND BANK THIS SECTOR, LEWIS.", order: "drv-first" },
          { eng: "ADAMI: TAKE A REAL BREAK AT THE PIT WINDOW. RECOVERY IS PACE.", drv: "APPRECIATE THAT. STILL WE RISE—RECHARGING SOON." }
        ],
        verstappen: [
          { eng: "GP: CLOSE THE EXTRA TABS AND ATTACK THIS ONE TASK, MAX.", drv: "OBVIOUSLY. WITHOUT DISTRACTIONS, THIS IS ****ING EASY." },
          { drv: "GP, MY PHONE WON'T STOP BUZZING. ****ING ANNOYING.", eng: "GP: PUT IT ON DO NOT DISTURB, MAX. PROTECT YOUR LAP TIME.", order: "drv-first" },
          { drv: "GP, THIS TASK IS DRAGGING. HOW DO WE SPEED IT UP?", eng: "GP: SET A 20-MINUTE SPRINT AND RACE THE CLOCK, MAX.", order: "drv-first" },
          { eng: "GP: BORING ADMIN WORK STILL PAYS CHAMPIONSHIP XP.", drv: "YEAH WHATEVER, IT'S DONE. NEXT ****ING TARGET?" }
        ],
        hadjar: [
          { eng: "HAMELIN: CHANNEL THAT FIRE INTO ONE CLEAN STEP, ISACK.", drv: "COPY PIERRE! NO HESITATION, LOCKING IN NOW." },
          { drv: "PIERRE, I'M LOSING PATIENCE—THIS IS TAKING TOO LONG!", eng: "HAMELIN: BREATHE ON THE BRAKES, THEN ATTACK THE EXIT.", order: "drv-first" },
          { drv: "PIERRE, HOW DO I STOP SECOND-GUESSING AND JUST SHIP IT?", eng: "HAMELIN: TRUST YOUR INSTINCTS. DONE BEATS PERFECT.", order: "drv-first" },
          { eng: "HAMELIN: HUGE MOMENTUM RIGHT NOW. KEEP STACKING WINS!", drv: "LET'S GO PIERRE! FLYING THROUGH THIS LIST." }
        ],
        norris: [
          { eng: "JOSEPH: IGNORE THE NOISE AND NAIL THE NEXT TEN MINUTES, LANDO.", drv: "COPY WILL! HEADPHONES ON, ACTUALLY FOCUSING NOW." },
          { drv: "WILL, MY BRAIN JUST WENT FOR A COFFEE BREAK MID-STINT.", eng: "JOSEPH: STAND UP FOR 30 SECONDS, THEN DO ONE TINY STEP.", order: "drv-first" },
          { drv: "WILL, AM I TOO SLOW OR IS THIS DECENT PACE?", eng: "JOSEPH: STEADY AND ACCURATE, LANDO. RUN YOUR OWN RACE.", order: "drv-first" },
          { eng: "JOSEPH: CAR FEELS GREAT—YOU'RE FLYING THROUGH THIS WORK.", drv: "HAHA YEAH, WAY LESS SCARY ONCE I ACTUALLY STARTED." }
        ],
        piastri: [
          { eng: "STALLARD: CALM EXECUTION, OSCAR. ONE STEP, ZERO DRAMA.", drv: "ROGER TOM. STEADY HANDS, ON IT." },
          { drv: "TOM, SLIGHT URGE TO PROCRASTINATE. ADVISABLE?", eng: "STALLARD: NEGATIVE, OSCAR. DO FIVE MINUTES FIRST.", order: "drv-first" },
          { drv: "TOM, ENERGY IS DIPPING. DEPLOY OR RECHARGE NEXT?", eng: "STALLARD: FINISH THIS SECTOR, THEN TAKE A 10-MINUTE PIT STOP.", order: "drv-first" },
          { eng: "STALLARD: CLINICAL STINT, OSCAR. THAT'S HOW YOU WIN DAYS.", drv: "UNDERSTOOD. MINIMIZING NOISE, FINISHING THE JOB." }
        ]
      };

      const WAVE_PROFILE = [
        8, 13, 12, 16, 15, 19, 18, 21, 17, 20, 16, 22, 19, 25, 28, 26,
        24, 21, 17, 22, 18, 20, 17, 19, 16, 18, 17, 15, 13, 10, 8, 6
      ];

      const STORAGE_KEY = "pitwall_v2026_hud_state_v6";

      let ftueDraftMode = "BOOST";
      let ftueCreatedTitles = [];

      const FTUE_FEATURE_FLYERS = [
        {
          id: "step-pick-team",
          themeKey: "mercedes",
          mode: "pick-team",
          hookLine: "1 · PICK YOUR TEAM",
          tagLine: "Choose your constructor and car.",
          pills: ["TEAM LIVERY", "CHASSIS SPEC", "CHANGE ANYTIME"]
        },
        {
          id: "step-pick-driver",
          themeKey: "mercedes",
          mode: "pick-driver",
          hookLine: "2 · PICK YOUR DRIVER",
          tagLine: "Claim your race seat.",
          pills: ["LIVE RADIO", "DRIVING STYLE", "TELEMETRY"]
        },
        {
          id: "step-pick-tyres",
          themeKey: "mclaren",
          mode: "pick-tyres",
          hookLine: "3 · FOCUS TYRES",
          tagLine: "Pick your daily focus rhythm.",
          pills: ["SOFT · 1.5X", "MEDIUM · 1.2X", "HARD · 1.0X"]
        }
      ];

      function createDefaultState() {
        const hours = Array(24).fill(null);

        return {
          ftueCompleted: false,
          activeView: "paddock",
          mobileStrategySection: "strategy-battery-management",
          deckTab: "DRIVE",
          deckFilter: "ALL",
          teamId: "mercedes",
          activeDateKey: "",
          raceHistory: {},
          unlockedTrophies: [],
          driverId: "antonelli",
          score: 0,
          ers: 50,
          ersWasted: 0,
          audioEnabled: true,
          theme: "light",
          selectedCompound: "SOFT",
          stintStartHour: null,
          vscActive: false,
          ersLastTickAt: Date.now(),
          selectedMinisectorHour: 9,
          minisectors: Array.from({ length: 24 }, () => []),
          hours,
          premadeTasksV6: true,
          tasks: [
            {
              id: "t-ux-portfolio",
              tab: "strategy",
              emoji: "🌐",
              title: "UX Portfolio Website",
              driveMode: "OVERTAKE",
              domain: "",
              minutes: 90,
              completed: false,
              sectors: []
            },
            {
              id: "t-healthcare-ux",
              tab: "strategy",
              emoji: "🏥",
              title: "Healthcare UX App",
              driveMode: "OVERTAKE",
              domain: "",
              minutes: 90,
              completed: false,
              sectors: []
            },
            {
              id: "t-f1-todo-app",
              tab: "strategy",
              emoji: "🏎️",
              title: "F1 Todo App",
              driveMode: "OVERTAKE",
              domain: "",
              minutes: 60,
              completed: false,
              sectors: []
            },
            {
              id: "t-laundry",
              tab: "strategy",
              emoji: "🧺",
              title: "Laundry",
              driveMode: "BOOST",
              domain: "",
              minutes: 45,
              completed: false,
              sectors: []
            },
            {
              id: "t-wash-dishes",
              tab: "strategy",
              emoji: "🍽️",
              title: "Wash Dishes",
              driveMode: "CRUISE",
              domain: "",
              minutes: 20,
              completed: false,
              sectors: []
            },
            {
              id: "t-sweep-floor",
              tab: "strategy",
              emoji: "🧹",
              title: "Sweep Floor",
              driveMode: "CRUISE",
              domain: "",
              minutes: 20,
              completed: false,
              sectors: []
            },
            {
              id: "t-mop-floor",
              tab: "strategy",
              emoji: "🧽",
              title: "Mop Floor",
              driveMode: "CRUISE",
              domain: "",
              minutes: 25,
              completed: false,
              sectors: []
            },
            {
              id: "t-feed-dogs",
              tab: "strategy",
              emoji: "🐶",
              title: "Feed Dogs",
              driveMode: "CRUISE",
              domain: "",
              minutes: 15,
              completed: false,
              sectors: []
            },
            {
              id: "t-clean-dogs",
              tab: "strategy",
              emoji: "🛁",
              title: "Clean Dogs",
              driveMode: "BOOST",
              domain: "",
              minutes: 30,
              completed: false,
              sectors: []
            },
            {
              id: "t-organize-room",
              tab: "strategy",
              emoji: "🗂️",
              title: "Organize Room",
              driveMode: "BOOST",
              domain: "",
              minutes: 30,
              completed: false,
              sectors: []
            },
            {
              id: "t-cook-rice",
              tab: "strategy",
              emoji: "🍚",
              title: "Cook Rice",
              driveMode: "CRUISE",
              domain: "",
              minutes: 20,
              completed: false,
              sectors: []
            },
            {
              id: "t-cook-dish",
              tab: "strategy",
              emoji: "🍳",
              title: "Cook Dish",
              driveMode: "BOOST",
              domain: "",
              minutes: 45,
              completed: false,
              sectors: []
            },
            {
              id: "t-bake",
              tab: "strategy",
              emoji: "🧁",
              title: "Bake",
              driveMode: "BOOST",
              domain: "",
              minutes: 60,
              completed: false,
              sectors: []
            },
            {
              id: "t-walk",
              tab: "strategy",
              emoji: "🚶",
              title: "Walk",
              driveMode: "CRUISE",
              domain: "",
              minutes: 30,
              completed: false,
              sectors: []
            },
            {
              id: "t-hydrate-stretch",
              tab: "recovery",
              emoji: "💧",
              title: "Hydrate",
              driveMode: "FUEL",
              kind: "hydration",
              domain: "",
              minutes: 5,
              completed: false,
              sectors: []
            },
            {
              id: "t-breakfast",
              tab: "recovery",
              emoji: "🍳",
              title: "Breakfast",
              driveMode: "FUEL",
              domain: "",
              minutes: 20,
              completed: false,
              sectors: []
            },
            {
              id: "t-lunch",
              tab: "recovery",
              emoji: "🍛",
              title: "Lunch",
              driveMode: "FUEL",
              domain: "",
              minutes: 30,
              completed: false,
              sectors: []
            },
            {
              id: "t-dinner",
              tab: "recovery",
              emoji: "🍽️",
              title: "Dinner",
              driveMode: "FUEL",
              domain: "",
              minutes: 30,
              completed: false,
              sectors: []
            },
            {
              id: "t-snack",
              tab: "recovery",
              emoji: "🍿",
              title: "Snack",
              driveMode: "FUEL",
              domain: "",
              minutes: 15,
              completed: false,
              sectors: []
            },
            {
              id: "t-movie",
              tab: "recovery",
              emoji: "🎬",
              title: "Movie",
              driveMode: "MEDIA",
              domain: "",
              minutes: 120,
              completed: false,
              sectors: []
            },
            {
              id: "t-tv-series",
              tab: "recovery",
              emoji: "📺",
              title: "TV Series",
              driveMode: "MEDIA",
              domain: "",
              minutes: 45,
              completed: false,
              sectors: []
            },
            {
              id: "t-internet-freetime",
              tab: "recovery",
              emoji: "📱",
              title: "Internet Freetime",
              driveMode: "MEDIA",
              domain: "",
              minutes: 30,
              completed: false,
              sectors: []
            },
            {
              id: "t-shower",
              tab: "recovery",
              emoji: "🚿",
              title: "Shower",
              driveMode: "PREP",
              domain: "",
              minutes: 20,
              completed: false,
              sectors: []
            },
            {
              id: "t-brush-teeth",
              tab: "recovery",
              emoji: "🪥",
              title: "Brush Teeth",
              driveMode: "PREP",
              domain: "",
              minutes: 5,
              completed: false,
              sectors: []
            },
            {
              id: "t-sleep",
              tab: "recovery",
              emoji: "🛌",
              title: "Sleep",
              driveMode: "COOLDOWN",
              domain: "",
              minutes: 480,
              completed: false,
              sectors: []
            },
            {
              id: "t-nap",
              tab: "recovery",
              emoji: "💤",
              title: "Nap",
              driveMode: "COOLDOWN",
              domain: "",
              minutes: 25,
              completed: false,
              sectors: []
            },
            {
              id: "t-meditate",
              tab: "recovery",
              emoji: "🧘",
              title: "Meditate",
              driveMode: "COOLDOWN",
              domain: "",
              minutes: 15,
              completed: false,
              sectors: []
            },
            {
              id: "t-facial-wash",
              tab: "recovery",
              emoji: "🫧",
              title: "Facial Wash",
              driveMode: "PREP",
              domain: "",
              minutes: 10,
              completed: false,
              sectors: []
            },
            {
              id: "t-brush-hair",
              tab: "recovery",
              emoji: "🪮",
              title: "Brush Hair",
              driveMode: "PREP",
              domain: "",
              minutes: 5,
              completed: false,
              sectors: []
            }
          ],
          activeTaskId: "t-ux-portfolio",
          activeSectorId: null,
          sectorRecorderRunning: false,
          timerRemainingSec: 90 * 60,
          timerInitialSec: 90 * 60,
          timerRunning: false,
          radioIndex: 0,
          radioMinimized: true
        };
      }

