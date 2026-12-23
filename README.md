# Torque Converter Simulator

**[Open the simulator](https://almohands87.github.io/Torque-Converter-Simulator/)**

A torque converter you can turn, pull apart and size for your own engine, in one HTML file. Set the engine speed, brake and load, and watch the impeller, turbine, stator and fluid respond from stall to lock-up.

[![The simulator showing a pulled-apart 3D converter, an oil cooler giving off heat, and the live readings](docs/screenshot.png)](https://almohands87.github.io/Torque-Converter-Simulator/)

## Open it

Go to [almohands87.github.io/Torque-Converter-Simulator](https://almohands87.github.io/Torque-Converter-Simulator/) on a computer or a phone. There is nothing to install.

To keep your own copy, download `index.html` and open it in a browser. The page loads its 3D library and fonts from the internet. Without a connection it shows the flat section drawing instead of the 3D model.

## What it does

- **3D model:** cover, lock-up clutch, turbine, stator and impeller in their real order, with the fluid moving through them.
- **Converter sizing:** change the diameter, blade counts and blade angles, and read stall speed, stall torque ratio, K-factor and coupling point.
- **Your engine:** drag the torque curve, or paste a dyno sheet.
- **Fluid cooling:** converter and sump temperatures, an air cooler from 0 to 40 plates, and the smallest cooler that suits each type of converter and job.
- **Launch:** two converters over a quarter mile, with a time slip and an rpm datalog.
- **Stator section:** how the stator turns the flow and multiplies torque.

Readings switch between N·m, kW, kg and lb·ft, hp, lb.

## Change it

The page is built from the files in `src/`. Edit those, not `index.html`, then rebuild with Python 3:

```
python3 build.py
```

The website updates by itself a few minutes after a change reaches the `main` branch.

| File | What it holds |
|---|---|
| `top.html` | Layout, text and styles |
| `base.js` | Shared constants and helpers |
| `physics.js` | Converter, engine and launch models, and the presets |
| `thermal.js` | Fluid temperatures, cooler and cooler sizing |
| `sim.js`, `flow.js` | Live simulation and fluid motion |
| `scene3d.js` | 3D model, cooler and heat arrows |
| `draw.js`, `old2d.js`, `stator.js`, `charts.js` | Labels, section drawing, stator section, charts |
| `ui.js` | Controls, guided tour and saved settings |

## How the model works

- **Converter:** one-dimensional flow through each blade row using Euler's turbine equation, with losses for fluid meeting the blades at the wrong angle, friction and blade-count slip. Every length scales with diameter, so torque capacity follows n²D⁵.
- **Heat:** the power lost to slip, impeller power minus turbine power, goes into the fluid. The fluid then flows through the radiator tank and the air cooler to the sump.
- **Launch:** full throttle in 2 ms steps, with engine inertia, tyre grip, weight transfer and gear changes.

## How it compares with published data

| Item | This model | Published |
|---|---|---|
| K-factor, 298 mm converter | 111 | [110 to 142 (GM codes)](https://gnttype.org/techarea/transmission/converterterm.html) |
| K-factor, 273 mm converter | 138 | [135 (Chrysler 10.75 in)](https://www.forabodiesonly.com/mopar/posts/1973641206/) |
| 14-plate cooler at 5 US gal/min | 16,600 BTU/h | [18,500 BTU/h (Hayden)](https://images.carid.com/hayden/items/pdf/oil-cooler-product-information.pdf) |
| 28-plate cooler at 5 US gal/min | 24,400 BTU/h | [23,500 BTU/h (Hayden)](https://images.carid.com/hayden/items/pdf/oil-cooler-product-information.pdf) |

K-factors are in rpm/√lb·ft. Cooler ratings are for oil 100 °F hotter than the air.

## Tests

The model tests need Node 18 or later and nothing else:

```
node --test tests/model.test.js
```

`tests/browser_check.py` opens the page in a real browser and checks the controls, the phone layout and the cooler. Its first lines say how to run it.

## Limits

- The results are model estimates, not measurements. Use them to compare choices, then confirm with the converter builder's data or a stall test.
- The engines, car and loads are examples. Enter your own before reading anything into the numbers.
- The cooler model is fitted to ratings for 7 to 28 plates. Outside that range it is extrapolated.
- In the 3D view the cooler is drawn at half its true size.

The rest of the sources, including the fluid temperature limits, are linked at the bottom of the page itself.

## Third-party parts

- [three.js](https://threejs.org) r128, loaded from cdnjs (MIT licence)
- Barlow and Barlow Semi Condensed, loaded from Google Fonts (SIL Open Font License)
