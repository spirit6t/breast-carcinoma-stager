export type Mode =
  | 'excision-DCIS'
  | 'excision-invasive'
  | 'biopsy-DCIS'
  | 'biopsy-invasive';

export interface Specimen {
  letter: string;
  designation: string;
  cpt: string | null;
  cptAddons?: string[];
  diagnosis: string;
}

export interface InvolvedMargin {
  side: string;
  extent?: string;
}

export interface IhcEntry {
  specimenLetter: string;
  block: string;
  antibody: string;
  finding: string;
  sentence: string;
}

export interface Nottingham {
  tubuleFormation: 1 | 2 | 3 | null;
  nuclearPleomorphism: 1 | 2 | 3 | null;
  mitoticCount: 1 | 2 | 3 | null;
  mitosesPer10HPF: number | null;
  fieldDiameterMm: number | null;
  totalScore: number | null;
  overallGrade: string | null;
}

export interface BiomarkerER {
  status: string | null;
  percentPositive: number | null;
  intensity: string | null;
  internalControl: string | null;
}

export interface BiomarkerHER2Ihc {
  score: string | null;
  interpretation: string | null;
}

export interface BiomarkerHER2Ish {
  performed: boolean | null;
  method: string | null;
  ratio: number | null;
  her2SignalsPerCell: number | null;
  cep17SignalsPerCell: number | null;
  interpretation: string | null;
}

export interface CaseData {
  version: number;
  mode: Mode;
  receivedDate: string | null;
  signoutDate: string | null;
  priorHistory: {
    previousBiopsyResult: string;
    previousBiopsyLocation: string;
    radiology: string;
    radiologicSizeMm: number | null;
    previousCarcinomaMarkers: string;
    clipType: string;
  };
  specimens: Specimen[];
  cap: {
    specimen: { procedure: string | null; laterality: string | null; integrity: string | null };
    tumor: {
      site: string[];
      histologicType: string | null;
      histologicTypeOther: string;
      sizeExtentMm: number | null;
      additionalDimMm: string | null;
      cannotDetermineSize: string;
      blocksWithDCIS: number | null;
      blocksExamined: number | null;
      architecturalPatterns: string[];
      nuclearGrade: string | null;
      necrosis: string | null;
      microcalcifications: string[];
      microcalcificationsOther: string;
      grossSizeMm: number | null;
      invasiveSizeMm: number | null;
      invasiveAdditionalDimMm: string | null;
      invasiveSizeCannotBeDetermined: string;
      focality: string | null;
      numberOfFoci: number | null;
      sizeOfLargestFocus: number | null;
      nottingham: Nottingham;
      lymphovascularInvasion: string | null;
      dermalLymphovascularInvasion: string | null;
      dcisAssociated: string | null;
      dcisExtentCategories: string[];
      dcisAdmixedPercent: string | null;
      dcisExtentOther: string;
      dcisExtentCannotDetermine: string;
      dcisExtentMm: number | null;
      dcisPercentage: string | null;
      dcisGrade: string | null;
      dcisArchitecturalPatterns: string[];
      dcisPatternOther: string;
      dcisNecrosis: string | null;
      dcisNecrosisCannotExclude: string;
      dcisComment: string;
      extensiveIntraductalComponent: boolean | null;
      skinInvolvement: string[];
      nippleInvolvement: string | null;
      chestWallInvolvement: string | null;
      treatmentEffect: string | null;
      treatmentEffectNodes: string | null;
    };
    margins: {
      status: string | null;
      distanceMm: number | null;
      closestMargins: string[];
      involvedMargins: InvolvedMargin[];
      invasiveStatus: string | null;
      invasiveAtInk: string[];
      invasiveLt1mm: string[];
      invasive1to2mm: string[];
      invasiveGt2mm: string[];
      invasiveOther: string;
      invasiveComment: string;
      dcisStatus: string | null;
      dcisAtInk: string[];
      dcisLt1mm: string[];
      dcis1to2mm: string[];
      dcisGt2mm: string[];
      dcisOther: string;
      dcisComment: string;
    };
    nodes: {
      status: string;
      allNegative: boolean | null;
      macroCount: number | string | null;
      microCount: number | string | null;
      itcCount: number | string | null;
      largestDepositMm: number | null;
      extranodalExtension: string | null;
      totalExamined: number | null;
      sentinelExamined: number | null;
      nSuffix: string[];
    };
    metastasis: { distantSites: string; pmCategory: string | null };
    stage: {
      ptCategory: string | null;
      pnCategory: string | null;
      pmCategory: string | null;
      yPrefix: boolean;
      rPrefix: boolean;
      mModifier: boolean;
    };
    additionalFindings: string;
    specialStudies: {
      erPrHer2Text: string;
      biomarkersSource: string | null;
      priorBiopsyAccession: string;
      er: BiomarkerER;
      pr: BiomarkerER;
      her2Ihc: BiomarkerHER2Ihc;
      her2Ish: BiomarkerHER2Ish;
      ki67Percent: number | null;
    };
  };
  ihc: IhcEntry[];
  reportText: string;
  updatedAt: string;
}

export interface EndometrialCaseData {
  version: number;
  organ: 'endometrium';
  mips?: Array<{ measureNumber: string; code: string; codeLabel: string }>;
  mode: string;
  receivedDate: string | null;
  signoutDate: string | null;
  priorHistory: { clinicalHistory: string; previousBiopsyResult: string; radiologicFindings: string };
  specimens: Specimen[];
  cap: {
    specimen: { procedure: string | null; integrity: string | null };
    tumor: {
      histologicType: string | null;
      histologicGrade: string | null;
      tumorSizeMm: number | null;
      myometrialInvasion: string | null;
      myometrialInvasionPercent: number | null;
      myometrialComment: string;
      adenomyosis: string | null;
      uterineSerosal: string | null;
      lowerUterineSegment: string | null;
      cervicalInvolvement: string | null;
      otherOrganInvolvement: string;
      peritonealWashings: string | null;
      lvi: string | null;
      lviFoci: number | null;
      fallopianTubes: string | null;
      ovaries: string | null;
      adnexalInvolvement: string | null;
    };
    margins: { status: string | null; distanceQualifier: string | null; closestMm: number | null; closestLocations: string[]; involvedLocations: string[] };
    nodes: {
      pelvis: { status: string | null; macroCount: number | null; microCount: number | null; itcCount: number | null; totalExamined: number | null; sentinelExamined: number | null; largestDepositMm: number | null; laterality: string[] };
      paraAortic: { status: string | null; macroCount: number | null; microCount: number | null; itcCount: number | null; totalExamined: number | null; sentinelExamined: number | null; largestDepositMm: number | null; laterality: string[] };
      nSuffix: string[];
    };
    metastasis: { sites: string[] };
    stage: { ptCategory: string | null; pnCategory: string | null; pmCategory: string | null; figoStage2009: string | null; figoStage2023: string | null; yPrefix: boolean; rPrefix: boolean };
    additionalFindings: string;
    specialStudies: { biomarkersSource: string | null; er: string | null; pr: string | null; mmr: string | null; p53: string | null; representativeBlock: string };
  };
  ihc: IhcEntry[];
  reportText: string;
  updatedAt: string;
}

export interface PathologySpecimen {
  letter: string;
  designation: string;
  specimenCategory: 'surgical' | 'cytology' | null;
  organ: string;
  grossDescription: string;
  diagnosisLine: string;
  diagnosisLines: string[];
  comment: string;
  commentSource: 'airtable' | 'ai' | 'manual' | null;
  markers: {
    status: 'pending' | 'available' | null;
    list: string[];     // e.g. ["ER", "PR", "HER2", "KI-67"]
    results: string;    // e.g. "ER POSITIVE (90%), PR POSITIVE, HER2 NEGATIVE (1+), KI-67 25%"
  } | null;
  mips: Array<{
    measureNumber: string;  // e.g. "491"
    code: string;           // e.g. "M1193"
    codeLabel: string;      // human-readable label
  }>;
  cpt: string | null;
  cptAddons: string[];
}

export interface PathologyCaseData {
  version: number;
  organ: 'pathology';
  mode: 'pathology';
  receivedDate: string | null;
  signoutDate: string | null;
  priorHistory: { clinicalHistory: string };
  specimens: PathologySpecimen[];
  ihc: IhcEntry[];
  caseComment: string;   // combined cytology comment rendered once at end of Final Diagnosis
  ihcModifier: string;  // '' = global billing; '-26' = professional component only
  reportText: string;
  updatedAt: string;
}

export interface ProstateBiopsySpecimen {
  letter:        string;
  designation:   string;
  location:      string;
  hasCarcinoma:  boolean | 'atypical' | null;
  histologicType:             string;
  gleasonPrimary:             number | null;
  gleasonSecondary:           number | null;
  gleasonScore:               number | null;
  gradeGroup:                 number | null;
  gradeGroupLabel:            string;
  pattern4Pct:                string;
  pattern4PctNumeric:         number | null;
  pattern5PctNumeric:         number | null;
  idc:                        string;
  idcIncorporatedIntoGrade:   string;
  cribriformGlands:           string;
  coresTotal:                 number | null;
  coresPositive:              number | null;
  corePctInvolvement:         number[];
  perineumralInvasion:        string | null;
  lvi:                        string | null;
  additionalFindings:         string[];
  pin4Performed:              boolean;
  pin4Block:                  string;
  pin4Result:                 string;
  mips: Array<{ measureNumber: string; code: string; codeLabel: string }>;
  cpt:                        string;
  cptAddons:                  string[];
}

export interface ProstateCaseData {
  version:     number;
  organ:       'prostate';
  mode:        'prostate-biopsy';
  receivedDate: string | null;
  procedure:   string[];
  specimens:   ProstateBiopsySpecimen[];
  periprosataticFatInvasion: string | null;
  seminalVesicleInvasion:    string | null;
  treatmentEffect:           string | null;
  caseComment:               string;
  reportText:  string;
  updatedAt:   string;
}

export interface LungCaseData {
  version: number;
  organ: 'lung';
  mode: 'lung-resection';
  receivedDate: string | null;
  resectionType: string | null;
  treatmentStatus: string;
  laterality: string | null;
  lobe: string | null;
  histologicType: string | null;
  histologicTypeOther: string;
  mucinous: boolean | null;
  lepidic: boolean | null;
  lepidic_predominant: boolean | null;
  histologicPatterns: string;
  histologicGrade: string | null;
  patternDetails: Record<string, number> | null;
  iaslcGradeLabel: string;
  iaslcGradeRationale: string;
  invasiveSizeCm: number | null;
  totalSizeCm: number | null;
  pleuralInvasion: string | null;
  stas: string | null;
  lvi: string | null;
  lviSubtypes: string[];
  adjacentStructureInvasion: boolean;
  adjacentStructures: string[];
  multifocal: boolean;
  multifocalNodules: Array<{ location: string; sizeCm: number; sameLobe: boolean }>;
  treatmentEffect: string;
  margins: {
    invasiveStatus: string | null;
    involvedMargins: string[];
    closestMargin: string;
    closestDistanceCm: number | null;
    nonInvasiveStatus: string | null;
  };
  nodes: {
    pnCategory: string | null;
    positiveStations: string[];
    examinedStations: string[];
    nodesPositive: number | null;
    nodesExamined: number | null;
    extranodalExtension: string | null;
    largestDepositMm: number | null;
  };
  metastasis: { pmCategory: string; sites: string[] };
  stage: {
    ptCategory: string | null;
    pnCategory: string | null;
    pmCategory: string | null;
    stageGroup: string | null;
    yPrefix: boolean;
    rPrefix: boolean;
    ptRationale: string;
    pnRationale: string;
  };
  additionalFindings: string[];
  specialStudies: {
    molecularPending: boolean;
    molecularMarkers: string[];
    ihcPerformed: boolean;
    ihcDescription: string;
  };
  primarySpecimenLetter: string;
  specimens: Array<{
    letter: string;
    designation: string;
    isPrimary: boolean;
    cpt: string;
    cptLabel: string;
    cptAddons: string[];
    diagnosisLines: string[];
    comment: string;
  }>;
  ihc: IhcEntry[];
  ihcModifier: string;
  mips: Array<{ measureNumber: string; code: string; codeLabel: string }>;
  caseComment: string;
  reportText: string;
  updatedAt: string;
}

export interface PlacentaComponentFinding {
  normal: boolean;
  line: string;
}

export interface PlacentaWeightPercentile {
  weeks: number;
  weightG: number;
  band: string | null;
  label: string;
  isSmall: boolean;
  isLarge: boolean;
  p10: number | null;
  p90: number | null;
  source: 'A-1' | 'A-2' | 'A-8' | null;
  outOfRange?: boolean;
}

export interface TwinPlacentaShare {
  cordClamps: number;
  pctOfDisc: number | null;
  weightG: number | null;
  cordVessels: number;
  findings: {
    cord: PlacentaComponentFinding;
    membranes: PlacentaComponentFinding;
    disc: PlacentaComponentFinding;
    villiDecidua: PlacentaComponentFinding;
  };
  additionalLines: string[];
}

export interface TwinPlacentaCaseData {
  version: number;
  organ: 'placenta';
  mode: 'placenta-twin';
  receivedDate: string | null;
  specimenDesignation: string;
  gestationalAgeWeeks: number | null;
  deliveryMethod: 'vaginal' | 'assisted_vaginal' | 'cesarean' | 'other' | null;
  deliveryMethodOther: string;
  clinicalHistory: string;
  chorionicity: 'DCDA' | 'MCDA' | 'MCMA' | null;
  fusedDisc: boolean;
  dividingMembrane: string;
  twinA: TwinPlacentaShare;
  twinB: TwinPlacentaShare;
  combinedWeightG: number | null;
  weightPercentile: PlacentaWeightPercentile | null;
  anastomoses: {
    aaCount: number | null;
    vvCount: number | null;
    avAtoB: number | null;
    avBtoA: number | null;
  };
  vascularEquatorPctA: number | null;
  vascularEquatorPctB: number | null;
  additionalDiagnosisLines: string[];
  caseComment: string;
  references: string[];
  cpt: string;
  reportText: string;
  updatedAt: string;
}

export interface PlacentaCaseData {
  version: number;
  organ: 'placenta';
  mode: 'placenta-singleton';
  receivedDate: string | null;
  specimenDesignation: string;
  gestationalAgeWeeks: number | null;
  deliveryMethod: 'vaginal' | 'assisted_vaginal' | 'cesarean' | 'other' | null;
  deliveryMethodOther: string;
  clinicalHistory: string;
  placentaWeightG: number | null;
  weightPercentile: PlacentaWeightPercentile | null;
  cordVessels: number;
  findings: {
    cord: PlacentaComponentFinding;
    membranes: PlacentaComponentFinding;
    disc: PlacentaComponentFinding;
    villiDecidua: PlacentaComponentFinding;
  };
  additionalDiagnosisLines: string[];
  caseComment: string;
  references: string[];
  cpt: string;
  reportText: string;
  updatedAt: string;
}

export interface KidneyCaseData {
  version: number;
  organ: 'kidney';
  mode: 'kidney-nephrectomy';
  receivedDate: string | null;
  signoutDate: string | null;
  specimens: Array<{
    letter: string;
    designation: string;
    diagnosisLines: string[];
    cpt: string;
    cptLabel: string;
    cptAddons: string[];
  }>;
  cap: {
    specimen: { procedure: string | null; laterality: string | null; procedureOther: string };
    tumor: {
      focality: string | null;
      multifocalCount: number | null;
      site: string[];
      siteOther: string;
      sizeCm: number | null;
      otherSizesCm: number[];
      sizeCannotBeDetermined: string;
      histologicType: string | null;
      histologicTypeOther: string;
      histologicGrade: string | null;
      tumorExtent: string[];
      rhabdoidFeatures: string | null;
      rhabdoidPct: number | null;
      sarcomatoidFeatures: string | null;
      sarcomatoidPct: number | null;
      necrosis: string | null;
      necrosisPct: number | null;
      lvi: string | null;
      tumorComment: string;
    };
    margins: { status: string | null; involvedLocations: string[]; involvedOther: string; marginComment: string };
    nodes: {
      status: string | null;
      nodesPositive: number | null;
      nodesExamined: number | null;
      sites: string[];
      largestDepositCm: number | null;
      extranodalExtension: string | null;
    };
    metastasis: { sites: string[] };
    stage: { ptCategory: string | null; pnCategory: string | null; pmCategory: string | null; tSuffix: string; yPrefix: boolean; rPrefix: boolean };
    additionalFindings: string;
    specialStudies: { ihcPerformed: boolean; ihcDescription: string; molecularPending: boolean; molecularMarkers: string[] };
  };
  caseComment: string;
  ihc: IhcEntry[];
  ihcModifier: string;
  _primaryCpt?: string;
  _primaryCptLabel?: string;
  reportText: string;
  updatedAt: string;
}

export interface ColonCaseData {
  version: number;
  organ: 'colon';
  mode: 'colon-resection';
  receivedDate: string | null;
  signoutDate: string | null;
  specimens: Specimen[];
  cap: {
    specimen: { procedure: string | null; procedureOther: string; mesorectumEval: string | null };
    tumor: {
      site: string[];
      rectalLocation: string | null;
      histologicType: string | null;
      histologicGrade: string | null;
      sizeCm: number | null;
      multiplePrimary: string | null;
      tumorExtent: string | null;
      submucosalInvasion: string | null;
      perforation: string | null;
      lvi: string[];
      pni: string | null;
      tumorBudding: string | null;
      polyp: string | null;
      treatmentEffect: string | null;
      tumorComment: string;
    };
    margins: {
      invasiveStatus: string | null;
      closestMargins: string[];
      closestDistanceCm: number | null;
      involvedMargins: string[];
      nonInvasiveStatus: string | null;
      nonInvasiveInvolvedMargins: string[];
      radialMarginCm: number | null;
      distalMarginCm: number | null;
      marginComment: string;
    };
    nodes: {
      status: string | null;
      nodesPositive: number | null;
      nodesExamined: number | null;
      tumorDeposits: string | null;
      tumorDepositCount: number | null;
      nodeComment: string;
    };
    metastasis: { sites: string[] };
    stage: { ptCategory: string | null; pnCategory: string | null; pmCategory: string | null; yPrefix: boolean; rPrefix: boolean; mModifier: boolean };
    additionalFindings: string[];
    specialStudies: { mmrPerformed: boolean; mmrResult: string | null; mmrPending: boolean; molecularPending: boolean; molecularMarkers: string[] };
  };
  caseComment: string;
  ihc: IhcEntry[];
  ihcModifier: string;
  reportText: string;
  updatedAt: string;
}

export interface OvaryCaseData {
  organ: 'ovary';
  createdAt: string;
  updatedAt: string;
  receivedDate?: string | null;
  reportText?: string;
  specimens: Array<{
    letter: string;
    designation: string;
    diagnosis?: string;
    cpt?: string | null;
    cptAddons?: string[];
  }>;
  cap: {
    specimen: {
      procedure: string | null;
      hysterectomyType: string | null;
      rightOvaryIntegrity: string | null;
      rightOvaryRuptureTime: string | null;
      leftOvaryIntegrity: string | null;
      leftOvaryRuptureTime: string | null;
      rightFTIntegrity: string | null;
      leftFTIntegrity: string | null;
      uterusIntegrity: string | null;
    };
    tumor: {
      site: string | null;
      sizeCm: number | null;
      histologicType: string | null;
      histologicGrade: string | null;
      ovarianSurfaceInvolvement: string | null;
      ftSurfaceInvolvement: string | null;
      otherOrganInvolvement: string[];
      largestExtrapelvicFocus: string | null;
      peritonealCytology: string | null;
      crs: string | null;
      implants: string | null;
      tumorComment: string | null;
    };
    nodes: {
      status: string | null;
      nodesPositive: number | null;
      nodesExamined: number | null;
      nodesGt10mm: number | null;
      nodesLe10mm: number | null;
      nodesItc: number | null;
      nodalSitesWithTumor: string[];
      largestDepositMm: string | null;
      largestDepositLocation: string | null;
      nodalSitesExamined: string[];
      nodeComment: string | null;
    };
    stage: {
      ptCategory: string | null;
      pnCategory: string | null;
      pmCategory: string | null;
      distantSitesStatus: string | null;
      distantSites: string[];
      figoStage: string | null;
      yPrefix: boolean;
      rPrefix: boolean;
    };
    specialStudies: {
      p53Status: string | null;
      p53Pending: boolean;
      additionalPending: string[];
    };
    additionalFindings: string[];
    uterineFindings: {
      cervix: string;
      endometrium: string;
      myometrium: string;
      fallopianTube: string | null;
      serosa: string;
    } | null;
  };
  caseComment: string | null;
}

export interface ProstateResectionCaseData {
  organ: 'prostate-resection';
  createdAt: string;
  updatedAt: string;
  receivedDate?: string | null;
  reportText?: string;
  specimens: Array<{
    letter: string;
    designation: string;
    cpt: string | null;
    cptAddons: string[];
    isPrimary: boolean;
    diagnosisLines: string | null;
  }>;
  cap: {
    specimen: {
      procedure: string | null;
      prostateWeightG: number | null;
      prostateSizeCm: string | null;
    };
    tumor: {
      histologicTypes: string[];
      gleasonPrimary: number | null;
      gleasonSecondary: number | null;
      gleasonScore: number | null;
      gradeGroup: number | null;
      gradeGroupLabel: string | null;
      minorTertiaryPattern5: string | null;
      pattern4Pct: string | null;
      idc: string | null;
      idcIncorporatedIntoGrade: string | null;
      cribriformGlands: string | null;
      treatmentEffect: string[];
      epe: string | null;
      epeLocations: string[];
      bladderNeckInvasion: string | null;
      seminalVesicleInvasion: string | null;
      lvi: string | null;
      perineumralInvasion: string | null;
    };
    quantitation: {
      tumorPctInvolved: string | null;
      dominantNoduleMm: number | null;
      dominantNoduleLocation: string | null;
    };
    margins: {
      status: string | null;
      marginsInvolved: string[];
      marginLinearMm: string | null;
      marginFocality: string | null;
      gleassonPatternAtMargin: number[];
      marginInAreaOfEpe: string | null;
    };
    nodes: {
      status: string | null;
      nodesPositive: number | null;
      nodesExamined: number | null;
      nodalSitesWithTumor: string[];
      extranodalExtension: string | null;
      nodeComment: string | null;
    };
    stage: {
      ptCategory: string | null;
      pnCategory: string | null;
      pmCategory: string | null;
      distantSitesStatus: string | null;
      distantSites: string[];
      yPrefix: boolean;
      rPrefix: boolean;
    };
    additionalFindings: string[];
  };
  caseComment: string | null;
}

export interface AppendixNetCaseData {
  version: number;
  organ: 'appendix-net';
  receivedDate: string | null;
  specimens: Array<{
    letter: string;
    designation: string;
    diagnosis?: string;
    isPrimary?: boolean;
    cpt?: string;
    cptAddons?: string[];
  }>;
  cap: {
    specimen: { procedure: string | null; procedureOther: string };
    tumor: {
      site: string | null;
      siteOther: string;
      grade: 'G1' | 'G2' | 'G3' | 'GX' | null;
      mitoticRate: number | null;
      mitoticRateCategory: string | null;
      ki67Pct: number | null;
      ki67Category: string | null;
      sizeCm: number | null;
      tumorExtent: string | null;
      lvi: string | null;
      pni: string | null;
      tumorComment: string;
    };
    margins: {
      status: string | null;
      closestMargins: string[];
      closestDistanceCm: number | null;
      involvedMargins: string[];
      marginComment: string;
    };
    nodes: {
      status: string | null;
      nodesPositive: number | null;
      nodesExamined: number | null;
      nodeComment: string;
    };
    metastasis: { sites: string[] };
    stage: {
      ptCategory: string | null;
      pnCategory: string | null;
      pmCategory: string | null;
      yPrefix: boolean;
      rPrefix: boolean;
      mModifier: boolean;
    };
    additionalFindings: string[];
  };
  caseComment: string;
  ihc: Array<{ antibody: string; result: string; clone?: string; percentage?: string; intensity?: string }>;
  ihcModifier: string;
  reportText: string;
  updatedAt: string;
}

export type AnyCase = CaseData | EndometrialCaseData | PathologyCaseData | ProstateCaseData | LungCaseData | PlacentaCaseData | TwinPlacentaCaseData | KidneyCaseData | ColonCaseData | OvaryCaseData | ProstateResectionCaseData | AppendixNetCaseData;

export interface Settings {
  provider: 'anthropic' | 'openai';
  claudeApiKey: string;
  openaiApiKey: string;
  claudeModel: string;
  openaiModel: string;
}

