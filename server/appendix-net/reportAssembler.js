/**
 * Report assembler for appendiceal well-differentiated NET.
 * CAP Protocol v5.0.0.0 (December 2023) — AJCC v9.
 * Pure function — no side effects.
 */

function up(s) { return s ? String(s).toUpperCase() : ''; }
function norm(s) { return s ? String(s).replace(/\\n/g, '\n').replace(/\\t/g, '\t') : ''; }

// ─── Main diagnosis line builder ──────────────────────────────────────────────

function gradeLabel(grade) {
  if (!grade) return '';
  const g = grade.toUpperCase();
  if (g === 'G1') return 'GRADE 1 (G1), WELL-DIFFERENTIATED';
  if (g === 'G2') return 'GRADE 2 (G2), WELL-DIFFERENTIATED';
  if (g === 'G3') return 'GRADE 3 (G3), WELL-DIFFERENTIATED';
  if (g === 'GX') return 'GRADE CANNOT BE ASSESSED (GX)';
  return up(grade);
}

function buildPrimaryDxLine(t) {
  const gradePart = t.grade ? `, ${gradeLabel(t.grade)}` : '';
  const sizePart  = t.sizeCm != null ? `, ${t.sizeCm} CM` : '';
  return `WELL-DIFFERENTIATED NEUROENDOCRINE TUMOR (NET)${gradePart}${sizePart}`;
}

function buildExtentLine(t) {
  if (!t.tumorExtent) return null;
  const e = t.tumorExtent.toLowerCase();
  if (e.includes('lamina propria')) return 'TUMOR INVADES THE LAMINA PROPRIA';
  if (e.includes('submucosa')) return 'TUMOR INVADES THE SUBMUCOSA';
  if (e.includes('muscularis propria')) return 'TUMOR INVADES THE MUSCULARIS PROPRIA';
  if (e.includes('subserosa') || e.includes('mesoappendix')) return 'TUMOR INVADES THE SUBSEROSA/MESOAPPENDIX WITHOUT INVOLVEMENT OF VISCERAL PERITONEUM';
  if (e.includes('perforate') || e.includes('visceral peritoneum')) return 'TUMOR PERFORATES THE VISCERAL PERITONEUM (SEROSA)';
  if (e.includes('adjacent organ') || e.includes('adjacent structure')) return up(norm(t.tumorExtent));
  if (e.includes('no evidence')) return 'NO EVIDENCE OF PRIMARY TUMOR';
  return up(norm(t.tumorExtent));
}

function buildMarginLine(m) {
  if (!m.status) return null;
  if (/all margins negative/i.test(m.status) || /negative/i.test(m.status)) {
    const margins = m.closestMargins && m.closestMargins.length
      ? m.closestMargins.map(x => x.toUpperCase())
      : ['PROXIMAL', 'RADIAL'];
    return `ALL RESECTION MARGINS (${margins.join(', ')}) NEGATIVE FOR TUMOR`;
  }
  if (/present at margin/i.test(m.status) || /positive/i.test(m.status)) {
    const inv = (m.involvedMargins || []).map(x => x.toUpperCase());
    return inv.length
      ? `${inv.join(', ')} MARGIN${inv.length > 1 ? 'S' : ''} POSITIVE FOR TUMOR`
      : 'RESECTION MARGIN(S) POSITIVE FOR TUMOR';
  }
  if (/cannot be determined/i.test(m.status)) return 'MARGIN STATUS CANNOT BE DETERMINED';
  return null;
}

const ONES = ['ZERO','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE',
              'TEN','ELEVEN','TWELVE','THIRTEEN','FOURTEEN','FIFTEEN','SIXTEEN',
              'SEVENTEEN','EIGHTEEN','NINETEEN'];
const TENS = ['','','TWENTY','THIRTY','FORTY','FIFTY','SIXTY','SEVENTY','EIGHTY','NINETY'];
function numToWords(n) {
  n = Number(n) || 0;
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10), o = n % 10;
  return o === 0 ? TENS[t] : `${TENS[t]}-${ONES[o]}`;
}

function buildNodeLine(n) {
  if (!n.status || /not applicable/i.test(n.status)) return null;
  const pos  = Number(n.nodesPositive) || 0;
  const exam = Number(n.nodesExamined) || 0;
  if (/all.*negative/i.test(n.status) || pos === 0) {
    return `ALL ${exam > 0 ? numToWords(exam) + ' ' : ''}LYMPH NODES NEGATIVE FOR TUMOR (0/${exam || '?'})`;
  }
  return `${numToWords(pos)} OUT OF ${numToWords(exam)} LYMPH NODES POSITIVE FOR TUMOR (${pos}/${exam})`;
}

function buildFinalDiagnosis(caseData) {
  const specimens = (caseData.specimens || []).slice().sort((a, b) => a.letter.localeCompare(b.letter));
  const t   = caseData.cap.tumor;
  const m   = caseData.cap.margins;
  const n   = caseData.cap.nodes;
  const stg = caseData.cap.stage;
  const lines = [];

  for (const spec of specimens) {
    lines.push(`${spec.letter}. ${up(spec.designation || '')}`);

    if (spec.diagnosis) {
      lines.push(`      -     ${up(norm(spec.diagnosis))}`);
    } else {
      lines.push(`      -     ${buildPrimaryDxLine(t)}`);

      const extLine = buildExtentLine(t);
      if (extLine) lines.push(`      -     ${extLine}`);

      const marginLine = buildMarginLine(m);
      if (marginLine) lines.push(`      -     ${marginLine}`);

      const nodeLine = buildNodeLine(n);
      if (nodeLine) lines.push(`      -     ${nodeLine}`);

      const stageParts = [stg.ptCategory, stg.pnCategory, stg.pmCategory].filter(Boolean);
      if (stageParts.length) {
        const pfx = [stg.yPrefix && 'y', stg.rPrefix && 'r'].filter(Boolean).join('');
        lines.push(`      -     PATHOLOGIC STAGE ${pfx}${stageParts.join(' ')}`);
      }

      lines.push('      -     SEE CASE SUMMARY FOR TUMOR CHARACTERISTICS');
    }
    lines.push('');
  }

  return lines.join('\n').trimEnd();
}

// ─── CAP Synoptic ─────────────────────────────────────────────────────────────

function pTExplanation(pt) {
  const map = {
    'pT0':  'No evidence of primary tumor',
    'pT1':  'Tumor ≤2 cm in greatest dimension',
    'pT2':  'Tumor >2 cm but ≤4 cm in greatest dimension',
    'pT3':  'Tumor >4 cm, or subserosal invasion, or mesoappendix involvement',
    'pT4':  'Tumor perforates the visceral peritoneum, or directly invades other adjacent organs or structures',
  };
  return map[pt] || '';
}

function pNExplanation(pn, nodesPos, nodesExam) {
  if (pn === 'pN0') return `No regional lymph node metastasis (0/${nodesExam || '?'})`;
  if (pn === 'pN1') return `Regional lymph node metastasis (${nodesPos || '?'}/${nodesExam || '?'})`;
  return '';
}

function renderCapSynoptic(caseData) {
  const cap = caseData.cap;
  const sp  = cap.specimen;
  const t   = cap.tumor;
  const m   = cap.margins;
  const n   = cap.nodes;
  const stg = cap.stage;
  const add = [];

  function line(label, value) {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) return;
    add.push(`${label}: ${value}`);
  }

  add.push('APPENDIX NEUROENDOCRINE TUMOR: EXCISION');
  add.push('(CAP Protocol v5.0.0.0 — AJCC v9)');
  add.push('');

  add.push('SPECIMEN');
  line('Procedure', sp.procedure === 'Other (specify)' ? `Other: ${sp.procedureOther}` : sp.procedure);
  add.push('');

  add.push('TUMOR');
  const siteStr = t.site
    ? (t.site.includes('Other') && t.siteOther ? `Other: ${t.siteOther}` : t.site)
    : 'Not specified';
  line('Tumor Site', siteStr);

  // Grade line
  if (t.grade) {
    const gLabel = {
      G1: 'G1, well-differentiated neuroendocrine tumor',
      G2: 'G2, well-differentiated neuroendocrine tumor',
      G3: 'G3, well-differentiated neuroendocrine tumor',
      GX: 'GX, grade cannot be assessed',
    }[t.grade] || t.grade;
    line('Histologic Type and Grade', gLabel);
  }

  // Mitotic rate
  if (t.mitoticRate != null) {
    line('Mitotic Rate', `${t.mitoticRate} mitoses per 2 mm²`);
  } else if (t.mitoticRateCategory && !/not applicable/i.test(t.mitoticRateCategory)) {
    line('Mitotic Rate', `${t.mitoticRateCategory} mitoses per 2 mm²`);
  } else if (t.mitoticRateCategory) {
    line('Mitotic Rate', 'Not applicable (Ki-67 labeling index is reported)');
  }

  // Ki-67
  if (t.ki67Pct != null) {
    line('Ki-67 Labeling Index', `${t.ki67Pct}%`);
  } else if (t.ki67Category && !/not applicable/i.test(t.ki67Category)) {
    line('Ki-67 Labeling Index', `${t.ki67Category}`);
  } else if (t.ki67Category) {
    line('Ki-67 Labeling Index', 'Not applicable (mitotic rate is reported)');
  }

  if (t.sizeCm != null) line('Tumor Size', `${t.sizeCm} cm`);
  line('Tumor Extent', t.tumorExtent);
  line('Lymphatic and/or Vascular Invasion', t.lvi);
  if (t.pni) line('Perineural Invasion', t.pni);
  if (t.tumorComment?.trim()) line('Tumor Comment', t.tumorComment.trim());
  add.push('');

  add.push('MARGINS');
  if (m.status) {
    add.push(`Margin Status: ${m.status}`);
    if (/negative/i.test(m.status)) {
      if (m.closestMargins?.length) line('Closest Margin(s)', m.closestMargins.join(', '));
      if (m.closestDistanceCm != null) line('Distance from Tumor to Closest Margin', `${m.closestDistanceCm} cm`);
    } else if (/positive/i.test(m.status) || /present at margin/i.test(m.status)) {
      if (m.involvedMargins?.length) line('Margin(s) Involved by Tumor', m.involvedMargins.join(', '));
    }
  } else {
    add.push('Margin Status: Not specified');
  }
  if (m.marginComment?.trim()) line('Margin Comment', m.marginComment.trim());
  add.push('');

  add.push('REGIONAL LYMPH NODES');
  if (n.status) {
    add.push(`Regional Lymph Node Status: ${n.status}`);
    if (!/not applicable/i.test(n.status)) {
      if (n.nodesPositive != null) line('Number of Lymph Nodes with Tumor', n.nodesPositive);
      if (n.nodesExamined != null) line('Number of Lymph Nodes Examined', n.nodesExamined);
    }
    if (n.nodeComment?.trim()) line('Lymph Node Comment', n.nodeComment.trim());
  } else {
    add.push('Regional Lymph Node Status: Not applicable (no regional lymph nodes submitted or found)');
  }
  add.push('');

  add.push('DISTANT METASTASIS');
  const pm = stg.pmCategory;
  if (!pm || /not applicable/i.test(pm)) {
    add.push('Distant Site(s): Not applicable');
  } else {
    add.push(`pM Category: ${pm}`);
    if (cap.metastasis?.sites?.length) {
      add.push(`Distant Site(s): ${cap.metastasis.sites.join('; ')}`);
    }
  }
  add.push('');

  add.push('pTNM CLASSIFICATION (AJCC Version 9)');
  const pfx = [stg.yPrefix && 'y', stg.rPrefix && 'r'].filter(Boolean).join('');
  const pt  = stg.ptCategory;
  const pn  = stg.pnCategory;

  if (pt) {
    const exp = pTExplanation(pt);
    add.push(`pT Category: ${pfx}${pt}${exp ? ' — ' + exp : ''}`);
  } else {
    add.push('pT Category: pT not assigned');
  }
  if (stg.mModifier) add.push('T Suffix: (m) — multiple synchronous primary tumors');

  if (n.status && !/not applicable/i.test(n.status)) {
    if (pn) {
      const exp = pNExplanation(pn, n.nodesPositive, n.nodesExamined);
      add.push(`pN Category: ${pfx}${pn}${exp ? ' — ' + exp : ''}`);
    } else {
      add.push('pN Category: pN not assigned');
    }
  } else {
    add.push('pN Category: pN not assigned (no nodes submitted or found)');
  }

  if (pm && !/not applicable/i.test(pm)) {
    add.push(`pM Category: ${pm}`);
  } else {
    add.push('pM Category: Not applicable — pM cannot be determined from the submitted specimen(s)');
  }

  add.push('Modified Classification: Not applicable');
  add.push('');

  if (cap.additionalFindings?.length && !cap.additionalFindings.every(f => /none/i.test(f))) {
    add.push('ADDITIONAL FINDINGS');
    for (const f of cap.additionalFindings) {
      if (!/none/i.test(f)) add.push(f);
    }
    add.push('');
  }

  return add.join('\n');
}

// ─── Microscopic description ──────────────────────────────────────────────────

function buildMicroscopicDescription(caseData) {
  const t   = caseData.cap.tumor;
  const ihc = caseData.ihc || [];

  // Positive IHC markers to name in the narrative
  const positiveMarkers = ihc
    .filter(ab => /positive|\bpos\b/i.test(ab.result || ''))
    .map(ab => ab.antibody);

  const markerList = positiveMarkers.length
    ? positiveMarkers.join(', ')
    : 'synaptophysin, chromogranin';

  let desc = 'The tumor is composed of nests and cords of monotonous cells with characteristic salt and pepper chromatin nuclear features.';

  desc += ` Immunohistochemistry was performed revealing the tumor cells are positive for ${markerList}, confirming the neuroendocrine differentiation.`;

  if (t.mitoticRate != null) {
    desc += ` Mitotic count is ${t.mitoticRate} per 2 mm².`;
  } else if (t.mitoticRateCategory && !/not applicable/i.test(t.mitoticRateCategory)) {
    desc += ` Mitotic count is ${t.mitoticRateCategory} per 2 mm².`;
  }

  if (t.ki67Pct != null) {
    desc += ` Ki-67 proliferative index (quantitative manual evaluation, 88360) is around ${t.ki67Pct}%.`;
  } else if (t.ki67Category && !/not applicable/i.test(t.ki67Category)) {
    desc += ` Ki-67 proliferative index (quantitative manual evaluation, 88360) is around ${t.ki67Category}.`;
  }

  return `MICROSCOPIC DESCRIPTION:\n${desc}`;
}

// ─── IHC section (additional markers beyond narrative) ───────────────────────

function renderIhcSection(caseData) {
  const ihc = caseData.ihc || [];
  if (!ihc.length) return null;
  const modifier = caseData.ihcModifier ? ` (${caseData.ihcModifier})` : '';
  const lines = [`IMMUNOHISTOCHEMISTRY${modifier}:`];
  for (const ab of ihc) {
    let entry = `${up(ab.antibody)}: ${up(ab.result)}`;
    if (ab.clone) entry += ` (clone ${ab.clone})`;
    if (ab.percentage) entry += `; ${ab.percentage}% positive`;
    if (ab.intensity) entry += `; ${ab.intensity} intensity`;
    lines.push(`   ${entry}`);
  }
  return lines.join('\n');
}

// ─── CPT summary ──────────────────────────────────────────────────────────────

function renderCptSummary(caseData) {
  const specimens = (caseData.specimens || []).slice().sort((a, b) => a.letter.localeCompare(b.letter));
  const lines = ['CPT BILLING SUMMARY'];
  const totals = {};
  const addCode = (cpt) => { if (cpt) totals[cpt] = (totals[cpt] || 0) + 1; };

  for (const s of specimens) {
    lines.push(`${s.letter}. ${s.designation || ''}${s.cpt ? ` — ${s.cpt}` : ''}`);
    addCode(s.cpt);
    for (const addon of (s.cptAddons || [])) {
      addCode(addon);
      lines.push(`   Add-on: ${addon}`);
    }
  }

  const totalParts = Object.keys(totals).sort().map(cpt => `${cpt} × ${totals[cpt]}`);
  if (totalParts.length) {
    lines.push('');
    lines.push(`TOTALS: ${totalParts.join(', ')}`);
  }

  return lines.join('\n');
}

// ─── Main export ──────────────────────────────────────────────────────────────

export function assembleAppendixNetReport(caseData) {
  const parts = [];

  if (caseData.receivedDate) parts.push(`Specimen received: ${caseData.receivedDate}`);

  parts.push('FINAL DIAGNOSIS:');
  parts.push(buildFinalDiagnosis(caseData));

  parts.push(buildMicroscopicDescription(caseData));

  const ihcSection = renderIhcSection(caseData);
  if (ihcSection) {
    parts.push('---');
    parts.push(ihcSection);
  }

  if (caseData.caseComment?.trim()) {
    parts.push('COMMENT:');
    parts.push(caseData.caseComment.trim());
  }

  parts.push('---');
  parts.push(renderCapSynoptic(caseData));

  const cpt = renderCptSummary(caseData);
  if (cpt) {
    parts.push('---');
    parts.push(cpt);
  }

  return parts.join('\n\n');
}
