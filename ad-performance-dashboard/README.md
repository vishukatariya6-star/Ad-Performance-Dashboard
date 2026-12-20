# Ad Performance Dashboard

A live dashboard built with **Google Sheets + Google Apps Script** that shows which ads waste spend and which are worth scaling. For every ad it gives a verdict: **Scale, Good, Watch, Fix or Kill**, with a plain suggested action.

> **This repository contains anonymized sample data only.** Ad IDs, campaign names and numbers in `sample-data/` are fake.

## Live demo
- Demo link: `ADD_DEMO_LINK_HERE`
- Demo password: `ADD_DEMO_PASSWORD_HERE`

## The problem
Ad accounts run hundreds of ads. Weak ads keep spending while strong ads are not scaled, and checking this by hand every day is slow. This dashboard reads the weekly ad data from a sheet and shows what to pause, what to fix and what to scale.

## What it does
- **Ad Decision Center:** groups ads into Scale, Good, Watch, Fix and Kill, with spend, ROAS and a suggested action for each ad.
- **Smart insights:** auto-written findings, for example how much spend sits in Kill ads, Kill ads that are still Active, Static vs Video winner, ad fatigue and the weakest funnel step.
- **Overall KPIs:** spend, purchase value, ROAS, purchases, CPA, AOV, CTR, CPC, CPM, conversion rate, hook rate, hold rate and more.
- **Compare periods:** current period against the previous period (or custom weeks), with change % on every metric.
- **Weekly trend chart**, **Month on Month** and **Week on Week** matrices.
- **Conversion funnel:** impressions, link clicks, landing page views, add to cart, checkouts, purchases.
- **Ad, campaign, Static vs Video and Video performance tables.** The video table covers hook rate, hold rate and ThruPlay.
- **Filters:** Static / Video / Both, week range, campaigns (multi-select), ad status, search, min spend, min ROAS, purchases. Every section also has its own Group by and filters.
- **Pick your own metrics, sort or filter any column, and download any table as CSV.**
- Dark, light or system theme, and a password screen.

## Decision rules
You can change these thresholds on the dashboard. The defaults are:

| Verdict | Rule (defaults) |
|---|---|
| Watch | Spend below ₹1,000 (too early to judge) or no spend |
| Kill | Enough spend but 0 purchases, or ROAS below 1 |
| Scale | ROAS of 3 or more and at least 2 purchases |
| Good | ROAS of 2 or more |
| Fix | ROAS between 1 and 2. The action points to the likely leak (creative, product page or checkout). |

It also flags ads with frequency of 3 or more (fatigue risk) and big ROAS changes against the previous period.

## How it works
1. Weekly ad data lives in a Google Sheet tab named **`DATA`**.
2. `Code.gs` reads that tab, merges duplicate Ad IDs and returns the data to the page.
3. `Index.html` calculates the ratios in the browser, applies the decision rules and draws everything.
4. Pressing **Refresh data** re-reads the sheet, so the dashboard always shows the current numbers.

**Data source:** `ADD_HERE: how the DATA sheet is filled (for example a daily import or script) and how often.`

### Layout of the `DATA` sheet
- Row 2 is the header row, data starts at row 3.
- Columns A to F: Ad ID, Ad Name, Campaign ID, Campaign name, Ad Status (effective), Ad Status (configured).
- After that, one block per metric: a total column followed by one column per week. The week headers are week start dates.
- Metric blocks used: Amount spend, Impressions, Reach, Clicks, Link clicks, Landing page views, Add to cart, Initiated checkouts, Purchases, Purchases value, Video views, Video views (3s), Video thruplay views, Video views up to 25 / 50 / 75 / 95 / 100%, Video avg. watch time.
- See `sample-data/DATA_sample.xlsx` for a working example.

## Run your own copy
1. Create a new Google Sheet. Go to **File, Import, Upload** and choose `sample-data/DATA_sample.xlsx`. Insert it as a new sheet and make sure the tab is named `DATA`.
2. Open **Extensions, Apps Script**.
3. Put the contents of `apps-script/Code.gs` into `Code.gs`.
4. Add a new **HTML** file named `Index` and put the contents of `apps-script/Index.html` into it.
5. Click **Deploy, New deployment, Web app**. Set **Execute as: Me** and **Who has access: Anyone** (or your organization). Deploy and open the link.
6. After any code change, use **Deploy, Manage deployments, Edit, New version**, or the live link will keep showing the old code.

## Security notes
- The password in `Code.gs` is a **demo password**. It is checked on the server, but it sits in the code, so do not treat it as strong protection.
- For real client data, do not use an open link. Restrict access to your organization or to named Google accounts, and keep the password in **Project Settings, Script Properties**, not in the code.
- Never upload real exports to this repository.

## Built with
Google Sheets, Google Apps Script, JavaScript, Chart.js

## Author
Vishu Katariya, Data Associate. [LinkedIn](https://www.linkedin.com/in/vishu-katariya/) · [Portfolio](https://vishukatariya6-star.github.io/vishu-portfolio/)
