// Words for codes, as people read them.

export const ASSET_TYPE = { pipe: "Pipe", tank: "Tank", beam: "Beam", hull_plate: "Hull plate", bolt: "Bolt", structure: "Structure", other: "Other" } as const;
export const MATERIAL = { carbon_steel: "Carbon steel", low_alloy_steel: "Low-alloy steel", galvanised_steel: "Galvanised steel" } as const;
export const ENVIRONMENT = {
  atmospheric_rural: "Rural air",
  atmospheric_urban: "Urban air",
  atmospheric_industrial: "Industrial air",
  atmospheric_marine: "Marine air",
  immersed: "Immersed",
  buried: "Buried",
  indoor: "Indoor",
  other: "Other",
} as const;
export const SCALE = { anode_scale_card: "Anode scale card", ruler: "Ruler", tape_measure: "Tape measure", none: "No scale reference" } as const;
export const DEFECT = { rusting: "Rusting", pitting: "Pitting", suspected_cracking: "Suspected cracking", coating_breakdown: "Coating breakdown", other: "Other" } as const;
export const ESCALATION = {
  severity_s4: { title: "Critical severity", body: "Every S4 finding goes to a qualified inspector before anyone acts on it." },
  injury_risk: { title: "Failure could injure someone", body: "This asset is flagged as able to hurt people if it fails, so even a cosmetic finding goes to a human." },
  suspected_cui: { title: "Possible corrosion under insulation", body: "Insulation hides the steel. Only removing it shows what is underneath." },
  pressure_pitting_or_wall_loss: { title: "Pitting on pressure equipment", body: "Pressure-containing equipment with pitting needs thickness readings and an inspector's judgement." },
  suspected_cracking: { title: "Suspected cracking", body: "A linear feature may be a crack. Cracks are never graded from a photo." },
} as const;
