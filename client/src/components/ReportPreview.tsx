import { useEffect, useRef, useState } from 'react';
import type { AnyCase, CaseData, EndometrialCaseData } from '../lib/types';
import { renderReport } from '../lib/api';
import { downloadText, downloadJson, pickJsonFile } from '../lib/storage';
import { signoutTarget } from '../lib/dateUtils';

interface Props {
  caseState: AnyCase;
  update: (fn: (c: AnyCase) => AnyCase) => void;
}

type Tab = 'data' | 'report';
interface RowItem { label: string; value: string | null | undefined }

function v(x: unknown): string | null {
  if (x === null || x === undefined || x === '' || x === false) return null;
  if (x === true) return 'Yes';
  return String(x);
}


function Section({ title, rows }: { title: string; rows: RowItem[] }) {
  const visible = rows.filter(r => r.value != null && r.value !== '');
  if (!visible.length) return null;
  return (
    <div className="ps-section">
      <div className="ps-section-title">{title}</div>
      {visible.map(r => (
        <div key={r.label} className="ps-row">
          <span className="ps-label">{r.label}</span>
          <span className="ps-value">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

/** Replace characters that Meditech / most LIS systems cannot handle. */
function sanitizeForLIS(text: string): string {
  return text
    .replace(/—/g, ' - ')   // em dash  —  → space-hyphen-space
    .replace(/–/g, '-')     // en dash   –  → hyphen
    .replace(/‘|’/g, "'")  // smart single quotes
    .replace(/“|”/g, '"')  // smart double quotes
    .replace(/•/g, '-')    // bullet •
    .replace(/·/g, '-')    // middle dot ·
    .replace(/…/g, '...')  // ellipsis …
    .replace(/ /g, ' ')    // non-breaking space
    .replace(/×/g, 'x')    // multiplication sign × → x
    .replace(/[^\x00-\x7F]/g, (ch) => {
      // Catch any remaining non-ASCII and drop it (with a fallback space)
      return ' ';
    });
}

export function ReportPreview({ caseState, update }: Props) {
  const [tab, setTab] = useState<Tab>('data');
  const [reportText, setReportText] = useState(caseState.reportText || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meditech, setMeditech] = useState(false);
  const prevReport = useRef(caseState.reportText);

  useEffect(() => {
    if (caseState.reportText && caseState.reportText !== prevReport.current) {
      setReportText(caseState.reportText);
      setTab('report');
      prevReport.current = caseState.reportText;
    }
  }, [caseState.reportText]);

  const doRender = async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await renderReport(caseState);
      setReportText(r.reportText);
      update(c => ({ ...c, reportText: r.reportText }));
      setTab('report');
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  const isEndo = (caseState as any).organ === 'endometrium';
  const isPathology = (caseState as any).organ === 'pathology';
  const isProstate = (caseState as any).organ === 'prostate';
  const isLung = (caseState as any).organ === 'lung';
  const isPlacenta = (caseState as any).organ === 'placenta';
  const isKidney = (caseState as any).organ === 'kidney';
  const isColon        = (caseState as any).organ === 'colon';
  const isOvary        = (caseState as any).organ === 'ovary';
  const isProstateRP   = (caseState as any).organ === 'prostate-resection';
  const isAppendixNet  = (caseState as any).organ === 'appendix-net';

  const saveDraft = () => {
    const prefix = isAppendixNet ? 'appendix-net' : isProstateRP ? 'prostate-rp' : isOvary ? 'ovary' : isColon ? 'colon' : isKidney ? 'kidney' : isEndo ? 'endo' : isPathology ? 'pathology' : isProstate ? 'prostate' : isLung ? 'lung' : isPlacenta ? 'placenta' : 'breast';
    downloadJson(`${prefix}_case_${caseState.receivedDate || 'draft'}.json`, { ...caseState, reportText });
  };

  const loadDraft = async () => {
    try {
      const data = (await pickJsonFile()) as AnyCase;
      if ((data as any)?.cap || ['pathology','prostate','prostate-resection','lung','placenta','kidney','appendix-net'].includes((data as any)?.organ)) {
        update(() => data);
        setReportText(data.reportText || '');
      }
    } catch (e) {
      setError(String(e));
    }
  };

  const c = caseState as any;
  const bc = (isEndo || isPathology || isProstate || isProstateRP || isLung || isPlacenta || isKidney || isColon || isOvary || isAppendixNet) ? null : (caseState as CaseData);
  const ec = isEndo ? (caseState as EndometrialCaseData) : null;

  const specimenList = c.specimens?.length
    ? c.specimens.map((s: any) => `${s.letter}. ${s.designation}`).join('; ')
    : null;

  // Breast-only computed values
  const bt = bc?.cap.tumor;
  const nottStr = bt?.nottingham?.overallGrade
    ? `${bt.nottingham.overallGrade} (Nottingham ${bt.nottingham.totalScore ?? '?'}/9)`
    : null;
  const bm = bc?.cap.margins;
  const margInvasiveStr = (() => {
    if (!bm?.invasiveStatus) return null;
    if (/not applicable/i.test(bm.invasiveStatus)) return null;
    if (/greater than 2 mm/i.test(bm.invasiveStatus)) return 'All final margins >2 mm';
    if (/within 0-2 mm/i.test(bm.invasiveStatus)) {
      const atInk = (bm.invasiveAtInk || []);
      const lt1   = (bm.invasiveLt1mm || []);
      const to2   = (bm.invasive1to2mm || []);
      if (atInk.length) return `Positive at ink: ${atInk.join(', ')}${lt1.length ? `; <1mm: ${lt1.join(', ')}` : ''}${to2.length ? `; 1-2mm: ${to2.join(', ')}` : ''}`;
      const close = [...lt1.map(s => `${s} <1mm`), ...to2.map(s => `${s} 1-2mm`)];
      return `Close${close.length ? `: ${close.join(', ')}` : ''}`;
    }
    return bm.invasiveStatus;
  })();
  const margDcisStr = (() => {
    if (!bm?.dcisStatus) return null;
    if (/not applicable/i.test(bm.dcisStatus)) return null;
    if (/greater than 2 mm/i.test(bm.dcisStatus)) return 'All final margins >2 mm';
    if (/within 0-2 mm/i.test(bm.dcisStatus)) {
      const atInk = (bm.dcisAtInk || []);
      const lt1   = (bm.dcisLt1mm || []);
      const to2   = (bm.dcis1to2mm || []);
      if (atInk.length) return `Positive at ink: ${atInk.join(', ')}${lt1.length ? `; <1mm: ${lt1.join(', ')}` : ''}${to2.length ? `; 1-2mm: ${to2.join(', ')}` : ''}`;
      const close = [...lt1.map(s => `${s} <1mm`), ...to2.map(s => `${s} 1-2mm`)];
      return `Close${close.length ? `: ${close.join(', ')}` : ''}`;
    }
    return bm.dcisStatus;
  })();
  const bn = bc?.cap.nodes;
  const nodeStr = (() => {
    if (!bn || /not\s+applicable/i.test(bn.status || '')) return null;
    if (bn.allNegative) return `0/${bn.totalExamined ?? '?'} negative`;
    const pos = (Number(bn.macroCount) || 0) + (Number(bn.microCount) || 0) + (Number(bn.itcCount) || 0);
    if (pos > 0) return `${pos}/${bn.totalExamined ?? '?'} positive${bn.largestDepositMm ? ` (largest ${bn.largestDepositMm} mm)` : ''}`;
    return null;
  })();
  const bbio = bc?.cap.specialStudies;
  const erStr = bbio?.er?.status ? `${bbio.er.status}${bbio.er.percentPositive != null ? ` (${bbio.er.percentPositive}%)` : ''}` : null;
  const prStr = bbio?.pr?.status ? `${bbio.pr.status}${bbio.pr.percentPositive != null ? ` (${bbio.pr.percentPositive}%)` : ''}` : null;
  const her2Str = bbio?.her2Ihc?.score ? `IHC ${bbio.her2Ihc.score}${bbio.her2Ihc.interpretation ? ` — ${bbio.her2Ihc.interpretation}` : ''}` : null;

  // Endo node summary
  const endoNodeStr = (() => {
    if (!ec) return null;
    const pel = ec.cap.nodes.pelvis;
    const paa = ec.cap.nodes.paraAortic;
    const parts: string[] = [];
    if (pel.totalExamined != null) {
      const pos = (Number(pel.macroCount) || 0) + (Number(pel.microCount) || 0);
      parts.push(`Pelvic: ${pos}/${pel.totalExamined}`);
    }
    if (paa.totalExamined != null) {
      const pos = (Number(paa.macroCount) || 0) + (Number(paa.microCount) || 0);
      parts.push(`Para-aortic: ${pos}/${paa.totalExamined}`);
    }
    return parts.length ? parts.join(' · ') : null;
  })();

  const hasData = c.specimens?.length > 0 || c.cap?.specimen?.procedure || c.cap?.tumor?.histologicType || isProstate || isProstateRP || isLung || isKidney || isColon || isOvary;
  const target = signoutTarget(c.receivedDate);

  return (
    <div className="preview-pane">
      <div className="preview-header">
        <div className="preview-tabs">
          <button
            className={`tab${tab === 'data' ? ' active' : ''}`}
            onClick={() => setTab('data')}
          >
            Collected Data
          </button>
          <button
            className={`tab${tab === 'report' ? ' active' : ''}`}
            onClick={() => setTab('report')}
          >
            Report{caseState.reportText ? ' ✓' : ''}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            className="sm primary"
            onClick={doRender}
            disabled={loading}
            title="Re-render report from current case data"
          >
            {loading ? '…' : '↻ Regenerate'}
          </button>
          <button className="sm" onClick={loadDraft}>Load</button>
          <button className="sm" onClick={saveDraft}>Save</button>
        </div>
      </div>

      {error && (
        <div style={{ color: 'var(--danger)', fontSize: 12, padding: '6px 12px' }}>{error}</div>
      )}

      {tab === 'data' && (
        <div className="preview-data">
          {!hasData && (
            <div className="dim" style={{ padding: '20px 14px', textAlign: 'center' }}>
              Start the agent interview to see case data here.
            </div>
          )}
          <div className="ps-section">
            <div className="ps-section-title">Case</div>
            {v(c.mode) && (
              <div className="ps-row">
                <span className="ps-label">Mode</span>
                <span className="ps-value">{c.mode}</span>
              </div>
            )}
            {v(c.receivedDate) && (
              <div className="ps-row">
                <span className="ps-label">Received</span>
                <span className="ps-value">{c.receivedDate}</span>
              </div>
            )}
            {target && (
              <div className="ps-row">
                <span className="ps-label">Sign-out target</span>
                <span className="ps-value" style={{ color: target.overdue ? 'var(--danger)' : 'var(--ok)', fontWeight: 600 }}>
                  {target.label}{target.overdue ? ' — OVERDUE' : ''}
                </span>
              </div>
            )}
            {specimenList && (
              <div className="ps-row">
                <span className="ps-label">Specimens</span>
                <span className="ps-value">{specimenList}</span>
              </div>
            )}
          </div>

          {isKidney ? (
            <>
              <Section title="Procedure" rows={[
                { label: 'Procedure',   value: v(c.cap?.specimen?.procedure) },
                { label: 'Laterality',  value: v(c.cap?.specimen?.laterality) },
              ]} />
              <Section title="Tumor" rows={[
                { label: 'Focality',          value: v(c.cap?.tumor?.focality) },
                { label: 'Size',              value: c.cap?.tumor?.sizeCm != null ? `${c.cap.tumor.sizeCm} cm` : null },
                { label: 'Histologic type',   value: v(c.cap?.tumor?.histologicType) },
                { label: 'WHO/ISUP grade',    value: v(c.cap?.tumor?.histologicGrade) },
                { label: 'Tumor extent',      value: v((c.cap?.tumor?.tumorExtent || []).join('; ')) },
                { label: 'Sarcomatoid',       value: v(c.cap?.tumor?.sarcomatoidFeatures) },
                { label: 'Rhabdoid',          value: v(c.cap?.tumor?.rhabdoidFeatures) },
                { label: 'Necrosis',          value: v(c.cap?.tumor?.necrosis) },
                { label: 'LVI',               value: v(c.cap?.tumor?.lvi) },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT',  value: v(c.cap?.stage?.ptCategory) },
                { label: 'pN',  value: v(c.cap?.stage?.pnCategory) },
                { label: 'pM',  value: v(c.cap?.stage?.pmCategory) },
              ]} />
              <Section title="Nodes" rows={[
                { label: 'Status',            value: v(c.cap?.nodes?.status) },
                { label: 'Positive/examined', value: (c.cap?.nodes?.nodesPositive != null && c.cap?.nodes?.nodesExamined != null) ? `${c.cap.nodes.nodesPositive}/${c.cap.nodes.nodesExamined}` : null },
              ]} />
              <Section title="Margins" rows={[
                { label: 'Status',  value: v(c.cap?.margins?.status) },
                { label: 'Sites',   value: v((c.cap?.margins?.involvedLocations || []).join(', ')) },
              ]} />
            </>
          ) : isColon ? (
            <>
              <Section title="Procedure" rows={[
                { label: 'Procedure',   value: v(c.cap?.specimen?.procedure) },
                { label: 'Site',        value: v(c.cap?.specimen?.site) },
              ]} />
              <Section title="Tumor" rows={[
                { label: 'Histologic type',  value: v(c.cap?.tumor?.histologicType) },
                { label: 'Differentiation',  value: v(c.cap?.tumor?.histologicGrade) },
                { label: 'Size',             value: c.cap?.tumor?.sizeCm != null ? `${c.cap.tumor.sizeCm} cm` : null },
                { label: 'Tumor extent',     value: v(c.cap?.tumor?.tumorExtent) },
                { label: 'Polyp',            value: v(c.cap?.tumor?.polyp) },
                { label: 'LVI',              value: v(c.cap?.tumor?.lvi) },
                { label: 'PNI',              value: v(c.cap?.tumor?.pni) },
                { label: 'Tumor budding',    value: v(c.cap?.tumor?.tumorBudding) },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT',  value: v(c.cap?.stage?.ptCategory) },
                { label: 'pN',  value: v(c.cap?.stage?.pnCategory) },
                { label: 'pM',  value: v(c.cap?.stage?.pmCategory) },
              ]} />
              <Section title="Nodes" rows={[
                { label: 'Positive/examined', value: (c.cap?.nodes?.nodesPositive != null && c.cap?.nodes?.nodesExamined != null) ? `${c.cap.nodes.nodesPositive}/${c.cap.nodes.nodesExamined}` : null },
                { label: 'Tumor deposits',    value: v(c.cap?.nodes?.tumorDeposits) },
              ]} />
              <Section title="Margins" rows={[
                { label: 'Closest margin',  value: v(c.cap?.margins?.closestMargin) },
                { label: 'Distance',        value: c.cap?.margins?.distanceMm != null ? `${c.cap.margins.distanceMm} mm` : null },
              ]} />
              <Section title="Special Studies" rows={[
                { label: 'MMR IHC',        value: v(c.cap?.specialStudies?.mmrStatus) },
                { label: 'MSI',            value: v(c.cap?.specialStudies?.msiStatus) },
                { label: 'KRAS/NRAS/BRAF', value: v(c.cap?.specialStudies?.molecularStatus) },
              ]} />
            </>
          ) : isOvary ? (
            <>
              <Section title="Procedure" rows={[
                { label: 'Procedure', value: v(c.cap?.specimen?.procedure) },
                { label: 'Integrity', value: v(c.cap?.specimen?.specimenIntegrity) },
              ]} />
              <Section title="Tumor" rows={[
                { label: 'Site',             value: v(c.cap?.tumor?.site) },
                { label: 'Histologic type',  value: v(c.cap?.tumor?.histologicType) },
                { label: 'Grade',            value: v(c.cap?.tumor?.histologicGrade) },
                { label: 'Size',             value: c.cap?.tumor?.sizeCm != null ? `${c.cap.tumor.sizeCm} cm` : null },
                { label: 'Surface involve.', value: v(c.cap?.tumor?.ovarianSurfaceInvolvement) },
                { label: 'Extrapelvic',      value: v(c.cap?.tumor?.largestExtrapelvicFocus) },
                { label: 'Peritoneal cytol.',value: v(c.cap?.tumor?.peritonealCytology) },
                { label: 'CRS',              value: v(c.cap?.tumor?.crs) },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT',         value: v(c.cap?.stage?.ptCategory) },
                { label: 'pN',         value: v(c.cap?.stage?.pnCategory) },
                { label: 'pM',         value: v(c.cap?.stage?.pmCategory) },
                { label: 'FIGO 2021',  value: v(c.cap?.stage?.figoStage) },
              ]} />
              <Section title="Nodes" rows={[
                { label: 'Positive/examined', value: (c.cap?.nodes?.nodesPositive != null && c.cap?.nodes?.nodesExamined != null) ? `${c.cap.nodes.nodesPositive}/${c.cap.nodes.nodesExamined}` : null },
              ]} />
              <Section title="Special Studies" rows={[
                { label: 'p53 IHC', value: v(c.cap?.specialStudies?.p53Pending ? 'Pending' : c.cap?.specialStudies?.p53Status) },
              ]} />
            </>
          ) : isProstateRP ? (
            <>
              <Section title="Specimen" rows={[
                { label: 'Procedure',  value: v(c.cap?.specimen?.procedure) },
                { label: 'Weight',     value: c.cap?.specimen?.prostateWeightG != null ? `${c.cap.specimen.prostateWeightG} g` : null },
                { label: 'Size',       value: v(c.cap?.specimen?.prostateSizeCm) },
              ]} />
              <Section title="Tumor" rows={[
                { label: 'Grade group',   value: v(c.cap?.tumor?.gradeGroupLabel) },
                { label: 'Pattern 4 %',   value: v(c.cap?.tumor?.pattern4Pct) },
                { label: 'IDC',           value: v(c.cap?.tumor?.idc) },
                { label: 'Cribriform',    value: v(c.cap?.tumor?.cribriformGlands) },
                { label: 'EPE',           value: v(c.cap?.tumor?.epe) },
                { label: 'SVI',           value: v(c.cap?.tumor?.seminalVesicleInvasion) },
                { label: 'BNI',           value: v(c.cap?.tumor?.bladderNeckInvasion) },
                { label: 'LVI',           value: v(c.cap?.tumor?.lvi) },
                { label: 'PNI',           value: v(c.cap?.tumor?.perineumralInvasion) },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT',  value: v(c.cap?.stage?.ptCategory) },
                { label: 'pN',  value: v(c.cap?.stage?.pnCategory) },
                { label: 'pM',  value: v(c.cap?.stage?.pmCategory) },
              ]} />
              <Section title="Nodes" rows={[
                { label: 'Status',            value: v(c.cap?.nodes?.status) },
                { label: 'Positive/examined', value: (c.cap?.nodes?.nodesPositive != null && c.cap?.nodes?.nodesExamined != null) ? `${c.cap.nodes.nodesPositive}/${c.cap.nodes.nodesExamined}` : null },
              ]} />
              <Section title="Margins" rows={[
                { label: 'Status',  value: v(c.cap?.margins?.status) },
                { label: 'Sites',   value: v((c.cap?.margins?.marginsInvolved || []).join(', ')) },
                { label: 'Length',  value: v(c.cap?.margins?.marginLinearMm) },
              ]} />
            </>
          ) : isPlacenta ? (
            <>
              <Section title="Clinical" rows={[
                { label: 'Gestational age',  value: c.gestationalAgeWeeks != null ? `${c.gestationalAgeWeeks} weeks` : null },
                { label: 'Delivery',         value: v(c.deliveryMethod === 'other' ? c.deliveryMethodOther : c.deliveryMethod) },
                { label: 'History',          value: v(c.clinicalHistory) },
              ]} />
              <Section title="Weight" rows={[
                { label: 'Weight (trimmed)', value: c.placentaWeightG != null ? `${c.placentaWeightG} g` : null },
                { label: 'Percentile',       value: v(c.weightPercentile?.band) },
                { label: 'SGA / LGA',        value: c.weightPercentile?.isSmall ? 'Small for GA' : c.weightPercentile?.isLarge ? 'Large for GA' : null },
              ]} />
              <Section title="Findings" rows={[
                { label: 'Umbilical cord',   value: c.findings?.cord?.normal === false ? v(c.findings.cord.line) : `${c.cordVessels === 2 ? 'Two-vessel' : 'Trivascular'}, negative` },
                { label: 'Membranes',        value: c.findings?.membranes?.normal === false ? v(c.findings.membranes.line) : 'Negative for chorioamnionitis' },
                { label: 'Disc',             value: c.findings?.disc?.normal === false ? v(c.findings.disc.line) : 'Intact, negative' },
                { label: 'Villi / decidua',  value: c.findings?.villiDecidua?.normal === false ? v(c.findings.villiDecidua.line) : 'Negative for villitis/vasculopathy' },
              ]} />
              <Section title="Billing" rows={[
                { label: 'CPT', value: v(c.cpt) },
              ]} />
            </>
          ) : isLung ? (
            <>
              <Section title="Procedure" rows={[
                { label: 'Resection type',    value: v(c.resectionType) },
                { label: 'Treatment status',  value: v(c.treatmentStatus) },
                { label: 'Laterality',        value: v(c.laterality) },
                { label: 'Lobe',              value: v(c.lobe) },
              ]} />
              {(c.specimens || []).length > 0 && (
                <Section title="Specimens" rows={(c.specimens || []).map((s: any) => ({
                  label: `${s.letter}${s.isPrimary ? ' (primary)' : ''}`,
                  value: v(s.designation),
                }))} />
              )}
              <Section title="Tumor" rows={[
                { label: 'Histologic type',   value: v(c.histologicType) },
                { label: 'Grade',             value: v(c.histologicGrade) },
                { label: 'Invasive size',     value: c.invasiveSizeCm != null ? `${c.invasiveSizeCm} cm` : null },
                { label: 'Total size',        value: c.totalSizeCm != null ? `${c.totalSizeCm} cm` : null },
                { label: 'Pleural invasion',  value: v(c.pleuralInvasion) },
                { label: 'STAS',              value: v(c.stas) },
                { label: 'LVI',               value: v(c.lvi) },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT',          value: v(c.stage?.ptCategory) },
                { label: 'pN',          value: v(c.stage?.pnCategory) },
                { label: 'pM',          value: v(c.stage?.pmCategory) },
                { label: 'Stage group', value: v(c.stage?.stageGroup) },
              ]} />
              <Section title="Nodes" rows={[
                { label: 'Positive/examined', value: (c.nodes?.nodesPositive != null && c.nodes?.nodesExamined != null) ? `${c.nodes.nodesPositive}/${c.nodes.nodesExamined}` : null },
                { label: 'pN category', value: v(c.nodes?.pnCategory) },
              ]} />
              <Section title="Special Studies" rows={[
                { label: 'Molecular pending', value: c.specialStudies?.molecularPending ? v((c.specialStudies.molecularMarkers || []).join(', ') || 'Yes') : null },
                { label: 'IHC',               value: c.specialStudies?.ihcPerformed ? v(c.specialStudies.ihcDescription || 'Yes') : null },
              ]} />
            </>
          ) : isProstate ? (
            <>
              {(c.specimens || []).map((s: any, i: number) => (
                <Section key={i} title={`Specimen ${s.letter}`} rows={[
                  { label: 'Designation',  value: v(s.designation) },
                  { label: 'Carcinoma',    value: s.hasCarcinoma === true ? 'Yes' : s.hasCarcinoma === 'atypical' ? 'ASAP' : s.hasCarcinoma === false ? 'No (benign)' : null },
                  { label: 'Grade group',  value: v(s.gradeGroupLabel) },
                  { label: '% Pattern 4',  value: v(s.pattern4Pct) },
                  { label: 'Cores (+/total)', value: (s.coresPositive != null && s.coresTotal != null) ? `${s.coresPositive}/${s.coresTotal}` : null },
                  { label: 'IDC',          value: v(s.idc) },
                  { label: 'Cribriform',   value: v(s.cribriformGlands) },
                  { label: 'PNI',          value: v(s.perineumralInvasion) },
                  { label: 'PIN4',         value: s.pin4Performed ? v(s.pin4Result) : null },
                  { label: 'CPT',          value: v([s.cpt, ...(s.cptAddons||[])].filter(Boolean).join(', ')) },
                ]} />
              ))}
              <Section title="Case Summary" rows={[
                { label: 'Fat invasion', value: v(c.periprosataticFatInvasion) },
                { label: 'SV invasion',  value: v(c.seminalVesicleInvasion) },
                { label: 'Treatment effect', value: v(c.treatmentEffect) },
              ]} />
            </>
          ) : isPathology ? (
            <>
              {v(c.priorHistory?.clinicalHistory) && (
                <Section title="Clinical History" rows={[
                  { label: 'History', value: v(c.priorHistory.clinicalHistory) },
                ]} />
              )}
              {(c.specimens || []).map((s: any, i: number) => (
                <Section key={i} title={`Specimen ${s.letter}`} rows={[
                  { label: 'Designation', value: v(s.designation) },
                  { label: 'Category', value: v(s.specimenCategory) },
                  { label: 'Diagnosis', value: v(s.diagnosisLine || (s.diagnosisLines || []).join(' / ')) },
                  { label: 'Comment source', value: v(s.commentSource) },
                  { label: 'CPT', value: v(s.cpt) },
                  { label: 'CPT add-ons', value: v((s.cptAddons || []).join(', ')) },
                ]} />
              ))}
            </>
          ) : isEndo ? (
            <>
              <Section title="Procedure" rows={[
                { label: 'Procedure', value: v(ec?.cap.specimen.procedure) },
                { label: 'Integrity', value: v(ec?.cap.specimen.integrity) },
              ]} />
              <Section title="Clinical History" rows={[
                { label: 'Clinical history', value: v(ec?.priorHistory.clinicalHistory) },
                { label: 'Prior biopsy Dx', value: v(ec?.priorHistory.previousBiopsyResult) },
                { label: 'Radiology', value: v(ec?.priorHistory.radiologicFindings) },
              ]} />
              <Section title="Tumor" rows={[
                { label: 'Histologic type', value: v(ec?.cap.tumor.histologicType) },
                { label: 'FIGO grade', value: v(ec?.cap.tumor.histologicGrade) },
                { label: 'Tumor size', value: ec?.cap.tumor.tumorSizeMm != null ? `${ec.cap.tumor.tumorSizeMm} mm` : null },
                { label: 'Myometrial invasion', value: v(ec?.cap.tumor.myometrialInvasion) },
                { label: 'Myometrial invasion %', value: ec?.cap.tumor.myometrialInvasionPercent != null ? `${ec.cap.tumor.myometrialInvasionPercent}%` : null },
                { label: 'Lower uterine segment', value: v(ec?.cap.tumor.lowerUterineSegment) },
                { label: 'Cervical involvement', value: v(ec?.cap.tumor.cervicalInvolvement) },
                { label: 'Uterine serosal', value: v(ec?.cap.tumor.uterineSerosal) },
                { label: 'LVI', value: v(ec?.cap.tumor.lvi) },
                { label: 'LVI foci', value: ec?.cap.tumor.lviFoci != null ? String(ec.cap.tumor.lviFoci) : null },
                { label: 'Peritoneal washings', value: v(ec?.cap.tumor.peritonealWashings) },
                { label: 'Fallopian tubes', value: v(ec?.cap.tumor.fallopianTubes) },
                { label: 'Ovaries', value: v(ec?.cap.tumor.ovaries) },
                { label: 'Adnexal involvement', value: v(ec?.cap.tumor.adnexalInvolvement) },
                { label: 'Adenomyosis', value: v(ec?.cap.tumor.adenomyosis) },
              ]} />
              <Section title="Margins" rows={[
                { label: 'Status', value: v(ec?.cap.margins.status) },
                { label: 'Closest margin', value: ec?.cap.margins.closestMm != null ? `${ec.cap.margins.closestMm} mm` : null },
              ]} />
              <Section title="Lymph Nodes" rows={[
                { label: 'Result', value: endoNodeStr },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT', value: v(ec?.cap.stage.ptCategory) },
                { label: 'pN', value: v(ec?.cap.stage.pnCategory) },
                { label: 'pM', value: v(ec?.cap.stage.pmCategory) },
                { label: 'FIGO 2009', value: v(ec?.cap.stage.figoStage2009) },
                { label: 'FIGO 2023', value: v(ec?.cap.stage.figoStage2023) },
                { label: 'y-prefix (neoadjuvant)', value: ec?.cap.stage.yPrefix ? 'Yes' : null },
              ]} />
              <Section title="Biomarkers" rows={[
                { label: 'Source', value: v(ec?.cap.specialStudies.biomarkersSource) },
                { label: 'ER', value: v(ec?.cap.specialStudies.er) },
                { label: 'PR', value: v(ec?.cap.specialStudies.pr) },
                { label: 'MMR', value: v(ec?.cap.specialStudies.mmr) },
                { label: 'p53', value: v(ec?.cap.specialStudies.p53) },
              ]} />
            </>
          ) : isAppendixNet ? (
            <>
              <Section title="Procedure" rows={[
                { label: 'Procedure', value: v(c.cap?.specimen?.procedure) },
              ]} />
              <Section title="Tumor" rows={[
                { label: 'Site', value: v(c.cap?.tumor?.site) },
                { label: 'Grade', value: v(c.cap?.tumor?.grade) },
                { label: 'Size', value: c.cap?.tumor?.sizeCm != null ? `${c.cap.tumor.sizeCm} cm` : null },
                { label: 'Extent', value: v(c.cap?.tumor?.tumorExtent) },
                { label: 'Mitotic rate', value: c.cap?.tumor?.mitoticRate != null ? `${c.cap.tumor.mitoticRate}/2 mm²` : v(c.cap?.tumor?.mitoticRateCategory) },
                { label: 'Ki-67', value: c.cap?.tumor?.ki67Pct != null ? `${c.cap.tumor.ki67Pct}%` : v(c.cap?.tumor?.ki67Category) },
                { label: 'LVI', value: v(c.cap?.tumor?.lvi) },
                { label: 'PNI', value: v(c.cap?.tumor?.pni) },
              ]} />
              <Section title="Margins" rows={[
                { label: 'Status', value: v(c.cap?.margins?.status) },
                { label: 'Closest distance', value: c.cap?.margins?.closestDistanceCm != null ? `${c.cap.margins.closestDistanceCm} cm` : null },
              ]} />
              <Section title="Lymph Nodes" rows={[
                { label: 'Status', value: v(c.cap?.nodes?.status) },
                { label: 'Positive/examined', value: (c.cap?.nodes?.nodesPositive != null && c.cap?.nodes?.nodesExamined != null) ? `${c.cap.nodes.nodesPositive}/${c.cap.nodes.nodesExamined}` : null },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT', value: v(c.cap?.stage?.ptCategory) },
                { label: 'pN', value: v(c.cap?.stage?.pnCategory) },
                { label: 'pM', value: v(c.cap?.stage?.pmCategory) },
                { label: 'y-prefix', value: c.cap?.stage?.yPrefix ? 'Yes' : null },
              ]} />
              {(c.ihc || []).length > 0 && (
                <Section title="IHC" rows={(c.ihc as any[]).map((ab: any) => ({
                  label: ab.antibody,
                  value: v(ab.result),
                }))} />
              )}
            </>
          ) : (
            <>
              <Section title="Procedure" rows={[
                { label: 'Procedure', value: v(bc?.cap.specimen.procedure) },
                { label: 'Laterality', value: v(bc?.cap.specimen.laterality) },
              ]} />
              <Section title="Prior History" rows={[
                { label: 'Radiology', value: v(bc?.priorHistory?.radiology) },
                { label: 'Radiologic size', value: bc?.priorHistory?.radiologicSizeMm != null ? `${bc.priorHistory.radiologicSizeMm} mm` : null },
                { label: 'Prior biopsy Dx', value: v(bc?.priorHistory?.previousBiopsyResult) },
                { label: 'Prior markers', value: v(bc?.priorHistory?.previousCarcinomaMarkers) },
                { label: 'Clip type', value: v(bc?.priorHistory?.clipType) },
              ]} />
              <Section title="Tumor" rows={[
                { label: 'Histologic type', value: v(bt?.histologicType) },
                { label: 'Invasive size', value: bt?.invasiveSizeMm != null ? `${bt.invasiveSizeMm} mm` : null },
                { label: 'Focality', value: v(bt?.focality) },
                { label: 'Nottingham', value: nottStr },
                { label: 'LVI', value: v(bt?.lymphovascularInvasion) },
                { label: 'Skin involvement', value: bt?.skinInvolvement?.length ? bt.skinInvolvement.join(', ') : null },
                { label: 'Chest wall', value: v(bt?.chestWallInvolvement) },
                { label: 'Treatment effect (breast)', value: v(bt?.treatmentEffect) },
                { label: 'Treatment effect (nodes)', value: v(bt?.treatmentEffectNodes) },
              ]} />
              {bt?.dcisAssociated && /present/i.test(bt.dcisAssociated) && (
                <Section title="Associated DCIS" rows={[
                  { label: 'Grade', value: v(bt?.dcisGrade) },
                  { label: 'Extent', value: bt?.dcisExtentMm != null ? `${bt.dcisExtentMm} mm` : null },
                  { label: 'EIC', value: bt?.extensiveIntraductalComponent ? 'Present' : null },
                ]} />
              )}
              <Section title="Margins — Invasive" rows={[
                { label: 'Status', value: margInvasiveStr },
              ]} />
              <Section title="Margins — DCIS" rows={[
                { label: 'Status', value: margDcisStr },
              ]} />
              <Section title="Lymph Nodes" rows={[
                { label: 'Result', value: nodeStr },
                { label: 'Extranodal ext.', value: v(bn?.extranodalExtension) },
              ]} />
              <Section title="Stage" rows={[
                { label: 'pT', value: v(bc?.cap.stage.ptCategory) },
                { label: 'pN', value: v(bc?.cap.stage.pnCategory) },
                { label: 'pM', value: v(bc?.cap.stage.pmCategory) },
                { label: 'y-prefix (neoadjuvant)', value: bc?.cap.stage.yPrefix ? 'Yes' : null },
              ]} />
              <Section title="Biomarkers" rows={[
                { label: 'Source', value: v(bbio?.biomarkersSource) },
                { label: 'ER', value: erStr },
                { label: 'PR', value: prStr },
                { label: 'HER2 IHC', value: her2Str },
                { label: 'Ki-67', value: bbio?.ki67Percent != null ? `${bbio.ki67Percent}%` : null },
              ]} />
            </>
          )}
        </div>
      )}

      {tab === 'report' && (
        <div className="preview-report">
          <div style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={doRender} disabled={loading}>
              {loading ? 'Rendering…' : '↻ Render Report'}
            </button>
            {reportText && (
              <>
                <button onClick={() => navigator.clipboard.writeText(meditech ? sanitizeForLIS(reportText) : reportText)}>
                  Copy to Clipboard
                </button>
                <button
                  className="primary"
                  onClick={() => downloadText(`${c.organ || 'report'}_${c.receivedDate || 'draft'}.txt`, meditech ? sanitizeForLIS(reportText) : reportText)}
                >
                  Download .txt
                </button>
              </>
            )}
            <label className="meditech-toggle" title="Replaces em dashes, en dashes, smart quotes, and other non-ASCII characters that Meditech / LIS systems cannot handle">
              <input
                type="checkbox"
                checked={meditech}
                onChange={(e) => setMeditech(e.target.checked)}
              />
              <span>Meditech-safe</span>
            </label>
          </div>
          {meditech && reportText && (
            <div className="meditech-banner">
              ⚠ Meditech-safe mode: em dashes, en dashes, smart quotes and other special characters are substituted before copying or downloading.
            </div>
          )}
          {!reportText && !loading && (
            <div className="dim" style={{ marginTop: 16 }}>
              No report yet. Click ↻ Render Report or ask the agent to assemble the report.
            </div>
          )}
          {reportText && (
            <textarea
              className="report"
              value={meditech ? sanitizeForLIS(reportText) : reportText}
              onChange={(e) => { if (!meditech) setReportText(e.target.value); }}
              readOnly={meditech}
              style={{ width: '100%', flex: 1 }}
            />
          )}
        </div>
      )}
    </div>
  );
}
