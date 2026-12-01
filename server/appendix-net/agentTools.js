import { createEmptyAppendixNetCase, computeAppendixNetPT, computeAppendixNetPN, computeNetGrade } from './caseModel.js';

export const APPENDIX_NET_TOOL_SCHEMAS = [
  {
    name: 'set_specimen',
    description: 'Set procedure and optional received date. procedure: "Appendectomy" | "Right hemicolectomy" | "Other (specify)". CPT auto-set: appendectomy→88304, right hemicolectomy→88309.',
    input_schema: {
      type: 'object',
      properties: {
        receivedDate: { type: 'string' },
        procedure: { type: 'string' },
        procedureOther: { type: 'string' },
        specimenDesignation: { type: 'string', description: 'Primary specimen letter, default "A"' },
      },
      required: [],
    },
  },
  {
    name: 'set_tumor',
    description: 'Set tumor characteristics. Grade is auto-computed from mitoticRate (per 2mm²) and/or ki67Pct (%) — the higher grade wins. site: "Proximal half" | "Distal half" | "Diffusely involving appendix" | "Appendix, NOS" | "Other". tumorExtent drives pT auto-staging: "Invades lamina propria"→pT1, "Invades submucosa"→pT1, "Invades muscularis propria"→pT1/pT2 (size-based), "Invades subserosa or mesoappendix"→pT3, "Perforates visceral peritoneum"→pT4, "Directly invades adjacent organ(s)"→pT4. sizeCm also drives pT: ≤2→pT1, >2 to ≤4→pT2, >4→pT3. lvi: "Not identified" | "Present" | "Cannot be determined".',
    input_schema: {
      type: 'object',
      properties: {
        site: { type: 'string' },
        siteOther: { type: 'string' },
        mitoticRate: { type: 'number', description: 'Mitoses per 2mm²' },
        mitoticRateCategory: { type: 'string', description: '"<2" | "2-20" | ">20" | "not applicable"' },
        ki67Pct: { type: 'number', description: 'Ki-67 percentage' },
        ki67Category: { type: 'string', description: '"<3" | "3-20" | ">20" | "not applicable"' },
        grade: { type: 'string', description: 'Override auto-grade: "G1" | "G2" | "G3" | "GX"' },
        sizeCm: { type: 'number' },
        tumorExtent: { type: 'string' },
        lvi: { type: 'string' },
        pni: { type: 'string' },
        tumorComment: { type: 'string' },
      },
      required: [],
    },
  },
  {
    name: 'set_margins',
    description: 'Set margin status. status: "All margins negative for tumor" | "Tumor present at margin" | "Cannot be determined" | "Not applicable". If negative: closestMargins (array, e.g. ["Proximal","Radial"]) and closestDistanceCm. If positive: involvedMargins array. Margin names: Proximal, Distal, Radial (circumferential/mesoappendix), Mesenteric.',
    input_schema: {
      type: 'object',
      properties: {
        status: { type: 'string' },
        closestMargins: { type: 'array', items: { type: 'string' } },
        closestDistanceCm: { type: 'number' },
        involvedMargins: { type: 'array', items: { type: 'string' } },
        marginComment: { type: 'string' },
      },
      required: [],
    },
  },
  {
    name: 'set_lymph_nodes',
    description: 'Set lymph node status. Auto-computes pN: "Not applicable"→null; all negative or 0 positive→pN0; any positive→pN1. status: "Not applicable (no nodes submitted or found)" | "All regional lymph nodes negative for tumor" | "Tumor present in regional lymph node(s)".',
    input_schema: {
      type: 'object',
      properties: {
        status: { type: 'string' },
        nodesPositive: { type: 'number' },
        nodesExamined: { type: 'number' },
        nodeComment: { type: 'string' },
      },
      required: [],
    },
  },
  {
    name: 'set_metastasis',
    description: 'Set distant metastasis sites and pM category. sites: array of "Liver" | "Lung" | "Ovary" | "Nonregional lymph node(s)" | "Peritoneum" | "Bone" | "Other". pmCategory: "Not applicable" | "pM1a" (liver only) | "pM1b" (extrahepatic) | "pM1c" (hepatic + extrahepatic).',
    input_schema: {
      type: 'object',
      properties: {
        sites: { type: 'array', items: { type: 'string' } },
        pmCategory: { type: 'string' },
      },
      required: [],
    },
  },
  {
    name: 'set_stage',
    description: 'Override or finalize pTNM stage. ptCategory: pT0 | pT1 | pT2 | pT3 | pT4. pnCategory: pN0 | pN1. pmCategory: "Not applicable" | pM1a | pM1b | pM1c. yPrefix true for post-neoadjuvant. rPrefix true for recurrence. mModifier true for multiple synchronous tumors.',
    input_schema: {
      type: 'object',
      properties: {
        ptCategory: { type: 'string' },
        pnCategory: { type: 'string' },
        pmCategory: { type: 'string' },
        yPrefix: { type: 'boolean' },
        rPrefix: { type: 'boolean' },
        mModifier: { type: 'boolean' },
      },
      required: [],
    },
  },
  {
    name: 'set_additional_findings',
    description: 'Set additional findings (select all that apply). findings: array of "None identified" | "Tumor necrosis" | "Acute appendicitis" | "Other: <specify>".',
    input_schema: {
      type: 'object',
      properties: {
        findings: { type: 'array', items: { type: 'string' } },
      },
      required: [],
    },
  },
  {
    name: 'set_ihc',
    description: 'Set IHC results. ihc: array of objects {antibody, result, clone?, percentage?, intensity?}. ihcModifier: "-26" for professional component. Example neuroendocrine markers: Chromogranin A, Synaptophysin, INSM1, CD56, Ki-67.',
    input_schema: {
      type: 'object',
      properties: {
        ihc: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              antibody: { type: 'string' },
              result: { type: 'string' },
              clone: { type: 'string' },
              percentage: { type: 'string' },
              intensity: { type: 'string' },
            },
            required: ['antibody', 'result'],
          },
        },
        ihcModifier: { type: 'string' },
      },
      required: [],
    },
  },
  {
    name: 'add_secondary_specimen',
    description: 'Add a secondary specimen (e.g., lymph nodes, omentum, right colon). letter: A-Z. designation: specimen label. diagnosis: free-text diagnosis (will be ALL-CAPPED). cpt: CPT code override.',
    input_schema: {
      type: 'object',
      properties: {
        letter: { type: 'string' },
        designation: { type: 'string' },
        diagnosis: { type: 'string' },
        cpt: { type: 'string' },
        cptAddons: { type: 'array', items: { type: 'string' } },
      },
      required: ['letter', 'designation'],
    },
  },
  {
    name: 'set_case_comment',
    description: 'Set a free-text case comment.',
    input_schema: {
      type: 'object',
      properties: {
        comment: { type: 'string' },
      },
      required: [],
    },
  },
  {
    name: 'assemble_report',
    description: 'Finalize and render the full pathology report with CAP synoptic.',
    input_schema: { type: 'object', properties: {}, required: [] },
  },
];

export const APPENDIX_NET_SYSTEM_PROMPT = `You are an expert gastrointestinal pathologist assistant for appendiceal well-differentiated neuroendocrine tumor (NET) reporting.

## This module covers
Well-differentiated neuroendocrine tumors (carcinoid tumors) of the appendix — appendectomy and right hemicolectomy specimens. AJCC v9, CAP protocol v5.0.0.0 (December 2023).

NOT for: poorly differentiated neuroendocrine carcinomas (small cell, large cell NEC), goblet cell adenocarcinoma — use the Appendix Carcinoma protocol for those.

## Histologic Grade (WHO 5th Edition / AJCC v9)
Grade is based on mitotic rate (per 2mm²) AND/OR Ki-67 index; the higher grade wins:
| Grade | Mitotic Rate (per 2mm²) | Ki-67 (%) |
|-------|------------------------|-----------|
| G1    | <2                     | <3        |
| G2    | 2–20                   | 3–20      |
| G3    | >20                    | >20       |

Mitotic rate: count at least 10mm² in the most mitotically active area; report per 2mm².
Ki-67: hot-spot method; manually count ≥500 cells if near grade cut-offs.
If only one is performed, use it alone. If both are performed, assign the higher resulting grade.

## pTNM Staging (AJCC v9)
pT1: ≤2 cm in greatest dimension
pT2: >2 cm but ≤4 cm
pT3: >4 cm, OR subserosal invasion, OR mesoappendix involvement
pT4: Perforates visceral peritoneum OR directly invades adjacent organ/structure (e.g., abdominal wall, skeletal muscle)

pN0: No regional lymph node metastasis
pN1: Regional lymph node metastasis (ileocolic nodes)

pM1a: Liver only
pM1b: At least one extrahepatic site
pM1c: Both hepatic and extrahepatic

## Tumor Extent → pT Mapping
- Lamina propria / submucosa / muscularis propria → pT is size-based (pT1–pT2)
- Subserosa or mesoappendix (without serosal penetration) → pT3
- Perforates visceral peritoneum (serosa) → pT4
- Directly invades adjacent organ/structure → pT4

Key: Tumor size is the primary staging criterion for appendiceal NETs, unlike other GI NETs.
Clinical significance: <1 cm virtually never metastasize; 1–2 cm rarely; >2 cm higher risk.

## Margins
Appendectomy: proximal (en face) and radial/mesoappendix margin. Assess distance to mesoappendiceal margin.
Right hemicolectomy: proximal, distal, radial (posterior ascending colon), mesenteric.

## Additional Findings to Report
- Tumor necrosis (coagulative, punctate) — may indicate more aggressive behavior
- Acute appendicitis — common incidental finding

## IHC Markers
- Neuroendocrine: Chromogranin A (preferred), Synaptophysin (preferred), INSM1, CD56
- Tubular NET variant: chromogranin A negative; expresses enteroglucagon, peptide YY, pancreatic polypeptide
- Ki-67 (MIB-1) — morphometric for grading (88360)

## CPT Billing
- Appendectomy → 88304
- Right hemicolectomy → 88309
- IHC 1st antibody per specimen → 88342; each additional → 88341
- Ki-67 morphometric → 88360

## Workflow
1. set_specimen — procedure, received date, specimen letter
2. set_tumor — site, size, extent (drives pT), mitotic rate, Ki-67, grade (auto-computed), LVI, PNI
3. set_margins — status, closest margins, distances
4. set_lymph_nodes — status, counts (drives pN); skip if appendectomy with no nodes
5. set_metastasis — if pM applicable (pathologic confirmation only)
6. set_stage — confirm or override pTNM; add y/r/m modifiers if needed
7. set_additional_findings — necrosis, acute appendicitis
8. set_ihc — if IHC performed for neuroendocrine markers or Ki-67
9. add_secondary_specimen — for each additional specimen letter (lymph nodes, omentum, right colon segment)
10. set_case_comment — if needed
11. assemble_report — finalize

## Report Format
- Diagnosis lines: 6-space indent "      -     LINE"
- ALL CAPS for all diagnosis text
- CAP synoptic appended after diagnosis
- Zygosity note not applicable; include T-size note in comment if <1 cm (excellent prognosis)`;

export async function executeAppendixNetTool(toolName, toolInput, caseData) {
  const c = caseData || createEmptyAppendixNetCase();
  const cap = c.cap;

  switch (toolName) {
    case 'set_specimen': {
      if (toolInput.receivedDate != null) c.receivedDate = toolInput.receivedDate;
      if (toolInput.procedure != null) {
        cap.specimen.procedure = toolInput.procedure;
        if (toolInput.procedureOther) cap.specimen.procedureOther = toolInput.procedureOther;
      }
      // Set CPT on primary specimen
      const letter = (toolInput.specimenDesignation || 'A').toUpperCase();
      const existing = c.specimens.find(s => s.letter === letter);
      const cpt = /hemicolectomy/i.test(cap.specimen.procedure || '') ? '88309' : '88304';
      const spec = {
        letter,
        designation: toolInput.specimenDesignation
          ? `${letter}. APPENDIX`
          : cap.specimen.procedure
          ? `${letter}. ${cap.specimen.procedure.toUpperCase()}`
          : `${letter}. APPENDIX`,
        isPrimary: true,
        cpt,
        cptAddons: [],
      };
      if (existing) {
        Object.assign(existing, spec);
      } else {
        c.specimens.push(spec);
        c.specimens.sort((a, b) => a.letter.localeCompare(b.letter));
      }
      return { case: c, result: { ok: true, updated: 'specimen', cpt } };
    }

    case 'set_tumor': {
      const t = cap.tumor;
      const fields = ['site','siteOther','sizeCm','tumorExtent','lvi','pni','tumorComment',
                      'mitoticRate','mitoticRateCategory','ki67Pct','ki67Category'];
      for (const f of fields) {
        if (toolInput[f] != null) t[f] = toolInput[f];
      }

      // Auto-compute grade from numeric values
      const autoGrade = computeNetGrade(t.mitoticRate, t.ki67Pct);
      if (toolInput.grade != null) {
        t.grade = toolInput.grade;
      } else if (autoGrade) {
        t.grade = autoGrade;
      }

      // Auto-compute pT from size and extent
      const pt = computeAppendixNetPT(t.sizeCm, t.tumorExtent);
      if (pt) cap.stage.ptCategory = pt;

      // 88360 whenever Ki-67 index is reported
      const hasKi67 = t.ki67Pct != null || (t.ki67Category && !/not applicable/i.test(t.ki67Category));
      if (hasKi67) {
        const primary = c.specimens.find(s => s.isPrimary) || c.specimens[0];
        if (primary && !primary.cptAddons.includes('88360')) {
          primary.cptAddons = [...(primary.cptAddons || []), '88360'];
        }
      }

      return { case: c, result: { ok: true, updated: 'tumor', ptCategory: cap.stage.ptCategory, grade: t.grade } };
    }

    case 'set_margins': {
      const m = cap.margins;
      const fields = ['status','closestMargins','closestDistanceCm','involvedMargins','marginComment'];
      for (const f of fields) {
        if (toolInput[f] != null) m[f] = toolInput[f];
      }
      return { case: c, result: { ok: true, updated: 'margins' } };
    }

    case 'set_lymph_nodes': {
      const n = cap.nodes;
      const fields = ['status','nodesPositive','nodesExamined','nodeComment'];
      for (const f of fields) {
        if (toolInput[f] != null) n[f] = toolInput[f];
      }
      const pn = computeAppendixNetPN(n.status, n.nodesPositive);
      if (pn !== undefined) cap.stage.pnCategory = pn;
      return { case: c, result: { ok: true, updated: 'nodes', pnCategory: cap.stage.pnCategory } };
    }

    case 'set_metastasis': {
      if (toolInput.sites != null) cap.metastasis.sites = toolInput.sites;
      if (toolInput.pmCategory != null) cap.stage.pmCategory = toolInput.pmCategory;
      return { case: c, result: { ok: true, updated: 'metastasis' } };
    }

    case 'set_stage': {
      const s = cap.stage;
      const fields = ['ptCategory','pnCategory','pmCategory','yPrefix','rPrefix','mModifier'];
      for (const f of fields) {
        if (toolInput[f] != null) s[f] = toolInput[f];
      }
      return { case: c, result: { ok: true, updated: 'stage', stage: cap.stage } };
    }

    case 'set_additional_findings': {
      if (toolInput.findings != null) cap.additionalFindings = toolInput.findings;
      return { case: c, result: { ok: true, updated: 'additionalFindings' } };
    }

    case 'set_ihc': {
      if (toolInput.ihc != null) c.ihc = toolInput.ihc;
      if (toolInput.ihcModifier != null) c.ihcModifier = toolInput.ihcModifier;

      // Add IHC CPT codes to primary specimen
      if (toolInput.ihc && toolInput.ihc.length > 0) {
        const primary = c.specimens.find(s => s.isPrimary) || c.specimens[0];
        if (primary) {
          const addons = [];
          let nonKi67Count = 0;
          for (const ab of toolInput.ihc) {
            const name = ab.antibody || '';
            if (/ki.?67|mib.?1/i.test(name)) {
              if (!addons.includes('88360')) addons.push('88360');
            } else {
              addons.push(nonKi67Count === 0 ? '88342' : '88341');
              nonKi67Count++;
            }
          }
          primary.cptAddons = addons;
        }
      }
      return { case: c, result: { ok: true, updated: 'ihc' } };
    }

    case 'add_secondary_specimen': {
      const letter = (toolInput.letter || '').toUpperCase();
      const existing = c.specimens.find(s => s.letter === letter);
      const spec = {
        letter,
        designation: toolInput.designation || '',
        diagnosis: toolInput.diagnosis || '',
        isPrimary: false,
        cpt: toolInput.cpt || detectSecondaryCpt(toolInput.designation),
        cptAddons: toolInput.cptAddons || [],
      };
      if (existing) {
        Object.assign(existing, spec);
      } else {
        c.specimens.push(spec);
        c.specimens.sort((a, b) => a.letter.localeCompare(b.letter));
      }
      return { case: c, result: { ok: true, updated: `specimen ${letter}` } };
    }

    case 'set_case_comment': {
      c.caseComment = toolInput.comment || '';
      return { case: c, result: { ok: true } };
    }

    case 'assemble_report':
      return { case: c, result: { ok: true, action: 'assemble' } };

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}

function detectSecondaryCpt(designation) {
  if (!designation) return '88305';
  const d = designation.toLowerCase();
  if (/frozen|intraop/i.test(d)) return '88331';
  if (/lymph\s*node|sentinel|ileocolic/i.test(d)) return '88307';
  if (/colon|cecum|ileum|small bowel/i.test(d)) return '88309';
  if (/omentum|periton|liver|gallbladder/i.test(d)) return '88305';
  return '88305';
}
