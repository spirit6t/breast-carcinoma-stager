export function createEmptyAppendixNetCase() {
  return {
    version: 1,
    organ: 'appendix-net',
    receivedDate: null,
    specimens: [],
    cap: {
      specimen: {
        procedure: null,
        procedureOther: '',
      },
      tumor: {
        site: null,
        siteOther: '',
        grade: null,           // 'G1' | 'G2' | 'G3' | 'GX'
        mitoticRate: null,     // number per 2mm²
        mitoticRateCategory: null, // '<2' | '2-20' | '>20' | 'not applicable'
        ki67Pct: null,         // number
        ki67Category: null,    // '<3' | '3-20' | '>20' | 'not applicable'
        sizeCm: null,
        tumorExtent: null,
        lvi: null,             // 'Not identified' | 'Present' | 'Cannot be determined'
        pni: null,             // optional
        tumorComment: '',
      },
      margins: {
        status: null,          // 'All margins negative' | 'Tumor present at margin' | 'Cannot be determined'
        closestMargins: [],
        closestDistanceCm: null,
        involvedMargins: [],
        marginComment: '',
      },
      nodes: {
        status: null,          // 'Not applicable' | 'All negative' | 'Tumor present'
        nodesPositive: null,
        nodesExamined: null,
        nodeComment: '',
      },
      metastasis: {
        sites: [],             // ['Liver','Lung','Ovary','Nonregional lymph node(s)','Peritoneum','Bone','Other']
      },
      stage: {
        ptCategory: null,
        pnCategory: null,
        pmCategory: null,
        yPrefix: false,
        rPrefix: false,
        mModifier: false,
      },
      additionalFindings: [],  // 'Tumor necrosis' | 'Acute appendicitis' | 'Other: ...'
    },
    caseComment: '',
    ihc: [],
    ihcModifier: '',
    reportText: '',
    updatedAt: new Date().toISOString(),
  };
}

// Auto-compute pT from tumor size and extent (AJCC v9)
export function computeAppendixNetPT(sizeCm, tumorExtent) {
  const ext = (tumorExtent || '').toLowerCase();

  // Extent overrides size for T3/T4
  if (ext.includes('perforate') || ext.includes('visceral peritoneum') ||
      ext.includes('adjacent organ') || ext.includes('adjacent structure') ||
      ext.includes('abdominal wall') || ext.includes('skeletal muscle')) {
    return 'pT4';
  }
  if (ext.includes('subserosa') || ext.includes('mesoappendix') ||
      ext.includes('without involvement of visceral peritoneum')) {
    return 'pT3';
  }
  if (ext.includes('no evidence')) return 'pT0';

  // Size-based staging
  if (sizeCm != null) {
    const s = Number(sizeCm);
    if (s <= 2) return 'pT1';
    if (s <= 4) return 'pT2';
    return 'pT3';
  }

  return null;
}

// Auto-compute pN
export function computeAppendixNetPN(status, nodesPositive) {
  if (!status || /not applicable/i.test(status)) return null;
  if (/all.*negative/i.test(status) || Number(nodesPositive) === 0) return 'pN0';
  if (Number(nodesPositive) > 0 || /tumor present/i.test(status)) return 'pN1';
  return null;
}

// Auto-assign grade from mitotic rate and Ki-67
export function computeNetGrade(mitoticRate, ki67Pct) {
  const mr = Number(mitoticRate);
  const ki = Number(ki67Pct);
  let gradeByMitosis = null;
  let gradeByKi67 = null;

  if (!isNaN(mr)) {
    if (mr < 2) gradeByMitosis = 'G1';
    else if (mr <= 20) gradeByMitosis = 'G2';
    else gradeByMitosis = 'G3';
  }
  if (!isNaN(ki)) {
    if (ki < 3) gradeByKi67 = 'G1';
    else if (ki <= 20) gradeByKi67 = 'G2';
    else gradeByKi67 = 'G3';
  }

  // Assign higher grade if both present
  const grades = [gradeByMitosis, gradeByKi67].filter(Boolean);
  if (!grades.length) return null;
  if (grades.includes('G3')) return 'G3';
  if (grades.includes('G2')) return 'G2';
  return 'G1';
}
