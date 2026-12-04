# Berth — a 3D concept for booking Indian train journeys

**Live demo:** https://aditya-1506.github.io/berth/

Berth is a design concept that reimagines how you'd pick a train, a coach and the exact berth you'll sleep on — in 3D, before you pay.

> **Concept only.** Not affiliated with IRCTC or Indian Railways. Train timetables and stop lists are drawn from public sources; seat availability, fares, waitlist odds and live train position are **sample / simulated data**. The payment step is fake and collects no payment details.

## What's in it
- Walk-through 3D stations (Kozhikode, Coimbatore, Chennai Central, Bengaluru, Pune, Varanasi, Thiruvananthapuram, and more) and coach interiors (ICF, LHB, Vande Bharat chair car and sleeper)
- Pick berths seat-by-seat, with a seat-swap helper to keep groups together
- Filters, 8-day date strip, boarding-point change, change-train finder
- Concessions, meals, saved passengers, cancellation and refund estimates
- Compare two trains side by side, Tatkal countdown with one-tap booking (simulated), multi-city trip plan with one timeline
- Return-journey booking, simulated train tracker, illustrative waitlist odds chart
- Bright daytime station with a light theme, monsoon rain, Hindi language switch
- Downloadable PNG ticket

## Light on data
3D view setting: **Automatic** (lite on low-memory phones, 2D when data saver is on), **Full**, **Lite** (no bloom or shadows, 30 fps, 1x resolution) or **Off** (2D only: the 3D library is never downloaded). Automatic also steps down to lite if the device drops frames, and the scene slows to 10 fps behind form screens.

## Run locally
It's a static site — open `index.html` via any local server, e.g.

```bash
python3 -m http.server 8000
```

Built with [three.js](https://threejs.org/) r128.
