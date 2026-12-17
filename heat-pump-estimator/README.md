# Industrial Heat Pump – COP & Payback Estimator

A single-page, browser-based tool for first-pass screening of industrial heat pump projects against an existing gas boiler. It estimates seasonal COP, operating savings, payback, NPV, IRR, levelized cost of heat and CO₂ reduction, and compares two scenarios side by side.

> **Screening tool only.** Results are first-order estimates for early business-case discussions, not a substitute for detailed thermal design (e.g. HTRI, Xchanger Suite) or vendor performance data.

## Features

- **COP model with temperature glide**: source and sink inlet/outlet temperatures, Carnot basis for subcritical refrigerants and Lorenz basis for transcritical CO₂
- **Refrigerant presets**: R717 (ammonia), R1234ze(E), R1233zd(E), R744 (CO₂), each with a typical cycle efficiency and a rough supply-temperature limit
- **Monthly operating profile**: editable hours, load and source-temperature shift per month, with presets (flat, seasonal demand, seasonal source temperature), giving a seasonal COP
- **Financials**: project lifetime, discount rate, separate electricity, gas and CO₂ price escalation, an on/off switch for CO₂ cost on boiler gas, boiler O&M avoided, and subsidy, with NPV, IRR, simple and discounted payback, and levelized cost of heat (LCOH) for the heat pump and the boiler
- **Verdict against your own targets**: set a target IRR and maximum payback; the badge shows *Meets targets*, *Marginal* (positive NPV but a target missed, and which one) or *Not viable*
- **Gas basis switch (LHV / HHV)** with the matching CO₂ factor
- **Lifetime CO₂ savings** with a declining grid emission factor
- **Scenario A / B comparison** with a side-by-side metrics table
- **Interactive charts** with hover tooltips and table views:
  - Monthly heat delivered
  - Cumulative cost over the project lifetime, with the payback point marked
  - COP vs. sink supply temperature for each refrigerant
  - Payback sensitivity to the gas price for both scenarios
- **Export & share**: shareable link, CSV export (inputs, results, monthly profile, yearly cash flows), print / save as PDF, and save/load scenario files (.json)
- **Design checks**: electrical input (kWₑ) and source heat needed at design, with a warning if the source can't supply it
- **Input validation**: results are hidden while any input is empty, out of range or physically impossible (including individual months), so a half-typed value never shows a misleading result
- **Design warnings** for excessive lift, unusually high or capped COP, temperatures above refrigerant limits and unsuitable conditions for CO₂
- Light and dark mode

## How to use

1. Download `index.html` (or clone the repository).
2. Open it in any modern browser (Chrome, Edge, Firefox, Safari).

No installation, server or internet connection is needed. Everything runs locally in the browser and no data leaves your machine.

**Sharing:** the inputs are stored in the page address (after `#s=`), so reloading keeps your scenarios. When the page is hosted (e.g. on GitHub Pages), **Copy share link** gives a link that opens with the same scenarios. When it is opened as a local file, use **Save scenario file** and send the `.json` file instead; the recipient opens `index.html` and clicks **Load scenario file**.

## Method

### COP

| Refrigerant type | T<sub>H</sub> (heat rejection) | T<sub>L</sub> (heat absorption) |
|---|---|---|
| Subcritical (R717, R1234ze(E), R1233zd(E)) – Carnot basis | T<sub>sink,out</sub> + ΔT<sub>approach</sub> | T<sub>source,out</sub> − ΔT<sub>approach</sub> |
| Transcritical R744 – Lorenz basis on the gas-cooler side | T<sub>lm</sub>(sink in, sink out) + ΔT<sub>approach</sub> | T<sub>source,out</sub> − ΔT<sub>approach</sub> (evaporation at one temperature) |

with the thermodynamic mean temperature T<sub>lm</sub> = (T<sub>1</sub> − T<sub>2</sub>) / ln(T<sub>1</sub>/T<sub>2</sub>) in kelvin, and

COP = η × T<sub>H</sub> / (T<sub>H</sub> − T<sub>L</sub>), capped at 15.

For R744, η is additionally multiplied by max(0.6, 1 − 0.013 × (T<sub>return</sub> − 40 °C)) as a rough allowance for the loss of performance with a warm gas-cooler outlet.

### Annual energy

Monthly heat = capacity × hours × load. COP is evaluated per month with the source temperatures shifted by that month's value; sink temperatures stay at the design point. Seasonal COP = annual heat / annual electricity. Boiler gas = heat / η<sub>boiler</sub>, with gas price and boiler efficiency on the selected basis. Gas emissions are 0.202 t CO₂/MWh on LHV, or 0.202 / 1.109 ≈ 0.182 t/MWh on HHV. The grid emission factor falls by the *grid CO₂ decline* rate each year; lifetime CO₂ avoided is the sum of the yearly savings.

### Financials

| Quantity | Definition |
|---|---|
| Heat pump cost, year t | electricity × p<sub>elec</sub> × (1+e<sub>elec</sub>)<sup>t−1</sup> + O&M % × gross CAPEX |
| Boiler cost, year t | gas × p<sub>gas</sub> × (1+e<sub>gas</sub>)<sup>t−1</sup> + CO₂ × p<sub>CO₂</sub> × (1+e<sub>CO₂</sub>)<sup>t−1</sup> (CO₂ term only if CO₂ cost applies) + heat × boiler O&M avoided |
| Net CAPEX | gross CAPEX × (1 − subsidy) |
| Payback | year when cumulative nominal savings recover net CAPEX (interpolated) |
| Discounted payback | as above with savings discounted at rate r |
| NPV | −net CAPEX + Σ savings<sub>t</sub> / (1+r)<sup>t</sup> over the lifetime |
| IRR | discount rate at which NPV = 0 |
| LCOH | (net CAPEX + Σ cost<sub>t</sub>/(1+r)<sup>t</sup>) / Σ heat<sub>t</sub>/(1+r)<sup>t</sup> |

The existing boiler is assumed to be already installed, so no boiler CAPEX is included. Set *boiler O&M avoided* to 0 if the boiler stays in service as backup.

**Verdict:** *Meets targets* when NPV > 0, IRR ≥ target IRR and payback ≤ max payback; *Marginal* when NPV > 0 but a target is missed; *Not viable* when NPV ≤ 0. It is a screening flag, not an investment decision.

## Assumptions and limitations

- Refrigerant efficiencies, supply-temperature limits and the R744 return-temperature allowance are rough rules of thumb; real values depend on compressor type, cycle design and operating point.
- Part-load behaviour, defrost, auxiliary consumption, grid connection costs, taxes and financing structure are not modelled.
- O&M costs (heat pump and boiler) are not escalated.
- Default prices and costs are illustrative; replace them with project-specific values.

## Customising

Defaults and refrigerant data are defined near the top of the script in `index.html`:

- `REFRIGERANTS`: typical η, supply-temperature limit, cycle basis and description per refrigerant
- `PRESETS`: the monthly profile presets
- `DEFAULTS`: starting values for Scenario A
- `freshScenarios`: starting values for both scenarios (Scenario B is a transcritical CO₂ example)
