# Digital Menu · Swiggy Dineout

**The SaaS menu that replaced the printed menu at 500+ restaurants, and turned every table into a way to order and pay through Swiggy.**

![Hero: three Digital Menu screens (Favourites, Biergarten curtain raiser, Baos & Buns) on phones](assets/digital-menu/promo-hero.jpg)
*Image: `promo-hero.jpg`, a frame from the launch film. Use it as the page hero.*

---

## Snapshot

| | |
|---|---|
| **Product** | Digital Menu, Swiggy Dineout's SaaS product for restaurants |
| **My role** | Led the product end to end, with partners across product, business and engineering |
| **Team** | A cross-functional group of 200+ Swiggsters across Engineering, Design, Product, Operations, Sales, Strategy, Finance, Analytics and Program Management |
| **Timeline** | V1 went live in June 2025. V2, the immersive menu, followed in early 2026. Conversion work and new surfaces ran through 2026. |
| **Platform** | Swiggy native app, a web fallback for diners without the app, and Retool / Partner Web consoles for ops and restaurants |
| **Outcomes** | 1M+ diners · 500+ restaurants · 46% of users new to Dineout · conversion up from 6.8% to 11.4% in 9 weeks · new restaurants' daily orders from 600–700 to 1,000+ · Cinepolis pilot at 18.4% menu-to-order conversion |

---

## 1. Context and the problem

Around 60% of a restaurant's business comes from walk-ins. These are people who never open Swiggy, or any other app, before they sit down. For Swiggy Dineout, that was the largest group of diners we couldn't reach.

Every one of those diners still picks up a menu. Most restaurants used a printed booklet, or a basic digital menu bundled with their billing system. If Swiggy owned that menu, we could reach the whole room: a better way for the diner to browse, order and pay, smoother operations for the restaurant, and a real chance for Dineout to win the payment.

We shipped a functional V1 with PetPooja PoS in June 2025. By October it was live in 30+ restaurants, traffic was steady, partners were seeing results, and some asked to roll it out to more outlets. Then we pitched the big, perception-setting brands: Ironhill, Biergarten, The Beer Cafe, British Brewing Company. Their feedback was the same every time:

- **"It looks like what we already have."** Owners saw V1 as on par with PetPooja, Digitory or Lucid. It worked, but there was no "aha" moment.
- **"Margins and GMV are promises, not proof."** Our pitch leaned on business gains an owner couldn't see on day one.
- **"Why would I switch?"** Their menus worked and switching cost was high. Unless the menu put their brand first, with real flexibility in look and imagery, they wouldn't move. A competitor nearly took an account we had already aligned, just by showing a fancy physical QR.

The people running the floor told us the same story:

> "Printing one good physical menu costs ₹2K. I reprint 30–40 booklets every six months, and I can't change a thing once they're printed."
> — Restaurant owner, on physical menus

> "The digital menu is clunky to use. Zero brand personalisation, and no way to boost AOV or drive cross-sell and upsell."
> — Restaurant owner, on existing digital menus

> "I serve 10–15 tables at a time, and I have to walk over and hand a PIN to every single user who wants to order. It becomes extremely difficult during peak hours, with 40–60 users."
> — Restaurant staff

**The problem in one line:** build a menu that premium restaurants would choose as an expression of their brand, and that runs ordering, service and payment better than the printed menu and the functional tools it replaces.

---

## 2. Goals and constraints

**North star:** every diner in the restaurant uses the Dineout menu to view, order and pay.

**Success metrics**
- For Swiggy: GMV and traffic through the Digital Menu
- For restaurants: customer NPS
- Checks: menu open rate and load time, and menu-open-to-order rate

**What made it hard**
- **It wasn't a usual Swiggy product.** Swiggy builds marketplaces. This was B2B2C SaaS. The buyer is the restaurant owner. Swiggy doesn't bring the diner and doesn't control what's sold. The one thing we compete on is the quality of the experience we help the restaurant deliver.
- **No two owners want the same menu.** Many versions would be live at once, so every part had to be configurable with little or no engineering work. Configuration speed became an edge in its own right.
- **V2 had to coexist with V1.** Restaurants could choose either until March 2026. V2 also needed both an ordering state and a view-only state.
- **Real-world conditions.** Some popular venues have dead zones with weak signal, and some diners don't have the Swiggy app.
- **Setup at scale.** Ops teams, and later restaurants themselves, had to build a brand-quality menu without a designer in the loop.

---

## 3. Research and insights

Before building V2, we went back to the people living the problem: owners, floor staff and our own Dineout team. Four insights shaped the product:

1. **Owners buy with their eyes.** V1 did the functional job, but owners judge a menu the way they judge their decor or music. If it doesn't feel like *their* restaurant within seconds, the business case never gets heard.
2. **The PIN hand-off is the real bottleneck.** Staff walking a PIN to every table at peak hours showed us that ordering friction was an operations problem as much as a UX problem.
3. **Printed menus cost money and can't change.** A printed menu is out of date the moment a dish runs out or a price moves. A live menu is cheaper, and it stays accurate.
4. **The diner is in the room for hours.** As the Dineout team put it, the menu gives us "India's creme de la creme userbase as captive audience for 3 hours". That turned the menu into a place for discovery, cross-sell and brand partnerships, not just a price list.

---

## 4. Process and key decisions

### Two variants instead of one menu for everyone

We split the product by partner type instead of stretching one design to fit both:

- **Mass variant, built for scale.** Fast, frictionless ordering for high-volume, everyday dining.
- **Premium variant, built for brand.** Rich personalisation and immersive storytelling for premium venues.

![Mass variant (BLR Brewing Co) beside the Premium variant (Favourites)](assets/digital-menu/mass-vs-premium.png)
*Image: `mass-vs-premium.png`.*

### A configurable system, not bespoke menus

No two owners want the same menu, so we built a kit of parts instead of one-off designs. The parts are a curtain raiser, Favourites, mastheads, dish cards, a theme, a font and a navigation pattern. Ops set them up in Retool at first. Later, restaurants could set them up themselves in Partner Web.

![Retool wireframe: restaurant search, V1/V2 toggle, five curtain-raiser story uploads, logo, theme, font and About us](assets/digital-menu/retool-config-wireframe.png)
*Image: `retool-config-wireframe.png`. Shows that ops configure the brand experience; designers don't hand-build each menu.*

### Key decisions and trade-offs

| Decision | What we chose | What we turned down, and why |
|---|---|---|
| **Theming** | A hex-code system with one primary and one secondary colour per brand. Primary drives CTAs and headers, secondary drives backgrounds and contrast. Restaurants pick a preset or upload a hex, RGB or image, and the system suggests a contrasting secondary. | Fixed templates. Easier to build, but every menu would have looked the same, which was exactly the complaint we were fixing. |
| **One token system** | V1 light, V1 dark and V2 share the same design tokens with different colour values, built on the dark mode just added to Swiggy's design language system (DLS). | A separate colour system for V2. It would have drifted from the DLS and doubled the upkeep. |
| **Curtain raiser** | 1–5 image or video stories with sound, dot indicators and the brand logo, then 2–5 category tiles (Food, Beverages, Spirits) with haptic and sound feedback on tap. | A stories-style progress bar, which we replaced with dots. We also cut the restaurant name and description from this screen and let the brand's visuals carry it. |
| **Favourites** | Hero dishes shown full-bleed with background video, using a snappy vertical scroll and no autoplay. | Autoscroll. Diners should stay in control while they decide. |
| **Reuse vs. new** | Dish cards, filters, add-ons and customisation follow Swiggy Food's patterns, plus Dineout additions like social-proof tags ("Ordered 1k+ last week") and allergen labels. | Rebuilding from scratch. Reuse gave diners patterns they already know, and let engineering ship faster. |
| **Dish layout** | 2×2 by default, 1×1 as an option, and one format per menu. | Mixed layouts within a menu. Parked until restaurants asked for it. |
| **Masthead** | A single image, an ad, or no masthead at launch. Oval, multi-page, GIF and video versions came in later releases. | Carousels in the first release. More complexity and a slower launch. |
| **AI assistant (AskQ)** | Planned for Release 3 and removed from the first release's bottom bar. | Shipping a half-ready bot. An empty slot was better than a broken promise. |
| **Low-network mode** | A text-only copy of each low-signal restaurant's menu, stored in the app for that city. | A spinner in a dead zone and a lost order. |
| **No app installed** | Fall back to the V1 web menu. | Blocking the diner behind an install. |

### Shipping in three releases

- **Release 1:** curtain raiser, Favourites, the themed order-to-pay journey, core menu components, essential mastheads, 1×1 and 2×2 dish cards, and payment nudges.
- **Release 2:** view-only menu, tags, filters and low-network mode.
- **Release 3:** the AskQ AI assistant and richer mastheads.

The rollout followed the same logic. We pitched key accounts in person from mid-January 2026, launched with one or two restaurants in early February, then scaled to 65 outlets across the top 16 brands we'd signed.

---

## 5. The solution

![Prototype walkthrough](assets/digital-menu/prototype-walkthrough.mp4)
*Video: `prototype-walkthrough.mp4` (720p, about 34s). Embed it as a muted, autoplaying loop at the top of this section. It runs curtain raiser → Favourites → menu button → Signature Cocktails → Tall Cocktails.*

### Curtain raiser: the restaurant's first impression
Scanning the QR opens the restaurant's own stories first, like a pour at the bar or the signature room. The logo sits at the centre and the categories at the bottom. This screen won the room in pitches.

![Biergarten curtain raiser with stories and Food / Beverages / Spirits tiles](assets/digital-menu/proto-curtain-raiser.jpg)
*Image: `proto-curtain-raiser.jpg`.*

### Favourites: hero dishes, full screen
The restaurant's best dishes and drinks fill the screen with background video, the price and a one-tap Add. A themed category rail runs down the right. The snappy vertical scroll moves one dish at a time.

![Favourites: Wild Mushroom Truffle Oil Dumplings with the category rail](assets/digital-menu/proto-favourites.jpg)
*Image: `proto-favourites.jpg`.*

### The menu button: one control for the whole menu
A single floating button fans out into category types (Food, Beverages, Spirits, Desserts) and then sub-categories, with haptics and sound. The whole menu scrolls as one long page, and the highlighted category follows the diner as they scroll.

![Menu button expanded into Food, Beverages, Spirits and Desserts](assets/digital-menu/proto-menu-button.jpg)
*Image: `proto-menu-button.jpg`.*

### Category pages: brand, masthead, dishes
Each category opens in the brand's own typeface and colour, with a masthead, sticky filters, and dish cards that carry social-proof and allergen tags.

![Signature Cocktails](assets/digital-menu/proto-signature-cocktails.jpg)
![Tall Cocktails list with Chef-recommended filter](assets/digital-menu/proto-category-list.jpg)
*Images: `proto-signature-cocktails.jpg` and `proto-category-list.jpg`, side by side.*

![Masthead options: image, oval, ad and none](assets/digital-menu/masthead-variants.png)
![Dish card layouts: 1×1 and 2×2, with and without images](assets/digital-menu/dish-card-layouts.png)
*Images: `masthead-variants.png` and `dish-card-layouts.png`, showing the parts ops can configure.*

### One system, many brands
The same components carry very different brands. A Cantonese fine-dining room and a craft brewery feel like separate products, but they run on the same code.

![Yauatcha theme: curtain raiser and Cognac page in a pink theme](assets/digital-menu/theme-yauatcha.png)
![Premium strip: Biergarten curtain raiser, Favourites and Pizza pages](assets/digital-menu/premium-menu-strip.png)
![Spirits strip: Chivas brand placement inside the menu](assets/digital-menu/spirits-strip.png)
![Dark mode on the same tokens](assets/digital-menu/dark-mode.png)
*Images: `theme-yauatcha.png`, `premium-menu-strip.png`, `spirits-strip.png` and `dark-mode.png`, as a gallery.*

### Ads that feel like menu content
Spirits brands can take a masthead or a slot inside a category, like Chivas next to the shooters or Dewar's on the Cognac page. The placement sits beside the dish it pairs with, and every placement can be traced to the diner who acted on it. That opened a new ad revenue line.

> "People sell me banners and call it innovation - meh. The fact that I can cross-sell my whiskey with a starter and know exactly which user did what, that's true innovation, and it's simply amazing."
> — Pierre de Greef, Chief Digital Marketing Officer, Pernod Ricard

### Ordering and paying without waiting
Diners order straight from the menu, with no PIN hand-off. Quick actions send requests for water or cutlery, or a server call, to the captain app. The cart and past orders sit in one place, and the bill is one tap away.

![Order-to-pay flow: curtain raiser → menu → cart → order placed → generate bill → final bill](assets/digital-menu/order-to-pay-flow.png)
*Image: `order-to-pay-flow.png`, full width.*

### Payment nudges
Diners see their Dineout benefits at the moments that matter: a returning diner sees their pre-booked deal, a new diner sees a Swiggy-funded offer, and both see DineCash. Nudges are switched on per restaurant and can be turned off in real time.

![Cart and bill with pre-book and cashback nudges](assets/digital-menu/conversion-nudges-prd.png)
*Image: `conversion-nudges-prd.png`.*

### Launch film
![Launch film](assets/digital-menu/promo-film.mp4)
*Video: `promo-film.mp4` (1080p, about 37s). It moves from "Boring restaurant menus… just got a significant upgrade" through Frictionless, Discover, Navigate, Allergen info, AI assistant, "Perfectly themed to every restaurant" and Exclusive Dineout discounts, and closes on "Made with Love not with AI". Poster frames: `promo-navigate.jpg` and `promo-themed.jpg`.*

### Try it live
![QR code for the live menu](assets/digital-menu/live-menu-qr.jpg)
*Image: `live-menu-qr.jpg`. Caption: "Scan to open a live menu. Browse only, please don't place an order."*

---

## 6. Outcomes and impact

### Adoption
- **1M+ diners** had used the Digital Menu by June 2026.
- **500+ restaurants** went live across India, including Tropika Brewing Co., Ironhill Bengaluru, ICB Indian Craft Brewery, Oasis Brewery, Makau Bar & Kitchen, Biergarten, Mamalola Penthouse, The Beer Cafe, Roxie, Farzi Cafe, Cafeteria & Co. and Habitat Cafe.
- **46% of menu users were new to Dineout.** The menu brought in people Swiggy had never reached.
- Monthly users grew from **2.2K** in the August 2025 pilot to **303,366 in May 2026**, roughly **138× in ten months**.

![Monthly users on the Digital Menu, August 2025 to May 2026](assets/digital-menu/monthly-users-chart.png)
*Image: `monthly-users-chart.png`. You could also rebuild it as a native chart in the site's style.*

### Conversion
Traffic wasn't the problem, since nearly every diner opened the menu. The question was whether they'd pay through Dineout. In early April 2026, order-flow conversion was 6.8%, against a goal of 18% by the end of September.

We focused on three basics:
1. **Keep it top of mind.** Repeat the value of paying through Dineout at every step of the order journey.
2. **Catch the diner at the bill.** Send push and WhatsApp nudges the moment the bill is generated.
3. **Remove the wait for the bill.** We got our PoS partners to build auto-bill generation. When a diner asks for the bill on the menu, it appears in a split second instead of waiting for a printed copy. It went live on PetPooja and Digitory first, with Lucid next.

![Persistent offer on the menu and final bill with "Pay only ₹4,075"](assets/digital-menu/bill-persistent-comms.png)
![Push notification and WhatsApp "Your bill is ready" nudges](assets/digital-menu/nudges-push-whatsapp.png)
*Images: `bill-persistent-comms.png` and `nudges-push-whatsapp.png`.*

**The result:** conversion rose from **6.8% to 11.4% in nine weeks** (6 April to 7 June 2026), entirely from walk-in diners. **60% of restaurants**, making up 66% of traffic, reached **14.5%**. That gave us a playbook we could repeat, and a clear path to 18% by late July or mid-August, at least a month ahead of the September goal. On orders that were add-ons to pre-bookings, conversion was **~12%**.

![Way forward: 11.4% current + 4.0% product initiatives + 3.0% restaurant alignment = 18.4%](assets/digital-menu/conversion-way-forward.png)
*Image: `conversion-way-forward.png`.*

The next set of levers was dynamic discounts aimed at new Dineout users, messages segmented by cohort (new walk-ins, pre-booked diners, repeat or dormant diners), Live Activity bill notifications, and a redesigned bill page that makes the savings obvious.

![Live Activity and lock-screen bill notifications](assets/digital-menu/live-notification.png)
![Bill page redesign: "You pay ₹4,005 — Woah! you're saving ₹270"](assets/digital-menu/bill-page-redesign.png)
*Images: `live-notification.png` and `bill-page-redesign.png`.*

### A higher floor for daily orders
By September 2026, average orders per day (OPD) from newly onboarded restaurants had moved from **600–700 to 1,000+** for the week. Weekday numbers jumped from 300–400 to a sustained ~1,000. Strong tech and strategic onboardings drove the jump: Roxie in Bengaluru, Farzi Cafe and Cafeteria & Co. in Delhi, and Habitat Cafe in Hyderabad. In the team's words, **1,000 OPD became the floor, not the ceiling.**

### Beyond restaurants: Cinepolis
The same system powers in-seat ordering at the cinema. We launched a pilot on Screen 5 (350 seats) at Cinepolis LuLu Mall. In its first three days it generated:

- **₹1.6L GMV** across **236 orders**
- **~₹700 average order value**
- **18.4% menu-to-order conversion**, already above the 18% target set for restaurants
- **15–20 minutes** to fulfil an order

That showed there was plenty of room across the venue's remaining eight screens. The plan from there was to expand to nine outlets, with an exit target of **400 in-cinema orders per day**.

![Cinepolis: welcome, menu, seat selection, cart](assets/digital-menu/cinema-concept.png)
*Image: `cinema-concept.png`.*

### For restaurants
- No more reprinting menus. Changes go live in seconds.
- Fully streamlined operations, with almost no room for theft or leakage.
- Higher AOV than incumbent menus, through cross-sell and upsell.
- A consistent baseline lift in weekly Dineout transactions once a restaurant went live.

> "Truly great work team. The early adopter restaurants are already quite fond of this. Really excited seeing this scale."
> — Swapnil Bajpai, Swiggy

### What's next
QSRs (skip the queue and order directly), airports, and more theatres. View-only menus are also getting the payment work, so walk-ins at restaurants that don't take orders through the menu can still pay through Dineout.

---

## 7. Leadership and collaboration

I led Digital Menu end to end, from the V1 launch through V2 to the conversion work and new surfaces. Product, business and engineering were my partners the whole way.

- **Setting the bar.** The brands told us V1 was "functional, not special". I pushed V2 to be immersive *and* functional, with no trade between the two. Every decision in the table above came back to that line.
- **Designing a system, not screens.** The real product was the configuration layer. I made sure ops could build a brand-quality menu in Retool, and later restaurants in Partner Web, without a designer in the loop. That's what let us go from 30 restaurants to 500+.
- **Owning the hard calls with engineering.** We chose to reuse Swiggy Food's patterns instead of rebuilding them, put V1 and V2 light and dark on one token system inside the DLS, phased the work into three releases, and pulled AskQ from the first release rather than ship it half-ready.
- **Working with business, sales and ops.** The menu had to win pitches with top brands, so it doubled as a sales tool. The curtain raiser and Favourites were built to land in the first ten seconds of a demo.
- **Staying on after launch.** When the business question moved from traffic to conversion, design moved with it: nudges, auto-bill, Live Activities and the bill page redesign.

---

## 8. Reflections and learnings

*Draft based on the project material. I'll rewrite it in your words once you've reviewed it.*

- **The buyer isn't the user.** The owner signs, but the diner decides whether the product works. Designing for both meant the first ten seconds had to sell the brand, and the next ten minutes had to just work.
- **A system beats a showcase.** Our most valuable design work was the set of parts and the console behind them, not any single screen. Each new brand made the system stronger, instead of adding another bespoke file.
- **Traffic isn't conversion.** Almost everyone opened the menu. Getting them to pay took small, unglamorous fixes at the exact moment of the bill, more than any big feature.
- **Reuse is a design decision.** Building on Swiggy Food's patterns gave diners something familiar and gave the team speed. The craft went where it mattered: the brand moments.

---

## Open items

1. **Confidentiality:** the release note and update email are marked internal-only. Confirm which numbers, partner names, quotes and screens are cleared for a public portfolio.
2. **Numbers to refresh:** later conversion figures (was 18% hit?), current users and restaurant counts, the full Cinepolis rollout, NPS, AOV lift, and ad revenue.
3. **Your exact title** for the snapshot.
4. **Live QR:** confirm it stays live and the restaurant is fine with public traffic. The card reads "Table: Dummy QR".
5. **WhatsApp mock:** blur the first name if it belongs to a real person.
6. **Swapnil Bajpai:** his title, and permission to quote him by name.
7. **Credits:** who made the launch film and the ProtoPie prototype.
8. **Reflections:** rewrite them in your voice, and add any dead ends or explorations you'd like to show.

---

### Asset list (`case-studies/assets/digital-menu/`)

| File | Source | Suggested use |
|---|---|---|
| `promo-hero.jpg` | Launch film frame | Page hero |
| `promo-navigate.jpg`, `promo-themed.jpg` | Launch film frames | Video poster, section breaks |
| `promo-film.mp4` | Launch film, re-encoded to 1080p (about 4.8 MB) | Launch film embed |
| `prototype-walkthrough.mp4` | ProtoPie recording, re-encoded to 720p (about 4.4 MB) | Solution section loop |
| `proto-*.jpg` (5) | Prototype frames | Solution callouts |
| `mass-vs-premium.png` | Release note | Variants decision |
| `retool-config-wireframe.png`, `masthead-variants.png`, `dish-card-layouts.png`, `theme-yauatcha.png`, `order-to-pay-flow.png`, `conversion-nudges-prd.png`, `dark-mode.png`, `prd-curtain-raiser.png` | PRD | System and solution |
| `premium-menu-strip.png`, `spirits-strip.png`, `cinema-concept.png` | Release note | Gallery, Cinepolis |
| `monthly-users-chart.png`, `conversion-way-forward.png` | Release note and update email | Outcomes |
| `bill-persistent-comms.png`, `nudges-push-whatsapp.png`, `live-notification.png`, `bill-page-redesign.png` | Conversion update email | Conversion story |
| `live-menu-qr.jpg` | Your photo | "Try it live" |
