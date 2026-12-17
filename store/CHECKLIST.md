# Publishing checklist — Chroma 1.1.1

Step by step to publish the extension on the Chrome Web Store. Ready-to-paste texts are in
[`listing.md`](./listing.md); the privacy policy is [`privacy-policy.html`](./privacy-policy.html)
(Portuguese: [`privacy-policy.pt-br.html`](./privacy-policy.pt-br.html)).

---

## 1. Before submitting

- [x] **Privacy policy contact:** Thiago Xavier · thiago@thothfy.com.br.
- [x] **Privacy policy hosted on GitHub Pages:** https://st3rbenk.github.io/chroma/store/privacy-policy.html
- [x] **Website:** https://st3rbenk.github.io/chroma/ (EN) · https://st3rbenk.github.io/chroma/pt-br/ (PT)
- [ ] **Build the package:** run `tools/package.sh` and make sure `manifest.json` is at the root of the ZIP, with `_locales/`, `icons/` and `src/` only.
- [ ] **Test the unpacked extension** (`chrome://extensions` → Developer mode → Load unpacked → the `chroma/` folder):
  - Clicking the icon (default setting) starts the eyedropper and opens the side panel beside the page.
  - `Alt+Shift+C` opens the panel; `Alt+Shift+P` starts the eyedropper; `Alt+Shift+I` starts the inspector.
  - The context menu shows the three Chroma items.
  - Settings → "Icon click action" switches between Eyedropper and Panel and persists after reload.
  - The UI is in English with Chrome in English and in Portuguese with Chrome in Portuguese.
  - No errors in the service worker console (`chrome://extensions` → "Inspect views" → service worker).

---

## 2. Developer account

- [ ] Sign in to the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) with the Google account that will own the extension.
- [ ] Turn on **2-Step Verification** for that Google account (required by the Chrome Web Store).
- [ ] Pay the **one-time US$ 5** developer registration fee, if not paid yet.
- [ ] Accept the developer agreement.

---

## 3. Create the item and upload the ZIP

- [ ] Click **New item** and upload `dist/chroma-1.1.1.zip`.
- [ ] Check that the name shows **Chroma — Color Picker & Eyedropper** and version **1.1.1**.
- [ ] Fill in the **Store listing** tab using `listing.md` (English is the default language):
  - Detailed description, category, homepage and support URLs.
  - Store icon: `store/assets/icon128.png`.
  - Screenshots: the five files in `store/assets/screenshots/en/`, in order.
  - Small promo tile: `store/assets/promo-tile-440x280.png`.
  - Marquee (optional): `store/assets/promo-marquee-1400x560.png`.
- [ ] Add **Portuguese (Brazil)** as a listing language and use the pt-BR block and screenshots from `listing.md`.

---

## 4. Privacy practices tab

- [ ] **Single purpose:** paste the sentence from `listing.md`.
- [ ] **Permission justifications:** one per permission (`activeTab`, `sidePanel`, `scripting`, `storage`, `contextMenus`, `clipboardWrite`).
- [ ] **Remote code:** "No, I am not using remote code".
- [ ] **Data usage:** leave **every category unchecked** — the extension collects no data.
- [ ] **Certifications:** check all three required statements.
- [ ] **Privacy policy URL:** https://st3rbenk.github.io/chroma/store/privacy-policy.html
- [ ] **Test instructions:** paste the reviewer steps from `listing.md` if the field is available.

---

## 5. DSA (Digital Services Act) declaration

- [ ] Declare whether you are a **trader** or a **non-trader**:
  - **Non-trader:** an individual publishing without commercial activity; basic contact details only.
  - **Trader:** a business or person who monetizes; requires a business name/address and extra verification, shown publicly on the listing.
- [ ] Keep the developer contact email consistent with the privacy policy.

---

## 6. Visibility and submission

- [ ] **Visibility:** Public, Unlisted (link only — still reviewed) or Private.
- [ ] All required fields show a green check.
- [ ] Click **Submit for review**.
- [ ] Follow the status in the dashboard and the account email. Review usually takes from a few hours to a few business days.
- [ ] If changes are requested: fix, bump `version` in `manifest.json` (e.g. `1.1.1`), rebuild the ZIP and resubmit.

---

## 7. After approval

- [ ] Install from the store listing in a clean Chrome profile.
- [ ] Check the listing: icon, screenshots, description and privacy policy link.
- [ ] Replace "coming soon" with the Chrome Web Store link in `README.md`, `index.html` and `pt-br/index.html`.
- [ ] Optional: publish to [Microsoft Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge) with the same package.

---

## Quick reference

| Item | Location |
| --- | --- |
| Package | `dist/chroma-1.1.1.zip` |
| Listing texts | `store/listing.md` |
| Privacy policy | `store/privacy-policy.html` (+ `.pt-br.html`) |
| Graphics | `store/assets/` |
| Graphic sources | `store/art/` |
| Package script | `tools/package.sh` |
| Translations source | `tools/build-locales.py` |
