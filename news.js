document.addEventListener("DOMContentLoaded", () => {
    let countdownInterval;

    // ==========================================
    // 1. ECONOMIC CALENDAR SYNC (Kept Intact)
    // ==========================================
async function syncForexFactoryData() {
    const rawUrl = `https://nfs.faireconomy.media/ff_calendar_thisweek.json?_=${Date.now()}`;
    const proxyUrl = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(rawUrl);

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);
            
            const response = await fetch(proxyUrl, { signal: controller.signal });
            clearTimeout(timeoutId);
            
            if (!response.ok) throw new Error("Network blocked");
            
            const events = await response.json();
            const usdEvents = events.filter(e => e.country === 'USD');

            if (Array.isArray(usdEvents) && usdEvents.length > 0) {
                processAndRenderEvents(usdEvents);
            } else {
                useFallbackUsdData();
            }
        } catch (error) {
            useFallbackUsdData();
        }
    }

    function processAndRenderEvents(events) {
        const tbody = document.getElementById('calendar-body');
        if (!tbody) return;

        const now = new Date();
        tbody.innerHTML = '';

        let upcomingEvents = events.filter(e => new Date(e.date) > now);
        if (upcomingEvents.length === 0) upcomingEvents = events;

        upcomingEvents.sort((a, b) => new Date(a.date) - new Date(b.date));
        const eventsToDisplay = upcomingEvents.slice(0, 10);

        eventsToDisplay.forEach(e => {
            const eventDate = new Date(e.date);
            const dateStr = eventDate.toLocaleDateString('en-US', { timeZone: 'Asia/Manila', month: 'short', day: '2-digit' });
            const timeStr = eventDate.toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit', hour12: true });

            let impactHtml = e.impact === 'High' ? `<span style="border: 1px solid #FF4D5A; color: #FF4D5A; padding: 2px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: bold;">HIGH</span>` 
                           : e.impact === 'Medium' ? `<span style="border: 1px solid var(--gold); color: var(--gold); padding: 2px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: bold;">MEDIUM</span>`
                           : `<span style="border: 1px solid #00C851; color: #00C851; padding: 2px 8px; border-radius: 4px; font-size: 0.7rem; font-weight: bold;">LOW</span>`;

            tbody.innerHTML += `
                <tr style="border-bottom: 1px solid rgba(255,255,255,0.05);">
                    <td style="padding: 10px; color: #fff;">${dateStr} <span style="color: #A1A1AA; margin-left: 6px;">${timeStr}</span></td>
                    <td style="padding: 10px; font-weight: bold; color: var(--gold);">${e.country}</td>
                    <td style="padding: 10px; color: #fff;">${e.title}</td>
                    <td style="padding: 10px;">${impactHtml}</td>
                    <td style="padding: 10px; color: #A1A1AA;">${e.forecast || '--'}</td>
                    <td style="padding: 10px; color: #A1A1AA;">${e.previous || '--'}</td>
                </tr>
            `;
        });
        startHighImpactCountdown(upcomingEvents);
    }

    function useFallbackUsdData() {
        const fallbackEvents = [
            { date: "2026-08-06T12:30:00Z", country: "USD", title: "Unemployment Claims", impact: "Medium", forecast: "235K", previous: "238K" },
            { date: "2026-08-07T12:30:00Z", country: "USD", title: "Non-Farm Employment Change", impact: "High", forecast: "175K", previous: "206K" }
        ];
        processAndRenderEvents(fallbackEvents);
    }

    function startHighImpactCountdown(upcomingEvents) {
        const timerEl = document.getElementById('high-impact-timer');
        if (!timerEl) return;
        if (countdownInterval) clearInterval(countdownInterval);

        const nextHighEvent = upcomingEvents.find(e => e.impact === 'High' && new Date(e.date) > new Date());
        if (!nextHighEvent) {
            timerEl.textContent = "No Upcoming High Impact"; return;
        }

        const targetTime = new Date(nextHighEvent.date).getTime();
        countdownInterval = setInterval(() => {
            const now = new Date().getTime();
            const diff = targetTime - now;

            if (diff <= 0) {
                clearInterval(countdownInterval);
                timerEl.textContent = "HAPPENING NOW"; return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)) + (days * 24);
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            timerEl.textContent = String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
        }, 1000);
    }

    // Check for saved Fundamental Analysis data and load it instantly
    const savedFundamentals = localStorage.getItem('saved_fundamental_data');
    if (savedFundamentals) {
        try {
            const aiData = JSON.parse(savedFundamentals);
            
            // Restore text elements
            document.getElementById('gold-title').textContent = aiData.goldTitle;
            document.getElementById('gold-desc').textContent = aiData.goldDesc;
            document.getElementById('dxy-title').textContent = aiData.dxyTitle;
            document.getElementById('dxy-desc').textContent = aiData.dxyDesc;
            document.getElementById('advisory-title').textContent = aiData.advisoryTitle;
            document.getElementById('advisory-desc').textContent = aiData.advisoryDesc;
            document.getElementById('fear-value').textContent = aiData.fearValue;
            document.getElementById('fear-text').textContent = aiData.fearText;
            document.getElementById('fear-desc').textContent = aiData.fearDesc;
            
            // Restore gauge color
            const fearGauge = document.getElementById('fear-value').parentElement;
            if (aiData.fearValue >= 60) fearGauge.style.borderColor = "#00C851";
            else if (aiData.fearValue <= 40) fearGauge.style.borderColor = "#FF4D5A";
            else fearGauge.style.borderColor = "var(--gold)";
        } catch (e) {
            console.error("Failed to load saved fundamentals", e);
        }
    }

    // ==========================================
    // 2. LIVE GOOGLE GEMINI INTEGRATION (100% FREE)
    // ==========================================
    const btnAnalyze = document.getElementById('btn-ai-analyze');
    const geminiModal = document.getElementById('gemini-modal');
    const btnSaveGemini = document.getElementById('btn-save-gemini');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const geminiKeyInput = document.getElementById('gemini-key-input');
    const geminiErrorText = document.getElementById('gemini-error-text');

    // Close the login modal
    btnCloseModal.addEventListener('click', () => {
        geminiModal.style.display = 'none';
        geminiErrorText.style.display = 'none';
    });

    // When clicking the main Sync button on the dashboard
    btnAnalyze.addEventListener('click', () => {
        // Check if the user is already "logged in" with a saved Gemini key
        const savedKey = localStorage.getItem('supreme_gemini_key');
        
        if (!savedKey) {
            // Show login modal if no key is saved
            geminiModal.style.display = 'flex';
            return;
        }

        // If they have a key, run the sync!
        runGeminiSync(savedKey);
    });

    // When they click "Connect & Authenticate" inside the modal
    btnSaveGemini.addEventListener('click', () => {
        const key = geminiKeyInput.value.trim();
        if (key === "") {
            geminiErrorText.textContent = "Please enter a valid key.";
            geminiErrorText.style.display = 'block';
            return;
        }
        
        // Save key to browser local storage (mimics a login session)
        localStorage.setItem('supreme_gemini_key', key);
        geminiModal.style.display = 'none';
        geminiErrorText.style.display = 'none';
        
        // Run sync immediately after login
        runGeminiSync(key);
    });

    async function runGeminiSync(apiKey) {
        // UI Loading State
        btnAnalyze.innerHTML = `<i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i> Syncing with Google Gemini...`;
        document.getElementById('ai-insight-cards').style.opacity = "0.4";
        document.getElementById('gold-title').textContent = "ANALYZING...";
        document.getElementById('dxy-title').textContent = "ANALYZING...";

        try {
            // Strict prompt formatting for Google Gemini
            const promptText = `You are an institutional-grade macroeconomic AI analyzing the latest fundamental conditions affecting XAUUSD (Gold) and DXY. Use the latest verifiable data from official sources, Forex Factory, Reuters, and other reliable financial sources. Never fabricate data or news; acknowledge unavailable information.
                Return strictly one valid JSON object with exactly these keys and no additional text:

{"goldTitle": "BULLISH / SLIGHTLY BULLISH / NEUTRAL / SLIGHTLY BEARISH / BEARISH",
"goldDesc": "Exactly 7 concise sentences.",
"dxyTitle": "BULLISH / SLIGHTLY BULLISH / NEUTRAL / SLIGHTLY BEARISH / BEARISH",
"dxyDesc": "Exactly 7 concise sentences.",
"advisoryTitle": "3-5 words",
"advisoryDesc": "Exactly 7 actionable sentences.",
"fearValue": 1-100,
"fearText": "GREED or FEAR",
"fearDesc": "Exactly 7 concise sentences."}

                Analyze the latest Fed decisions and interest-rate expectations, CPI/PCE inflation, employment, GDP, DXY, U.S. Treasury and real yields, geopolitical risks, central-bank gold purchases, gold ETF flows, and other major market-moving events.

                Compare actual economic releases with forecasts and previous readings, including revisions. Distinguish confirmed facts from expectations and identify what markets have already priced in.

                Determine the strongest current bullish and bearish drivers for gold and DXY. Explain how monetary policy, inflation, employment, real yields, dollar strength, and safe-haven demand interact. Prioritize fresh, high-impact evidence and actual market reactions over generic assumptions.

                Classify each outlook based on the overall balance of evidence. Do not automatically assume gold and DXY move inversely or that high inflation always supports gold.

                The advisory must state the fundamental bias, strongest supporting and opposing factors, DXY/yield implications, next major scheduled economic event, what could confirm or invalidate the bias, and the importance of technical confirmation and risk management.

                Assess fearValue from 1–100 using verifiable market sentiment indicators: 1–20 extreme fear, 21–40 elevated fear, 41–59 neutral/mixed, 60–80 elevated greed, and 81–100 extreme greed. Use FEAR below 40, GREED above 60, and the closer category to neutral; use FEAR at exactly 50. Do not fabricate sentiment data.

                All descriptions must contain exactly 7 concise sentences. Return valid JSON only, with no Markdown or text outside the object.`;

            // Call the 100% free Gemini API endpoint
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: promptText }] }],
                    generationConfig: { responseMimeType: "application/json" } // Forces strict JSON output natively
                })
            });

            const rawData = await response.json();

            // Catch Google API rejections (Invalid Key, etc.)
            if (!response.ok) {
                throw new Error(rawData.error?.message || "Google Gemini API Request Failed");
            }

            // Parse Gemini's JSON output
            const aiText = rawData.candidates[0].content.parts[0].text;
            const aiData = JSON.parse(aiText);

            // Inject the data directly into your HTML cards
            document.getElementById('gold-title').textContent = aiData.goldTitle;
            document.getElementById('gold-desc').textContent = aiData.goldDesc;
            document.getElementById('dxy-title').textContent = aiData.dxyTitle;
            document.getElementById('dxy-desc').textContent = aiData.dxyDesc;
            document.getElementById('advisory-title').textContent = aiData.advisoryTitle;
            document.getElementById('advisory-desc').textContent = aiData.advisoryDesc;
            document.getElementById('fear-value').textContent = aiData.fearValue;
            document.getElementById('fear-text').textContent = aiData.fearText;
            document.getElementById('fear-desc').textContent = aiData.fearDesc;

            // Adjust fear gauge border color based on AI's value
            const fearGauge = document.getElementById('fear-value').parentElement;
            if (aiData.fearValue >= 60) fearGauge.style.borderColor = "#00C851"; // Greed = Green
            else if (aiData.fearValue <= 40) fearGauge.style.borderColor = "#FF4D5A"; // Fear = Red
            else fearGauge.style.borderColor = "var(--gold)"; // Neutral = Gold
        // Save the entire AI fundamental object to local storage
        localStorage.setItem('saved_fundamental_data', JSON.stringify(aiData));

        } catch (error) {
            console.error("Gemini Sync Error:", error);
            
            // If the user entered a bad key, wipe the storage so they are prompted to "log in" again
            if (error.message.includes("API key not valid") || error.message.includes("API_KEY_INVALID")) {
                localStorage.removeItem('supreme_gemini_key');
                geminiErrorText.textContent = "Authentication Failed: Invalid Google Gemini Key.";
                geminiErrorText.style.display = 'block';
                geminiModal.style.display = 'flex'; // Pop the login modal back up
            }

            // Print the error directly onto the UI cards
            document.getElementById('gold-title').textContent = "SYNC FAILED";
            document.getElementById('gold-desc').textContent = error.message;
            document.getElementById('dxy-title').textContent = "DISCONNECTED";
            document.getElementById('dxy-desc').textContent = "Please verify your Gemini connection.";
        } finally {
            // Restore UI state
            btnAnalyze.innerHTML = `<i class="fas fa-check" style="margin-right: 8px;"></i> Analysis Complete`;
            document.getElementById('ai-insight-cards').style.opacity = "1";
            
            // Reset button text after 3 seconds
            setTimeout(() => {
                btnAnalyze.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live AI Market Analysis`;
            }, 3000);
        }
    }

    syncForexFactoryData();
});

let selectedAsset = "XAUUSD"; // Default active asset

// Global function to handle asset switching
function selectAsset(symbol) {
    selectedAsset = symbol;
    
    const btnXau = document.getElementById('asset-btn-xau');
    const btnUs30 = document.getElementById('asset-btn-us30');

    if (symbol === 'XAUUSD') {
        btnXau.style.background = "rgba(225,29,46, 0.15)";
        btnXau.style.borderColor = "var(--gold)";
        btnXau.style.color = "var(--gold)";
        
        btnUs30.style.background = "rgba(255,255,255,0.05)";
        btnUs30.style.borderColor = "rgba(255,255,255,0.1)";
        btnUs30.style.color = "#A1A1AA";
    } else {
        btnUs30.style.background = "rgba(225,29,46, 0.15)";
        btnUs30.style.borderColor = "var(--gold)";
        btnUs30.style.color = "var(--gold)";
        
        btnXau.style.background = "rgba(255,255,255,0.05)";
        btnXau.style.borderColor = "rgba(255,255,255,0.1)";
        btnXau.style.color = "#A1A1AA";
    }
}

function safeExtractJSON(rawData) {
    try {
        return JSON.parse(rawData); // Try standard parse first
    } catch (e) {
        console.warn("Cleaning markdown from AI response...");
        try {
            const jsonMatch = rawData.match(/\{[\s\S]*\}/); // Extract only the JSON block
            if (jsonMatch) {
                return JSON.parse(jsonMatch[0]);
            }
            return null;
        } catch (err) {
            console.error("Failed to extract JSON:", err);
            return null;
        }
    }
}

// NEW SET-UP FOR SYNCING
document.addEventListener('DOMContentLoaded', () => {
    const btnChartSync = document.getElementById('btn-chart-sync');

    if (btnChartSync) {
        btnChartSync.addEventListener('click', async () => {
            const savedKey = localStorage.getItem('supreme_gemini_key');

            if (!savedKey) {
                alert("Please go to the Fundamental Analysis section and connect your free Google Gemini API key first.");
                return;}

            // Set UI Loading State
            btnChartSync.innerHTML = `<i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i> Analyzing Gold...`;
            document.getElementById('smc-dashboard').style.opacity = '0.4';

            try {
                // Prompt user to enter the current price seen on the TradingView chart
                const { value: enteredPrice } = await Swal.fire({
                    title: `Current Price (${selectedAsset})`,
                    text: 'Enter the exact price currently shown on your TradingView chart:',
                    input: 'text',
                    background: '#0C0C0E',
                    color: '#ffffff',
                    confirmButtonColor: '#E11D2E',
                    cancelButtonColor: '#27272B',
                    showCancelButton: true,
                    inputValidator: (value) => {
                        if (!value || isNaN(parseFloat(value))) {
                            return 'Please enter a valid price number!';
                        }}});
                if (!enteredPrice) {
                    btnChartSync.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight`;
                    document.getElementById('smc-dashboard').style.opacity = '1';
                    return;}
                let livePriceText = `$${parseFloat(enteredPrice).toFixed(2)}`;

const smcPrompt = `You are a professional gold trader. Analyze XAUUSD using the live price ${livePriceText}.

Your analysis follows three pillars:
1. INSTITUTIONAL FLOW: Where institutions and retailers will likely react — reversals, accumulation, continuation. These are the real support and resistance zones driving price.
2. KEY LEVELS: Major and minor support/resistance, round numbers, previous session highs/lows, weekly/daily pivots, and threshold zones that separate buyers from sellers.
3. LIQUIDITY: Buy-side (BSL) and sell-side (SSL) liquidity pools, liquidity voids (FVGs/imbalances) where retail stops cluster and institutions sweep price before delivering.

For HIGH-PROBABILITY SET-UPS provide FOUR independent setups:
- Intraday Buy and Intraday Sell: wider stop, confirmed on 1H or 4H, targeting the next major liquidity or key level zone.
- Scalping Buy and Scalping Sell: tight stop, 5M or 15M execution on a fresh retest of an order block or FVG, quick 1:1.5 to 1:2 target.
- Don't give any signals that are near at the current price because XAUUSD is manipulative. always look at the external time frame (4Hours: Structure/BIAS, 1H: Analysis, 15Mins: Execution) to locate the most reliable POINT OF INTEREST for intraday set-up and look to internal time frame (1Hour: Structure/BIAS, 15Mins: Analysis, 5Mins: Execution) for scalping.

NO IMMEDIATE ENTRY unless price is at a confirmed zone. Distinguish between a developing and a confirmed setup.
Return ONLY valid JSON with no markdown:
{
  "bias": "5-word market bias.",
  "confidence": "5-word confidence level.",
  "smcInstRetail": "7 sentences: institutional demand/supply zones with specific prices where institutions are likely to react. Include retail zones opposing institutions.",
  "smcSessions": "7 sentences: classify current price as premium or discount relative to the recent dealing range. Identify equilibrium, OTE zone, and whether price is retracing or expanding.",
  "smcBlocksFvg": "7 sentences: active BSL and SSL pools above swing highs and below swing lows, significant liquidity voids (FVGs/imbalances) with specific prices that price is likely to target.",
  "smcStructureAction": "7 sentences: confirmation trigger and invalidation level for the bias. Include: market structure shift or BOS needed to confirm, 5M or 15M entry timing, and what invalidates the scenario.",
  "supportResistance": "7 sentences: 3 major and 3 minor key levels (support and resistance) with exact prices. Identify any threshold boundary between buyers and sellers. Include weekly/daily pivots.",
  "liquidityZones": "7 sentences: map all liquidity zones including equal highs, equal lows, previous session highs/lows, liquidity voids, areas where retail stop-losses are clustered. Exact prices.",
  "intradayBuyLot": "0.01-0.5",
  "intradaySellLot": "0.01-0.5",
  "scalpBuyLot": "0.01-0.2",
  "scalpSellLot": "0.01-0.2",
  "intradayBuyScenario": { "condition": "3 sentences: intraday BUY with 1H/4H confirmation, specific price and structure requirement.", "entry": "price", "sl": "price", "tp": "price" },
  "intradaySellScenario": { "condition": "3 sentences: intraday SELL with 1H/4H confirmation, specific price and structure requirement.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpBuyScenario": { "condition": "3 sentences: scalping BUY on 5M/15M retest of OB or FVG, entry and quick target.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpSellScenario": { "condition": "3 sentences: scalping SELL on 5M/15M retest of OB or FVG, entry and quick target.", "entry": "price", "sl": "price", "tp": "price" },
  "mtfDaily": { "trend": "1-2 words", "desc": "3 sentences on daily institutional flow, key levels and liquidity zones with prices." },
  "mtfH4": { "trend": "1-2 words", "desc": "3 sentences on H4 structure, nearest BSL/SSL and order blocks with prices." },
  "mtfH1": { "trend": "1-2 words", "desc": "3 sentences on H1 immediate bias, confirmation zone and invalidation with prices." }
}`;

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + savedKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
        contents: [{ parts: [{ text: smcPrompt }] }],
        generationConfig: { responseMimeType: 'application/json' }
        })});

    const rawData = await response.json();
        if (!response.ok) throw new Error(rawData.error?.message || "API Request Failed");

    const aiText = rawData.candidates[0].content.parts[0].text;
    const aiData = JSON.parse(aiText);

    // --- RISK ALGORITHM HELPER ---
    const calculateLot = (entry, sl) => {
        const numEntry = parseFloat(String(entry).replace(/[^0-9.]/g, ''));
        const numSl = parseFloat(String(sl).replace(/[^0-9.]/g, ''));
        if (isNaN(numEntry) || isNaN(numSl)) return '0.01';
    const distance = Math.abs(numEntry - numSl);
        let lot = 0.05;
        if (distance <= 1.5) lot = 0.10;
        else if (distance <= 3) lot = 0.08;
        else if (distance <= 5) lot = 0.05;
        else if (distance <= 7) lot = 0.03;
        else lot = 0.01;
        return lot.toFixed(2);
    };

// Update UI elements
    var setT2 = function(id, v) { var el = document.getElementById(id); if (el && v != null) el.textContent = String(v); };
    var fmtPx = function(v) { return v ? String(v).replace(/[^0-9.,]/g,'') || '--' : '--'; };

    var biasEl2 = document.getElementById('smc-bias');
    if (biasEl2) {
        biasEl2.textContent = aiData.bias || '';
        var b2 = (aiData.bias || '').toLowerCase();
        biasEl2.style.color = /bull|buy/.test(b2) ? '#00C851' : /bear|sell/.test(b2) ? '#FF4D5A' : '#D4D4D8';
    }
    setT2('smc-confidence',       aiData.confidence);
    setT2('smc-inst-retail',      aiData.smcInstRetail);
    setT2('smc-sessions',         aiData.smcSessions);
    setT2('smc-blocks-fvg',       aiData.smcBlocksFvg);
    setT2('smc-structure-action', aiData.smcStructureAction);
    setT2('smc-levels',           aiData.supportResistance   || aiData['smc-levels']);
    setT2('smc-liquidity',        aiData.liquidityZones      || aiData['smc-liquidity']);

    // 4 set-up cards
    [
        ['xauusd-intraday-buy',  aiData.intradayBuyScenario,  aiData.intradayBuyLot],
        ['xauusd-intraday-sell', aiData.intradaySellScenario, aiData.intradaySellLot],
        ['xauusd-scalp-buy',     aiData.scalpBuyScenario,     aiData.scalpBuyLot],
        ['xauusd-scalp-sell',    aiData.scalpSellScenario,    aiData.scalpSellLot],
    ].forEach(function(arr) {
        var pfx = arr[0], s = arr[1] || {}, lot = arr[2];
        setT2(pfx + '-desc',  s.condition || 'Awaiting analysis...');
        setT2(pfx + '-entry', fmtPx(s.entry));
        setT2(pfx + '-sl',    fmtPx(s.sl));
        setT2(pfx + '-tp',    fmtPx(s.tp));
        setT2(pfx + '-lot',   /^[0-9.]+$/.test(String(lot || '').trim()) ? String(lot).trim() : '--');
    });

    // legacy ids
    var _lb = aiData.intradayBuyScenario  || aiData.buyScenario  || {};
    var _ls = aiData.intradaySellScenario || aiData.sellScenario || {};
    setT2('buy-scenario-text',  _lb.condition); setT2('buy-entry',  fmtPx(_lb.entry)); setT2('buy-sl',  fmtPx(_lb.sl));  setT2('buy-tp',  fmtPx(_lb.tp));
    setT2('buy-lot',  aiData.intradayBuyLot  || aiData.buyLot  || '--');
    setT2('sell-scenario-text', _ls.condition); setT2('sell-entry', fmtPx(_ls.entry)); setT2('sell-sl', fmtPx(_ls.sl)); setT2('sell-tp', fmtPx(_ls.tp));
    setT2('sell-lot', aiData.intradaySellLot || aiData.sellLot || '--');

    // MTF
    [['daily', aiData.mtfDaily], ['h4', aiData.mtfH4], ['h1', aiData.mtfH1]].forEach(function(pair) {
        var k = pair[0], m = pair[1]; if (!m) return;
        var st = document.getElementById('mtf-' + k + '-status'), tx = document.getElementById('mtf-' + k + '-text');
        if (st) { st.textContent = m.trend; st.style.color = /up/i.test(m.trend) ? '#00C851' : /down/i.test(m.trend) ? '#FF4D5A' : 'var(--gold)'; }
        if (tx) tx.textContent = m.desc;
    });

                if (window.TBInsights) TBInsights.save('xauusd');   // remember this result

            } catch (error) {
                console.error("SMC Chart Sync Error:", error);
                alert("Analysis failed: " + error.message);
            } finally {
                btnChartSync.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight`;
                document.getElementById('smc-dashboard').style.opacity = '1';
                // Wire XAUUSD set-up cards to Entry Tracker (pass "kind" so the right card's data is read)
    [['xauusd-intraday-buy-card-trigger','intraday-buy'],['xauusd-intraday-sell-card-trigger','intraday-sell'],
     ['xauusd-scalp-buy-card-trigger','scalp-buy'],['xauusd-scalp-sell-card-trigger','scalp-sell'],
     ['xauusd-buy-card-trigger',null],['xauusd-sell-card-trigger',null]].forEach(function(pair) {
        var cid = pair[0], ckind = pair[1];
        var cel = document.getElementById(cid); if (!cel) return;
        cel.style.cursor = 'pointer';
        var cdir = cid.indexOf('sell') !== -1 ? 'SELL' : 'BUY';
        cel.addEventListener('click', function() {
            if (window.TB && !TB.can('tracker')) return TB.toast('Only signal providers can use the Entry Tracker.','info');
            if (typeof fillEntryTrackerForAsset === 'function') fillEntryTrackerForAsset('xauusd', selectedAsset, cdir, ckind);
        });
    });
    }});}});
