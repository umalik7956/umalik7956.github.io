"""All text on the portfolio, in English.

Edit here, then run: python build.py
The German wording lives in src/german.py.
"""

# ---------- Experience (newest first) ----------
# A point is a sentence, or a (sentence, measured result) pair.
JOBS = [
    {
        "when": "Nov 2026 – present",
        "where": "Ulm, Germany",
        "title": "Intern, Product Management & Process Technology",
        "org": "Wieland-Werke AG",
        "points": [
            "Validating corrosion-safe operating limits of tube materials (copper, copper-nickel alloys, stainless steel, titanium) in different media, and structuring conflicting material data from several sources.",
            "Evaluating Wieland's own design software ThermalX and working with HTRI on heat transfer in tubes and heat exchangers.",
        ],
    },
    {
        "when": "Jul 2025 – Dec 2025",
        "where": "Lünen, Germany",
        "title": "Production Assistant",
        "org": "TAROX AG",
        "points": [
            "Assembled and configured mainboards, CPUs, RAM and SSDs into systems to defined work instructions across rotating shifts in international teams.",
            "Ran functional tests and quality inspections in series production and documented defective units for rework, repair or return.",
            ("Standardised the test documentation so every result stayed traceable to its unit",
             "around −15% documentation errors"),
        ],
    },
    {
        "when": "Oct 2022 – May 2023",
        "where": "Karachi, Pakistan",
        "title": "Site Supervisor (Operations Manager)",
        "org": "N. Hussain Engineering & EMP Company",
        "points": [
            "Coordinated suppliers, technicians and trades across several sites, including scheduling and day-to-day purchasing.",
            "Inspected incoming deliveries against specifications and prepared concession requests for out-of-spec deliveries.",
            "Compared material alternatives on resource and environmental impact alongside cost for specification decisions.",
            ("Implemented extended safety protocols across several sites",
             "around −18% site incidents"),
        ],
    },
    {
        "when": "Jun 2021 – Aug 2023",
        "where": "Karachi, Pakistan · part time",
        "title": "Operations & Marketing Manager",
        "org": "The Family Communication",
        "points": [
            "Led the operations team and supplier coordination, ran marketing campaigns end to end, and tested internal tools against written test protocols.",
        ],
    },
    {
        "when": "Sep 2021 – Oct 2022",
        "where": "Karachi, Pakistan",
        "title": "Intern, Civil Construction",
        "org": "N. Hussain Engineering & EMP Company",
        "points": [
            "B.Sc. industrial training on a multistorey building: formwork execution, layout planning, and progress and as-built documentation.",
        ],
    },
]

# ---------- Projects ----------
# Filter buttons: the key is what a project lists under "areas"
FILTERS = {
    "all": "All",
    "lab": "Lab & materials",
    "sim": "Simulation & design",
    "data": "Data & software",
    "pm": "Process & projects",
    "eco": "Sustainability",
}

# The order here is the order on the page. The first MAIN_PROJECTS are shown at
# once, the rest after "Show all projects". The two featured projects also have
# a picture or live preview, whose markup is in src/templates/features/.
MAIN_PROJECTS = 8
PROJECTS = [
    {
        "feature": "heat-pump",
        "areas": ["data", "sim"],
        "label": "Web tool",
        "date": "2026",
        "title": "Industrial heat pump COP & payback estimator",
        "context": "Personal project",
        "text": "A browser tool for first-pass screening of industrial heat pumps against a gas boiler, from thermodynamics to business case. It runs offline in a single HTML file.",
        "highlight": "Carnot COP for R717, R1234ze(E) and R1233zd(E), Lorenz COP with sink glide for transcritical R744, monthly profiles, NPV, IRR, LCOH and CO₂, plus A/B scenarios.",
        "tags": ["JavaScript", "Thermodynamics", "Techno-economics"],
    },
    {
        "feature": "friction",
        "areas": ["lab", "data"],
        "label": "Lab & materials",
        "date": "2026",
        "title": "Elastomer–steel friction & noise: finding the cause of every disturbance",
        "context": "Personal project",
        "text": "Signal analysis method for pin-on-disc tests (EPDM, NBR and PU on 100Cr6), developed on simulated records. FFT, order tracking, envelope and coherence analysis tell tribological noise (stick-slip, squeal, debris) apart from rig faults (disc runout, drive tone, bearing defect).",
        "highlight": "On 1,512 physics-based simulated records, the systematic analysis assigned 92.9% of disturbances to the right cause, against 76.4% for a plain FFT look. On 187 measured timber and mortar friction tests (EPFL dataset), the friction pipeline matched the original authors' values with r = 0.99.",
        "tags": ["Python", "SciPy", "FFT", "Order tracking", "Tribology"],
    },
    {
        "areas": ["lab"],
        "label": "Lab & materials",
        "date": "2025 – 2026",
        "title": "Chemical degradation of PU and ORMOCER protective coatings",
        "context": "TH Georg Agricola, Bochum",
        "text": "FTIR and colorimetry on coatings taken from historic pipework at Zollverein and Henrichshütte after 27 years of outdoor weathering.",
        "highlight": "Near-complete loss of the carbonyl and amide II bands points to chain scission and photooxidation. PU kept its colour more uniform than ORMOCER between sun-exposed and shaded areas (mean ΔE*ab 4.38–4.62 vs 6.37–7.22).",
        "tags": ["FTIR", "CIE Lab", "OriginLab", "Excel"],
    },
    {
        "areas": ["lab"],
        "label": "Lab & materials",
        "date": "Summer 2026",
        "title": "Corrosion survey of the Blast Furnace 3 cooling boxes, Henrichshütte",
        "context": "TH Georg Agricola, Bochum",
        "text": "Condition survey to EN 16096 of the historic cooling boxes on every furnace level, with a positional code so each result traces back to its box. Team coursework with a fellow student.",
        "highlight": "My part: the inventory strategy, the choice of 9 representative boxes, the site exposure assessment and the investigation plan (XRF, SEM-EDS, ion chromatography) for corrosion products and pollutant salts.",
        "tags": ["EN 16096", "Corrosion", "Heritage conservation", "Investigation plan"],
    },
    {
        "areas": ["lab"],
        "label": "Lab & materials",
        "date": "Winter 2025",
        "title": "Ageing of HDPE drinking water pipes in soil",
        "context": "TH Georg Agricola, Bochum",
        "text": "Autoxidation path of HDPE pipes and the synergistic effect of chlorine dioxide on antioxidant depletion.",
        "highlight": "Proposed a 3×3 factorial artificial-ageing protocol using OIT and FTIR carbonyl index, with Arrhenius modelling for service-life prediction.",
        "tags": ["OIT", "FTIR carbonyl index", "Arrhenius", "ISO 1167"],
    },
    {
        "areas": ["lab"],
        "label": "Lab & materials",
        "date": "2026",
        "title": "Electrochemical testing & zinc deposition on S235JR steel",
        "context": "TH Georg Agricola, Bochum",
        "text": "Wrote SOP EC 01 for zinc electrodeposition and corrosion testing in a three-electrode cell, fixing every controllable variable.",
        "highlight": "Cyclic voltammetry, galvanostatic deposition, gravimetry vs Faraday's law and Tafel extrapolation (ASTM G102) in one evaluation workflow.",
        "tags": ["Potentiostat", "CV", "EIS", "ASTM G102"],
    },
    {
        "areas": ["sim"],
        "label": "Simulation & design",
        "date": "2026",
        "title": "Protective packaging for an 18 kg bench instrument",
        "context": "TH Georg Agricola, Bochum",
        "text": "Three packaging concepts modelled in SolidWorks and compared in ANSYS Explicit Dynamics under ASTM D4169 load cases.",
        "highlight": "Selected a decoupled two-stage concept: about 15% lower modelled peak acceleration than the baseline concept, with 74% less cushioning foam.",
        "tags": ["SolidWorks", "ANSYS Explicit", "Crushable foam", "ASTM D3332"],
    },
    {
        "areas": ["sim"],
        "label": "Simulation & design",
        "date": "Jan – Apr 2025",
        "title": "Laboratory test rig with measurement technology",
        "context": "Personal project",
        "text": "Built an adaptable test rig end to end: fabricated fixtures, configured sensor arrays and routed wiring for reliable data acquisition.",
        "highlight": "Custom fixtures designed in SolidWorks as test conditions changed; acoustic measurements with calibrated, documented instrumentation.",
        "tags": ["SolidWorks", "Sensors", "Acoustics", "Calibration"],
    },
    {
        "areas": ["sim", "data"],
        "label": "Simulation & design",
        "date": "2021 – 2022",
        "title": "Storm sewer design with cross-validated peak flow models",
        "context": "Personal project",
        "text": "Checked one design for an example catchment three independent ways (hydrodynamic model, script and workbook), so no result rests on a single tool.",
        "highlight": "DWA-A 118 design hyetograph with dynamic wave routing; closed the mass balance and compared the rational method against hydrodynamic routing.",
        "tags": ["EPA SWMM5", "pyswmm", "GNU Octave", "Excel"],
    },
    {
        "areas": ["data"],
        "label": "Data & software",
        "date": "2019 – 2020",
        "title": "Data screening for a geotechnical measurement series",
        "context": "Coursework, Indus University",
        "text": "Python pipeline, built on a synthetic settlement and pore pressure dataset, that flags gaps, duplicates, unit mix-ups and malformed entries and separates real anomalies from recording artefacts.",
        "highlight": "Machine-readable changelog, trend validation in MATLAB and an Excel QA dashboard where every figure traces to its source reading.",
        "tags": ["Python", "pandas", "MATLAB", "Excel"],
    },
    {
        "areas": ["lab", "data"],
        "label": "Lab & materials",
        "date": "2019",
        "title": "Concrete testing & quality control",
        "context": "Coursework, Indus University",
        "text": "30 cube specimens in 5 batches tested to DIN EN 12390, with batch statistics screened for outliers by Z-score.",
        "highlight": "Traced an outlier to a cube removed early from curing and introduced a countersigned curing log as the corrective action.",
        "tags": ["DIN EN 12390", "Slump test", "Statistics"],
    },
    {
        "areas": ["eco"],
        "label": "Sustainability",
        "date": "2020 – 2021",
        "title": "EIA & life cycle assessment of construction materials",
        "context": "Coursework, Indus University",
        "text": "Environmental impact assessment of emission and resource indicators across the material life cycle, with mitigation and reuse measures.",
        "highlight": "Simplified LCA in GaBi identified about 10% CO₂ savings potential through material substitution.",
        "tags": ["GaBi", "LCA", "Excel"],
    },
    {
        "areas": ["pm"],
        "label": "Process & projects",
        "date": "2021 – 2022",
        "title": "Construction scheduling & cost estimation",
        "context": "Coursework, Indus University",
        "text": "Full project plan with timeline, resource allocation, milestones and a quantity-based cost estimate, rebuilt in MS Project with an earned value baseline.",
        "highlight": "Critical path analysis and resequencing shortened the planned duration by about 8% at constant resource use.",
        "tags": ["MS Project", "CPM", "Earned value"],
    },
    {
        "areas": ["pm"],
        "label": "Process & projects",
        "date": "2026",
        "title": "Redesign of a seminar organisation process",
        "context": "Applied case study",
        "text": "Audited a multi-city event guideline against three tests: a named owner, a deadline and a defined fallback decision.",
        "highlight": "Found 9 points where work lost its owner. Rewrote them into a responsibility table with a go/no-go checkpoint 4 weeks out.",
        "tags": ["Process audit", "RACI", "Word", "Excel"],
    },
    {
        "areas": ["pm", "data"],
        "label": "Process & projects",
        "date": "2021 – 2023",
        "title": "Counterparty verification in supplier onboarding",
        "context": "The Family Communication, Karachi",
        "text": "One verification checklist and one tracking database, so every case is documented the same way and can be handed over without losing its history.",
        "highlight": "Live-formula reporting on turnaround, rejection rate by jurisdiction and bottleneck reason, straight from the case rows.",
        "tags": ["Excel", "Process design", "Reporting"],
    },
]

# ---------- Skills ----------
# "tags" are always visible, "more" opens with Show all
SKILLS = [
    {
        "title": "Materials testing",
        "tags": ["FTIR · Raman · XPS", "SEM / EDX", "Metallography", "DSC", "Tensile & bending", "Hardness", "CIE Lab", "Coating adhesion"],
        "more": "Optical microscopy, thermal analysis, surface roughness, contact angle, rheometer and viscometer (basic), cross-cut adhesion (ISO 2409), peel and bond strength, wash, abrasion and ageing tests, friction and wear, elastomer testing, concrete testing (DIN EN 12390).",
    },
    {
        "title": "Electrochemistry & surfaces",
        "tags": ["Potentiostat", "CV · EIS", "Polarisation curves", "Electrodeposition", "Corrosion testing", "Thin films"],
        "more": "Three-electrode and corrosion cells, CVD, sputtering, evaporation, spin coating, wet and dry etching, photolithography and aluminium pretreatment (lab practicals), ball and planetary milling, humidity conditioning, gravimetric water uptake. Plus lab measurement: test rigs, sensors, thermocouples, calibration, Gage R&R, oscilloscope, battery cell cycling, Vector CANoe/CANalyzer, HV training.",
    },
    {
        "title": "Simulation & CAD",
        "tags": ["ANSYS", "COMSOL", "OpenFOAM", "SolidWorks", "HTRI", "AutoCAD", "Revit"],
        "more": "ANSYS Static Structural, Explicit Dynamics, Fluent and CFX; conjugate heat transfer; Simulink and 1D system modelling; LTspice; EPA SWMM5; topology optimisation; Tekla Structures, STAAD.Pro, ETABS, SAP2000, BIM and IFC; Creo and Siemens NX (coursework).",
    },
    {
        "title": "Programming, data & AI",
        "tags": ["Python", "pandas · NumPy", "scikit-learn", "MATLAB", "SQL", "Excel VBA", "LLM pipelines"],
        "more": "Matplotlib, TensorFlow, instrument control, GNU Octave, Power Query, Git, C# (coursework), statistics and DoE (Minitab), time-series forecasting, computer vision fine-tuning, speech-to-text, NLP, FFT signal processing, physical models fitted to measured data.",
    },
    {
        "title": "Sustainability & LCA",
        "tags": ["ISO 14040/44", "openLCA", "GaBi", "ecoinvent", "CO₂e · Scope 3", "Eco design"],
        "more": "Life cycle costing, environmental data collection from suppliers and sites, bills of materials, R-strategies and disassembly assessment, multi-criteria analysis. Self-study: GHG Protocol, CSRD, ESRS, SBTi.",
    },
    {
        "title": "Quality & operations",
        "tags": ["SOPs", "Incoming inspection", "FMEA", "Fault tree analysis", "RACI", "MS Project", "Power BI"],
        "more": "Concession requests, gap analysis against a standard, audit support, requirements writing, process maps, critical path and earned value, bills of quantities, tender documents, workshop moderation, Microsoft 365, SharePoint, Power Apps, Power Automate, Notion, Salesforce, Adobe (basic).",
    },
]

# ---------- Education ----------
EDUCATION = [
    {
        "when": "Mar 2024 – present · until Mar 2028",
        "title": "M.Sc. Material Engineering & Industrial Heritage Conservation",
        "school": "Technische Hochschule Georg Agricola, Bochum",
        "text": "Surface technologies, metal and non-metal corrosion and tribology, ageing simulation, powder metallurgy, additive manufacturing, building materials, and heritage conservation with practice at Zollverein. Taught in English.",
    },
    {
        "when": "Oct 2018 – Oct 2022",
        "title": "B.Sc. Civil Engineering",
        "school": "Indus University, Karachi",
        "text": "Concrete technology, construction materials, mechanics of solids, fluid mechanics, hydrology, water and wastewater, environmental and project management, quantity surveying.",
        "grade": "Final grade 1.3 · GPA 3.7 / 4.0",
    },
]

# Each entry: name, level and note are all optional
EXTRAS = {
    "Languages": [
        {"name": "English", "level": "C1", "note": "English-taught schooling and degrees"},
        {"name": "German", "level": "B1", "note": "telc B2 exam April 2027"},
        {"name": "Urdu", "level": "Native"},
    ],
    "Certifications": [
        {"name": "Lean Six Sigma White Belt", "note": "GoLeanSixSigma · 2026"},
        {"name": "Introduction to Generative AI", "note": "Google Skills · 2026"},
        {"name": "Applying Artificial Intelligence", "note": "IBM SkillsBuild · 2026"},
    ],
    "Leadership": [
        {"name": "Vice President (Vice Speaker)", "note": "AKAFÖ Dormitory, Bochum · Jan 2025 – Aug 2026"},
        {"note": "Chaired resident meetings in an international community, organised workshops and integration events, and ran a formal handover to the successor."},
    ],
}
