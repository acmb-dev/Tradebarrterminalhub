/* ============================================================================
   LIVE CHART (US30) - Dow Jones Industrial Average
   Own symbol, own price precision/validation, own DOM ids (us30-*), own analysis prompt.
   Shares nothing with XAUUSD / BTC / EURUSD except the page structure.
   ============================================================================ */
(function () {
    'use strict';
    const US30 = {
        symbol: (window.CONFIG && CONFIG.US30_SYMBOL) || 'FOREXCOM:DJI',   // CFD index feed, TradingView
        decimals: 2,                                                       // index quotes: 2 dp (e.g. 44,125.50)
        min: 10000, max: 100000,                                           // sanity range: rejects XAUUSD/BTC/EURUSD prices
        lot: '0.1'                                                         // indices trade in small lots
    };
    window.US30_CONFIG = US30;
    const $ = id => document.getElementById(id);
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    const btnHTML = '<i class="fas fa-solid fa-magnifying-glass-dollar" style="margin-right: 8px;"></i> Sync Live Chart Insight';

    function initUs30TradingView() {
        const c = $('us30-tv_chart_widget'); if (!c || typeof TradingView === 'undefined') return;
        c.innerHTML = '';
        new TradingView.widget({
            autosize: true, symbol: US30.symbol, interval: '15', timezone: 'Etc/UTC', theme: 'dark', style: '1', locale: 'en',
            enable_publishing: false, backgroundColor: '#000000', gridColor: 'rgba(255, 255, 255, 0.05)',
            hide_top_toolbar: false, hide_legend: false, save_image: false, container_id: 'us30-tv_chart_widget',
            studies: ['Volume@tv-basicstudies', 'MASimple@tv-basicstudies'],
            disabled_features: ['header_symbol_search', 'header_compare']
        });
    }
    window.initUs30TradingView = initUs30TradingView;

    function buildPrompt(price) {
        return `You are a professional US30 (Dow Jones Industrial Average) index trader. Analyze US30 using the live price ${price} as the reference point. All prices must be US30 index levels — never forex or gold prices.

Your analysis covers five areas:
1. TREND REGIME & MARKET STRUCTURE: Identify the current higher-timeframe trend (uptrend, downtrend, range). Mark key swing highs and lows, BOS (Break of Structure) or CHoCH (Change of Character), and the market phase (accumulation, distribution, markup, markdown).
2. KEY LEVELS: Previous day/week highs and lows, significant round numbers (e.g. 44000, 44500), intraday pivots, VWAP zones, and the threshold boundary between buyers and sellers.
3. NY OPEN, VWAP & OPENING RANGE: The 09:30 ET cash open is the highest-liquidity moment. Define the opening range (first 15-30 minutes H/L). Identify whether price is above or below the daily VWAP and what that implies for bias. The pre-market high/low is a key stop-hunt target at open.
4. LIQUIDITY SWEEPS & STOP CLUSTERS: Identify equal highs and equal lows, previous session highs/lows, and round-number clusters above and below current price where retail stops are stacked. The sweep of these levels before a reversal is the primary entry trigger.
5. MACRO & INDEX SENTIMENT: DXY correlation, SPX and NQ alignment (do all indices agree?), bond yields (inverse correlation), upcoming macro events (Fed, CPI, NFP, earnings), and overall risk-on/risk-off tone.

For HIGH-PROBABILITY SET-UPS provide FOUR independent setups:
- Intraday Buy and Intraday Sell: wider stop, confirmed on 15M or 1H, targeting the next significant liquidity pool or key level, ideally entered during the NY session.
- Scalping Buy and Scalping Sell: tight stop, 1M or 5M execution at the NY open or after a liquidity sweep, targeting a quick 50-150 point move with 1:1.5 to 1:2 R:R.
- Don't give any signals that are near at the current price to avoid manipulation of market. always look at the external time frame (4Hours: Structure/BIAS, 1H: Analysis, 15Mins: Execution) to locate the most reliable POINT OF INTEREST for intraday set-up and look to internal time frame (1Hour: Structure/BIAS, 15Mins: Analysis, 5Mins: Execution) for scalping.

NO IMMEDIATE ENTRY unless price is at a confirmed zone or has just swept a liquidity level. Distinguish between developing and confirmed setups.
Return ONLY valid JSON with no markdown:
{
  "bias": "5-word market bias.",
  "confidence": "5-word confidence level.",
  "smcInstRetail": "7 sentences: trend regime and market structure — current phase, key swing highs/lows, BOS/CHoCH, and institutional intent with specific US30 price levels.",
  "smcSessions": "7 sentences: key levels — previous day/week H/L, significant round numbers, VWAP zones, pivot levels, and the buyer/seller threshold boundary with exact prices.",
  "smcBlocksFvg": "7 sentences: NY open, VWAP and opening range — 09:30 ET open dynamics, opening range H/L, pre-market H/L as stop targets, and VWAP position with specific prices.",
  "smcStructureAction": "7 sentences: liquidity sweeps and stop clusters — equal highs/lows, previous session stops, round-number clusters, most probable sweep direction, and the entry trigger after the sweep.",
  "supportResistance": "7 sentences: macro and index sentiment — DXY correlation, SPX/NQ alignment, bond yield impact, upcoming macro events, and overall risk tone affecting US30.",
  "liquidityZones": "7 sentences: buy-side and sell-side liquidity zones with exact US30 price levels — where retail stops are clustered and where institutions are likely to target next.",
  "intradayBuyLot": "0.1-1.0",
  "intradaySellLot": "0.1-1.0",
  "scalpBuyLot": "0.1-0.5",
  "scalpSellLot": "0.1-0.5",
  "intradayBuyScenario": { "condition": "3 sentences: intraday BUY trigger with 15M/1H confirmation after liquidity sweep or at key support, specific US30 price.", "entry": "price", "sl": "price", "tp": "price" },
  "intradaySellScenario": { "condition": "3 sentences: intraday SELL trigger with 15M/1H confirmation after liquidity sweep or at key resistance, specific US30 price.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpBuyScenario": { "condition": "3 sentences: scalping BUY at NY open or after sweep of sell-side liquidity on 1M/5M, tight stop below the swept level.", "entry": "price", "sl": "price", "tp": "price" },
  "scalpSellScenario": { "condition": "3 sentences: scalping SELL at NY open or after sweep of buy-side liquidity on 1M/5M, tight stop above the swept level.", "entry": "price", "sl": "price", "tp": "price" },
  "mtfDaily": { "trend": "1-2 words", "desc": "3 sentences on weekly/daily US30 structure, macro context and institutional bias with prices." },
  "mtfH4": { "trend": "1-2 words", "desc": "3 sentences on 4H/1H structure, nearest liquidity zones and key levels with prices." },
  "mtfH1": { "trend": "1-2 words", "desc": "3 sentences on 15M/5M immediate bias, NY open setup and invalidation level with prices." }
}`;
    }

    // every returned price must look like a US30 level, otherwise it is shown as '--' instead of a wrong number
    const okPx = v => { const n = parseFloat(String(v).replace(/[^0-9.]/g, '')); return !isNaN(n) && n >= US30.min && n <= US30.max; };
    const px = v => okPx(v) ? parseFloat(String(v).replace(/[^0-9.]/g, '')).toFixed(US30.decimals) : '--';

    function render(a) {
        set('us30-market-bias',    a.bias); set('us30-confidence-score', a.confidence);
        set('us30-inst-retail',    a.smcInstRetail);   set('us30-sessions',         a.smcSessions);
        set('us30-blocks-fvg',     a.smcBlocksFvg);    set('us30-structure-action', a.smcStructureAction);
        set('us30-levels',         a.supportResistance || a['us30-levels']);
        set('us30-liquidity',      a.liquidityZones    || a['us30-liquidity']);
        // 4 set-up cards
        [
            ['us30-intraday-buy',  a.intradayBuyScenario,  a.intradayBuyLot],
            ['us30-intraday-sell', a.intradaySellScenario, a.intradaySellLot],
            ['us30-scalp-buy',     a.scalpBuyScenario,     a.scalpBuyLot],
            ['us30-scalp-sell',    a.scalpSellScenario,    a.scalpSellLot],
        ].forEach(([pfx, s, lot]) => {
            s = s || {};
            set(pfx + '-desc',  s.condition || 'Awaiting analysis...');
            const pxv = v => okPx(v) ? parseFloat(String(v).replace(/[^0-9.]/g,'')).toFixed(US30.decimals) : '--';
            set(pfx + '-entry', pxv(s.entry)); set(pfx + '-sl', pxv(s.sl)); set(pfx + '-tp', pxv(s.tp));
            set(pfx + '-lot',   /^[0-9.]+$/.test(String(lot||'').trim()) ? String(lot).trim() : US30.lot);
        });
        // legacy ids
        const lb = a.intradayBuyScenario  || a.buyScenario  || {};
        const ls = a.intradaySellScenario || a.sellScenario || {};
        [['buy', lb, a.intradayBuyLot||a.buyLot], ['sell', ls, a.intradaySellLot||a.sellLot]].forEach(([k, s, lot]) => {
            s = s || {};
            set(`us30-${k}-setup-desc`, s.condition || '');
            set(`us30-${k}-entry`, okPx(s.entry) ? parseFloat(String(s.entry).replace(/[^0-9.]/g,'')).toFixed(US30.decimals) : '--');
            set(`us30-${k}-sl`,    okPx(s.sl)    ? parseFloat(String(s.sl).replace(/[^0-9.]/g,'')).toFixed(US30.decimals)    : '--');
            set(`us30-${k}-tp`,    okPx(s.tp)    ? parseFloat(String(s.tp).replace(/[^0-9.]/g,'')).toFixed(US30.decimals)    : '--');
            set(`us30-${k}-lot`,   /^[0-9.]+$/.test(String(lot||'').trim()) ? String(lot).trim() : US30.lot);
        });
        // MTF
        [['daily', a.mtfDaily], ['h4', a.mtfH4], ['h1', a.mtfH1]].forEach(([k, m]) => {
            if (!m) return;
            set(`us30-mtf-${k}-status`, m.trend); set(`us30-mtf-${k}-text`, m.desc);
        });
    }
    window.US30_render = render;

    async function sync(btn) {
        const key = localStorage.getItem('supreme_gemini_key');
        if (!key) { alert('Please go to the Fundamental Analysis section and connect your free Google Gemini API key first.'); return; }
        btn.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right: 8px;"></i> Analyzing US30...';
        try {
            const { value } = await Swal.fire({
                title: 'Current Price (US30)', text: 'Enter the exact US30 (Dow Jones) price currently shown on your chart:', input: 'text',
                background: '#0C0C0E', color: '#ffffff', confirmButtonColor: '#E11D2E', cancelButtonColor: '#27272B', showCancelButton: true,
                inputValidator: v => { const n = parseFloat(String(v).replace(/,/g, ''));
                    if (!v || isNaN(n)) return 'Please enter a valid price number!';
                    if (n < US30.min || n > US30.max) return `That does not look like a US30 price (expected ${US30.min.toLocaleString()} - ${US30.max.toLocaleString()}). Check you are not using a gold, BTC or EURUSD price.`; }
            });
            if (!value) return;
            const price = parseFloat(String(value).replace(/,/g, '')).toFixed(US30.decimals);
            const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + key, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: buildPrompt(price) }] }], generationConfig: { responseMimeType: 'application/json' } })
            });
            const raw = await res.json(); if (!res.ok) throw new Error(raw.error?.message || 'API Request Failed');
            render(JSON.parse(raw.candidates[0].content.parts[0].text));
            if (window.TBInsights) TBInsights.save('us30');   // remember this result
        } catch (err) { console.error('US30 Sync Error:', err); alert('Analysis failed: ' + err.message); }
        finally { btn.innerHTML = btnHTML; }
    }

    document.addEventListener('DOMContentLoaded', () => {
        const nav = document.querySelector('[data-target="us30-chart"]');
        if (nav) nav.addEventListener('click', initUs30TradingView);
        const b = $('us30-btn-chart-sync'); if (b) b.addEventListener('click', () => sync(b));
        // Wire all 4 set-up cards + legacy ids, passing which card (kind) was clicked
        ['intraday-buy','intraday-sell','scalp-buy','scalp-sell','buy','sell'].forEach(type => {
            const card = $(`us30-${type}-card-trigger`); if (!card) return;
            card.style.cursor = 'pointer';
            const dir = type.includes('sell') ? 'SELL' : 'BUY';
            const kind = (type === 'buy' || type === 'sell') ? null : type;
            card.addEventListener('click', () => {
                if (window.TB && !TB.can('tracker')) return TB.toast('Only signal providers can use the Entry Tracker.', 'info');
                if (typeof fillEntryTrackerForAsset === 'function') fillEntryTrackerForAsset('us30', 'US30', dir, kind);
            });
        });
    });
})();
