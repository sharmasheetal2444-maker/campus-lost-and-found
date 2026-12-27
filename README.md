# Campus Lost & Found

An in-campus Lost & Found web application with a floating 3D glassmorphic UI, anti-fraud blind verification, and a tamper-resistant handover ledger.

## Live Demo
- **Web App:** `https://sharmasheetal2444-maker.github.io/campus-lost-and-found/``

## Key Features
- **Floating 3D Glassmorphic UI:** Smooth login stage, tab navigation, subtle 3D tilt interactions, and clean English-only interface.
- **Anti-Copycat Blind Verification:**
  - Public lost reports mask secret marks, contents, and reference photos.
  - Found item evidence photos stay blurred in the public vault until verified.
  - Claimants must recall details from memory and upload a proof photo.
- **75%+ Match Scoring Engine:** Weighted matching across unique marks, inside contents, brand/model, color, and proof photo.
- **3-Attempt Lockout:** Three failed verification attempts automatically lock the found item to prevent brute-force guessing.
- **Meetup & OTP Handover:** Verified matches generate a 6-digit OTP, capture the campus meetup location (e.g., Library Desk, Security Booth), meetup note, and verified Campus ID/USN.
- **Returned Ledger:** Confirmed handovers clear the open reports, update KPI counters, and log the full audit trail in the **Returned Ledger** tab.

## Tech Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Data Persistence (MVP):** Browser `localStorage`

## How to Run Locally
1. Download or clone this repository.
2. Open `index.html` directly in any modern browser.
3. Log in with your name, campus email/USN, and role to explore all tabs.

## Project Status & Roadmap
- **Current Status:** Complete frontend MVP running on `localStorage` for offline/single-device demos.
- **Planned Next Phase:** Connect a shared backend (Supabase or Firebase) for multi-device sync, institutional login, server-side match scoring/OTP verification, and cloud image storage.
