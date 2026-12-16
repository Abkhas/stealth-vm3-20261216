// BLINDEYE AUCTION — campaign data. Every number on the cover is counted
// from these tables by tools/verify.mjs; nothing is typed twice.
// Mechanic: every warden carries a price tag. Pay one and the rest of the
// yard raises theirs (jealousy), so the ORDER you bribe in is the puzzle.

export const KINDS = {
  gatekeeper: { label: "GATEKEEPER", base: 60, cone: 150, half: 0.62, speed: 0,    detect: 1.0, color: "#b3392e", hat: "#7c241d",
    blurb: "Never leaves the gate. Bribe him and the gate is yours." },
  patroller:  { label: "PATROLLER",  base: 45, cone: 165, half: 0.55, speed: 52,   detect: 1.0, color: "#2456a6", hat: "#173a73",
    blurb: "Walks a fixed round. Cheap, but his round crosses everyone." },
  lantern:    { label: "LANTERN",    base: 80, cone: 235, half: 0.78, speed: 26,   detect: 0.8, color: "#c77400", hat: "#8a5200",
    blurb: "A floodlight on legs. Slow to turn, sees half the yard." },
  hound:      { label: "HOUND",      base: 55, cone: 0,   half: 0,    speed: 74,   detect: 1.25, color: "#6b4a2f", hat: "#4a3220",
    blurb: "No cone — a nose. Smells you through crates and disguises." },
  auditor:    { label: "AUDITOR",    base: 110, cone: 140, half: 0.42, speed: 40,  detect: 1.7, color: "#5b3a8e", hat: "#3d2666",
    blurb: "Counts fast and cannot be fooled by cloth or coins. Expensive." },
  bellringer: { label: "BELLRINGER", base: 70, cone: 155, half: 0.58, speed: 44,   detect: 1.1, color: "#0f7a6d", hat: "#0a554c",
    blurb: "Spots you and rings: heat jumps and every price in the yard climbs." },
  captain:    { label: "CAPTAIN",    base: 140, cone: 190, half: 0.66, speed: 58,  detect: 1.45, color: "#191919", hat: "#000000",
    blurb: "MARA VOSS. Remembers your face between yards. Her price never falls." },
};

export const TOOLS = [
  { id: "coin",     key: "1", name: "COIN TOSS",   base: 15, blurb: "Throw $15 of noise. Patrollers and hounds chase the ring." },
  { id: "smoke",    key: "2", name: "SMOKE POT",   base: 30, blurb: "Breaks every sight-line for 3s. Hounds still smell you." },
  { id: "bell",     key: "3", name: "DECOY BELL",  base: 25, blurb: "A false alarm. Bellringers and patrollers run to it." },
  { id: "disguise", key: "4", name: "PORTER COAT", base: 55, blurb: "6s invisible to cones. Auditors and hounds are not fooled." },
  { id: "barrel",   key: "5", name: "HIDE BARREL", base: 10, blurb: "Climb in and freeze. Only a hound at arm's length finds you." },
];

// Jealousy: each bribe in a yard multiplies every unpaid price by this.
// Tool prices escalate the same way, per use, across the whole run.
export const JEALOUSY = 1.18;
export const TOOL_ESCALATION = 1.22;
export const START_PURSE = 90;
export const HEAT_PER_BRIBE_WITNESSED = 9;
export const HEAT_PER_BELL = 18;

// Wardens: [name, kind, x, y, facingDeg, patrolRadius]
// Coordinates are in yard space (0..700 x 0..392), exit gate top-right.
const W = (name, kind, x, y, face, patrol = 0) => ({ name, kind, x, y, face, patrol });

export const ZONES = [
  { name: "THE COIN YARD", sub: "Learn what a blind eye costs.", loot: [20, 25, 30], ledger: 60,
    crates: [[300, 150, 90, 54], [470, 250, 90, 54], [180, 280, 80, 48]],
    wardens: [W("IVO", "patroller", 360, 120, 90, 110), W("PETRA", "gatekeeper", 610, 86, 180), W("BRUNO", "hound", 520, 320, 270, 70)] },
  { name: "TOLLHOUSE ROW", sub: "Two gates, one purse. Choose.", loot: [25, 30, 35], ledger: 70,
    crates: [[240, 120, 90, 54], [430, 210, 100, 56], [150, 300, 80, 48]],
    wardens: [W("SABLE", "patroller", 330, 90, 90, 120), W("OTTO", "gatekeeper", 612, 84, 190), W("MIRA", "lantern", 500, 300, 250, 60)] },
  { name: "THE COUNTING STAIR", sub: "The auditor counts faster than you walk.", loot: [30, 35, 40, 45], ledger: 85,
    crates: [[200, 160, 90, 54], [400, 110, 90, 54], [480, 280, 100, 56]],
    wardens: [W("HUGO", "patroller", 300, 300, 0, 130), W("VERA", "auditor", 520, 150, 200, 70), W("TOMAS", "gatekeeper", 612, 86, 180), W("PIP", "hound", 180, 90, 90, 80)] },
  { name: "BELL FOUNDRY", sub: "One ring and every price climbs.", loot: [35, 40, 45, 50], ledger: 95,
    crates: [[260, 200, 110, 60], [500, 130, 90, 54], [140, 120, 80, 48]],
    wardens: [W("CORA", "bellringer", 420, 90, 110, 90), W("FELIX", "patroller", 250, 320, 0, 120), W("ANNA", "lantern", 580, 290, 240, 50), W("ROOK", "gatekeeper", 612, 86, 185)] },
  { name: "PORTERS' MARKET", sub: "Cheap coats, expensive eyes.", loot: [40, 45, 50, 55], ledger: 110,
    crates: [[180, 140, 90, 54], [360, 240, 100, 56], [540, 150, 90, 54], [300, 60, 80, 44]],
    wardens: [W("JUNO", "patroller", 280, 110, 90, 120), W("KASPAR", "patroller", 520, 320, 270, 110), W("LENA", "auditor", 430, 180, 210, 60), W("MILO", "hound", 150, 320, 45, 80), W("GRETA", "gatekeeper", 612, 86, 180)] },
  { name: "THE LANTERN DOCKS", sub: "Half the yard is daylight.", loot: [45, 50, 55, 60], ledger: 125,
    crates: [[220, 220, 100, 56], [460, 120, 90, 54], [120, 90, 80, 48]],
    wardens: [W("ORIN", "lantern", 350, 100, 100, 70), W("SASKIA", "lantern", 560, 300, 250, 60), W("DANTE", "patroller", 240, 330, 0, 130), W("WREN", "bellringer", 480, 210, 190, 80), W("BORIS", "gatekeeper", 612, 86, 180)] },
  { name: "AUCTION FLOOR", sub: "Mara Voss sells blind eyes here.", loot: [60, 70, 80, 90], ledger: 160,
    crates: [[240, 150, 100, 56], [450, 260, 100, 56], [140, 300, 80, 48]],
    wardens: [W("IVO", "patroller", 300, 320, 0, 120), W("MARA VOSS", "captain", 540, 120, 210, 70), W("PETRA", "gatekeeper", 618, 82, 185), W("VERA", "auditor", 420, 200, 230, 60), W("BRUNO", "hound", 180, 110, 90, 90)] },
  { name: "THE JEALOUS VAULT", sub: "Pay one. Watch the rest reprice.", loot: [55, 65, 75, 85], ledger: 150,
    crates: [[200, 110, 90, 54], [390, 230, 110, 60], [560, 140, 80, 48]],
    wardens: [W("NILS", "patroller", 320, 90, 90, 130), W("ODILE", "auditor", 500, 300, 260, 60), W("CASIMIR", "bellringer", 250, 300, 20, 90), W("HILDA", "lantern", 600, 220, 230, 40), W("YURI", "gatekeeper", 612, 86, 180)] },
  { name: "HOUND KENNELS", sub: "Crates do not stop a nose.", loot: [60, 70, 80, 90, 100], ledger: 170,
    crates: [[180, 180, 100, 56], [400, 120, 90, 54], [520, 290, 90, 54]],
    wardens: [W("FANG", "hound", 280, 100, 90, 110), W("MOSS", "hound", 540, 200, 220, 90), W("ELKA", "patroller", 360, 320, 0, 130), W("ROMAN", "auditor", 470, 90, 200, 60), W("TILDA", "bellringer", 170, 320, 40, 80), W("OSKAR", "gatekeeper", 612, 86, 180)] },
  { name: "THE AUDIT CHAPEL", sub: "Three auditors. One coat. Do the maths.", loot: [70, 80, 90, 100, 110], ledger: 190,
    crates: [[230, 200, 110, 60], [480, 140, 90, 54], [130, 90, 80, 48]],
    wardens: [W("VERA", "auditor", 330, 110, 120, 80), W("SILAS", "auditor", 560, 300, 250, 60), W("NOOR", "auditor", 200, 320, 30, 70), W("BASIL", "lantern", 450, 230, 210, 50), W("INES", "patroller", 120, 200, 90, 90), W("PAVEL", "gatekeeper", 612, 86, 185)] },
  { name: "BELL TOWER YARD", sub: "Every bell in the city answers hers.", loot: [80, 90, 100, 110], ledger: 210,
    crates: [[260, 130, 100, 56], [470, 270, 100, 56], [150, 290, 80, 48]],
    wardens: [W("CORA", "bellringer", 380, 90, 110, 100), W("MARA VOSS", "captain", 560, 180, 220, 60), W("HUGO", "patroller", 240, 320, 0, 120), W("SASKIA", "lantern", 520, 330, 260, 40), W("PIP", "hound", 160, 110, 80, 90)] },
  { name: "VOSS & SONS, VAULT", sub: "Her price. Your purse. One door.", loot: [90, 110, 130, 150, 170], ledger: 300,
    crates: [[220, 170, 110, 60], [440, 110, 90, 54], [520, 290, 90, 54], [130, 300, 80, 48]],
    wardens: [W("MARA VOSS", "captain", 520, 110, 215, 60), W("VERA", "auditor", 380, 250, 230, 70), W("CORA", "bellringer", 250, 90, 100, 90), W("FANG", "hound", 300, 330, 0, 110), W("ORIN", "lantern", 610, 300, 250, 35)] },
];

export const COUNTS = {
  zones: ZONES.length,
  wardens: ZONES.reduce((n, z) => n + z.wardens.length, 0),
  kinds: Object.keys(KINDS).length,
  tools: TOOLS.length,
  stars: ZONES.length * 3,
  lootTotal: ZONES.reduce((n, z) => n + z.loot.reduce((a, b) => a + b, 0) + z.ledger, 0),
};

export const FOOTER = `${COUNTS.zones} YARDS · ${COUNTS.wardens} WARDENS · ${COUNTS.kinds} KINDS · ${COUNTS.tools} TOOLS · ${COUNTS.stars} STARS`;
