/**
 * Report assembler for singleton placenta examination cases.
 * Pure function — no side effects.
 *
 * Terminology: Amsterdam Placental Workshop Group Consensus Statement.
 * Weight percentiles: Atlas of Placental Pathology, Appendices A-1 / A-2.
 */

import {
  trimesterLabel,
  DELIVERY_LABELS,
  DEFAULT_PLACENTA_REFERENCES,
  WEIGHT_REFERENCES,
  computeDcdaTwinWeightPercentile,
} from './caseModel.js';

function up(s) { return s ? String(s).toUpperCase() : ''; }
function norm(s) { return s ? String(s).replace(/\\n/g, '\n').replace(/\\t/g, '\t') : ''; }

// Diagnosis lines are indented without a leading dash.
function bullet(s) { return `      ${s}`; }

function buildHeader(c) {
  if (c.specimenDesignation && c.specimenDesignation.trim()) {
    const d = up(norm(c.specimenDesignation.trim()));
    return d.endsWith(':') ? d : `${d}:`;
  }
  const parts = ['PLACENTA'];
  if (c.gestationalAgeWeeks != null) parts.push(`${c.gestationalAgeWeeks} WEEKS`);
  const dm = c.deliveryMethod === 'other'
    ? up(c.deliveryMethodOther || 'DELIVERY')
    : (DELIVERY_LABELS[c.deliveryMethod] || '');
  if (dm) parts.push(dm);
  return `${parts.join(', ')}:`;
}

function buildWeightLines(c) {
  const lines = [];
  const trimester = trimesterLabel(c.gestationalAgeWeeks);
  const wp = c.weightPercentile;

  if (c.placentaWeightG != null) {
    let line = `${trimester} PLACENTA, WEIGHT ${c.placentaWeightG} GRAMS (UNFIXED, TRIMMED)`;
    if (wp && wp.band) {
      line += `, CORRESPONDING TO ${wp.band} FOR GESTATIONAL AGE`;
    }
    lines.push(bullet(line));

    if (wp?.isSmall) lines.push(bullet('SMALL PLACENTA FOR GESTATIONAL AGE'));
    else if (wp?.isLarge) lines.push(bullet('LARGE PLACENTA FOR GESTATIONAL AGE'));
  } else {
    lines.push(bullet(`${trimester} PLACENTA`));
  }
  return lines;
}

function cordLine(c) {
  const f = c.findings?.cord || {};
  if (f.normal === false && f.line && f.line.trim()) return up(norm(f.line.trim()));
  const vesselWord = Number(c.cordVessels) === 2
    ? 'TWO-VESSEL UMBILICAL CORD (SINGLE UMBILICAL ARTERY)'
    : 'TRIVASCULAR UMBILICAL CORD';
  return `${vesselWord}, NEGATIVE FOR FUNISITIS OR VASCULITIS`;
}

function componentLine(f, normalText) {
  if (f && f.normal === false && f.line && f.line.trim()) return up(norm(f.line.trim()));
  return normalText;
}

// ══════════════════════════════════════════════════════════════════════════════
// TWIN PLACENTA ASSEMBLER
// ══════════════════════════════════════════════════════════════════════════════

const CHORIONICITY_LABELS = {
  DCDA: 'DIAMNIOTIC DICHORIONIC',
  MCDA: 'MONOCHORIONIC DIAMNIOTIC',
  MCMA: 'MONOCHORIONIC MONOAMNIOTIC',
};

function twinSubBullet(s) { return `           ${s}`; }

function buildTwinHeader(c) {
  if (c.specimenDesignation && c.specimenDesignation.trim()) {
    const d = up(norm(c.specimenDesignation.trim()));
    return d.endsWith(':') ? d : `${d}:`;
  }
  const parts = ['PLACENTA, TWIN A AND TWIN B'];
  if (c.gestationalAgeWeeks != null) parts.push(`${c.gestationalAgeWeeks} WEEKS`);
  const dm = c.deliveryMethod === 'other'
    ? up(c.deliveryMethodOther || 'DELIVERY')
    : (DELIVERY_LABELS[c.deliveryMethod] || '');
  if (dm) parts.push(dm);
  return `${parts.join(', ')}:`;
}

function buildCombinedWeightLine(c) {
  const fusedLabel = c.fusedDisc === false ? 'SEPARATE' : 'FUSED';
  const chorLabel  = CHORIONICITY_LABELS[c.chorionicity] || up(c.chorionicity || 'TWIN');
  let line = `${fusedLabel} ${chorLabel} TWIN PLACENTA`;

  if (c.combinedWeightG != null) {
    line += `, ${c.combinedWeightG} GRAMS COMBINED TRIMMED WEIGHT`;
    const wp = c.weightPercentile;
    if (wp && wp.band && !wp.outOfRange) {
      line += `, APPROXIMATELY ${wp.band} FOR ${c.gestationalAgeWeeks} WEEKS GESTATIONAL AGE`;
    }
  }
  return bullet(line);
}

function buildAnastomosesLines(c) {
  const lines = [];
  const a = c.anastomoses || {};
  const hasCounts = [a.aaCount, a.vvCount, a.avAtoB, a.avBtoA].some(v => v != null);
  if (!hasCounts) return lines;

  const parts = [];
  if (a.aaCount != null) parts.push(`${a.aaCount} ARTERY-ARTERY`);
  if (a.vvCount != null) parts.push(`${a.vvCount} VEIN-VEIN`);
  if (a.avAtoB  != null) parts.push(`${a.avAtoB} TWIN A ARTERY-TO-TWIN B VEIN`);
  if (a.avBtoA  != null) parts.push(`${a.avBtoA} TWIN B ARTERY-TO-TWIN A VEIN`);
  if (parts.length) lines.push(bullet(`VASCULAR ANASTOMOSES: ${parts.join(', ')}`));

  if (c.vascularEquatorPctA != null) {
    lines.push(bullet(`VASCULAR EQUATOR: ${c.vascularEquatorPctA}% TO TWIN A, ${c.vascularEquatorPctB ?? (100 - c.vascularEquatorPctA)}% TO TWIN B`));
  }
  return lines;
}

function buildTwinBlock(twin, label, clampWord, trimester) {
  const pct = twin.pctOfDisc != null ? `, APPROXIMATELY ${twin.pctOfDisc}% OF THE COMBINED PLACENTAL DISC` : '';
  const headerLine = bullet(`${label} (${clampWord}): ${trimester} PLACENTA${pct}`);

  const vesselWord = Number(twin.cordVessels) === 2
    ? 'TWO-VESSEL UMBILICAL CORD (SINGLE UMBILICAL ARTERY)'
    : 'TRIVASCULAR UMBILICAL CORD';

  const f = twin.findings || {};

  const cordText = (f.cord?.normal === false && f.cord?.line?.trim())
    ? up(norm(f.cord.line.trim()))
    : `${vesselWord}, NEGATIVE FOR FUNISITIS OR VASCULITIS`;

  const memText = (f.membranes?.normal === false && f.membranes?.line?.trim())
    ? up(norm(f.membranes.line.trim()))
    : 'PLACENTAL MEMBRANES WITH NO EVIDENCE OF ACUTE CHORIOAMNIONITIS';

  const discText = (f.disc?.normal === false && f.disc?.line?.trim())
    ? up(norm(f.disc.line.trim()))
    : 'PLACENTAL DISC INTACT, NEGATIVE FOR INFARCT AND HEMATOMAS';

  const villiText = (f.villiDecidua?.normal === false && f.villiDecidua?.line?.trim())
    ? up(norm(f.villiDecidua.line.trim()))
    : 'NEGATIVE FOR VILLITIS AND DECIDUAL VASCULOPATHY';

  const subLines = [cordText, memText, discText, villiText];
  for (const extra of (twin.additionalLines || [])) {
    if (extra && String(extra).trim()) subLines.push(up(norm(String(extra).trim())));
  }

  return [headerLine, ...subLines.map(twinSubBullet)].join('\n');
}

export function assembleTwinPlacentaReport(caseData) {
  const c = caseData;
  const parts = [];

  if (c.clinicalHistory && c.clinicalHistory.trim()) {
    parts.push(['CLINICAL INFORMATION', c.clinicalHistory.trim()].join('\n'));
  }

  const trimester = trimesterLabel(c.gestationalAgeWeeks);
  const dx = [];
  dx.push(buildTwinHeader(c));
  dx.push(buildCombinedWeightLine(c));

  // MC: anastomoses and equator
  if (c.chorionicity === 'MCDA' || c.chorionicity === 'MCMA') {
    dx.push(...buildAnastomosesLines(c));
  }

  // Per-twin blocks
  dx.push(buildTwinBlock(c.twinA || {}, 'TWIN A', 'ONE CORD CLAMP', trimester));
  dx.push(buildTwinBlock(c.twinB || {}, 'TWIN B', 'TWO CORD CLAMPS', trimester));

  // DC zygosity note
  if (c.chorionicity === 'DCDA') {
    dx.push(bullet('NOTE: ZYGOSITY CANNOT BE DETERMINED BY PLACENTAL EXAMINATION ALONE WITH DICHORIONIC PLACENTATION'));
  }

  for (const extra of (c.additionalDiagnosisLines || [])) {
    if (extra && String(extra).trim()) dx.push(bullet(up(norm(String(extra).trim()))));
  }

  parts.push(['FINAL DIAGNOSIS:', '', dx.join('\n')].join('\n'));

  if (c.caseComment && c.caseComment.trim()) {
    parts.push(`Comment: ${c.caseComment.trim()}`);
  }

  // References — include DCDA weight-standard citation when used
  const refs = (c.references && c.references.length) ? [...c.references] : [...DEFAULT_PLACENTA_REFERENCES];
  const src  = c.weightPercentile?.source;
  if (src && WEIGHT_REFERENCES[src] && !refs.includes(WEIGHT_REFERENCES[src])) {
    refs.push(WEIGHT_REFERENCES[src]);
  }
  if (refs.length) {
    parts.push(['REFERENCES:', ...refs.map((r, i) => `${i + 1}. ${r}`)].join('\n'));
  }

  if (c.cpt) {
    parts.push(['CPT BILLING SUMMARY', `   ${c.cpt} × 1 (Placenta${c.cpt === '88307' ? ', third trimester' : ''})`].join('\n'));
  }

  return parts.join('\n\n');
}

// ══════════════════════════════════════════════════════════════════════════════
// SINGLETON PLACENTA ASSEMBLER
// ══════════════════════════════════════════════════════════════════════════════

export function assemblePlacentaReport(caseData) {
  if (caseData?.mode === 'placenta-twin') return assembleTwinPlacentaReport(caseData);

  const c = caseData;
  const parts = [];

  if (c.clinicalHistory && c.clinicalHistory.trim()) {
    parts.push(['CLINICAL INFORMATION', c.clinicalHistory.trim()].join('\n'));
  }

  // Final diagnosis
  const dx = [];
  dx.push(buildHeader(c));
  dx.push(...buildWeightLines(c));
  dx.push(bullet(cordLine(c)));
  dx.push(bullet(componentLine(c.findings?.membranes, 'PLACENTAL MEMBRANES WITH NO EVIDENCE OF ACUTE CHORIOAMNIONITIS')));
  dx.push(bullet(componentLine(c.findings?.disc, 'PLACENTAL DISC INTACT, NEGATIVE FOR INFARCT AND HEMATOMAS')));
  dx.push(bullet(componentLine(c.findings?.villiDecidua, 'NEGATIVE FOR VILLITIS AND DECIDUAL VASCULOPATHY')));

  for (const extra of (c.additionalDiagnosisLines || [])) {
    if (extra && String(extra).trim()) dx.push(bullet(up(norm(String(extra).trim()))));
  }

  parts.push(['FINAL DIAGNOSIS:', '', dx.join('\n')].join('\n'));

  if (c.caseComment && c.caseComment.trim()) {
    parts.push(`Comment: ${c.caseComment.trim()}`);
  }

  // References — ensure weight-standard citation is present for the table used.
  const refs = (c.references && c.references.length) ? [...c.references] : [...DEFAULT_PLACENTA_REFERENCES];
  const src = c.weightPercentile?.source;
  if (src && WEIGHT_REFERENCES[src] && !refs.includes(WEIGHT_REFERENCES[src])) {
    refs.push(WEIGHT_REFERENCES[src]);
  }
  if (refs.length) {
    parts.push(['REFERENCES:', ...refs.map((r, i) => `${i + 1}. ${r}`)].join('\n'));
  }

  // CPT
  if (c.cpt) {
    parts.push(['CPT BILLING SUMMARY', `   ${c.cpt} × 1 (Placenta${c.cpt === '88307' ? ', third trimester' : ''})`].join('\n'));
  }

  return parts.join('\n\n');
}
