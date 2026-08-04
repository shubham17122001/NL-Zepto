# Zepto Category Discovery & Growth Initiative (Graduation Project)

**Submission Date:** August 4, 2026  
**Role:** Product Manager, Growth Team @ Zepto  
**Strategic Initiative:** Increase % of Monthly Active Customers who purchase from ≥1 new category every month  
**Deliverable Name:** NL Zepto  

---

## Production links (submit these)

| Deliverable | URL |
|-------------|-----|
| **Review Analysis Workflow** | https://dashboard-xi-nine-65.vercel.app/index.html#pipeline |
| **AI-Native MVP (Smart Cart Copilot)** | https://dashboard-xi-nine-65.vercel.app/index.html#mvp |
| **Printable 10-slide deck** | https://dashboard-xi-nine-65.vercel.app/deck.html |
| **Full dashboard** | https://dashboard-xi-nine-65.vercel.app/ |
| **GitHub Pages mirror** | https://shubham17122001.github.io/NL-Zepto/dashboard/index.html |
| **Source repository** | https://github.com/shubham17122001/NL-Zepto |

PDF for portal upload: [`NL Zepto.pdf`](./NL%20Zepto.pdf) (also regenerate anytime from the printable deck).  
See [`SUBMISSION.md`](./SUBMISSION.md) for the exact portal checklist.

---

## Project structure

1. **AI Review Ingestion & Analysis Workflow (Part 1)**  
   - `python engine/scraper.py` — App Store RSS + Reddit search (with fallback buffer)  
   - `python engine/analyzer.py` — tokenize, stopwords, lexicon sentiment, theme rules → `dashboard/data/processed_insights.json`

2. **Growth PM Dashboard & MVP (Parts 2–4)** — live at the links above  
   - **Data Pipeline:** Gather → Theme → Insight → Validate narrative + raw feed  
   - **Discovery Insights:** Answers to the brief’s research questions  
   - **User Research Hub:** 6 interview profiles + AI vs primary validation matrix  
   - **Problem Definition:** Segment, root cause, workarounds, user & business value  
   - **AI-Native MVP:** Smart Cart Copilot checkout agent simulator  
   - **10-Slide Pitch Deck:** In-app player + printable `deck.html`

---

## Ingestion workflow (1-slider)

```mermaid
graph TD
    A[Data Sources: iOS App Store RSS + Reddit Search JSON] -->|urllib GET requests with custom User-Agent| B(engine/scraper.py)
    B -->|Fallback Buffer if Rate-Limited/HTTP 403| C(engine/raw_feedback.json)
    C -->|Regex tokenization and Stopword filtering| D(engine/analyzer.py)
    D -->|Lexicon Sentiment Scorer + Rule Category Matcher| E(processed_insights.json)
    E -->|Chart.js rendering and dynamic bindings| F(dashboard/index.html)
```

1. **Ingest:** Zepto India storefront reviews (App ID `1583099956`) + Reddit keywords (`Zepto delivery`, `Zepto category`, `Zepto cosmetics`).  
2. **Process:** Sentiment lexicon + friction themes (Habitual Inertia, Discoverability, Delivery Friction, Price, Trust).  
3. **Output:** Metrics + structured insights for the dashboard; quality validated via completeness / dedupe / lexicon bounds + interview challenge.

---

## Part 2: Primary research (6 interviews)

Segment: **Autopilot Urban Grocery Regulars** (22–35, Tier-1, groceries 3+/week; beauty/tech elsewhere).

| Finding | Status |
|---------|--------|
| Autopilot checkout / banner blindness | Validated (Aarav, Ananya) |
| Delivery fee blocks micro-trials | Validated (Kabir) |
| Storage / authenticity distrust | Validated (Priya) |
| Return anxiety for electronics | Validated (Rohan) |
| Price as primary beauty barrier | **Challenged** — Meera: expiry visibility first |

---

## Part 3: Problem frame

1. **Segment:** Autopilot Urban Grocery Regulars  
2. **Root cause:** Speed-optimized checkout + banner blindness + MOV/delivery fees  
3. **Workarounds:** Amazon/Nykaa or walk to kirana  
4. **User value:** 10-min trusted beauty/tech/baby trials without fee/trust friction  
5. **Business value:** Higher-margin mix (beauty/tech ~30–40% vs grocery ~15%); exploration 12% → 26% target

---

## Part 4: MVP — Smart Cart Copilot

Checkout-stage agent: grocery in cart → detect friction persona → recommend adjacent category item with **Zero-Fee Trial** + trust signals (cold-chain, expiry, instant return).

**Experiment:** 50/50 banners vs Copilot · North Star: Category Exploration Rate · Target: **12% → 26% in 90 days** · Guardrails: checkout latency & abandonment.

---

## Local run

```bash
# Optional: refresh insights
python engine/scraper.py
python engine/analyzer.py

# Or open the live Pages site / serve dashboard locally
npx serve dashboard -l 4173
```

---

## Deck export (if regenerating PDF)

1. Open https://shubham17122001.github.io/NL-Zepto/dashboard/deck.html  
2. Chrome → Print → Save as PDF  
3. Landscape, backgrounds ON, font ≥ 14pt  
4. Save as **`NL Zepto.pdf`** (no fellow name anywhere)
