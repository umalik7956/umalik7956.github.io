// Every text of the game in English and German, and how numbers are written.
// Names and hints of the places in English are in levels.js.
(function (root) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./mechanics.js') : root.Mechanics;

  let lang = 'en';
  const locale = () => (lang === 'de' ? 'de-DE' : 'en-GB');
  const num = (n, digits = 0) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const short = (n, digits = 1) => n.toLocaleString(locale(), { maximumFractionDigits: digits });
  const euro = n => (lang === 'de' ? `${num(Math.round(n))}\u00a0€` : `€${num(Math.round(n))}`);
  const kN = n => `${num(Math.abs(n), Math.abs(n) < 9.95 ? 1 : 0)}\u00a0kN`;
  // 100 % is where a member breaks, so one that still holds is never rounded up to it
  const percent = share => `${num((share < 1 ? Math.min(share, 0.99) : share) * 100)}\u00a0%`;

  const en = {
    title: 'Bridge builder', other: 'DE', switchTo: 'Auf Deutsch',
    sheetOf: (n, all) => `Sheet ${n} of ${all}`,
    span: 'Span', carry: 'Has to carry', load: 'Load', cost: 'Cost', target: 'Target', noTarget: 'None, just build',
    best: e => `Your best: ${e}`, ifHolds: 'If it holds',
    upTo: e => `up to ${e}`, upToBoth: (two, three) => `up to ${two}, three up to ${three}`, twoFrom: e => `two from ${e}`, to: e => `to ${e}`,
    starsOf: n => `${n} of 3 stars`,
    move: 'Move', erase: 'Remove', mirror: 'Mirror', undo: 'Undo', redo: 'Redo', clear: 'Clear',
    moveLong: 'Move joints', eraseLong: 'Remove members', mirrorLong: 'Draw both sides at once', undoLong: 'Undo', redoLong: 'Redo', clearLong: 'Start over',
    material: 'Material', size: 'Size', edit: 'Edit', zoom: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomFit: 'Show everything', sound: 'Sound', close: 'Close', by: 'Made by',
    drive: 'Drive', stop: 'Stop', back: 'Back',
    printSheet: 'Print or save as PDF', copyLink: 'Copy link to this bridge',
    pulled: 'pulled', pushed: 'pushed', scale: '100\u00a0% is where a member breaks',
    levels: 'Bridges to build', help: 'How it works',
    canvas: 'Drawing sheet. Move with the arrow keys, press Enter at a joint to start a member and Enter again to finish it.',
    materials: { timber: 'Timber', steel: 'Steel', concrete: 'Concrete', cable: 'Cable' },
    grades: { timber: 'C24', steel: 'S235', concrete: 'C30/37, no reinforcement', cable: '1570 MPa wire' },
    vehicles: { small: 'Small truck', truck: 'Truck', tipper: 'Tipper', artic: 'Articulated truck', slag: 'Slag wagon' },
    perMetre: (label, e) => `${label}, ${e} per metre`,

    // What the rules say, by the name they give it
    why: {
      material: mat => `${en.materials[mat]} is not allowed here.`,
      onRoad: () => 'Connect to the road at one of its joints.',
      place: () => 'You cannot put a joint there.',
      road: () => 'The road is already there.',
      ground: () => 'That would go through the ground.',
      clear: level => `${level.clear.label}.`,
      long: mat => `${en.materials[mat]} comes in lengths up to ${M.MATERIALS[mat].maxLength} m.`,
      fixed: () => 'Bearings and road joints stay where they are.',
    },

    hintErase: 'Tap a member to remove it.', hintMove: 'Drag a joint to another place.', hintEnd: 'Now choose where it should end.',
    hintHelp: 'Follow the dashed lines. With the thickest members this shape holds.', hintHelpDone: 'The shape is complete. Press Drive.',
    hintGuide: 'Drag along the dashed lines, from joint to joint.', hintGuideDone: 'That should do. Press Drive.',
    bending: n => `Bending is drawn ${n} times larger.`,
    mirrorOn: 'What you draw now appears on both sides.', mirrorOff: 'Mirror is off.',
    added: 'Member added.', started: 'Started. Move to the other end and press Enter.', startAtJoint: 'Start at a joint.',
    moved: 'Joint moved.', goToJoint: 'Go to a joint first.', pickedUp: 'Picked up. Move it and press Enter.',
    at: (x, y) => `${x} m, height ${y} m`, joint: 'joint',
    moveVehicle: wagon => (wagon ? 'Move the wagon' : 'Move the truck'),

    describe: (mat, label, L, word = 'a') => (mat ? `${word} ${mat === 'cable' ? 'cable' : en.materials[mat].toLowerCase() + ' member'} (${label}, ${L} m long)` : 'the road beam'),
    long: L => `${L} m long`, change: 'Pick another material or size to change it.',
    canTake: (pull, push) => `Can take ${pull} of pull and ${push ? push + ' of push' : 'no push'}.`,
    wasUsed: (pull, N, use) => `${pull ? 'Pulled' : 'Pushed'} with up to ${N}. That is ${use} of its strength.`,
    noWork: 'It did no work in the last test.', remove: 'Remove',

    holds: 'It holds', costs: e => `It costs ${e}.`, nextStars: (three, e) => `${three ? 'Three' : 'Two'} stars start at ${e}.`,
    lost: n => `It lost ${n === 1 ? 'a member' : n + ' members'} on the way, but the rest took over.`,
    hardest: (what, use) => `Hardest at work was ${what}, with ${use} of its strength in use.`,
    sagBy: mm => `The road sagged by ${mm} mm.`,
    next: 'Next bridge', overload: 'Load it until it breaks', toDrawing: 'Back to the drawing', again: 'Watch again', showShape: 'Show a shape that works', openSheet: 'Calculation sheet', toBest: 'Back to my best bridge',

    folded: (wagon, early) => (early ? `It folded before the ${wagon ? 'wagon' : 'truck'} arrived` : `It folded under the ${wagon ? 'wagon' : 'truck'}`),
    slack: 'Some cables went slack, and without them the bridge can move.', loose: 'Some joints can still move without stretching any member.',
    arrows: 'The purple arrows in the drawing show where. Close the open shapes with triangles.',
    broke: { tension: 'A member tore', buckling: 'A member buckled', crushing: 'A member was crushed', crack: 'The concrete cracked', road: 'The road gave way', cable: 'A cable snapped' },
    ownWeight: title => `${title} under the weight of the bridge`,
    roadForce: (pull, N) => `Between two joints it was ${pull ? 'pulled' : 'pushed'} with ${N} while the wheels were bending it.`,
    this: 'This',
    force: (what, pull, N, can) => `${what} was ${pull ? 'pulled' : 'pushed'} with ${N}${N === can ? ', just over what it can take.' : `. It can only take ${can}.`}`,
    advice: {
      tension: 'Make it thicker, or let more members share the load.',
      crushing: 'Make it thicker, or let more members share the load.',
      buckling: 'It bent sideways. Shorter members can take much more push, thicker ones too.',
      crack: 'Concrete takes hardly any pull. Use steel or timber where the bridge is pulled.',
      road: 'It bends under the wheels and is also part of the bridge. A deeper bridge takes force out of it.',
    },
    circled: 'It is circled in the drawing.',
    sagTitle: 'The road sags too far',
    sagText: mm => `It went down by more than ${mm} mm, the limit for this span. Nothing broke, but nobody would drive over it.`,
    sagAdvice: 'Long, thin members stretch the most. Use thicker ones, or make the bridge taller so that the forces get smaller.',
    brokeAt: t => `It broke at ${t} t`, times: n => `That is ${n} times the load it was planned for.`, first: what => `The first to go was ${what}.`,
    room: 'There is room to save money: make the members with low numbers thinner.', noRoom: 'There is little left to save.',

    guest: 'A bridge from a link', guestText: 'Drive across it, or change it to make it yours. Your own drawing is still there.', ownDrawing: 'Back to my drawing',
    badLink: 'The link does not contain a bridge that can be built here.',

    sheet: {
      title: 'Calculation sheet', copied: 'Link copied', copyThis: 'Copy this link:',
      vehicle: 'Vehicle', road: 'Road beam', cost: 'Cost', noStars: 'free build',
      roadText: (label, w) => `${label}, S235, road weighs ${w} kN/m per girder`,
      drawing: 'Members with their numbers. Blue is pulled, red is pushed.',
      result: 'Result',
      highest: (n, use) => `Highest use: member ${n} with ${use}.`, highestRoad: use => `Highest use: the road beam with ${use}.`,
      sag: (mm, allowed) => `The road sags by ${mm} mm at most. ${allowed} mm are allowed (span/100).`,
      limit: (t, n) => `The bridge breaks at ${t} t, which is ${n} times the planned load.`,
      members: 'Members', no: 'No.', section: 'Material and size', length: 'Length', pull: 'Pull', push: 'Push', canPull: 'Can take pull', canPush: 'Can take push', use: 'Use', at: 'Front axle at',
      roadRow: (from, to) => `Road beam, ${from} to ${to} m`,
      note: 'All forces in kN. They are the largest values while the vehicle crosses. The use of the road beam includes its bending.',
      bearings: 'Bearings', bearing: 'Bearing', up: 'Upwards', down: 'Downwards', side: 'Sideways', roller: 'rolls',
      bearingNote: 'Largest forces in kN that each bearing puts on one of the two girders.',
      how: 'How it is calculated',
      points: [
        'Plane truss with pinned joints, solved with the stiffness method. The vehicle moves in steps of 10 cm.',
        'One of two equal girders, with half of the vehicle. The weight of the members and the road is included.',
        'Buckling of steel to Eurocode 3 (curve a), of timber to Eurocode 5 and of plain concrete to Eurocode 2.',
        'Characteristic strengths without safety factors. Timber keeps half of its tensile strength at the joints, which is an assumption.',
        'Wind, braking, vibration, fatigue and connections are left out. The prices are made up.',
      ],
      guaranteeTitle: 'No guarantee',
      guarantee: 'This sheet comes from a game for learning. There is no guarantee that the results are correct or complete. They do not replace a structural design, standards or advice from a specialist, so never use them for a real structure. This is a free private project, and you use it at your own risk. Full text:',
      liability: 'https://umalik7956.github.io/impressum.html#liability',
    },
  };

  const de = {
    title: 'Brückenbauer', other: 'EN', switchTo: 'In English',
    sheetOf: (n, all) => `Blatt ${n} von ${all}`,
    span: 'Spannweite', carry: 'Muss tragen', load: 'Last', cost: 'Kosten', target: 'Ziel', noTarget: 'Keins, einfach bauen',
    best: e => `Ihr Bestwert: ${e}`, ifHolds: 'Wenn sie hält',
    upTo: e => `bis ${e}`, upToBoth: (two, three) => `bis ${two}, drei bis ${three}`, twoFrom: e => `zwei bis ${e}`, to: e => `bis ${e}`,
    starsOf: n => `${n} von 3 Sternen`,
    move: 'Versetzen', erase: 'Löschen', mirror: 'Spiegeln', undo: 'Zurück', redo: 'Vor', clear: 'Leeren',
    moveLong: 'Knoten versetzen', eraseLong: 'Stäbe löschen', mirrorLong: 'Beide Seiten zugleich zeichnen', undoLong: 'Rückgängig', redoLong: 'Wiederholen', clearLong: 'Neu anfangen',
    material: 'Material', size: 'Größe', edit: 'Bearbeiten', zoom: 'Zoom', zoomIn: 'Vergrößern', zoomOut: 'Verkleinern', zoomFit: 'Alles zeigen', sound: 'Ton', close: 'Schließen', by: 'Von',
    drive: 'Fahren', stop: 'Stopp', back: 'Zurück',
    printSheet: 'Drucken oder als PDF speichern', copyLink: 'Link zu dieser Brücke kopieren',
    pulled: 'gezogen', pushed: 'gedrückt', scale: 'Bei 100\u00a0% bricht ein Stab',
    levels: 'Brücken zum Bauen', help: 'So funktioniert es',
    canvas: 'Zeichenblatt. Mit den Pfeiltasten bewegen, an einem Knoten Enter drücken, um einen Stab zu beginnen, und noch einmal Enter, um ihn zu beenden.',
    materials: { timber: 'Holz', steel: 'Stahl', concrete: 'Beton', cable: 'Seil' },
    grades: { timber: 'C24', steel: 'S235', concrete: 'C30/37, unbewehrt', cable: 'Draht mit 1570 MPa' },
    vehicles: { small: 'Kleinlaster', truck: 'Lkw', tipper: 'Kipper', artic: 'Sattelzug', slag: 'Schlackenwagen' },
    perMetre: (label, e) => `${label}, ${e} pro Meter`,
    places: {
      farm: { name: 'Feldweg', hint: 'Die Fahrbahn klappt an jedem Knoten ein, bis etwas sie hält. Dreiecke behalten ihre Form, Vierecke nicht.' },
      stream: { name: 'Mühlbach', hint: 'Die Ufer haben weiter unten Auflager. Dort können sich Streben abstützen.' },
      canal: { name: 'Kanal', clear: 'Durchfahrt für Boote', hint: 'Unter der Fahrbahn brauchen Boote Platz. Es muss also alles nach oben.' },
      gorge: { name: 'Schlucht', hint: 'Beton hält viel Druck aus, reißt aber unter Zug. Ein Bogen arbeitet mit Druck. Über die Fahrbahn darf hier nichts hinausragen.' },
      soft: { name: 'Weiches Ufer', hint: 'Das rechte Ufer ist weich. Sein Auflager rollt und stützt nur nach oben. Die Brücke muss sich also selbst zusammenhalten.' },
      pier: { name: 'Alter Pfeiler', hint: 'Im Fluss steht noch ein alter Pfeiler, aber nicht in der Mitte.' },
      river: { name: 'Breiter Fluss', clear: 'Durchfahrt für Schiffe', hint: 'Seile können nur ziehen. Führen Sie sie von der Fahrbahn über einen Mast und wieder hinunter zu den Ankern an Land.' },
      slag: { name: 'Schlackenbahn', clear: 'Durchfahrt für Züge', hint: 'Flüssige Schlacke, 100 Tonnen je Wagen. Holz ist hier überall verboten.' },
      free: { name: 'Freies Bauen', hint: 'Hier gibt es kein Ziel. Bauen Sie, was Sie möchten, und sehen Sie, wie viel es trägt.' },
    },

    why: {
      material: mat => `${de.materials[mat]} ist hier nicht erlaubt.`,
      onRoad: () => 'An die Fahrbahn können Sie nur an ihren Knoten anschließen.',
      place: () => 'Dort ist kein Knoten möglich.',
      road: () => 'Dort ist schon die Fahrbahn.',
      ground: () => 'Das ginge durch den Boden.',
      clear: level => `${place(level).clear} freihalten.`,
      long: mat => `${de.materials[mat]} gibt es nur bis ${M.MATERIALS[mat].maxLength} m Länge.`,
      fixed: () => 'Auflager und Knoten der Fahrbahn bleiben, wo sie sind.',
    },

    hintErase: 'Tippen Sie auf einen Stab, um ihn zu löschen.', hintMove: 'Ziehen Sie einen Knoten an eine andere Stelle.', hintEnd: 'Wählen Sie jetzt das andere Ende.',
    hintHelp: 'Zeichnen Sie die gestrichelten Linien nach. Mit den dicksten Stäben hält diese Form.', hintHelpDone: 'Die Form ist fertig. Drücken Sie auf Fahren.',
    hintGuide: 'Ziehen Sie die gestrichelten Linien nach, von Knoten zu Knoten.', hintGuideDone: 'Das sollte reichen. Drücken Sie auf Fahren.',
    bending: n => `Die Verformung ist ${n}-fach vergrößert.`,
    mirrorOn: 'Was Sie zeichnen, erscheint jetzt auf beiden Seiten.', mirrorOff: 'Spiegeln ist aus.',
    added: 'Stab hinzugefügt.', started: 'Begonnen. Gehen Sie zum anderen Ende und drücken Sie Enter.', startAtJoint: 'Beginnen Sie an einem Knoten.',
    moved: 'Knoten versetzt.', goToJoint: 'Gehen Sie zuerst zu einem Knoten.', pickedUp: 'Aufgenommen. Versetzen Sie ihn und drücken Sie Enter.',
    at: (x, y) => `${x} m, Höhe ${y} m`, joint: 'Knoten',
    moveVehicle: wagon => (wagon ? 'Wagen versetzen' : 'Lkw versetzen'),

    describe: (mat, label, L, word = 'ein') => (mat ? `${word === 'ein' || mat !== 'cable' ? word : 'Dieses'} ${mat === 'cable' ? 'Seil' : de.materials[mat] + 'stab'} (${label}, ${L} m lang)` : 'der Fahrbahnträger'),
    long: L => `${L} m lang`, change: 'Zum Ändern wählen Sie ein anderes Material oder eine andere Größe.',
    canTake: (pull, push) => `Hält ${pull} Zug und ${push ? push + ' Druck' : 'keinen Druck'} aus.`,
    wasUsed: (pull, N, use) => `Mit bis zu ${N} ${pull ? 'gezogen' : 'gedrückt'}. Das sind ${use} der Tragfähigkeit.`,
    noWork: 'Beim letzten Test kam hier keine Last an.', remove: 'Löschen',

    holds: 'Die Brücke hält', costs: e => `Sie kostet ${e}.`, nextStars: (three, e) => `${three ? 'Drei' : 'Zwei'} Sterne gibt es bis ${e}.`,
    lost: n => `Unterwegs ${n === 1 ? 'ist ein Stab' : `sind ${n} Stäbe`} gebrochen, aber der Rest hat die Last übernommen.`,
    hardest: (what, use) => `Am stärksten beansprucht war ${what}, mit ${use} der Tragfähigkeit.`,
    sagBy: mm => `Die Fahrbahn hat sich um ${mm} mm gesenkt.`,
    next: 'Nächste Brücke', overload: 'Bis zum Bruch belasten', toDrawing: 'Zurück zur Zeichnung', again: 'Noch einmal ansehen', showShape: 'Eine Form zeigen, die hält', openSheet: 'Berechnungsblatt', toBest: 'Zu meiner besten Brücke',

    folded: (wagon, early) => (early ? `Die Brücke ist eingeknickt, bevor der ${wagon ? 'Wagen' : 'Lkw'} da war` : `Die Brücke ist unter dem ${wagon ? 'Wagen' : 'Lkw'} eingeknickt`),
    slack: 'Einige Seile sind schlaff geworden, und ohne sie ist die Brücke beweglich.', loose: 'Einige Knoten lassen sich noch bewegen, ohne dass ein Stab gedehnt wird.',
    arrows: 'Die violetten Pfeile in der Zeichnung zeigen, wo. Teilen Sie die offenen Felder in Dreiecke auf.',
    broke: { tension: 'Ein Stab ist gerissen', buckling: 'Ein Stab ist ausgeknickt', crushing: 'Ein Stab wurde zerdrückt', crack: 'Der Beton ist gerissen', road: 'Der Fahrbahnträger hat nachgegeben', cable: 'Ein Seil ist gerissen' },
    ownWeight: title => `${title}, allein durch das Eigengewicht`,
    roadForce: (pull, N) => `Zwischen zwei Knoten wurde er mit ${N} ${pull ? 'gezogen' : 'gedrückt'} und zugleich von den Rädern gebogen.`,
    this: 'Dieser',
    force: (what, pull, N, can) => `${what} wurde mit ${N} ${pull ? 'gezogen' : 'gedrückt'}${N === can ? '. Das war knapp zu viel.' : `, hält aber nur ${can} aus.`}`,
    advice: {
      tension: 'Nehmen Sie eine dickere Größe, oder verteilen Sie die Last auf mehr Stäbe.',
      crushing: 'Nehmen Sie eine dickere Größe, oder verteilen Sie die Last auf mehr Stäbe.',
      buckling: 'Er ist zur Seite ausgewichen. Kürzere Stäbe halten viel mehr Druck aus, dickere auch.',
      crack: 'Beton hält kaum Zug aus. Nehmen Sie Stahl oder Holz, wo an der Brücke gezogen wird.',
      road: 'Er biegt sich unter den Rädern und trägt außerdem als Teil der Brücke mit. In einer höheren Brücke wird er entlastet.',
    },
    circled: 'Die Stelle ist in der Zeichnung eingekreist.',
    sagTitle: 'Die Fahrbahn hängt zu weit durch',
    sagText: mm => `Sie hat sich um mehr als ${mm} mm gesenkt, das ist die Grenze für diese Spannweite. Gebrochen ist nichts, aber darüber würde niemand fahren.`,
    sagAdvice: 'Lange, dünne Stäbe dehnen sich am meisten. Nehmen Sie dickere, oder bauen Sie die Brücke höher, damit die Kräfte kleiner werden.',
    brokeAt: t => `Gebrochen bei ${t} t`, times: n => `Das ist das ${n}-Fache der geplanten Last.`, first: what => `Zuerst versagt hat ${what}.`,
    room: 'Hier lässt sich noch sparen: Machen Sie die Stäbe mit den kleinen Zahlen dünner.', noRoom: 'Viel lässt sich hier nicht mehr sparen.',

    guest: 'Eine Brücke aus einem Link', guestText: 'Fahren Sie darüber, oder ändern Sie sie, um daran weiterzubauen. Ihre eigene Zeichnung ist noch da.', ownDrawing: 'Zu meiner Zeichnung',
    badLink: 'Der Link enthält keine Brücke, die sich hier bauen lässt.',

    sheet: {
      title: 'Berechnungsblatt', copied: 'Link kopiert', copyThis: 'Diesen Link kopieren:',
      vehicle: 'Fahrzeug', road: 'Fahrbahnträger', cost: 'Kosten', noStars: 'freies Bauen',
      roadText: (label, w) => `${label}, S235, Fahrbahn wiegt ${w} kN/m je Träger`,
      drawing: 'Stäbe mit ihren Nummern. Blau wird gezogen, Rot wird gedrückt.',
      result: 'Ergebnis',
      highest: (n, use) => `Höchste Auslastung: Stab ${n} mit ${use}.`, highestRoad: use => `Höchste Auslastung: der Fahrbahnträger mit ${use}.`,
      sag: (mm, allowed) => `Die Fahrbahn senkt sich um höchstens ${mm} mm. Erlaubt sind ${allowed} mm (Spannweite/100).`,
      limit: (t, n) => `Die Brücke bricht bei ${t} t, das ist das ${n}-Fache der geplanten Last.`,
      members: 'Stäbe', no: 'Nr.', section: 'Material und Größe', length: 'Länge', pull: 'Zug', push: 'Druck', canPull: 'Zugwiderstand', canPush: 'Druckwiderstand', use: 'Auslastung', at: 'Vorderachse bei',
      roadRow: (from, to) => `Fahrbahnträger, ${from} bis ${to} m`,
      note: 'Alle Kräfte in kN. Es sind die größten Werte während der Überfahrt. Die Auslastung des Fahrbahnträgers enthält seine Biegung.',
      bearings: 'Auflager', bearing: 'Auflager', up: 'Nach oben', down: 'Nach unten', side: 'Seitlich', roller: 'rollt',
      bearingNote: 'Größte Kräfte in kN, die jedes Auflager auf einen der beiden Träger ausübt.',
      how: 'So wird gerechnet',
      points: [
        'Ebenes Fachwerk mit gelenkigen Knoten, gelöst mit dem Weggrößenverfahren. Das Fahrzeug bewegt sich in Schritten von 10 cm.',
        'Einer von zwei gleichen Trägern mit der halben Fahrzeuglast. Das Gewicht der Stäbe und der Fahrbahn ist enthalten.',
        'Knicken von Stahl nach Eurocode 3 (Linie a), von Holz nach Eurocode 5 und von unbewehrtem Beton nach Eurocode 2.',
        'Charakteristische Festigkeiten ohne Sicherheitsbeiwerte. Holz behält an den Knoten die Hälfte seiner Zugfestigkeit, das ist eine Annahme.',
        'Wind, Bremsen, Schwingungen, Ermüdung und Verbindungen fehlen. Die Preise sind erfunden.',
      ],
      guaranteeTitle: 'Keine Gewähr',
      guarantee: 'Dieses Blatt stammt aus einem Spiel zum Lernen. Für die Richtigkeit und Vollständigkeit der Ergebnisse gibt es keine Gewähr. Sie ersetzen keine Tragwerksplanung, keine Normen und keine Beratung durch Fachleute. Verwenden Sie sie nie für ein echtes Bauwerk. Dies ist ein kostenloses, privates Projekt, und Sie nutzen es auf eigene Gefahr. Vollständiger Text:',
      liability: 'https://umalik7956.github.io/impressum.html#haftung',
    },
  };

  const words = { en, de };
  const use = l => { if (words[l]) lang = l; };
  // Name, hint and forbidden area of a place in the chosen language
  function place(level) {
    const own = lang === 'de' && de.places[level.id];
    return own || { name: level.name, hint: level.hint, clear: level.clear && level.clear.label };
  }
  const why = (reason, level) => (reason ? words[lang].why[reason[0]](reason[0] === 'clear' ? level : reason[1]) : null);
  function size(mat, i) {
    const label = M.MATERIALS[mat].sizes[i].label;
    return lang === 'de' && label.endsWith(' tube') ? 'Rohr ' + label.slice(0, -5) : label;
  }

  const date = d => d.toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });

  const api = { words, use, date, num, short, euro, kN, percent, place, why, size, get lang() { return lang; }, get w() { return words[lang]; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Lang = api;
})(typeof window !== 'undefined' ? window : globalThis);
