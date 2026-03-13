import { WoundType } from '../types';

export const woundTypes: WoundType[] = [
  {
    id: 'clean',
    name: 'Clean Wound',
    category: 'classification',
    definition: 'A surgical wound made under sterile conditions with no entry into the respiratory, gastrointestinal, or genitourinary tract.',
    examples: ['Hernia repair', 'Thyroidectomy', 'Joint replacement'],
    healingTime: '7-14 days',
    normalAppearance: 'Minimal redness along incision line, no swelling after 48 hours',
    dangerSigns: ['Increasing redness', 'Warmth', 'Swelling after day 3', 'Any discharge'],
    careSteps: ['Keep dry', 'Simple dressing', 'No antibiotics unless prescribed'],
    imageUrl: '/images/wounds/Clean Wound.png'
  },
  {
    id: 'clean-contaminated',
    name: 'Clean-Contaminated',
    category: 'classification',
    definition: 'Surgical wounds entering the respiratory, GI, or genitourinary tract under controlled conditions without unusual contamination.',
    examples: ['Appendectomy', 'Cholecystectomy', 'Cesarean section'],
    healingTime: '10-21 days',
    normalAppearance: 'Slight redness, minimal clear drainage first 24-48 hours',
    dangerSigns: ['Yellow/green discharge', 'Fever', 'Increasing pain after day 2'],
    careSteps: ['Clean with saline', 'Change dressing daily', 'Monitor for signs of infection'],
    imageUrl: '/images/wounds/Clean-Contaminated Wound.png'
  },
  {
    id: 'contaminated',
    name: 'Contaminated',
    category: 'classification',
    definition: 'Fresh open wounds, operations with major breaks in sterile technique, or gross spillage from the GI tract.',
    examples: ['Trauma wounds', 'Bowel surgery with spillage', 'Bite wounds'],
    healingTime: '21-42 days',
    normalAppearance: 'May have controlled redness, granulation tissue forming',
    dangerSigns: ['Spreading redness', 'Foul odor', 'Fever', 'Green discharge'],
    careSteps: ['Daily saline wash', 'Antiseptic application', 'Watch for discharge', 'May require antibiotics'],
    imageUrl: '/images/wounds/contaminated.jpg'
  },
  {
    id: 'infected',
    name: 'Infected',
    category: 'classification',
    definition: 'Wounds with clinical infection present, including old traumatic wounds with devitalized tissue.',
    examples: ['Abscess drainage', 'Perforated viscus', 'Old trauma wounds'],
    healingTime: '42-90+ days',
    normalAppearance: 'Gradual reduction in redness, healthy granulation tissue',
    dangerSigns: ['Worsening despite treatment', 'Systemic symptoms', 'Necrotic tissue'],
    careSteps: ['Do not self-treat', 'Visit doctor immediately', 'Antibiotics mandatory', 'May need debridement'],
    imageUrl: '/images/wounds/infected Wound.jpeg'
  },
  {
    id: 'post-surgical-incisions',
    name: 'Post-Surgical Incisions',
    subtitle: 'Clean, closed with sutures/staples',
    category: 'type',
    definition: 'A clean cut made intentionally by a surgeon during a medical procedure, typically closed tightly using sutures, surgical staples, tissue glue, or Steri-Strips to promote proper healing and minimize scarring.',
    examples: [],
    healingTime: '10-14 days',
    normalAppearance: 'Clean, straight incision line\nEdges approximated with sutures or staples\nMinimal drainage expected\nSlight redness at edges is normal',
    dangerSigns: ['Separation of wound edges', 'Increasing pain after day 3', 'Foul odor or pus', 'Fever above 100.4°F'],
    careSteps: ['Keep dry for first 24-48 hours', 'Clean with mild soap after 48h', 'Watch for increasing redness or warmth', 'Avoid submerging in water until healed', 'Support incision when coughing or moving'],
    importantNotes: 'Most common surgical wound type. Typically heals by primary intention with minimal scarring when properly cared for. Sutures/staples usually removed 7-14 days depending on location.',
    imageUrl: '/images/wounds/WhatsApp Image 2026-03-11 at 12.24.43 PM.jpeg'
  },
  {
    id: 'cesarean-section',
    name: 'Cesarean Section Wounds',
    subtitle: 'Abdominal incision care',
    category: 'type',
    definition: 'A surgical incision made through the mother\'s abdomen and uterus to deliver a baby. The wound involves multiple layers of tissue including skin, fat, muscle, and the uterine wall.',
    examples: [],
    healingTime: '4-6 weeks',
    normalAppearance: 'Horizontal or vertical abdominal incision\nMultiple tissue layers involved\nMay have internal and external sutures\nNumbness around incision is common',
    dangerSigns: ['Wound separation or opening', 'Heavy bleeding or discharge', 'Severe abdominal pain', 'Signs of infection'],
    careSteps: ['Support abdomen when standing/sitting', 'Avoid lifting anything heavier than baby', 'Keep incision clean and dry', 'Wear loose, breathable clothing', 'Use pillow for support when nursing'],
    importantNotes: 'Recovery involves both external wound healing and internal tissue repair. Full recovery typically takes 6-8 weeks. Avoid strenuous activity for at least 6 weeks. Scar may remain numb for months.',
    imageUrl: '/images/wounds/Cesarean Section Wound.jpeg'
  },
  {
    id: 'orthopedic-surgery',
    name: 'Orthopedic Surgery Wounds',
    subtitle: 'Joint replacement, fracture repair',
    category: 'type',
    definition: 'Wounds resulting from surgical procedures on the musculoskeletal system, including bone fracture repairs, joint replacements (knee, hip), spinal surgeries, or ligament reconstructions.',
    examples: [],
    healingTime: '2-3 weeks (surface)',
    normalAppearance: 'Often over joints or long bones\nMay have surgical drains initially\nSwelling is expected\nLimited mobility during healing',
    dangerSigns: ['Increasing pain or swelling', 'Calf pain or swelling (DVT risk)', 'Numbness or tingling', 'Inability to move joint'],
    careSteps: ['Elevate affected limb above heart level', 'Apply ice as directed (20 min on/off)', 'Follow physical therapy instructions', 'Monitor for deep vein thrombosis signs', 'Keep dressing clean and dry'],
    importantNotes: 'Deep tissue healing continues for 6-12 months. Surface wound heals in 2-3 weeks, but bone/joint healing takes much longer. Follow weight-bearing restrictions carefully to prevent complications.',
    imageUrl: '/images/wounds/knee-replacement.jpg'
  },
  {
    id: 'cardiac-surgery',
    name: 'Cardiac Surgery Wounds',
    subtitle: 'Chest incisions (sternotomy)',
    category: 'type',
    definition: 'Deep surgical incisions required to access the heart or major blood vessels. The most common is a median sternotomy where the breastbone (sternum) is divided and later wired back together.',
    examples: [],
    healingTime: '6-8 weeks',
    normalAppearance: 'Vertical chest incision (sternotomy)\nSternum wired together internally\nSignificant depth (bone + tissue)\nClicking or popping sensations may occur',
    dangerSigns: ['Sternal instability or movement', 'Chest pain or pressure', 'Shortness of breath', 'Irregular heartbeat'],
    careSteps: ['Support chest with pillow when coughing', 'Avoid pushing/pulling with arms', 'No lifting over 5-10 lbs for 6-8 weeks', 'Sleep on back or side with pillow support', 'Attend cardiac rehabilitation'],
    importantNotes: 'Sternum takes 6-8 weeks to heal fully. Avoid activities that stress the chest (pushing, pulling, lifting). Sternal precautions must be followed strictly to prevent dehiscence. Full recovery may take 3-6 months.',
    imageUrl: '/images/wounds/Extended-sternotomy.png'
  },
  {
    id: 'abdominal-surgery',
    name: 'Abdominal Surgery Wounds',
    subtitle: 'Laparoscopic vs open procedures',
    category: 'type',
    definition: 'Wounds from procedures involving the abdominal cavity. These can be minimally invasive (multiple small "keyhole" incisions for laparoscopy) or a larger, open single incision (laparotomy).',
    examples: [],
    healingTime: '2-6 weeks',
    normalAppearance: 'Laparoscopic: Multiple small incisions\nOpen: Single larger incision\nInternal healing takes longer than external\nBloating and gas common',
    dangerSigns: ['Severe abdominal pain', 'Distension or hardness', 'No bowel movement for 3+ days', 'Vomiting or inability to eat'],
    careSteps: ['Walk regularly to prevent complications', 'Avoid heavy lifting (10+ lbs) for 4-6 weeks', 'Eat small, frequent meals', 'Monitor bowel function', 'Support abdomen when moving'],
    importantNotes: 'Laparoscopic wounds heal faster (2-3 weeks) than open procedures (4-6 weeks). Internal adhesions may form. Avoid straining during bowel movements. Resume normal diet gradually as tolerated.',
    imageUrl: '/images/wounds/Screenshot 2026-03-11 122810.png'
  }
];

export const healingStages = [
  {
    stage: 'hemostasis',
    name: 'Hemostasis',
    level: 1,
    icon: '🩸',
    description: 'Immediate response - blood clotting and wound sealing (0-4 hours)',
    care: 'Compression, sterile cover, stop bleeding',
    appearance: 'Fresh wound, active or recent bleeding, clot forming'
  },
  {
    stage: 'inflammatory',
    name: 'Inflammatory',
    level: 2,
    icon: '🔥',
    description: 'Body fights infection, brings healing cells (1-4 days)',
    care: 'Clean daily, pain control, watch for infection signs',
    appearance: 'Redness, warmth, swelling, possible clear drainage'
  },
  {
    stage: 'proliferative',
    name: 'Proliferative',
    level: 3,
    icon: '🌱',
    description: 'New tissue formation, wound filling (4-21 days)',
    care: 'Protein diet, moist dressing, protect new tissue',
    appearance: 'Pink/red granulation tissue, wound edges contracting'
  },
  {
    stage: 'maturation',
    name: 'Maturation',
    level: 4,
    icon: '✨',
    description: 'Scar strengthening and remodeling (21 days - 2 years)',
    care: 'Scar gel application, sunscreen, gentle massage',
    appearance: 'Scar forming, pink then fading to white/pale'
  }
];

export const careMatrix = [
  { stage: 'Hemostasis', care: 'Compression, sterile cover' },
  { stage: 'Inflammatory', care: 'Clean daily, pain control' },
  { stage: 'Proliferative', care: 'Protein diet, moist dressing' },
  { stage: 'Maturation', care: 'Scar gel, sunscreen' }
];

export const visualCategories = [
  {
    id: 'normal',
    name: 'Normal Healing',
    label: 'Normal',
    color: '#27AE60',
    description: 'Healthy healing progression',
    images: [
      { day: 'Day 1', description: 'Fresh incision, slight redness around edges, clean suture line', imageUrl: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 3', description: 'Mild swelling subsiding, edges intact, minimal bruising', imageUrl: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 5', description: 'Redness fading, no discharge, healthy pink tissue', imageUrl: 'https://images.unsplash.com/photo-1581595220892-b0739db3ba8c?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 7', description: 'Sutures ready for removal, well-approximated edges', imageUrl: 'https://images.unsplash.com/photo-1516574187841-cb9cc2ca948b?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 14', description: 'Healing line visible, new tissue formation complete', imageUrl: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 30', description: 'Mature scar forming, flat and fading to pink', imageUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=400&h=400&fit=crop&auto=format' }
    ]
  },
  {
    id: 'delayed',
    name: 'Delayed Healing',
    label: 'Warning',
    color: '#F2994A',
    description: 'Slower than expected progress',
    images: [
      { day: 'Day 3', description: 'Excessive swelling persists, prolonged inflammation', imageUrl: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 7', description: 'Wound edges not closing properly, gap visible', imageUrl: 'https://images.unsplash.com/photo-1551601651-2a8555f1a136?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 10', description: 'Minimal granulation tissue, pale wound bed', imageUrl: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 14', description: 'Still inflamed, persistent redness around margins', imageUrl: 'https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 21', description: 'Partial healing only, wound still open in areas', imageUrl: 'https://images.unsplash.com/photo-1631815588090-d4bfec5b1ccb?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 30', description: 'May need intervention, consider specialist consult', imageUrl: 'https://images.unsplash.com/photo-1584515933487-779824d29309?w=400&h=400&fit=crop&auto=format' }
    ]
  },
  {
    id: 'infected',
    name: 'Infected',
    label: 'Infected',
    color: '#EB5757',
    description: 'Signs of wound infection',
    images: [
      { day: 'Day 2', description: 'Increasing redness spreading beyond wound edges', imageUrl: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 3', description: 'Purulent discharge present, yellow-green color', imageUrl: 'https://images.unsplash.com/photo-1581093458791-9f3c3250a8b0?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 5', description: 'Wound breakdown, tissue necrosis beginning', imageUrl: 'https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 7', description: 'Spreading cellulitis, increased warmth and pain', imageUrl: 'https://images.unsplash.com/photo-1551190822-a9333d879b1f?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 10', description: 'Requires antibiotic treatment, wound culture needed', imageUrl: 'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 14', description: 'Healing with intervention, infection controlled', imageUrl: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400&h=400&fit=crop&auto=format' }
    ]
  },
  {
    id: 'critical',
    name: 'Critical',
    label: 'Critical',
    color: '#9B2C2C',
    description: 'Requires immediate medical attention',
    images: [
      { day: 'Acute', description: 'Severe infection signs, systemic illness present', imageUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 2', description: 'Tissue necrosis visible, black/grey discoloration', imageUrl: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 3', description: 'Systemic symptoms: fever, chills, malaise', imageUrl: 'https://images.unsplash.com/photo-1504813184591-01572f98c85f?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 5', description: 'Wound dehiscence, complete separation of edges', imageUrl: 'https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=400&h=400&fit=crop&auto=format' },
      { day: 'Day 7', description: 'Requires surgical intervention, debridement needed', imageUrl: 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=400&h=400&fit=crop&auto=format' },
      { day: 'Recovery', description: 'Post-intervention healing, close monitoring required', imageUrl: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=400&h=400&fit=crop&auto=format' }
    ]
  }
];

export const dailyCareTips = [
  "Keep your wound clean and dry unless otherwise instructed",
  "Change dressings at least once daily or when wet/soiled",
  "Wash hands before and after touching your wound",
  "Eat protein-rich foods to support healing",
  "Stay hydrated - aim for 8 glasses of water daily",
  "Avoid smoking - it significantly delays wound healing",
  "Get adequate rest - healing requires energy",
  "Watch for signs of infection: increased redness, warmth, swelling",
  "Take prescribed medications as directed",
  "Attend all follow-up appointments"
];

export const chatResponses: Record<string, string> = {
  'normal': "Based on typical healing patterns, what you're describing sounds within normal range for post-surgical healing. However, always trust your instincts - if something feels wrong, contact your healthcare provider.",
  'bathe': "Generally, you should keep surgical wounds dry for 24-48 hours. After that, brief showers are usually okay, but avoid soaking in baths, pools, or hot tubs until fully healed. Always pat dry gently and apply fresh dressing. Check with your surgeon for specific instructions.",
  'stitches': "Suture removal timing depends on the wound location: Face: 5-7 days, Scalp: 7-10 days, Body: 10-14 days, Joints: 14+ days. Your surgeon will advise based on your specific procedure. Never remove stitches yourself.",
  'default': "I understand your concern. For specific medical advice, please consult your healthcare provider. I can provide general wound care guidance based on clinical guidelines."
};
