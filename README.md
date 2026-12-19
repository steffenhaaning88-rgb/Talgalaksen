# Tal-Galaksen

Matematikspil i rummet for 2.–7. klasse. Spillene er lavet i samme ånd som *Tal-Rigets Helte*, men foregår i en galakse med rumskibe, robotter og Kejser Kaos' Nul-Legion. Alt er vores eget univers, så spillene kan deles frit.

Spil på https://steffenhaaning88-rgb.github.io/talgalaksen/

## Spillene

| Spil | Hvad man gør | Status |
|---|---|---|
| **Træningssimulatoren** (`sim/`) | Skyd asteroider ved at regne, og vælg selv emne og sværhed. | Klar |
| **Galakse-Eventyret** (`eventyr/`) | Flyv mellem 10 planeter og land på dem. Kæmp mod Nul-Legionen, knæk kodedøre, besejr bosser og vind Tal-Krystallerne og nye robot-makkere. | Klar |
| **Galakseforsvaret** (`forsvar/`) | FPS: forsvar Kraftkernen i 8 bølger. Ammunition, nye våben og barrikader laves i Fabrikatoren ved at regne. | Klar |
| **Kolonien** (`koloni/`) | Byg den første forskningsbase på Nova Terra. Matematikken er en del af byggeriet (ingen quizzer), og hver del har et "Hvorfor?"-kort med natur/teknologi og fysik/kemi. | Kapitel 1 og 2 klar |

## Fælles for alle spil

- **Én kadet-profil** (`shared/profile.js`). Navn, klassetrin, klasse (Stjerneridder, Pilot eller Robotmester), rang, robot-makkere og regne-statistik deles mellem spillene. En helt fra Tal-Rigets Helte kan hentes ind, og så følger statistikken med.
- **Regnemotoren** (`shared/math/`):
  - **2.–4. klasse:** Tal-Rigets originale opgavegenerator, uændret.
  - **5.–7. klasse:** nye emner: brøker, decimaltal, procent, negative tal, geometri, statistik, ligninger, regnearternes hierarki, potenser og rødder, forhold og enheder og store tal.
  - Motoren giver oftere opgaver i de emner og tabeller, barnet har sværest ved (under 85 % rigtige).
- **Svar-panelet** (`shared/ui/answerPanel.js`) har to måder at svare på: 4 svarmuligheder eller et tastatur med minus, komma og brøkstreg. Svarer barnet forkert, vises det rigtige svar, udregningen trin for trin og et tip.
- Alt gemmes lokalt i browseren. Der er ingen konti, ingen reklamer og ingen sporing. Kadetten kan gemmes som fil og hentes på en anden computer.

## Udvikling

```
npm install
npm run dev      # http://localhost:5173
npm test         # tester 62.400 opgaver og kadet-profilen
npm run build    # bygger til dist/
```

Hver gang der pushes til `main`, bygger GitHub Actions spillet og lægger det på GitHub Pages (`.github/workflows/deploy.yml`). Det kræver én gang: **Settings → Pages → Source: GitHub Actions**.

## Mapper

```
index.html, launcher.js   startsiden (kadet-profil og valg af spil)
shared/math/              regnemotoren (legacy.js = Tal-Riget, upper.js = 5.–7. kl.)
shared/profile.js         den fælles kadet-profil
shared/theme.js           universet: historie, klasser, rang, robotter, planeter
shared/ui/                svar-panel, lyde, fælles CSS
shared/three/             3D-modeller: rumskib, planeter, robotter, kadet, fjender
shared/input.js           tastatur, mus og touch-joystick
sim/                      Træningssimulatoren
eventyr/                  Galakse-Eventyret (space.js, planet.js, battle.js, world.js, data.js)
forsvar/                  Galakseforsvaret (arena.js, data.js, main.js)
koloni/                   Kolonien (missions.js = opgaver og fagtekster, world.js = 3D-basen)
tests/                    automatiske tests
```
