// Zepto Growth PM Dashboard Controller

// State management
let dashboardData = null;
let charts = {};
let activeTab = 'overview';

// MVP cart state (must init before any #mvp hash routing)
let cart = [];
let cartTotal = 0;
let cartCategories = new Set();
let isNudgeActive = false;
let isAgentRunning = false;
let activeCopilotPersona = 'aarav';

// Default Nudge texts for the Sandbox Strategy dropdown
const STRATEGY_TEMPLATES = {
    zero_fee: "You ordered Milk! Get 15% off Plum Face Serum (Add now with 0 Delivery Fee for this addition).",
    habit_combo: "Complete your weekly routine: Bundle your bread & milk with organic Dettol handwash and save 20%!",
    brand_cert: "[100% Brand Certified] Authenticity guaranteed. Discover Lotus Herbals sunscreen. Delivered in 10 mins.",
    instant_return: "Need phone chargers or batteries? Shop Zepto with 10-minute hassle-free instant return/refund guarantee."
};

// Initial projection charts data (baseline vs projection)
const BASELINE_CONVERSIONS = [12.0, 12.1, 11.9, 12.2, 12.0, 12.3];

// Lift mapping by strategy choice
const STRATEGY_LIFTS = {
    zero_fee: 14.5,
    habit_combo: 8.2,
    brand_cert: 5.1,
    instant_return: 9.8
};

const COPILOT_LIVELOGS = {
    aarav: [
        "[INGEST] Analyzing Aarav's cart... Items: Groceries. Grocery inertia score: 94%.",
        "[EXPLORE] Category exploration profile: Autopilot Checkout.",
        "[PREDICTION] High category cross-purchase probability on: Tech Accessories.",
        "[FRICTION] Barrier identified: Delivery Fee & Search blind spots.",
        "[TRIGGER] Generating checkout-stage nudge: Boat Fast USB-C Charger.",
        "[NUDGE] Dynamic Offer: Waiving shipping surcharge (Zero-Fee Trial unlocked)."
    ],
    priya: [
        "[INGEST] Analyzing Priya's cart... Items: Groceries. Grocery inertia score: 86%.",
        "[EXPLORE] Category exploration profile: Quality/Trust Bound.",
        "[PREDICTION] High category cross-purchase probability on: Skincare/Beauty.",
        "[FRICTION] Barrier identified: Counterfeit & warehouse degradation fear.",
        "[TRIGGER] Generating autocomplete checkout nudge: Plum SPF50 Sunscreen.",
        "[NUDGE] Dynamic Offer: Certifying warehouse temperature (21°C cold chain guarantee) + 10-Min refund."
    ],
    kabir: [
        "[INGEST] Analyzing Kabir's cart... Items: Soda/Noodles. Cart Value check.",
        "[EXPLORE] Category exploration profile: Shipping Fee Restricted.",
        "[PREDICTION] High category cross-purchase probability on: Household utility.",
        "[FRICTION] Barrier identified: Delivery surcharge on standalone items.",
        "[TRIGGER] Generating cart nudge: Duracell AA Batteries.",
        "[NUDGE] Dynamic Offer: First-trial Category Waiver (Rs. 0 Delivery Fee for batteries addition)."
    ],
    ananya: [
        "[INGEST] Analyzing Ananya's cart... Household grocery restock detected.",
        "[EXPLORE] Category exploration profile: Search-Only Autocomplete Shopper.",
        "[PREDICTION] Affinity: Baby Care adjacencies (milk → baby lotion).",
        "[FRICTION] Barrier identified: Homepage banner blindness.",
        "[TRIGGER] Checkout nudge: Himalaya Baby Lotion with Quick-Add.",
        "[NUDGE] Zero-Fee Trial + search-style relevance rationale shown."
    ],
    rohan: [
        "[INGEST] Analyzing Rohan's cart... Breakfast groceries detected.",
        "[EXPLORE] Category exploration profile: Return-Anxious Techie.",
        "[PREDICTION] Affinity: Electronics accessories with instant return.",
        "[FRICTION] Barrier identified: Stressful return-to-rider process.",
        "[TRIGGER] Checkout nudge: Boat USB-C Cable + Instant Return badge.",
        "[NUDGE] 10-Minute hassle-free return guarantee unlocked."
    ],
    meera: [
        "[INGEST] Analyzing Meera's cart... Late-night snacks detected.",
        "[EXPLORE] Category exploration profile: Sensory-Seeking Explorer.",
        "[PREDICTION] Affinity: Beauty with batch transparency.",
        "[FRICTION] Barrier identified: Hidden expiry dates on product cards.",
        "[TRIGGER] Checkout nudge: Minimalist Sunscreen with batch expiry visible.",
        "[NUDGE] Expiry 11/2027 shown + Zero-Fee Beauty Trial."
    ]
};

const COPILOT_NUDGES = {
    aarav: {
        title: "Add Boat USB-C Fast Charger",
        body: "Your autopilot basket qualifies for an instant Tech accessory upgrade. Add this charger now with <strong>Zero Delivery Fee</strong>.",
        price: 249,
        oldPrice: 299,
        coupon: "TECH_TRIAL"
    },
    priya: {
        title: "Add Plum SPF50 Sunscreen",
        body: "100% Brand Certified. Stored under cold-chain standards (21°C) at local dark store. Add now with <strong>no-questions-asked doorstep refund</strong>.",
        price: 249,
        oldPrice: 299,
        coupon: "BEAUTY_TRUST"
    },
    kabir: {
        title: "Add Duracell AA Batteries (4 Pack)",
        body: "Batteries are cataloged in our utility section. Unlock this trial pack with <strong>Free Shipping</strong> (delivery fee waived for this addition).",
        price: 80,
        oldPrice: 100,
        coupon: "UTILITY_FREE"
    },
    ananya: {
        title: "Add Himalaya Baby Lotion",
        body: "Because you restock milk often, try baby care next. <strong>Zero Delivery Fee</strong> on this first trial add.",
        price: 199,
        oldPrice: 249,
        coupon: "BABY_TRIAL"
    },
    rohan: {
        title: "Add Boat USB-C Cable",
        body: "Tech accessory with <strong>Instant 10-Minute Return Guarantee</strong>. Zero-fee trial applied.",
        price: 149,
        oldPrice: 199,
        coupon: "RETURN_SAFE"
    },
    meera: {
        title: "Add Minimalist SPF50 (Batch Expiry 11/2027)",
        body: "Exact batch expiry shown on card. Cold-chain stored. <strong>Zero Delivery Fee</strong> beauty trial.",
        price: 299,
        oldPrice: 349,
        coupon: "EXPIRY_TRUST"
    }
};

const PERSONA_FRICTION = {
    aarav: 0,
    priya: 1,
    kabir: 0,
    ananya: 0,
    rohan: 2,
    meera: 3
};

function handleHashRoute() {
    const hash = (window.location.hash || '#overview').replace('#', '').toLowerCase();
    const valid = ['overview', 'pipeline', 'insights', 'research', 'problem', 'mvp', 'slides', 'validation', 'sandbox'];
    if (valid.includes(hash)) {
        switchTab(hash);
    }
}

// Load analytical JSON compiled by analyzer.py
async function loadDashboardData() {
    try {
        const response = await fetch('data/processed_insights.json');
        if (!response.ok) {
            throw new Error("Unable to fetch processed_insights.json. Running with local backup.");
        }
        dashboardData = await response.json();
        renderDashboard();
    } catch (error) {
        console.warn("Loading backup static insights due to fetch error:", error);
        loadBackupData();
    }
}

// Backup mock data if processed_insights.json has issues
function loadBackupData() {
    dashboardData = {
        "meta": {
            "total_analyzed": 12,
            "sources": { "App Store": 7, "Reddit": 5 },
            "sentiments": { "Positive": 3, "Neutral": 1, "Negative": 8 },
            "ratings": { "1": 2, "2": 0, "3": 3, "4": 3, "5": 1, "N/A": 3 }
        },
        "categories": {
            "distribution": {
                "Habitual Inertia": 4,
                "Discoverability & UI": 3,
                "Delivery Friction": 2,
                "Price & Value Perception": 1,
                "Quality & Trust": 2
            },
            "sentiment_matrix": {
                "Habitual Inertia": { "Positive": 1, "Neutral": 1, "Negative": 2 },
                "Discoverability & UI": { "Positive": 1, "Neutral": 0, "Negative": 2 },
                "Delivery Friction": { "Positive": 0, "Neutral": 0, "Negative": 2 },
                "Price & Value Perception": { "Positive": 0, "Neutral": 0, "Negative": 1 },
                "Quality & Trust": { "Positive": 1, "Neutral": 0, "Negative": 1 }
            }
        },
        "keywords": [
            { "text": "milk", "value": 6 },
            { "text": "delivery", "value": 5 },
            { "text": "habit", "value": 4 },
            { "text": "cluttered", "value": 3 },
            { "text": "fake", "value": 3 },
            { "text": "expensive", "value": 3 },
            { "text": "speed", "value": 2 }
        ],
        "pm_insights": {
            "why_habitual_buying": { "metrics": "52%" },
            "barriers_to_exploration": { "metrics": "34%" },
            "discovery_mechanisms": { "metrics": "78%" }
        },
        "raw_records_processed": [
            { "source": "Reddit", "user": "quick_shopper_99", "rating": null, "sentiment": "Negative", "category": "Habitual Inertia", "text": "I open Zepto, tap cart, order milk, eggs and bread. Done in 30 seconds. I don't look at anything else because I use it as a utility. Why would I buy cosmetics here?" },
            { "source": "App Store", "user": "Rahul S.", "rating": 4, "sentiment": "Positive", "category": "Habitual Inertia", "text": "Good for vegetables and snacks. But the layout makes it hard to see other things. I always order the exact same 5 items every week." },
            { "source": "Reddit", "user": "techie_delhi", "rating": null, "sentiment": "Negative", "category": "Discoverability & UI", "text": "Zepto homepage is too cluttered with orange banners. It gives me choice paralysis. I just search for maggi and close the app. They should make category navigation simpler." },
            { "source": "Reddit", "user": "single_in_mumbai", "rating": null, "sentiment": "Negative", "category": "Delivery Friction", "text": "I want to buy a single notebook or battery, but delivery is Rs 35 unless cart is Rs 99. I won't add random snacks just to get free shipping. So I buy from local store instead." },
            { "source": "Reddit", "user": "cosmetic_guru", "rating": null, "sentiment": "Negative", "category": "Quality & Trust", "text": "I see beauty brands on Zepto but I'm hesitant to buy expensive serum. What if it's fake or stored in a hot warehouse? I'll stick to Nykaa for cosmetics." }
        ]
    };
    renderDashboard();
}

// Render dynamic contents to HTML
function renderDashboard() {
    // 1. Metric Cards
    document.getElementById('metric-total').innerText = dashboardData.meta.total_analyzed;
    
    const posRate = ((dashboardData.meta.sentiments.Positive / dashboardData.meta.total_analyzed) * 100).toFixed(1);
    document.getElementById('metric-sentiment').innerText = `${posRate}%`;
    
    const frictionCount = dashboardData.meta.sentiments.Negative;
    const frictionIndex = ((frictionCount / dashboardData.meta.total_analyzed) * 100).toFixed(1);
    document.getElementById('metric-friction').innerText = `${frictionIndex}%`;

    // 2. Load Tables
    populateTable(dashboardData.raw_records_processed);

    // 3. Load Word Cloud badges
    populateWordCloud(dashboardData.keywords);

    // 4. Initialize charts
    initCharts();

    // 5. Update PM Insights metric callouts
    const q1 = document.getElementById('q1-metric');
    const q2 = document.getElementById('q2-metric');
    const q3 = document.getElementById('q3-metric');
    if (q1) q1.innerText = dashboardData.pm_insights.why_habitual_buying.metrics || "52%";
    if (q2) q2.innerText = dashboardData.pm_insights.barriers_to_exploration.metrics || "34%";
    if (q3) q3.innerText = dashboardData.pm_insights.discovery_mechanisms.metrics || "78%";
}

// Populate the raw feedback table
function populateTable(records) {
    const tbody = document.getElementById('raw-feedback-tbody');
    tbody.innerHTML = '';

    if (records.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-secondary);">No matching reviews found.</td></tr>`;
        return;
    }

    records.forEach(row => {
        const ratingStr = row.rating ? '★'.repeat(row.rating) + '☆'.repeat(5 - row.rating) : 'N/A';
        const tr = document.createElement('tr');
        
        let sentClass = 'neutral';
        if (row.sentiment === 'Positive') sentClass = 'positive';
        if (row.sentiment === 'Negative') sentClass = 'negative';

        tr.innerHTML = `
            <td><strong>${row.source}</strong></td>
            <td>${row.user}</td>
            <td style="color:#ffb300;">${ratingStr}</td>
            <td><span class="badge badge-info">${row.category}</span></td>
            <td><span class="sent-badge ${sentClass}">${row.sentiment}</span></td>
            <td style="max-width: 350px; line-height: 1.4;">${row.text}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Populate key terms cloud tags
function populateWordCloud(keywords) {
    const container = document.getElementById('word-cloud-badges');
    if (!container) return;
    container.innerHTML = '';

    keywords.forEach(item => {
        const span = document.createElement('span');
        span.className = 'keyword-badge';
        span.innerHTML = `${item.text} <span class="freq-num">${item.value}</span>`;
        span.onclick = () => {
            document.getElementById('feedback-search').value = item.text;
            filterRawFeedback();
            switchTab('pipeline');
        };
        container.appendChild(span);
    });
}

// Filter the table based on search input and dropdown selection
function filterRawFeedback() {
    const searchVal = document.getElementById('feedback-search').value.toLowerCase();
    const sourceVal = document.getElementById('feedback-filter-source').value;

    const filtered = dashboardData.raw_records_processed.filter(item => {
        const textMatch = item.text.toLowerCase().includes(searchVal) || item.user.toLowerCase().includes(searchVal);
        const sourceMatch = sourceVal === 'all' || item.source === sourceVal;
        return textMatch && sourceMatch;
    });

    populateTable(filtered);
}

// Tab Routing & Title Management
function switchTab(tabId) {
    // Remove active state from nav buttons
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    // Add active state to selected nav button
    const activeBtn = document.getElementById(`nav-btn-${tabId}`);
    if (activeBtn) activeBtn.classList.add('active');

    // Hide all tab sections
    document.querySelectorAll('.tab-content').forEach(section => section.classList.remove('active'));
    // Show selected section
    const activeSection = document.getElementById(`tab-${tabId}`);
    if (activeSection) activeSection.classList.add('active');

    // Change title/subtitle
    const title = document.getElementById('page-title');
    const subtitle = document.getElementById('page-subtitle');
    
    if (tabId === 'overview') {
        title.innerText = "Zepto Growth Discovery Engine";
        subtitle.innerText = "Analyzing feedback at scale to drive category cross-purchase";
    } else if (tabId === 'pipeline') {
        title.innerText = "Data Pipeline & NLP Engine";
        subtitle.innerText = "Verifying scraper health and raw feedback tokens";
    } else if (tabId === 'insights') {
        title.innerText = "Discovery Insights Q&A";
        subtitle.innerText = "AI-synthesized answers to category exploration research questions";
    } else if (tabId === 'research') {
        title.innerText = "User Research & Primary Validation";
        subtitle.innerText = "Validating hypotheses against 6 in-depth customer interviews";
        loadResearchData();
    } else if (tabId === 'problem') {
        title.innerText = "Problem Definition Specification";
        subtitle.innerText = "Framing target segments, root causes, workarounds and value";
    } else if (tabId === 'mvp') {
        title.innerText = "AI-Native Smart Cart Copilot MVP";
        subtitle.innerText = "Test-drive the checkout-stage recommendation agent in real-time";
        const select = document.getElementById('copilot-persona');
        if (select) activeCopilotPersona = select.value;
        // Only hard-reset when entering MVP from another tab
        if (activeTab !== 'mvp') {
            resetCopilotCart();
        } else {
            highlightFrictionChips();
        }
    } else if (tabId === 'slides') {
        title.innerText = "Graduation Pitch Slide Deck";
        subtitle.innerText = "10 slides detailing PM research, problem framing and MVP validation";
        currentSlide = 1;
        showSlide(1);
    } else if (tabId === 'validation') {
        title.innerText = "Model Validation & Quality Metrics";
        subtitle.innerText = "Confusion matrix and data pipeline integrity validation";
    } else if (tabId === 'sandbox') {
        title.innerText = "Growth Strategy Sandbox";
        subtitle.innerText = "Launch and test campaigns targeting specific friction barriers";
        setTimeout(initSandboxChart, 50);
    }
    
    activeTab = tabId;
    if (window.location.hash.replace('#', '') !== tabId) {
        history.replaceState(null, '', '#' + tabId);
    }
}

// ==========================================
// PART 2: USER RESEARCH HUB CONTROLLER
// ==========================================
let researchData = null;

async function loadResearchData() {
    if (researchData) return; // Only load once
    try {
        const response = await fetch('data/user_interviews.json');
        if (!response.ok) throw new Error();
        researchData = await response.json();
        renderResearchCards();
    } catch (e) {
        console.warn("Loading backup interview data.");
        researchData = [
            {
                "id": "aarav",
                "name": "Aarav Mehta",
                "age": 27,
                "location": "Bangalore",
                "occupation": "Software Engineer",
                "usage": "Orders 4-5 times a week",
                "archetype": "Utility Speedrunner",
                "quote": "I use Zepto as a utility, like turning on a tap. I checkout in 30 seconds and never look at banners.",
                "transcript": {
                    "behavior": "I order milk, eggs, bread, and soda. I open the app, tap cart, click swipe-to-pay. Autopilot.",
                    "barriers": "I ignore banners. I didn't know Zepto sells phone chargers or pet shampoo.",
                    "reactions": "If Zepto offered a charger at checkout with zero delivery fee, I would buy it."
                }
            },
            {
                "id": "priya",
                "name": "Priya Sharma",
                "age": 31,
                "location": "Mumbai",
                "occupation": "Marketing Manager",
                "usage": "Orders 3 times a week",
                "archetype": "Brand-Quality Loyalist",
                "quote": "I buy vegetables from Zepto. But face serums go to Nykaa because of storage trust.",
                "transcript": {
                    "behavior": "Kitchen refilling. I search organic coriander or sourdough. I don't browse general categories.",
                    "barriers": "Warehouse heat worries. If cosmetics are stored poorly, it's a fake brand risk.",
                    "reactions": "If I saw a '100% Brand Certified' tag and cold-chain details, I would buy beauty products here."
                }
            },
            {
                "id": "kabir",
                "name": "Kabir Sen",
                "age": 24,
                "location": "Delhi",
                "occupation": "Management Consultant",
                "usage": "Orders 2-3 times a week",
                "archetype": "Friction-Sensitive Bachelor",
                "quote": "I wanted batteries, but delivery was Rs.25 for under Rs.99. I just walked to the local store.",
                "transcript": {
                    "behavior": "Single meals or snacks. Cart values are low.",
                    "barriers": "Shipping fee thresholds. Adding Rs.50 batteries feels bad with Rs.25 shipping.",
                    "reactions": "A 'Zero Delivery Fee on your first trial' coupon would unlock my purchases."
                }
            }
        ];
        renderResearchCards();
    }
}

function renderResearchCards() {
    const container = document.getElementById('interview-cards-container');
    container.innerHTML = '';
    
    researchData.forEach(user => {
        const div = document.createElement('div');
        div.className = 'interview-card';
        div.id = `int-card-${user.id}`;
        div.onclick = () => showInterviewDetails(user.id);
        
        div.innerHTML = `
            <div class="card-header-main">
                <h4>${user.name}</h4>
                <span class="badge badge-info">${user.archetype}</span>
            </div>
            <p class="quote-snip">"${user.quote}"</p>
            <div class="card-footer-meta">
                <span>${user.age} | ${user.location} | ${user.occupation}</span>
            </div>
        `;
        container.appendChild(div);
    });
}

function showInterviewDetails(id) {
    // Manage active visual state in grid cards
    document.querySelectorAll('.interview-card').forEach(c => c.classList.remove('active'));
    document.getElementById(`int-card-${id}`).classList.add('active');

    // Find data
    const user = researchData.find(item => item.id === id);
    if (!user) return;

    // Fill UI fields
    document.getElementById('int-name').innerText = user.name;
    document.getElementById('int-archetype').innerText = user.archetype;
    document.getElementById('int-age-loc').innerText = `${user.age} | ${user.location}`;
    document.getElementById('int-occ').innerText = user.occupation;
    document.getElementById('int-usage').innerText = user.usage;
    document.getElementById('int-quote').innerText = `"${user.quote}"`;
    document.getElementById('int-behavior').innerText = user.transcript.behavior;
    document.getElementById('int-barriers').innerText = user.transcript.barriers;
    document.getElementById('int-reactions').innerText = user.transcript.reactions;

    // Toggle display
    document.getElementById('interview-placeholder-msg').style.display = 'none';
    document.getElementById('interview-details-content').style.display = 'block';
}

// ==========================================
// PART 4: AI-NATIVE MVP SIMULATOR CONTROLLER
// ==========================================
function appendCopilotLog(line) {
    const logs = document.getElementById('copilot-log-body');
    if (!logs) return;
    logs.textContent = `${logs.textContent}\n${line}`;
    logs.scrollTop = logs.scrollHeight;
}

function highlightFrictionChips() {
    const chips = document.querySelectorAll('.friction-chip');
    chips.forEach((chip, idx) => {
        chip.classList.toggle('active', idx === PERSONA_FRICTION[activeCopilotPersona]);
    });
}

function setNudgeIdleVisible(visible) {
    const idle = document.getElementById('nudge-idle');
    if (idle) idle.classList.toggle('hidden', !visible);
}

function resetIdleCopy() {
    const idle = document.getElementById('nudge-idle');
    if (!idle) return;
    const h4 = idle.querySelector('h4');
    const p = idle.querySelector('p');
    if (h4) h4.innerText = 'Waiting for cart signal';
    if (p) p.innerText = 'When groceries hit the cart, Copilot matches the persona’s friction and renders a zero-fee trial card here.';
}

function resetCopilotCart() {
    cart = [];
    cartTotal = 0;
    cartCategories = new Set();
    isNudgeActive = false;
    isAgentRunning = false;

    const countEl = document.getElementById('cart-item-count');
    const totalEl = document.getElementById('cart-total-amount');
    const shipEl = document.getElementById('cart-shipping-msg');
    const nudgeEl = document.getElementById('nudge-container');
    const logs = document.getElementById('copilot-log-body');

    if (countEl) countEl.innerText = '0';
    if (totalEl) totalEl.innerText = '0';
    if (shipEl) shipEl.innerText = 'Shipping ₹35 · free above ₹99';
    if (nudgeEl) nudgeEl.style.display = 'none';
    setNudgeIdleVisible(true);
    resetIdleCopy();
    highlightFrictionChips();
    const acceptBtn = document.getElementById('btn-accept-nudge');
    if (acceptBtn) {
        acceptBtn.disabled = false;
        acceptBtn.innerText = 'Add & unlock zero-fee';
    }
    if (logs) {
        logs.textContent = '[AGENT INIT] Smart Cart Copilot listening…\nAdd any grocery item on the left to trigger checkout analysis.';
    }
}

function switchCopilotPersona() {
    const select = document.getElementById('copilot-persona');
    activeCopilotPersona = select ? select.value : 'aarav';
    resetCopilotCart();
    appendCopilotLog(`[PERSONA MOD] Active simulation: ${activeCopilotPersona.toUpperCase()}`);
}

async function addProductToCart(name, price, category) {
    try {
        cart.push({ name, price, category });
        cartTotal += price;
        cartCategories.add(category);

        const countEl = document.getElementById('cart-item-count');
        const totalEl = document.getElementById('cart-total-amount');
        const shipEl = document.getElementById('cart-shipping-msg');
        if (countEl) countEl.innerText = String(cart.length);
        if (totalEl) totalEl.innerText = String(cartTotal);
        if (shipEl) {
            shipEl.innerText = cartTotal >= 99
                ? 'Shipping free · over ₹99'
                : 'Shipping ₹35 · free above ₹99';
        }

        appendCopilotLog(`[CART ADD] Added ${name} (₹${price}) · ${category}`);

        // Trigger when groceries are present OR on first cart item (demo-friendly)
        const shouldTrigger = !isNudgeActive && !isAgentRunning &&
            (cartCategories.has('Grocery') || cart.length === 1);

        if (shouldTrigger) {
            if (!cartCategories.has('Grocery')) {
                appendCopilotLog('[HINT] Tip: grocery items unlock the strongest cross-category nudge. Running persona agent anyway…');
            }
            isNudgeActive = true;
            await runCopilotAgent();
        }
    } catch (err) {
        console.error('addProductToCart failed:', err);
        appendCopilotLog(`[ERROR] ${err.message}`);
    }
}

async function runCopilotAgent() {
    if (isAgentRunning) return;
    isAgentRunning = true;

    const logsList = COPILOT_LIVELOGS[activeCopilotPersona] || COPILOT_LIVELOGS.aarav;

    for (let i = 0; i < logsList.length; i++) {
        await new Promise(res => setTimeout(res, 350));
        appendCopilotLog(logsList[i]);
    }

    await new Promise(res => setTimeout(res, 150));
    const nudge = COPILOT_NUDGES[activeCopilotPersona] || COPILOT_NUDGES.aarav;
    const titleEl = document.getElementById('nudge-title-text');
    const bodyEl = document.getElementById('nudge-body-text');
    const priceEl = document.getElementById('nudge-discounted-price');
    const oldEl = document.getElementById('nudge-old-price');
    const couponEl = document.getElementById('nudge-coupon-code');
    const nudgeEl = document.getElementById('nudge-container');

    if (titleEl) titleEl.innerText = nudge.title;
    if (bodyEl) bodyEl.innerHTML = nudge.body;
    if (priceEl) priceEl.innerText = nudge.price;
    if (oldEl) oldEl.innerText = `₹${nudge.oldPrice}`;
    if (couponEl) couponEl.innerText = nudge.coupon;
    if (nudgeEl) nudgeEl.style.display = 'block';
    setNudgeIdleVisible(false);
    appendCopilotLog('[NUDGE RENDER] Contextual checkout card ready — accept to unlock zero-fee trial.');
    isAgentRunning = false;
}

function acceptCopilotNudge() {
    const nudge = COPILOT_NUDGES[activeCopilotPersona] || COPILOT_NUDGES.aarav;
    if (!nudge) return;

    cart.push({ name: nudge.title, price: nudge.price, category: 'Cross-Trial' });
    cartTotal += nudge.price;

    const countEl = document.getElementById('cart-item-count');
    const totalEl = document.getElementById('cart-total-amount');
    const shipEl = document.getElementById('cart-shipping-msg');
    if (countEl) countEl.innerText = String(cart.length);
    if (totalEl) totalEl.innerText = String(cartTotal);
    if (shipEl) shipEl.innerHTML = 'Shipping: <strong>FREE (Zero-Fee Trial)</strong>';

    appendCopilotLog('[NUDGE ACCEPTED] Zero-fee trial coupon unlocked.');
    appendCopilotLog(`[CONVERSION SUCCESS] Added ${nudge.title}. Category inertia broken!`);

    const titleEl = document.getElementById('nudge-title-text');
    const bodyEl = document.getElementById('nudge-body-text');
    const btn = document.getElementById('btn-accept-nudge');
    if (titleEl) titleEl.innerText = 'Trial unlocked ✓';
    if (bodyEl) bodyEl.innerHTML = `<strong>${nudge.title}</strong> is in your cart with zero delivery fee. Use <em>Reset demo</em> or change persona to run again.`;
    if (btn) {
        btn.disabled = true;
        btn.innerText = 'Added to cart';
    }
}

// ==========================================
// DELIVERABLE: 10-SLIDE PITCH DECK PLAYER
// ==========================================
let currentSlide = 1;
const TOTAL_SLIDES = 10;

function showSlide(slideIndex) {
    if (slideIndex < 1) currentSlide = 1;
    if (slideIndex > TOTAL_SLIDES) currentSlide = TOTAL_SLIDES;

    // Hide all slides
    document.querySelectorAll('.slide-frame').forEach(slide => {
        slide.classList.remove('active');
    });

    // Show current slide
    const slideNode = document.getElementById(`slide-frame-${currentSlide}`);
    if (slideNode) {
        slideNode.classList.add('active');
    }

    // Update count indicator
    document.getElementById('slide-num').innerText = currentSlide;
}

function nextSlide() {
    if (currentSlide < TOTAL_SLIDES) {
        currentSlide++;
        showSlide(currentSlide);
    }
}

function prevSlide() {
    if (currentSlide > 1) {
        currentSlide--;
        showSlide(currentSlide);
    }
}

// Accordion Toggles
function setupAccordions() {
    document.querySelectorAll('.accordion-header').forEach(header => {
        header.addEventListener('click', (e) => {
            // Stop bubbling just in case
            const item = header.parentElement;
            const isOpen = item.classList.contains('open');
            
            // Close all
            document.querySelectorAll('.accordion-item').forEach(el => el.classList.remove('open'));
            
            // Open selected
            if (!isOpen) {
                item.classList.add('open');
            }
        });
    });
}

function toggleAccordion(element) {
    // Handled in click listener but helper kept for direct HTML onclicks
    const isOpen = element.classList.contains('open');
    document.querySelectorAll('.accordion-item').forEach(el => el.classList.remove('open'));
    if (!isOpen) {
        element.classList.add('open');
    }
}

// Chart.js Implementations
function initCharts() {
    // Destory existing charts to prevent memory leaks or hover overlaps
    Object.keys(charts).forEach(key => {
        if (charts[key] && typeof charts[key].destroy === 'function') {
            charts[key].destroy();
        }
    });

    const isChartJsAvailable = typeof Chart !== 'undefined';
    if (!isChartJsAvailable) {
        console.error("Chart.js failed to load. Graphical widgets disabled.");
        return;
    }

    // Colors mapping
    const chartOrange = '#ff5722';
    const chartPink = '#ff007f';
    const fontColor = '#a0aec0';

    // 1. Theme Distribution Chart (Overview Tab)
    const themeCanvas = document.getElementById('overview-theme-chart');
    if (!themeCanvas) return;
    const ctxTheme = themeCanvas.getContext('2d');
    const categories = Object.keys(dashboardData.categories.distribution);
    const counts = Object.values(dashboardData.categories.distribution);
    
    charts['theme'] = new Chart(ctxTheme, {
        type: 'bar',
        data: {
            labels: categories,
            datasets: [{
                label: 'Friction Mentions',
                data: counts,
                backgroundColor: 'rgba(255, 87, 34, 0.65)',
                borderColor: chartOrange,
                borderWidth: 1.5,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: fontColor, font: { family: 'Outfit' } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: fontColor, font: { family: 'Outfit' }, stepSize: 1 }
                }
            },
            plugins: {
                legend: { display: false }
            }
        }
    });

    // 2. Sentiment Breakdown Chart (NLP Explorer Tab)
    const sentCanvas = document.getElementById('explorer-sentiment-chart');
    if (!sentCanvas) return;
    const ctxSentiment = sentCanvas.getContext('2d');
    const sentLabels = Object.keys(dashboardData.meta.sentiments);
    const sentValues = Object.values(dashboardData.meta.sentiments);
    
    charts['sentiment'] = new Chart(ctxSentiment, {
        type: 'doughnut',
        data: {
            labels: sentLabels,
            datasets: [{
                data: sentValues,
                backgroundColor: ['#00e676', '#2979ff', '#ff1744'],
                borderColor: '#141226',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: fontColor, font: { family: 'Outfit', size: 12 } }
                }
            },
            cutout: '65%'
        }
    });

    // 3. Stacked Friction Matrix Chart (NLP Explorer Tab)
    const matrixCanvas = document.getElementById('explorer-matrix-chart');
    if (!matrixCanvas) return;
    const ctxMatrix = matrixCanvas.getContext('2d');
    const matCategories = Object.keys(dashboardData.categories.sentiment_matrix);
    
    const posCounts = [];
    const neuCounts = [];
    const negCounts = [];
    
    matCategories.forEach(cat => {
        const sent = dashboardData.categories.sentiment_matrix[cat];
        posCounts.push(sent.Positive || 0);
        neuCounts.push(sent.Neutral || 0);
        negCounts.push(sent.Negative || 0);
    });

    charts['matrix'] = new Chart(ctxMatrix, {
        type: 'bar',
        data: {
            labels: matCategories,
            datasets: [
                {
                    label: 'Positive',
                    data: posCounts,
                    backgroundColor: 'rgba(0, 230, 118, 0.7)',
                    borderColor: '#00e676',
                    borderWidth: 1
                },
                {
                    label: 'Neutral',
                    data: neuCounts,
                    backgroundColor: 'rgba(41, 121, 255, 0.7)',
                    borderColor: '#2979ff',
                    borderWidth: 1
                },
                {
                    label: 'Negative',
                    data: negCounts,
                    backgroundColor: 'rgba(255, 23, 68, 0.7)',
                    borderColor: '#ff1744',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    stacked: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: fontColor, font: { family: 'Outfit' } }
                },
                y: {
                    stacked: true,
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: fontColor, font: { family: 'Outfit' } }
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: fontColor, font: { family: 'Outfit' } }
                }
            }
        }
    });
}

// 4. Sandbox Conversion Project Chart (Growth Sandbox Tab)
function initSandboxChart(projectedConversions = null) {
    const ctxSandbox = document.getElementById('sandbox-conversion-chart').getContext('2d');
    
    if (charts['sandbox']) {
        charts['sandbox'].destroy();
    }

    const labels = ["Mar 26", "Apr 26", "May 26", "Jun 26", "Jul 26", "Aug 26 (Launch)", "Sept 26 (Projected)", "Oct 26 (Projected)"];
    
    const datasets = [{
        label: 'Baseline Conversion',
        data: [...BASELINE_CONVERSIONS, 12.1, 12.2], // Extend baseline forward
        borderColor: '#a0aec0',
        borderDash: [5, 5],
        backgroundColor: 'rgba(160, 174, 192, 0.1)',
        fill: false,
        tension: 0.1
    }];

    if (projectedConversions) {
        datasets.push({
            label: 'Campaign Projected Conversion',
            data: [...BASELINE_CONVERSIONS, ...projectedConversions], // Link baseline to projection
            borderColor: '#ff007f',
            backgroundColor: 'rgba(255, 0, 127, 0.1)',
            fill: true,
            tension: 0.2,
            pointBackgroundColor: '#ff007f',
            borderWidth: 3
        });
    }

    charts['sandbox'] = new Chart(ctxSandbox, {
        type: 'line',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#a0aec0', font: { family: 'Outfit' } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { 
                        color: '#a0aec0', 
                        font: { family: 'Outfit' },
                        callback: function(value) { return value + '%'; }
                    },
                    min: 5,
                    max: 35
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#a0aec0', font: { family: 'Outfit' } }
                }
            }
        }
    });
}

// Sandbox Strategy Dropdown triggers template nudge updates
function updateSandboxDescription() {
    const selected = document.getElementById('select-strategy').value;
    const textbox = document.getElementById('nudge-text');
    textbox.value = STRATEGY_TEMPLATES[selected] || "";
}

// Launch simulation math and rendering
function runGrowthSimulation() {
    const strategy = document.getElementById('select-strategy').value;
    const lift = STRATEGY_LIFTS[strategy] || 5.0;
    
    const startingValue = BASELINE_CONVERSIONS[5]; // August 2026 value is 12.3%
    const projectedValueMonth1 = parseFloat((startingValue + (lift * 0.6)).toFixed(1));
    const projectedValueMonth2 = parseFloat((startingValue + lift).toFixed(1));

    const projections = [projectedValueMonth1, projectedValueMonth2];

    // Show output box
    document.getElementById('simulation-output').style.display = 'flex';
    document.getElementById('sim-start').innerText = `${startingValue.toFixed(1)}%`;
    document.getElementById('sim-projected').innerText = `${projectedValueMonth2.toFixed(1)}%`;
    document.getElementById('sim-lift').innerText = `+${lift.toFixed(1)}%`;

    const strategyName = document.getElementById('select-strategy').options[document.getElementById('select-strategy').selectedIndex].text;
    document.getElementById('sim-explainer').innerHTML = `<strong>Simulation Completed:</strong> Launching '${strategyName}' is estimated to yield a peak <strong>+${lift.toFixed(1)}% absolute lift</strong> in cross-category trials, driven by lower entry friction coefficients.`;

    // Redraw graph with simulation path
    initSandboxChart(projections);
}

// Trigger Live Python Scraping via simulated visual shell
async function triggerScraperRun() {
    // Switch to pipeline tab to show terminal logs in action
    switchTab('pipeline');

    const btn = document.getElementById('btn-re-scrape');
    const indicator = document.getElementById('live-indicator');
    const indicatorText = document.getElementById('indicator-text');
    const engineNode = document.getElementById('engine-node');
    const engineStatus = document.getElementById('engine-status');
    const logConsole = document.getElementById('log-body');

    // Disable button, set active statuses
    btn.disabled = true;
    btn.innerHTML = `<span class="pulse-dot orange" style="margin-right:8px;"></span>Processing...`;
    
    indicatorText.innerText = "Live Scraping In Progress...";
    indicator.querySelector('.pulse-dot').className = 'pulse-dot orange';
    
    engineNode.classList.add('processing');
    engineStatus.innerText = "Scraping...";

    // Simulated terminal logs step-by-step
    const logs = [
        "\n[SCRAPER START] Triggering subprocess: python engine/scraper.py",
        "[HTTP GET] Requesting App Store Reviews feed (App ID: 1583099956)",
        "[API CALL] Requesting Reddit JSON Search for keyword 'zepto'",
        "[WARNING] Reddit search returned HTTP 403 Forbidden. Rate limit hit.",
        "[INFO] App Store RSS returned 0 entries. Session block active.",
        "[FALLBACK] Initializing local semantic mock buffer (12 records injected)",
        "[SUCCESS] Saved raw records to engine/raw_feedback.json",
        "[ANALYZER START] Triggering subprocess: python engine/analyzer.py",
        "[NLP CLEAN] Tokens generated. Stopwords removed (100% completed)",
        "[CLASSIFIER] Sorting friction categories: Rule matches loaded.",
        "[SENTIMENT] Lexicon match completed: Negative counts = 8, Positive = 3",
        "[JSON] Formatted analysis written to dashboard/data/processed_insights.json",
        "[SYSTEM COMPLETE] Data pipeline successfully refreshed."
    ];

    logConsole.innerHTML += "\n";
    for (let i = 0; i < logs.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 350));
        logConsole.innerHTML += "\n" + logs[i];
        logConsole.scrollTop = logConsole.scrollHeight; // Auto-scroll
    }

    // Refresh data
    await loadDashboardData();

    // Reset button and status UI
    btn.disabled = false;
    btn.innerHTML = `
        <svg viewBox="0 0 24 24" width="16" height="16" style="margin-right: 8px;"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
        <span>Trigger Live Scrape</span>
    `;
    indicatorText.innerText = "System Active - Mock Fallback Ready";
    indicator.querySelector('.pulse-dot').className = 'pulse-dot green';
    engineNode.classList.remove('processing');
    engineStatus.innerText = "Idle";
}

// Boot dashboard after all declarations are initialized
setupAccordions();
loadDashboardData();
handleHashRoute();
window.addEventListener('hashchange', handleHashRoute);
