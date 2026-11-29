# Client confirmation list

All content on the new site was taken from inaura.co.in (homepage, /about-us/, /all-produuts/, /contact-us/) and cross-checked against the printed product labels on 18 Nov 2026. These items need the client's confirmation before launch. Nothing below was invented. Where the live site contradicted itself, the new site uses the most conservative reading.

## A. Claims shown on the new site (taken from the live site, not independently verified)

| Claim | Where it appears | Note |
|---|---|---|
| **FSSAI licensed · GMP compliant** | Quality → Standards row | Need licence/certificate numbers and scope. Swap the text badges for official marks only after verification. |
| **IEC** (Import–Export Code) | Quality → Standards row | IEC is a trade registration, not a quality certification. It is labelled "Import–export registered". Confirm the client wants it shown. |
| Full COA at handover; COA, regulatory and export documentation | Capabilities 02/04, Quality | From the live homepage. |
| Ingredients traceable to lot; runs batch-stamped and lab-tested | Capabilities 04, Quality, Process | From the live homepage. |
| Process: Brief → Quote → Sample → Manufacture → Dispatch | Process section | Copied from the live homepage. Confirm this is still the real sequence. |
| Product descriptors such as "Liver detox support" and "Inflammation & immunity care" | Formula cards | The client's own wording from /all-produuts/. **Recommend a regulatory review** of these phrases against FSSAI nutraceutical claim rules. |

## B. Figures held back from the new site until confirmed

These figures appear on the live site. The new site does **not** state them, because none could be verified and several contradict each other:

- **"35+ formulas"** (homepage) vs **"35"** and **"32+"** (about page). The catalogue page lists **30 unique formulas**, so the new site says **"30+"**/"Thirty". Confirm the real number.
- **5K MOQ per SKU**, **co-branded packaging from MOQ 5,000 units**.
- **14-day reorder turnaround**; **"unlimited label revisions"**.
- **~45 days** custom formulation, brief to certified formula / first dispatch.
- **Reply within 48 hours** (homepage) vs **24–48 hours** (contact page).
- "Dedicated capacity", "stable pricing across quarterly contracts", "safety stock held".

Each of these is one line to add in `index.html` once confirmed.

## C. Catalogue inconsistencies found on the live site

1. **Pack size.** Every card on /all-produuts/ says "Tablet · 60 count". Every physical label says **30 tablets** or **30 capsules**. The new site uses the label value.
2. **Ashwagandha** is "30 capsules" on the homepage but **30 tablets** on the label. The label value is used.
3. **Calcium + D3 + Mg + Zn** is "30 capsules" on the homepage but **30 tablets** on the label. The label value is used.
4. **Wrong photos on the live site.** CoQ10 and Glucosamine + MSM + Chondroitin + Collagen show the *Ashwagandha* jar, and Fish Oil shows the *Alpha Lipoic Acid* jar. The new site shows these as "photography in preparation" rather than repeat the error.
5. **No photography exists** for Magnesium Glycinate, UC-II Joint Capsule, or Glucosamine + MSM + Chondroitin + Collagen + Turmeric. These also show placeholders.
6. **Giloy** has two descriptors on the live site ("Energy & nervous system" and "Herbal immunity support"). The new site uses the second.
7. The live product URL slug is `/product/ashwagandha-ksm-66/`. The label does not say KSM-66, so the new site does not claim it. Confirm.
8. The label reads **"Chromium Picolinate + Biotin"**; the live site says "Chromium Picolinate". The new site uses the label.
9. The live site shows "Glucosamine + MSM + Chondroitin + Collagen" **three times**. It appears once on the new site.

## D. Contact details

Used exactly as published: +91 98141 05639 · guptamanav99@yahoo.com · LDH–MLK Road, Village Rohira, PO Ahmedgarh, District Malerkotla, Punjab. Leadership: Manav Gupta (Managing Director), Monika Gupta (Chief Executive Officer).

- A brand-domain email (e.g. `@inaura.co.in`) would read more credibly for B2B than a Yahoo address.
- Confirm whether the address is the manufacturing facility. The site does not claim that it is.
- The live site has WhatsApp chat links. Add them if the client supplies the numbers.

## E. Needed from the client

- Real facility, laboratory and production photography (see `ASSETS.md`).
- Product photography for the 6 formulas listed in C4–C5.
- A form endpoint for `VITE_FORM_ENDPOINT` (see `README.md`).
- Vector (SVG) logo files. The current logo is a mask derived from the 1600 px raster.

## F. Placeholders added by the clinical-layer update

Marked in `index.html` with `data-verify` attributes and a visible "Placeholder" tag where a visitor would see them.

- **Quality → Credentials & documents** (`data-verify="credentials"`): four cards for the FSSAI licence, GMP certificate, IEC registration and "further documents". They carry no numbers, issuers or dates. Replace each "to be supplied by InAura" line with the real licence/certificate detail (or remove the card), and swap the neutral dash glyph for an official mark only once verified.
- **Dosage forms → "Format to confirm"** (`data-verify="dosage-forms"`): counts the 6 formulas without a confirmed label format. Add any further formats InAura actually makes (powders, softgels, liquids, etc.) only after confirmation. The tablet and capsule counts are computed from `src/content/content.ts`.
- **Concept to COA pathway**: the five stages reuse statements already on the live site (documented formula with COA, pre-production samples, batch-stamped and lab-tested runs, traceable lots, COA and export documentation). Confirm the sequence matches the real process.
- **Footer disclaimer** (`data-verify="disclaimer"`): neutral wording, not legal text. Have the client or their regulatory adviser approve it.
