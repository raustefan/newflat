<img src="assets/icon.svg" width="64" height="64" alt="">

# newflat — TOP B-04-05 in 3D

Begehbares 3D-Modell unserer Wohnung (Dichter4, Haus B, 4. OG), maßstabsgetreu nach dem 1:100-Grundriss.
Next.js + React Three Fiber.

```bash
npm install
npm run assets   # nur nötig, falls public/textures|models|hdri fehlen (CC0 von Poly Haven)
npm run dev
```

Steuerung: Klick → Maus umsehen · WASD gehen · Shift schneller · Leertaste springen · F fliegen (Leertaste hoch, C runter) · E Tür/Fenster · L Licht · Esc Pause.
Debug-Ansicht per URL: `/?x=5.6&z=2.3&yaw=-90&pitch=-5` (Position in Metern, Ursprung = Ecke NW innen).

- `lib/plan.ts` — alle Maße, Wände, Öffnungen, Kollision, Räume
- `components/Apartment.tsx` — Architektur, Fenster, Türen, Fassade, Haus C gegenüber, Licht
- `components/Furniture.tsx` — Küche, Bad, Abstellraum, Garderobe
- `components/OurFurniture.tsx` — unsere eigenen Möbel (Esstisch, Schreibtisch, Sideboard, Bett …)
- `lib/canvases.ts` — prozedurale Bilder/Bildschirme
