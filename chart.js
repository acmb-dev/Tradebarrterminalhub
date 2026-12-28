/* ============================================================================
   LIVE CHART INSIGHT MEMORY
   Saves the last AI sync result of each Live Chart (XAUUSD, BTC, EURUSD, US30) on this device, per account,
   and puts it back after a reload or when the app is closed and re-opened - like Fundamental Analysis does.
   ============================================================================ */
window.TBInsights = (function () {
    const ROOT = { xauusd: 'view-chart-analysis', btc: 'btc-chart', eurusd: 'eurusd-chart', us30: 'view-us30-chart' };
    const BTN  = { xauusd: 'btn-chart-sync', btc: 'btc-btn-chart-sync', eurusd: 'eurusd-btn-chart-sync', us30: 'us30-btn-chart-sync' };
    const SKIP = /btn|trigger|tv_chart|^view-|-chart$|^smc-dashboard$|^ai-chart-insights$/;
    const key = a => 'tb_insight_v1:' + a + ':' + ((window.TB && TB.uid) || 'guest');
    const fields = root => [...root.querySelectorAll('[id]')].filter(el => el.children.length === 0 && !SKIP.test(el.id));

    function stamp(asset, ts) {                       // small "Last sync" line under the sync button
        const btn = document.getElementById(BTN[asset]); if (!btn || !btn.parentElement) return;
        let el = document.querySelector('.tb-last-sync[data-asset="' + asset + '"]');
        if (!el) {
            el = document.createElement('div'); el.className = 'tb-last-sync'; el.dataset.asset = asset;
            el.style.cssText = 'text-align:center;color:#71717A;font-size:0.75rem;margin:-0.6rem 0 1rem;';
            btn.parentElement.insertAdjacentElement('afterend', el);
        }
        el.textContent = 'Last sync: ' + new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' \u00b7 saved on this device';
    }
    function save(asset) {
        const root = document.getElementById(ROOT[asset]); if (!root) return;
        const out = {};
        fields(root).forEach(el => { out[el.id] = { t: el.textContent, c: el.style.color || '' }; });
        const payload = { v: 1, savedAt: Date.now(), fields: out };
        try { localStorage.setItem(key(asset), JSON.stringify(payload)); } catch (e) { console.warn('Could not save chart insight:', e.message); return; }
        stamp(asset, payload.savedAt);
    }
    function restore(asset) {
        const root = document.getElementById(ROOT[asset]); if (!root) return;
        let p = null; try { p = JSON.parse(localStorage.getItem(key(asset)) || 'null'); } catch (e) {}
        if (!p || !p.fields) return;
        Object.entries(p.fields).forEach(([id, f]) => {
            const el = root.querySelector('#' + CSS.escape(id)); if (!el || el.children.length) return;
            el.textContent = f.t; if (f.c) el.style.color = f.c;                // text only (never HTML)
        });
        stamp(asset, p.savedAt);
    }
    function restoreAll() { Object.keys(ROOT).forEach(restore); }
    document.addEventListener('DOMContentLoaded', restoreAll);
    return { save, restore, restoreAll };
})();

let tvWidget = null;
let currentSymbol = "OANDA:XAUUSD";

document.addEventListener("DOMContentLoaded", () => {
        // Load saved chart insights instantly on page load
    const savedBuy = localStorage.getItem('saved_buy_insight');
    const savedSell = localStorage.getItem('saved_sell_insight');
    
    if (savedBuy) {
        const buyEl = document.getElementById('buy-insight-text');
        if (buyEl) buyEl.textContent = savedBuy;
    }
    if (savedSell) {
        const sellEl = document.getElementById('sell-insight-text');
        if (sellEl) sellEl.textContent = savedSell;
    }

    // Initialize chart on load
    initTradingView(currentSymbol);

    // Handle Asset Switching
    const assetButtons = document.querySelectorAll('.btn-asset');

    assetButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const clickedBtn = e.currentTarget;
            const newSymbol = clickedBtn.getAttribute('data-symbol');

            if (!newSymbol) return;

            // 1. Clear highlight from all buttons and active state on clicked button
            assetButtons.forEach(b => b.classList.remove('active'));
            clickedBtn.classList.add('active');

            // 2. Update currentSymbol and reload TradingView chart
            if (newSymbol !== currentSymbol) {
                currentSymbol = newSymbol;
                initTradingView(currentSymbol);
                
                // Dispatch event for external listeners
                window.dispatchEvent(new CustomEvent('symbolChanged', { detail: { symbol: currentSymbol } }));
            }
        });
    });
});

function initTradingView(symbol) {
    // Clear container to prevent duplicate widgets
    const container = document.getElementById('tv_chart_widget');
    container.innerHTML = ""; 

    tvWidget = new TradingView.widget({
        "autosize": true,
        "symbol": symbol,
        "interval": "15", // 15 Minute timeframe default
        "timezone": "Etc/UTC",
        "theme": "dark",
        "style": "1", // 1 = Candles
        "locale": "en",
        "enable_publishing": false,
        "backgroundColor": "#0C0C0E", // Matches panel-bg
        "gridColor": "rgba(255, 255, 255, 0.05)",
        "hide_top_toolbar": false,
        "hide_legend": false,
        "save_image": false,
        "container_id": "tv_chart_widget",
        "studies": [
            "Volume@tv-basicstudies",
            "MASimple@tv-basicstudies"
        ],
        "disabled_features": [
            "header_symbol_search",
            "header_compare"
        ]
    });
}

document.addEventListener("DOMContentLoaded", () => {
    const btnChartSync = document.getElementById('btn-chart-sync');
    
        // Check for saved data and load it instantly
    const savedBuy = localStorage.getItem('saved_buy_insight');
    const savedSell = localStorage.getItem('saved_sell_insight');
    
    const _b = document.getElementById('buy-insight-text'), _s = document.getElementById('sell-insight-text');
    if (savedBuy && _b) _b.textContent = savedBuy;
    if (savedSell && _s) _s.textContent = savedSell;

    if(btnChartSync) {
        btnChartSync.addEventListener('click', async () => {
            if (!document.getElementById('buy-insight-text')) return;   // legacy handler: the real Gold sync lives in news.js
            // Retrieve the key they pasted on the Fundamental News page
            const savedKey = localStorage.getItem('supreme_gemini_key');
            
            if (!savedKey) {
                alert("Please go to the Fundamental Analysis section and connect your Google Gemini API key first.");
                return;
            }

            // Trigger UI Loading state
            btnChartSync.innerHTML = `<i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i> Analyzing Chart...`;
            document.getElementById('buy-insight-text').textContent = "Scanning 5-minute timeframe data...";
            document.getElementById('sell-insight-text').textContent = "Scanning 5-minute timeframe data...";

            try {
    // Detect whether current symbol is Dow Jones or Gold
            // Inverted check: If symbol does NOT contain XAU/GOLD, treat it as Dow Jones / US30
        const sym = currentSymbol.toUpperCase();
        const isGold = sym.includes('XAU') || sym.includes('GOLD');
        const activeAssetName = isGold ? 'XAU/USD (Gold)' : 'DJ30 / US30 (Dow Jones Index)';

        // Dynamic prompt using activeAssetName
        const promptText = `You are an expert institutional technical analyst.
Provide a complete Smart Money Concepts (SMC) and technical analysis for a trader scalping ${activeAssetName} on a 5-minute timeframe. 
Return strictly a JSON object formatted exactly like this, with no markdown, no code blocks, and no extra text:
{
  "marketBias": "5 words",
  "confidenceScore": "5 words",
  "smcStructure": "8-10 sentences analyzing ${activeAssetName} market structure, BOS/CHoCH Fair Value Gaps (FVG), and order blocks.",
  "buyInsight": "3 concise sentences explaining specific support levels or buy entries WITH SPECIFIC PRICES for ${activeAssetName}.",
  "sellInsight": "3 concise sentences explaining specific resistance levels or sell entries WITH SPECIFIC PRICES for ${activeAssetName}."
}`;

                // Fetching from Google's updated 3.6-flash endpoint
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${savedKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: promptText }] }],
                        generationConfig: { responseMimeType: "application/json" }
                    })
                });

                const rawData = await response.json();

                if (!response.ok) {
                    throw new Error(rawData.error?.message || "Google Gemini API Request Failed");
                }

// Parse and inject the data safely
let aiText = rawData.candidates[0].content.parts[0].text;
// Force strip any markdown backticks Gemini might have snuck in
aiText = aiText.replace(/```json/gi, '').replace(/```/gi, '').trim();
        // Parse Gemini JSON response
        const aiData = JSON.parse(responseText);

        // Update Dashboard Elements
        if (aiData.marketBias) document.getElementById('market-bias').textContent = aiData.marketBias;
        if (aiData.confidenceScore) document.getElementById('confidence-score').textContent = aiData.confidenceScore;
        if (aiData.smcStructure) document.getElementById('smc-structure-text').textContent = aiData.smcStructure;
        if (aiData.buyInsight) document.getElementById('buy-insight-text').textContent = aiData.buyInsight;
        if (aiData.sellInsight) document.getElementById('sell-insight-text').textContent = aiData.sellInsight;

                document.getElementById('buy-insight-text').textContent = aiData.buyInsight;
                document.getElementById('sell-insight-text').textContent = aiData.sellInsight;

        // Save the results to local storage permanently
        localStorage.setItem('saved_buy_insight', aiData.buyInsight);
        localStorage.setItem('saved_sell_insight', aiData.sellInsight);

    // --- SYNC TO LIVE SIGNAL FORM ---
    if (aiData.recommendedDirection && aiData.entry && aiData.sl && aiData.tp) {
        if (typeof window.syncAnalysisToLiveSignal === 'function') {
            window.syncAnalysisToLiveSignal(
                aiData.recommendedDirection,
                aiData.entry,
                aiData.sl,
                aiData.tp
            );
            alert(`AI Setup Synced! Check the Live Signal Form.`);
        } else {
            alert("Error: The sync function in signal.js isn't loading properly.");
        }
    } else {
        alert("The AI generated the insight, but forgot to include the Entry/SL/TP numbers. Try syncing again.");
        console.log("Missing data from AI:", aiData);
    }
    // --------------------------------


            } catch (error) {
                console.error("Chart Sync Error:", error);
                document.getElementById('buy-insight-text').textContent = `Connection Error: ${error.message}`;
                document.getElementById('sell-insight-text').textContent = `Connection Error: ${error.message}`;
            } finally {
                // Restore button state
                btnChartSync.innerHTML = `<i class="fas fa-check" style="margin-right: 8px;"></i> Insights Updated`;
                
                setTimeout(() => {
                    btnChartSync.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight`;
                }, 3000);
            }
        });
    }
});

// --- BITCOIN (BTC) CHART & AI ANALYSIS LOGIC ---
document.addEventListener('DOMContentLoaded', () => {
    const btcNavBtn = document.querySelector('[data-target="btc-chart"]');
    if (btcNavBtn) {
        btcNavBtn.addEventListener('click', () => {
            initBtcTradingView();
        });
    }

    const btcSyncBtn = document.getElementById('btc-btn-chart-sync');
if (btcSyncBtn) {
    btcSyncBtn.addEventListener('click', async () => {
        const savedKey = localStorage.getItem('supreme_gemini_key');
        if (!savedKey) {
            alert("Please go to the Fundamental Analysis section and connect your free Google Gemini API key first.");
            return;
        }
        
        btcSyncBtn.innerHTML = `<i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i> Analyzing Bitcoin...`;
        
        try {
            // Manual price entry popup (matches XAUUSD style)
            const { value: enteredPrice } = await Swal.fire({
                title: `Current Price (BTC)`,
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
                    }
                }
            });
            
            if (!enteredPrice) {
                btcSyncBtn.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight`;
                return;
            }
            
            let livePriceText = `$${parseFloat(enteredPrice).toFixed(2)}`;
            
            const btcPrompt = `You are a professional Bitcoin (BTC/USD) trader using on-chain and market microstructure analysis. Analyze BTC using the live price ${livePriceText}.

Your analysis covers five areas:
1. MARKET STRUCTURE & ORDER FLOW: Current higher-timeframe trend, swing highs/lows, BOS or CHoCH, and market phase (accumulation, distribution, markup, markdown).
2. KEY LEVELS & VALUE AREAS: Previous day/week highs and lows, significant round numbers, high-volume nodes, naked POC, and fair value gaps (FVGs).
3. LIQUIDATION CLUSTERS & LEVERAGE ZONES: Price levels where leveraged longs and shorts are likely clustered based on structure (equal highs/lows, prior swing points). Identify where a price sweep would trigger a cascade of stop-outs.
4. DERIVATIVES POSITIONING: Infer open interest implications from price action (rising price + expanding OI = trend strength; rising price + falling OI = short covering). Identify if the market is likely over-leveraged long or short based on recent price behavior.
5. MACRO & SENTIMENT DRIVERS: DXY correlation, risk-on/risk-off tone, notable on-chain behavior implied by price action, and upcoming macro events that could affect BTC.

For HIGH-PROBABILITY SET-UPS provide FOUR independent setups:
- Intraday Buy and Intraday Sell: wider stop, confirmed on 4H or 1H, targeting the next significant liquidity pool.
- Scalping Buy and Scalping Sell: tight stop, 5M or 15M execution at a fresh FVG or order block retest, quick 1:1.5 to 1:2 target.
- Don't give any signals that are near at the current price to avoid manipulation of market. always look at the external time frame (4Hours: Structure/BIAS, 1H: Analysis, 15Mins: Execution) to locate the most reliable POINT OF INTEREST for intraday set-up and look to internal time frame (1Hour/BIAS: Structure, 15Mins: Analysis, 5Mins: Execution) for scalping.

Return ONLY valid JSON with no markdown:
{
  "bias": "5-word market bias.",
  "confidence": "5-word confidence level.",
  "smcInstRetail": "7 sentences: BTC market structure — current phase, key swing highs/lows, BOS or CHoCH, and what it signals about institutional intent.",
  "smcSessions": "7 sentences: key levels and value areas with specific prices — previous day/week H/L, high-volume nodes, FVGs, and round number magnets.",
  "smcBlocksFvg": "7 sentences: liquidation cluster analysis — where leveraged longs and shorts are likely stacked, equal highs/lows acting as stop-hunt targets, and the most probable sweep direction.",
  "smcStructureAction": "7 sentences: derivatives positioning inference — open interest implications from recent price action, likely directional bias of leveraged traders, and whether a squeeze is building.",
  "supportResistance": "7 sentences: liquidity sweeps and targets — likely stop-hunt levels above and below current price, delivery zones after the sweep, and the expected price delivery path.",
  "liquidityZones": "7 sentences: macro and sentiment context — DXY correlation, risk appetite, any notable on-chain behavior implied by price action, and macro events to watch.",
  "intradayBuyLot": "0.001-0.1",
  "intradaySellLot": "0.001-0.1",
  "scalpBuyLot": "0.001-0.05",
  "scalpSellLot": "0.001-0.05",
  "intradayBuyScenario": { "condition": "3 sentences: intraday BUY trigger with 4H/1H confirmation, specific price and structure requirement.", "entry": "price", "sl": "price", "tp": "price" },
  "intradaySellScenario": { "condition": "3 sentences: intraday SELL trigger with 4H/1H confirmation, specific price and structure requirement.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpBuyScenario": { "condition": "3 sentences: scalping BUY on 5M/15M retest of FVG or OB, entry and quick target.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpSellScenario": { "condition": "3 sentences: scalping SELL on 5M/15M retest of FVG or OB, entry and quick target.", "entry": "price", "sl": "price", "tp": "price" },
  "mtfDaily": { "trend": "1-2 words", "desc": "3 sentences on weekly/daily BTC structure, key levels and macro context with prices." },
  "mtfH4":  { "trend": "1-2 words", "desc": "3 sentences on 4H structure, nearest liquidation zones and order blocks with prices." },
  "mtfH1":  { "trend": "1-2 words", "desc": "3 sentences on 1H immediate bias, confirmation trigger and invalidation with prices." }
}`            
            const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + savedKey, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: btcPrompt }] }],
                    generationConfig: { responseMimeType: 'application/json' }
                })
            });
            
            const rawData = await response.json();
            if (!response.ok) throw new Error(rawData.error?.message || "API Request Failed");
            
            const aiText = rawData.candidates[0].content.parts[0].text;
            const aiData = JSON.parse(aiText);
            
            // Risk calculation helper matching XAUUSD
            const calculateLot = (entry, sl) => {
                const numEntry = parseFloat(String(entry).replace(/[^0-9.]/g, ''));
                const numSl = parseFloat(String(sl).replace(/[^0-9.]/g, ''));
                if (isNaN(numEntry) || isNaN(numSl)) return '0.05';
                return '0.5';
            };
            
            // Populate UI Elements
            const st = (id, v) => { const el = document.getElementById(id); if (el && v != null) el.textContent = String(v); };
            const px2 = v => v ? String(v).replace(/[^0-9.,]/g,'') || '--' : '--';
            st('btc-market-bias',    aiData.bias); st('btc-confidence-score', aiData.confidence);
            st('btc-inst-retail',    aiData.smcInstRetail);   st('btc-sessions',         aiData.smcSessions);
            st('btc-blocks-fvg',     aiData.smcBlocksFvg);    st('btc-structure-action', aiData.smcStructureAction);
            st('btc-levels',         aiData.supportResistance || aiData['btc-levels']);
            st('btc-liquidity',      aiData.liquidityZones    || aiData['btc-liquidity']);
            // 4 set-up cards
            [
                ['btc-intraday-buy',  aiData.intradayBuyScenario,  aiData.intradayBuyLot],
                ['btc-intraday-sell', aiData.intradaySellScenario, aiData.intradaySellLot],
                ['btc-scalp-buy',     aiData.scalpBuyScenario,     aiData.scalpBuyLot],
                ['btc-scalp-sell',    aiData.scalpSellScenario,    aiData.scalpSellLot],
            ].forEach(([pfx, s, lot]) => {
                s = s || {};
                st(pfx + '-desc',  s.condition || 'Awaiting analysis...');
                st(pfx + '-entry', px2(s.entry)); st(pfx + '-sl', px2(s.sl)); st(pfx + '-tp', px2(s.tp));
                st(pfx + '-lot',   /^[0-9.]+$/.test(String(lot||'').trim()) ? String(lot).trim() : '--');
            });
            // legacy ids
            const _lb = aiData.intradayBuyScenario || aiData.buyScenario || {};
            const _ls = aiData.intradaySellScenario || aiData.sellScenario || {};
            st('btc-buy-setup-desc',  _lb.condition); st('btc-buy-entry',  px2(_lb.entry)); st('btc-buy-sl',  px2(_lb.sl));  st('btc-buy-tp',  px2(_lb.tp));
            st('btc-buy-lot',  aiData.intradayBuyLot  || aiData.buyLot  || '--');
            st('btc-sell-setup-desc', _ls.condition); st('btc-sell-entry', px2(_ls.entry)); st('btc-sell-sl', px2(_ls.sl)); st('btc-sell-tp', px2(_ls.tp));
            st('btc-sell-lot', aiData.intradaySellLot || aiData.sellLot || '--');
            // MTF
            [['daily', aiData.mtfDaily], ['h4', aiData.mtfH4], ['h1', aiData.mtfH1]].forEach(([k, m]) => {
                if (!m) return;
                const ms = document.getElementById('btc-mtf-' + k + '-status'), mt = document.getElementById('btc-mtf-' + k + '-text');
                if (ms) { ms.textContent = m.trend; ms.style.color = /up/i.test(m.trend) ? '#00C851' : /down/i.test(m.trend) ? '#FF4D5A' : 'var(--gold)'; }
                if (mt) mt.textContent = m.desc;
            });
            if (window.TBInsights) TBInsights.save('btc');
        } catch (error) {
            console.error("BTC Sync Error:", error);
            alert("Analysis failed: " + error.message);
        } finally {
            btcSyncBtn.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight`;
        }
    });
}
});

// FIND where window.syncAnalysisToLiveSignal is called in your BTC sync block and update it:
if (typeof window.syncAnalysisToLiveSignal === 'function') {
    window.syncAnalysisToLiveSignal(
        aiData.recommendedDirection,
        aiData.entry,
        aiData.sl,
        aiData.tp,
        'BITCOIN' // <--- Ensures it records and broadcasts as BITCOIN
    );
    alert('BTC AI Setup Synced! Check the Live Signal Form.');
}

function initBtcTradingView() {
    const container = document.getElementById('btc-tv_chart_widget');
    if (!container) return;
    container.innerHTML = ""; // Clear container to prevent duplicate widgets

    new TradingView.widget({
        "autosize": true,
        "symbol": "BINANCE:BTCUSDT",
        "interval": "15",
        "timezone": "Etc/UTC",
        "theme": "dark",
        "style": "1",
        "locale": "en",
        "enable_publishing": false,
        "backgroundColor": "#0C0C0E",
        "gridColor": "rgba(255, 255, 255, 0.05)",
        "hide_top_toolbar": false,
        "hide_legend": false,
        "save_image": false,
        "container_id": "btc-tv_chart_widget",
        "studies": [
            "Volume@tv-basicstudies",
            "MASimple@tv-basicstudies"
        ],
        "disabled_features": [
            "header_symbol_search",
            "header_compare"
        ]
    });
}

// Ensure BTC chart initializes when its tab is clicked
document.addEventListener('DOMContentLoaded', () => {
    const btcNavBtn = document.querySelector('[data-target="btc-chart"]');
    if (btcNavBtn) {
        btcNavBtn.addEventListener('click', () => {
            setTimeout(initBtcTradingView, 100);
        });
    }
});

// --- eurusd CHART & AI ANALYSIS LOGIC ---
document.addEventListener('DOMContentLoaded', () => {
    const eurusdNavBtn = document.querySelector('[data-target="eurusd-chart"]');
    if (eurusdNavBtn) {
        eurusdNavBtn.addEventListener('click', () => {
            initEurusdTradingView();
        });
    }
});

const eurusdSyncBtn = document.getElementById('eurusd-btn-chart-sync');
if (eurusdSyncBtn) {
    eurusdSyncBtn.addEventListener('click', async () => {
        const savedKey = localStorage.getItem('supreme_gemini_key');
        if (!savedKey) {
            alert("Please go to the Fundamental Analysis section and connect your free Google Gemini API key first.");
            return;
        }

        eurusdSyncBtn.innerHTML = `<i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i> Analyzing EURUSD...`;

        try {
            // Manual price prompt (matches XAUUSD & BTC style)
            const { value: enteredPrice } = await Swal.fire({
                title: `Current Price (EURUSD)`,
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
                    }
                }
            });

            if (!enteredPrice) {
                eurusdSyncBtn.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight`;
                return;
            }

            let livePriceText = parseFloat(enteredPrice).toFixed(4);

            const eurusdPrompt = `You are a professional Forex trader specializing in EURUSD using an ICT/SMC session-based approach with USD macro analysis. Analyze EURUSD using the live price ${livePriceText}.

Your analysis covers five areas:
1. DAILY BIAS & USD CONTEXT: Determine the daily directional bias using higher-timeframe structure. Assess DXY direction and its correlation to EURUSD. Identify whether institutional order flow favors EUR strength or USD strength.
2. ASIAN RANGE & SESSION FLOW: Define the Asian session high/low range with specific prices. Assess whether London is likely to sweep Asian highs (bearish intent) or Asian lows (bullish intent) before reversing. Identify the killzone timing (London: 02:00-05:00 ET, NY: 07:00-10:00 ET).
3. KEY LEVELS: Previous day/week highs and lows, significant round numbers, daily/weekly pivots, and threshold zones between buyers and sellers with exact prices.
4. LONDON SWEEP & LIQUIDITY: Where London manipulation is likely to target — equal highs, equal lows, previous session stops. The real move typically begins after the London sweep in the NY session.
5. INSTITUTIONAL FLOW & ORDER BLOCKS: Active 4H and daily order blocks, fair value gaps (FVGs), and breaker blocks with specific prices. Where institutions are likely positioned for accumulation or distribution.

For HIGH-PROBABILITY SET-UPS provide FOUR independent setups:
- Intraday Buy and Intraday Sell: wider stop, confirmed on 4H or 1H after session manipulation, targeting the next major liquidity pool or key level.
- Scalping Buy and Scalping Sell: tight stop, 5M or 15M execution during London or NY killzone on a fresh OB or FVG retest, quick 1:1.5 to 1:2 target.
- Don't give any signals that are near at the current price to avoid manipulation of market. always look at the external time frame (4Hours/BIAS: Structure, 1H: Analysis, 15Mins: Execution) to locate the most reliable POINT OF INTEREST for intraday set-up and look to internal time frame (1Hour: Structure/BIAS, 15Mins: Analysis, 5Mins: Execution) for scalping.

Return ONLY valid JSON with no markdown:
{
  "bias": "5-word market bias.",
  "confidence": "5-word confidence level.",
  "smcInstRetail": "7 sentences: daily bias and USD context — HTF structure, DXY correlation, institutional order flow direction with specific prices.",
  "smcSessions": "7 sentences: Asian range and session flow — Asian H/L with prices, expected London sweep direction, killzone timing, and the anticipated real move after manipulation.",
  "smcBlocksFvg": "7 sentences: key levels — previous session H/L, round numbers, weekly/daily pivots, and the buyer/seller threshold boundary with exact prices.",
  "smcStructureAction": "7 sentences: London sweep and liquidity — specific liquidity targets above and below current price, the sweep scenario, and expected delivery path after manipulation.",
  "supportResistance": "7 sentences: institutional flow and order blocks — active 4H/daily OBs, FVGs, breaker blocks with exact prices, and where institutions are likely positioned.",
  "liquidityZones": "7 sentences: USD macro and rate sentiment — upcoming macro events (CPI, NFP, FOMC), rate differential between EUR and USD, and sentiment impact on direction.",
  "intradayBuyLot": "0.01-1.0",
  "intradaySellLot": "0.01-1.0",
  "scalpBuyLot": "0.01-0.5",
  "scalpSellLot": "0.01-0.5",
  "intradayBuyScenario": { "condition": "3 sentences: intraday BUY after London manipulation sweep of lows, 1H confirmation, specific price and target.", "entry": "price", "sl": "price", "tp": "price" },
  "intradaySellScenario": { "condition": "3 sentences: intraday SELL after London manipulation sweep of highs, 1H confirmation, specific price and target.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpBuyScenario": { "condition": "3 sentences: scalping BUY during killzone on 5M/15M OB or FVG retest, entry and quick target.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpSellScenario": { "condition": "3 sentences: scalping SELL during killzone on 5M/15M OB or FVG retest, entry and quick target.", "entry": "price", "sl": "price", "tp": "price" },
  "mtfDaily": { "trend": "1-2 words", "desc": "3 sentences on weekly/daily EURUSD structure, DXY and institutional bias with prices." },
  "mtfH4":  { "trend": "1-2 words", "desc": "3 sentences on 4H structure, nearest order blocks and session liquidity with prices." },
  "mtfH1":  { "trend": "1-2 words", "desc": "3 sentences on 1H immediate bias, killzone setup and invalidation with prices." }
}`
            const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + savedKey, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: eurusdPrompt }] }],
                    generationConfig: { responseMimeType: 'application/json' }
                })
            });

            const rawData = await response.json();
            if (!response.ok) throw new Error(rawData.error?.message || "API Request Failed");

            const aiText = rawData.candidates[0].content.parts[0].text;
            const aiData = JSON.parse(aiText);

            // Risk calculation helper
            const calculateLot = (entry, sl) => {
                const numEntry = parseFloat(String(entry).replace(/[^0-9.]/g, ''));
                const numSl = parseFloat(String(sl).replace(/[^0-9.]/g, ''));
                if (isNaN(numEntry) || isNaN(numSl)) return '0.05';
                return '0.2';
            };

            // Populate UI Elements
            const stE = (id, v) => { const el = document.getElementById(id); if (el && v != null) el.textContent = String(v); };
            const pxE = v => v ? String(v).replace(/[^0-9.,]/g,'') || '--' : '--';
            stE('eurusd-market-bias',    aiData.bias); stE('eurusd-confidence-score', aiData.confidence);
            stE('eurusd-inst-retail',    aiData.smcInstRetail);   stE('eurusd-sessions',         aiData.smcSessions);
            stE('eurusd-blocks-fvg',     aiData.smcBlocksFvg);    stE('eurusd-structure-action', aiData.smcStructureAction);
            stE('eurusd-levels',         aiData.supportResistance || aiData['eurusd-levels']);
            stE('eurusd-liquidity',      aiData.liquidityZones    || aiData['eurusd-liquidity']);
            // 4 set-up cards
            [
                ['eurusd-intraday-buy',  aiData.intradayBuyScenario,  aiData.intradayBuyLot],
                ['eurusd-intraday-sell', aiData.intradaySellScenario, aiData.intradaySellLot],
                ['eurusd-scalp-buy',     aiData.scalpBuyScenario,     aiData.scalpBuyLot],
                ['eurusd-scalp-sell',    aiData.scalpSellScenario,    aiData.scalpSellLot],
            ].forEach(([pfx, s, lot]) => {
                s = s || {};
                stE(pfx + '-desc',  s.condition || 'Awaiting analysis...');
                stE(pfx + '-entry', pxE(s.entry)); stE(pfx + '-sl', pxE(s.sl)); stE(pfx + '-tp', pxE(s.tp));
                stE(pfx + '-lot',   /^[0-9.]+$/.test(String(lot||'').trim()) ? String(lot).trim() : '--');
            });
            // legacy ids
            const _lbE = aiData.intradayBuyScenario  || aiData.buyScenario  || {};
            const _lsE = aiData.intradaySellScenario || aiData.sellScenario || {};
            stE('eurusd-buy-setup-desc',  _lbE.condition); stE('eurusd-buy-entry',  pxE(_lbE.entry)); stE('eurusd-buy-sl',  pxE(_lbE.sl));  stE('eurusd-buy-tp',  pxE(_lbE.tp));
            stE('eurusd-buy-lot',  aiData.intradayBuyLot  || aiData.buyLot  || '--');
            stE('eurusd-sell-setup-desc', _lsE.condition); stE('eurusd-sell-entry', pxE(_lsE.entry)); stE('eurusd-sell-sl', pxE(_lsE.sl)); stE('eurusd-sell-tp', pxE(_lsE.tp));
            stE('eurusd-sell-lot', aiData.intradaySellLot || aiData.sellLot || '--');
            // MTF
            [['daily', aiData.mtfDaily], ['h4', aiData.mtfH4], ['h1', aiData.mtfH1]].forEach(([k, m]) => {
                if (!m) return;
                const ms = document.getElementById('eurusd-mtf-' + k + '-status'), mt = document.getElementById('eurusd-mtf-' + k + '-text');
                if (ms) { ms.textContent = m.trend; ms.style.color = /up/i.test(m.trend) ? '#00C851' : /down/i.test(m.trend) ? '#FF4D5A' : 'var(--gold)'; }
                if (mt) mt.textContent = m.desc;
            });
            if (window.TBInsights) TBInsights.save('eurusd');
        } catch (error) {
            console.error("EURUSD Sync Error:", error);
            alert("Analysis failed: " + error.message);
        } finally {
            eurusdSyncBtn.innerHTML = `<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight`;
        }
    });
}

// FIND where window.syncAnalysisToLiveSignal is called in your BTC sync block and update it:
if (typeof window.syncAnalysisToLiveSignal === 'function') {
    window.syncAnalysisToLiveSignal(
        aiData.recommendedDirection,
        aiData.entry,
        aiData.sl,
        aiData.tp,
        'EURUSD' // <--- Ensures it records and broadcasts as EURUSD
    );
    alert('EURUSD Setup Synced! Check the Live Signal Form.');
}

function initEurusdTradingView() {
    const container = document.getElementById('eurusd-tv_chart_widget');
    if (!container) return;
    container.innerHTML = ""; // Clear container to prevent duplicate widgets
    
    new TradingView.widget({
        "autosize": true,
        "symbol": "OANDA:EURUSD", // EUR/USD Forex Spot Feed
        "interval": "15",
        "timezone": "Etc/UTC",
        "theme": "dark",
        "style": "1",
        "locale": "en",
        "enable_publishing": false,
        "backgroundColor": "#000000",
        "gridColor": "rgba(255, 255, 255, 0.05)",
        "hide_top_toolbar": false,
        "hide_legend": false,
        "save_image": false,
        "container_id": "eurusd-tv_chart_widget",
        "studies": [
            "Volume@tv-basicstudies",
            "MASimple@tv-basicstudies"
        ],
        "disabled_features": [
            "header_symbol_search",
            "header_compare"
        ]
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const assets = [
        { prefix: 'eurusd', pairName: 'EURUSD' },
        { prefix: 'btc', pairName: 'BTC' },
        { prefix: 'xauusd', pairName: 'XAUUSD' }
    ];
    
    assets.forEach(asset => {
        // wire all 4 set-up card types + legacy ids, passing which card (kind) was clicked
        ['intraday-buy','intraday-sell','scalp-buy','scalp-sell','buy','sell'].forEach(type => {
            const cardId = asset.prefix + '-' + type + '-card-trigger';
            const card = document.getElementById(cardId); if (!card) return;
            card.style.cursor = 'pointer';
            const dir = type.includes('sell') ? 'SELL' : 'BUY';
            const kind = (type === 'buy' || type === 'sell') ? null : type;   // null = legacy ids, else e.g. 'intraday-buy'
            card.addEventListener('click', () => {
                if (window.TB && !TB.can('tracker')) return TB.toast('Only signal providers can use the Entry Tracker.','info');
                fillEntryTrackerForAsset(asset.prefix, asset.pairName, dir, kind);
            });
        });
    });
});

function fillEntryTrackerForAsset(prefix, pairName, type, kind) {
    const isBuy = type === 'BUY';
    const dirWord = isBuy ? 'buy' : 'sell';

    // kind tells us WHICH of the 4 cards was clicked: 'intraday-buy', 'intraday-sell', 'scalp-buy', 'scalp-sell'.
    // If not provided (legacy callers), fall back to the plain buy/sell ids for backward compatibility.
    const idBase = kind ? `${prefix}-${kind}` : `${prefix}-${dirWord}`;

    // Lookup element IDs with fallback chain: specific card -> prefixed legacy -> global legacy
    const entryEl = document.getElementById(`${idBase}-entry`) || document.getElementById(`${prefix}-${dirWord}-entry`) || document.getElementById(`${dirWord}-entry`);
    const s1El = document.getElementById(`${idBase}-sl`) || document.getElementById(`${prefix}-${dirWord}-sl`) || document.getElementById(`${prefix}-${dirWord}-s1`) || document.getElementById(`${dirWord}-sl`) || document.getElementById(`${dirWord}-s1`);
    const tpEl = document.getElementById(`${idBase}-tp`) || document.getElementById(`${prefix}-${dirWord}-tp`) || document.getElementById(`${dirWord}-tp`);

    const entryVal = parseFloat(entryEl?.textContent);
    const slVal = parseFloat(s1El?.textContent);
    const tpVal = parseFloat(tpEl?.textContent);

    if (isNaN(entryVal) || isNaN(tpVal)) {
        alert(`Please sync the ${pairName} chart insight first before tracking your entry.`);
        return;
    }
    
    // 1. Automatically set the correct Pair in the Entry Tracker dropdown.
    // Match by PREFIX first (xauusd/btc/eurusd/us30 map directly to known dropdown values),
    // falling back to substring matching on pairName for any custom/future assets.
    const pairSelect = document.getElementById('sig-pair');
    if (pairSelect) {
        const prefixToValue = { xauusd: 'XAUUSD', btc: 'BITCOIN', eurusd: 'EURUSD', us30: 'US30' };
        const directValue = prefixToValue[(prefix || '').toLowerCase()];
        let matched = false;
        if (directValue) {
            for (let opt of pairSelect.options) {
                if (opt.value.toUpperCase() === directValue) { pairSelect.value = opt.value; matched = true; break; }
            }
        }
        if (!matched) {
            const cleanTarget = (pairName || '').replace('/', '').toUpperCase();
            for (let opt of pairSelect.options) {
                const optClean = opt.value.replace('/', '').toUpperCase();
                const optTextClean = opt.text.replace('/', '').toUpperCase();
                if (optClean.includes(cleanTarget) || optTextClean.includes(cleanTarget) || cleanTarget.includes(optClean)) {
                    pairSelect.value = opt.value;
                    matched = true;
                    break;
                }
            }
        }
    }
    
    // 2. Set Direction automatically
    const directionSelect = document.getElementById('sig-direction');
    if (directionSelect) directionSelect.value = type;
    
    // 3. Set Entry and Stop Loss
    document.getElementById('sig-entry').value = entryVal;
    document.getElementById('sig-sl').value = !isNaN(slVal) ? slVal : '';
    
    // Determine decimals based on asset (Forex EURUSD needs 4 decimals; XAUUSD/BTC needs 2)
    const decimals = pairName.includes('EUR') ? 4 : 2;
    
    // 4. Set Main TP8 (1.00)
    document.getElementById('sig-tp8').value = tpVal.toFixed(decimals);
    
    // 5. Calculate TP1 to TP7 using exact percentage ratios
    const percentages = { tp1: 0.13, tp2: 0.25, tp3: 0.38, tp4: 0.50, tp5: 0.63, tp6: 0.75, tp7: 0.88 };
    const totalDistance = tpVal - entryVal;
    
    for (const [key, pct] of Object.entries(percentages)) {
        const inputEl = document.getElementById(`sig-${key}`);
        if (inputEl) {
            const calculatedTp = entryVal + (totalDistance * pct);
            inputEl.value = calculatedTp.toFixed(decimals);
        }
    }
    
// 6. Properly switch to the Entry Tracker tab, update sidebar, and display section
    const trackerNav = Array.from(document.querySelectorAll('.nav-link, a, button')).find(el => 
        (el.getAttribute('data-target') === 'view-signal') || 
        (el.textContent && el.textContent.includes('Entry Tracker'))
    );

    if (trackerNav) {
        trackerNav.click(); // Triggers your dashboard's native tab switcher cleanly
    }

    // Smooth scroll directly down to the Entry Tracker form after switching views
    setTimeout(() => {
        const signalSection = document.getElementById('view-signal');
        if (signalSection) {
            signalSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, 150);

    // (Popup alert removed completely for instant transition)
}
