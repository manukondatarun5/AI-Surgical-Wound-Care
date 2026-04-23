import { backendAPI } from './BackendAPIService';
import { woundClassificationService } from './WoundClassificationService';
import { PatientAnswers } from '../types';

export interface WoundAnalysisResult {
  overallHealth: number; // 0-100
  healingScore: number; // 0-100 (Unified progress score)
  rednessLevel: number; // 0-100
  swellingLevel: number; // 0-100
  dischargeDetected: boolean;
  dischargeType: 'none' | 'clear' | 'yellow' | 'green' | 'bloody' | 'serous' | 'purulent';
  woundSize: {
    width: number;
    height: number;
    area: number;
    perimeter: number;
  };
  edgeQuality: number; // 0-100 (how well edges are healing)
  tissueColor: {
    red: number;
    pink: number;
    yellow: number;
    black: number;
    white: number;
  };
  healingStage: 'hemostasis' | 'inflammatory' | 'proliferative' | 'maturation';
  woundType: string;
  riskLevel: 'normal' | 'warning' | 'infected' | 'critical' | 'low';
  confidence: number;
  detectedFeatures: string[];
  timestamp: Date;
  backendResults?: any; // Store full backend response
  boundaryImage?: string; // Base64 original image with wound boundary contour (from segmentation)
  overlayImage?: string;  // Base64 tissue segmentation overlay image
  statusLabel: string; // User-friendly status message (e.g., "Healing Well", "Critical Attention Required")
  statusColor: string; // Color code for the status (hex or tailwind class)
  severityLevel?: string; // Tissue-based severity tier: "Low" | "Moderate" | "High" | "Critical"
  severityLabel?: string; // Tissue-based sub-label: "Normal Healing" | "Active Infection" | etc.
  source?: string;       // Debug: indicates data lineage (e.g. backend_classify, default_fallback)
}

export interface ComparisonResult {
  improvement: number; // -100 to 100 (negative = worsening)
  rednessChange: number;
  sizeChange: number;
  edgeHealingChange: number;
  tissueChange?: {
    red: number; // positive means growth/improvement, negative means loss
    pink: number;
    yellow: number; // negative means reduction (good!), positive means growth (bad!)
    black: number;
    white: number;
  };
  dischargeChange: string;
  overallTrend: 'improving' | 'stable' | 'declining' | 'critical';
  daysSinceLastScan: number;
  healingRate: number; // expected vs actual
  recommendations: string[];
  warnings: string[];
  nextScanRecommendation: string;
}

export interface CareRecommendation {
  category: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  steps: string[];
  warnings: string[];
  frequency?: string;
}

class WoundAnalysisService {
  private isModelLoaded: boolean = false;

  async initialize(): Promise<void> {
    try {
      // Initialize classification service for similarity search
      // This might fail if initialization fails
      await woundClassificationService.initialize();
      console.log('Similarity search service initialized');
    } catch (e) {
      console.warn('WoundClassificationService failed to initialize, similarity search will be disabled:', e);
    }
    // No initialization needed for backend API
    this.isModelLoaded = true;
  }

  async analyzeWoundImage(imageData: string, caseId?: string, previousScore?: number, symptoms?: PatientAnswers): Promise<WoundAnalysisResult> {
    if (!this.isModelLoaded) {
      await this.initialize();
    }

    try {
      let similarLabelValue = 'Wound';
      const file = this.dataURLtoFile(imageData, 'wound_scan.jpg');

      // 1. Upload + Similarity Search (Parallel)
      console.log('[ANALYSIS] Starting Clinical Analysis (Backend Only)...');
      const [uploadResult, similarLabel] = await Promise.all([
        backendAPI.uploadImage(file, caseId),
        woundClassificationService.classifyWound(imageData)
          .then(result => (result.similarImages?.[0]?.woundType as string) || undefined)
          .catch(() => undefined)
      ]);

      if (similarLabel) similarLabelValue = similarLabel;

      if (!uploadResult.success) {
        throw new Error(uploadResult.error || 'Upload failed');
      }

      // 2. Classify Wound (Standardized logic_exports)
      const classification = await backendAPI.classifyWound(uploadResult.wound_id, similarLabelValue, symptoms);
      if (!classification.success) {
        throw new Error(classification.error || 'Classification failed');
      }

      // 3. Get Recommendations & Symptoms Integration
      const recommendations = await backendAPI.getRecommendations(
        classification.classification_id,
        classification.wound_type,
        classification.confidence,
        symptoms
      );

      // 4. Extract Final Metrics (Authoritative Backend Source)
      // Prioritize classification (direct CV) data over recommendation fallbacks
      const hasRecommendationData = recommendations && recommendations.success;
      const finalTissue = classification.tissue_composition || (hasRecommendationData ? recommendations.tissue_composition : null) || this.getDefaultAnalysis().tissueColor;
      const finalRedness = classification.redness_level ?? 30;
      const finalDischarge = classification.discharge_detected ?? false;
      const finalDischargeType = classification.discharge_type || 'none';
      const finalEdge = classification.edge_quality ?? 70;
      const finalConfidence = classification.confidence || 80;
      let healingScore = classification.severity_score ?? recommendations.severity_score ?? 50;

      // Apply stability dampener if previous score exists
      if (previousScore !== undefined && previousScore > 0) {
        const delta = healingScore - previousScore;
        if (Math.abs(delta) > 15) {
          // Only allow a maximum 15-point shift per scan to maintain stability
          // unless the new score is reaching the >95 "Healed" threshold.
          if (healingScore < 90 || previousScore < 80) {
            healingScore = Math.round(previousScore + (delta > 0 ? 15 : -15));
            console.log(`[ANALYSIS] Dampened jump from ${previousScore} to ${healingScore} (was ${recommendations.severity_score ?? classification.severity_score ?? 50})`);
          }
        }
      }

      // Risk Level Mapping
      let finalRiskLevel: any = this.mapBackendToRiskLevel(classification.wound_type);
      if (hasRecommendationData && recommendations.risk_level) {
        const rLevel = recommendations.risk_level.toUpperCase();
        if (rLevel.includes('CRITICAL') || rLevel.includes('VERY HIGH')) finalRiskLevel = 'critical';
        else if (rLevel.includes('HIGH') || rLevel.includes('INFECTED')) finalRiskLevel = 'infected';
        else if (rLevel.includes('MODERATE')) finalRiskLevel = 'warning';
        else if (rLevel.includes('MONITOR CLOSELY')) finalRiskLevel = 'warning';

        if (recommendations.risk_level === 'Monitor closely (wounds are open)') {
          finalRiskLevel = 'Monitor closely (wounds are open)';
        }
      }

      // 5. Build Final Result
      const combinedResult: WoundAnalysisResult = {
        ...(this.getDefaultAnalysis()),
        overallHealth: healingScore,
        healingScore: healingScore,
        rednessLevel: finalRedness,
        dischargeDetected: finalDischarge,
        dischargeType: finalDischargeType,
        edgeQuality: finalEdge,
        tissueColor: finalTissue,
        riskLevel: finalRiskLevel as any,
        healingStage: this.mapBackendToHealingStage(classification.wound_type),
        woundType: classification.wound_type,
        confidence: finalConfidence,
        detectedFeatures: [
          ...(classification.detectedFeatures || []),
          `Clinical: ${classification.wound_type}`,
          ...(hasRecommendationData ? [`Status: ${recommendations.risk_level}`] : [])
        ],
        // woundLocation removed per ROI removal task
        boundaryImage: classification.boundary_image,
        overlayImage: classification.overlay_image,
        timestamp: new Date(),
        source: classification.source || 'clinical_analysis',
        // Tissue-derived severity fields (from backend classify endpoint)
        severityLevel: classification.severity_level,   // e.g. "High", "Moderate", "Low", "Critical"
        severityLabel: classification.severity_label,   // e.g. "Active Infection", "Normal Healing"
        backendResults: {
          upload: uploadResult,
          classification: classification,
          recommendation: recommendations
        },
        ...this.generateStatusInfo(healingScore, finalRiskLevel)
      };

      // Map wound area
      const backendArea = classification.wound_area_pixels || classification.analysis?.wound_area_pixels;
      if (backendArea) {
        combinedResult.woundSize.area = backendArea;
      }

      // Auto-save removed to prevent persistence leak. 
      // Analysis is now saved only upon explicit user confirmation.

      return combinedResult;

    } catch (error: any) {
      console.error('[ANALYSIS] Clinical Analysis Failed:', error);

      // Propagate strict rejection errors so UI can handle them instead of showing defaults
      if (error.message && (error.message.includes("No active wound detected") || error.message.includes("non-wound image"))) {
        throw error;
      }

      return {
        ...this.getDefaultAnalysis(),
        detectedFeatures: [`Analysis Error: ${error.message || 'Server Unavailable'}`],
        backendResults: { error: String(error) }
      };
    }
  }

  private dataURLtoFile(dataurl: string, filename: string): File {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)?.[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    return new File([u8arr], filename, { type: mime });
  }

  private mapBackendToRiskLevel(woundType: string): 'low' | 'warning' | 'infected' | 'critical' {
    const type = (woundType || '').toLowerCase();
    if (type.includes('urgent') || type.includes('critical')) return 'critical';
    if (type.includes('infected') || type.includes('high')) return 'infected';
    if (type.includes('closely') || type.includes('monitor')) return 'warning';
    if (type.includes('delayed')) return 'warning';
    return 'low';
  }

  private mapBackendToHealingStage(woundType: string): 'hemostasis' | 'inflammatory' | 'proliferative' | 'maturation' {
    // This is a rough mapping, relying on local analysis for accuracy if backend is generic
    const type = (woundType || '').toLowerCase();
    if (type.includes('healing')) return 'proliferative';
    return 'inflammatory'; // Default
  }

  // Logic standardized to backend only. Local pixel analysis removed.

  /**
   * Clinical Healing Progress Score (0–100)
   *
   * Rubric (weighted sum of clinical domains):
   *   F1 – Tissue Quality      40%  (Pink = healthy; Yellow/Black = very bad)
   *   F2 – Edge Healing        20%  (edgeQuality directly, 0–100)
   *   F3 – Discharge Status    20%  (none=100, clear=70, bloody=45, yellow=20, green=5)
   *   F4 – Redness Level       20%  (inverted: high redness tanks the score)
   *
   * AI confidence acts only as a penalty when very low (< 60). It never inflates the score.
   *
   * Hard caps by risk level:
   *   critical  → score never exceeds 30
   *   infected  → score never exceeds 49
   *   warning   → score never exceeds 64
   *
   * Interpretation bands:
   *   80–100  Healing Excellently
   *   65–79   Healing Well
   *   50–64   Stable / Progressing
   *   35–49   Needs Monitoring
   *   20–34   Stalled / Concern
   *   0–19    At Risk / Critical
   */
  public calculateHealingScore(
    rednessLevel: number = 0,
    _swellingLevel: number = 0,   // kept for backwards-compat, not used directly
    edgeQuality: number = 50,     // Lowered default: unknown is not assumed good
    tissueColor?: { pink?: number; black?: number; yellow?: number; red?: number; white?: number },
    dischargeType: string = 'none',
    confidence: number = 80,
    riskLevel?: string,           // NEW: risk level for hard caps
    previousScore?: number,        // NEW: stability dampener
    symptoms?: PatientAnswers      // NEW: patient-reported symptoms
  ): number {
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

    // ── F1: Tissue Quality (0–100) ──────────────────────────────────────────
    // Healthy tissue (pink / granulation-red) boosts score;
    // Slough (yellow/white) and Necrosis (black) penalise heavily.
    let f1 = 35; // Conservative baseline for unknown tissue (was 60 — caused inflation)
    if (tissueColor) {
      const pink = tissueColor.pink || 0;
      const red = tissueColor.red || 0;
      const yellow = tissueColor.yellow || 0;
      const white = tissueColor.white || 0;
      const black = tissueColor.black || 0;
      const total = pink + red + yellow + white + black;
      if (total > 0) {
        // Tissue weightings per ANALYSIS_LOGIC.txt:
        //   Pink   = +1.0  (epithelialisation — best sign)
        //   Red    = +0.6  (granulation — good)
        //   Yellow = -1.2  (slough — bad)
        //   White  = -0.8  (fibrin — mild concern)
        //   Black  = -3.0  (necrosis — very bad)
        const raw = (pink * 1.0 + red * 0.6 + yellow * (-1.2) + white * (-0.8) + black * (-3.0));
        // raw is in range ~[-300, 100]; map to [0, 100]
        f1 = clamp(((raw + 200) / 300) * 100, 0, 100);
      }
    }

    // ── F2: Edge Healing (0–100) ────────────────────────────────────────────
    // Default is 50 (neutral), not 70 — unknown healing is not assumed good
    const f2 = clamp(edgeQuality !== undefined ? edgeQuality : 50, 0, 100);

    // ── F3: Discharge Status (0–100) ────────────────────────────────────────
    // Harsher penalties: yellow/green are serious infection indicators
    const dischargeScores: Record<string, number> = {
      'dry': 100,
      'none': 100,
      'no': 100,
      'clear': 70,
      'bloody': 45,
      'yellow': 20,
      'green': 5,
    };
    const f3 = dischargeScores[dischargeType.toLowerCase()] ?? 50;

    // ── F4: Redness (0–100, inverted) ───────────────────────────────────────
    // Stronger penalty: redness 0 = great (100), redness 100 = very bad (0)
    // Multiplier increased from 0.85 → 1.2 so high redness clearly drops the score
    const f4 = clamp(100 - (rednessLevel || 0) * 1.2, 0, 100);

    // ── Confidence dampener (never inflates, only penalises low confidence) ──
    // Confidence ≥ 60 → no penalty; below 60 → slight downward correction
    const confidencePenalty = confidence < 60 ? (60 - confidence) * 0.3 : 0;

    // ── Symptom-based Penalties ─────────────────────────────────────────────
    let symptomPenaltyValue = 0;
    if (symptoms) {
      if (symptoms.fever) symptomPenaltyValue += 30;
      if (symptoms.rednessSpread) symptomPenaltyValue += 20;
      const pLevel = String(symptoms.painLevel || 'none').toLowerCase();
      if (pLevel === 'severe' || pLevel === 'escalated') symptomPenaltyValue += 15;
      if (pLevel === 'mild' || pLevel === 'moderate') symptomPenaltyValue += 5;
    }

    // ── Weighted Sum (F1–F4 only; confidence removed from additive weights) ──
    // Weights redistributed: F1=40%, F2=20%, F3=20%, F4=20%
    const rawScore = (f1 * 0.40) + (f2 * 0.20) + (f3 * 0.20) + (f4 * 0.20) - confidencePenalty - symptomPenaltyValue;
    let score = Math.round(clamp(rawScore, 0, 100));

    // ── Stability Dampener ──────────────────────────────────────────────────
    // If a previous score exists, dampen any jump greater than 15 points
    // unless the case is clearly moving into a final healed state.
    if (previousScore !== undefined && previousScore > 0) {
      const delta = score - previousScore;
      if (Math.abs(delta) > 15) {
        // Only allow a maximum 15-point shift per scan to maintain stability
        // unless the new score is reaching the >95 "Healed" threshold.
        if (score < 90 || previousScore < 80) {
          score = Math.round(previousScore + (delta > 0 ? 15 : -15));
          console.log(`[SCORE] Dampened jump from ${previousScore} to ${score} (was ${Math.round(rawScore)})`);
        }
      }
    }
    // ── Hard caps based on clinical risk level ───────────────────────────────
    // Risk level overrides must cap the *number* too, not just the label
    if (riskLevel === 'critical') score = Math.min(score, 30);
    else if (riskLevel === 'infected') score = Math.min(score, 49);
    else if (riskLevel === 'warning' || String(riskLevel).includes('Monitor closely')) score = Math.min(score, 64);

    return score;
  }

  // Replaced by logic_exports backend analysis

  private getDefaultAnalysis(): WoundAnalysisResult {
    return {
      overallHealth: 75,
      rednessLevel: 35,
      swellingLevel: 25,
      dischargeDetected: false,
      dischargeType: 'none',
      woundSize: { width: 50, height: 30, area: 1200, perimeter: 160 },
      edgeQuality: 65,
      tissueColor: { red: 1, pink: 99, yellow: 0, black: 0, white: 0 },
      healingStage: 'proliferative',
      woundType: 'Surgical Wound',
      riskLevel: 'normal',
      confidence: 82,
      detectedFeatures: ['Healthy granulation tissue', 'Normal healing progress'],
      healingScore: 75,
      timestamp: new Date(),
      ...this.generateStatusInfo(75, 'normal')
    };
  }

  /**
   * Status label + colour based on the 0–100 professor-style healing score.
   *
   * Bands (aligned with calculateHealingScore rubric):
   *   85–100  Healing Excellently   🟢 Green
   *   70–84   Healing Well          🟢 Teal-green
   *   55–69   Stable / Progressing  🔵 Blue
   *   40–54   Needs Monitoring      🟡 Yellow
   *   25–39   Stalled               🟠 Orange
   *   0–24    At Risk / Critical    🔴 Red
   *
   * Risk-level overrides take priority when the AI explicitly detects
   * infection or critical signs, regardless of numeric score.
   */
  public generateStatusInfo(score: number, riskLevel: string): { statusLabel: string; statusColor: string; source?: string } {
    // Hard overrides from clinical risk level (label always matches risk)
    if (riskLevel === 'Monitor closely (wounds are open)') {
      return { statusLabel: 'Monitor closely (wounds are open)', statusColor: '#F2C94C' };
    }
    if (riskLevel === 'critical') {
      return { statusLabel: 'Critical Urgent', statusColor: '#EB5757' };
    }
    if (riskLevel === 'infected') {
      return { statusLabel: 'Infected / High Risk', statusColor: '#F2994A' };
    }
    if (riskLevel === 'warning') {
      // We can further differentiate here if we have backend metadata, 
      // but 'Needs Monitoring' is a safe umbrella. 
      // Let's use 'Monitor Closely' as the default for warning now.
      return { statusLabel: 'Monitor Closely', statusColor: '#F2C94C' };
    }

    if (riskLevel.includes('Monitor closely (wounds are open)')) {
      return { statusLabel: 'Monitor closely (wounds are open)', statusColor: '#F2C94C' };
    }

    if (riskLevel === 'low') {
      return { statusLabel: 'Low Risk', statusColor: '#27AE60' };
    }

    // Score-based bands — updated to match exact spec thresholds
    if (score >= 85) return { statusLabel: 'Healing Excellently', statusColor: '#27AE60' };
    if (score >= 70) return { statusLabel: 'Healing Well', statusColor: '#219653' };
    if (score >= 55) return { statusLabel: 'Stable / Progressing', statusColor: '#2F80ED' };
    if (score >= 40) return { statusLabel: 'Needs Monitoring', statusColor: '#F2C94C' };
    if (score >= 25) return { statusLabel: 'Stalled / Concern', statusColor: '#F2994A' };

    return { statusLabel: 'At Risk / Critical', statusColor: '#EB5757' };
  }

  compareWounds(current: WoundAnalysisResult, previous: WoundAnalysisResult, daysBetween: number): ComparisonResult {
    // 1. Percent Area Reduction (PAR)
    // Formula: ((prev_area - curr_area) / prev_area) * 100
    let areaReduction = 0;
    if (previous.woundSize.area > 0) {
      areaReduction = ((previous.woundSize.area - current.woundSize.area) / previous.woundSize.area) * 100;
      // Cap extreme growth penalty (e.g. going from 1px to 3600px shouldn't result in -360000%)
      if (areaReduction < -100) areaReduction = -100;
    }

    // Pass through metrics for UI
    const sizeChange = (areaReduction * -1); // Reverse sign for "Size Change" UI (negative is reduction/good)
    const rednessChange = previous.rednessLevel - current.rednessLevel;
    const edgeHealingChange = current.edgeQuality - previous.edgeQuality;

    // 2. Tissue Change Calculation
    // Mapping our tissue colors to medical terms:
    // Necrotic = black, Slough = yellow, Granulation = red + pink, Epithelial = white
    const necroticChange = current.tissueColor.black - previous.tissueColor.black;
    const sloughChange = current.tissueColor.yellow - previous.tissueColor.yellow;
    const granulationChange = (current.tissueColor.red + current.tissueColor.pink) - (previous.tissueColor.red + previous.tissueColor.pink);
    const epithelialChange = current.tissueColor.white - previous.tissueColor.white;

    // 3. Healing Index Calculation (As requested by User)
    // Score = (PAR * 0.4) + (Granulation * 0.25) + (Epithelial * 0.2) - (Necrotic * 0.1) - (Slough * 0.05)
    const healingIndex =
      (areaReduction * 0.3) + // Reduced weight (was 0.4)
      (granulationChange * 0.3) + // Increased weight (was 0.25)
      (epithelialChange * 0.2) -
      (necroticChange * 0.15) - // Increased penalty (was 0.1)
      (sloughChange * 0.05);

    // Bind the healing index directly to the exported 'improvement' delta
    // Cap at ±100 to prevent runaway values
    const improvement = Math.max(-100, Math.min(100, healingIndex));

    // 4. Healing Status Classification
    let overallTrend: 'improving' | 'stable' | 'declining' | 'critical';

    // Clinical Risk Override
    if (current.tissueColor.black > 40 || current.tissueColor.yellow > 50) {
      overallTrend = 'critical';
    } else if (healingIndex >= 20) {
      overallTrend = 'improving'; // "Rapid Healing"
    } else if (healingIndex >= 10) {
      overallTrend = 'improving'; // "Healing Improving"
    } else if (healingIndex >= 0) {
      overallTrend = 'stable';    // "Slow Healing"
    } else {
      overallTrend = 'declining'; // "Wound Worsening"
    }

    // Discharge comparison
    let dischargeChange = 'No change';
    if (current.dischargeType !== previous.dischargeType) {
      if (current.dischargeType === 'none' && previous.dischargeType !== 'none') {
        dischargeChange = 'Discharge resolved';
      } else if (current.dischargeType === 'green' || current.dischargeType === 'yellow') {
        dischargeChange = 'Discharge worsened - seek medical attention';
      } else {
        dischargeChange = `Changed from ${previous.dischargeType} to ${current.dischargeType}`;
      }
    }

    // Calculate expected healing rate
    const expectedDailyImprovement = 3; // Expected 3% improvement per day
    const expectedImprovement = expectedDailyImprovement * daysBetween;
    const healingRate = expectedImprovement > 0 ? (improvement / expectedImprovement) * 100 : 100;

    // Generate recommendations and warnings
    const { recommendations, warnings } = this.generateComparisonAdvice(current, previous, overallTrend, healingRate);

    // Next scan recommendation
    let nextScanRecommendation = '24 hours';
    if (overallTrend === 'critical') {
      nextScanRecommendation = 'Immediately after medical consultation';
    } else if (overallTrend === 'declining') {
      nextScanRecommendation = '12 hours';
    } else if (overallTrend === 'improving' && current.riskLevel === 'normal') {
      nextScanRecommendation = '48 hours';
    }

    // Calculate specific tissue deltas
    const tissueChange = {
      red: current.tissueColor.red - previous.tissueColor.red,
      pink: current.tissueColor.pink - previous.tissueColor.pink,
      yellow: current.tissueColor.yellow - previous.tissueColor.yellow,
      black: current.tissueColor.black - previous.tissueColor.black,
      white: current.tissueColor.white - previous.tissueColor.white,
    };

    return {
      improvement: Math.round(improvement),
      rednessChange: Math.round(rednessChange),
      sizeChange: Math.round(sizeChange),
      edgeHealingChange: Math.round(edgeHealingChange),
      dischargeChange,
      overallTrend,
      daysSinceLastScan: daysBetween,
      healingRate: Math.round(healingRate),
      recommendations,
      warnings,
      nextScanRecommendation,
      tissueChange,
    };
  }

  private generateComparisonAdvice(
    current: WoundAnalysisResult,
    previous: WoundAnalysisResult,
    trend: string,
    healingRate: number
  ): { recommendations: string[]; warnings: string[] } {
    const recommendations: string[] = [];
    const warnings: string[] = [];

    // Trend-based recommendations
    if (trend === 'improving') {
      recommendations.push('Continue current wound care routine');
      recommendations.push('Maintain clean and dry wound environment');
    } else if (trend === 'stable') {
      recommendations.push('Monitor wound closely for any changes');
      recommendations.push('Ensure adequate nutrition for healing');
    } else if (trend === 'declining') {
      warnings.push('Wound healing has slowed - consider medical consultation');
      recommendations.push('Review wound care technique');
      recommendations.push('Check for adequate blood flow to the area');
    }

    // Redness changes
    if (current.rednessLevel > previous.rednessLevel + 15) {
      warnings.push('Increased redness detected - possible inflammation or infection');
      recommendations.push('Monitor for fever or increased pain');
    } else if (current.rednessLevel < previous.rednessLevel - 10) {
      recommendations.push('Redness reducing - good progress');
    }

    // Size changes
    if (current.woundSize.area > previous.woundSize.area) {
      warnings.push('Wound appears larger - possible dehiscence');
      recommendations.push('Avoid strain on wound area');
    }

    // Discharge changes
    if (current.dischargeDetected && !previous.dischargeDetected) {
      warnings.push('New discharge detected');
      recommendations.push('Document discharge color and amount');
    }
    if (current.dischargeType === 'green' || current.dischargeType === 'yellow') {
      warnings.push('Purulent discharge indicates possible infection');
      recommendations.push('Seek medical evaluation within 24 hours');
    }

    // Healing rate
    if (healingRate < 50) {
      warnings.push('Healing slower than expected');
      recommendations.push('Review nutrition - ensure adequate protein intake');
      recommendations.push('Check blood sugar levels if diabetic');
    }

    // Stage-specific advice
    if (current.healingStage === 'inflammatory' && previous.healingStage === 'proliferative') {
      warnings.push('Wound may have regressed - signs of re-inflammation');
    }

    return { recommendations, warnings };
  }

  generateCareRecommendations(
    analysis: WoundAnalysisResult,
    patientAnswers: PatientAnswers
  ): CareRecommendation[] {
    const recommendations: CareRecommendation[] = [];

    // Cleaning recommendations based on wound status
    const cleaningRec: CareRecommendation = {
      category: 'Wound Cleaning',
      priority: analysis.riskLevel === 'infected' ? 'high' : 'medium',
      title: 'Daily Wound Cleansing',
      description: this.getCleaningDescription(analysis),
      steps: this.getCleaningSteps(analysis),
      warnings: [],
      frequency: analysis.riskLevel === 'normal' ? 'Once daily' : 'Twice daily',
    };

    // Use Backend API Cleaning Instructions if available
    if (analysis.backendResults?.recommendation?.cleaningInstructions) {
      cleaningRec.steps = analysis.backendResults.recommendation.cleaningInstructions;
      cleaningRec.description = "AI Recommended Cleaning Procedure";
    }

    if (analysis.dischargeDetected) {
      cleaningRec.warnings.push('Clean discharge gently, do not scrub');
    }
    recommendations.push(cleaningRec);

    // Dressing recommendations
    const dressingRec: CareRecommendation = {
      category: 'Wound Dressing',
      priority: !patientAnswers.dressingChanged ? 'high' : 'medium',
      title: 'Proper Dressing Technique',
      description: this.getDressingDescription(analysis),
      steps: this.getDressingSteps(analysis),
      warnings: [],
      frequency: this.getDressingFrequency(analysis, patientAnswers),
    };

    // Use Backend API Dressing Instructions if available
    if (analysis.backendResults?.recommendation?.dressingRecommendations) {
      // Convert string array to steps if needed
      const backendDressing = analysis.backendResults.recommendation.dressingRecommendations;
      if (Array.isArray(backendDressing)) {
        dressingRec.steps = backendDressing;
      } else {
        dressingRec.description = String(backendDressing);
      }
    }

    if (!patientAnswers.dressingChanged) {
      dressingRec.warnings.push('Dressing should be changed daily to prevent infection');
    }
    recommendations.push(dressingRec);

    // Nutrition recommendations
    const nutritionRec: CareRecommendation = {
      category: 'Nutrition',
      priority: 'medium',
      title: 'Diet for Wound Healing',
      description: 'Proper nutrition accelerates wound healing and tissue repair.',
      steps: [
        'Increase protein intake (eggs, lean meat, fish, legumes)',
        'Consume vitamin C rich foods (citrus, berries, peppers)',
        'Include zinc sources (nuts, seeds, whole grains)',
        'Stay well hydrated (8-10 glasses of water daily)',
        'Eat vitamin A foods (carrots, sweet potatoes, leafy greens)',
        'Consider collagen supplements if approved by doctor',
      ],
      warnings: ['Avoid excessive sugar which can delay healing'],
      frequency: 'Every meal',
    };

    // Use Backend API Diet Advice
    if (analysis.backendResults?.recommendation?.dietAdvice) {
      nutritionRec.steps = analysis.backendResults.recommendation.dietAdvice;
    }

    recommendations.push(nutritionRec);

    // Pain management if applicable
    if (patientAnswers.painLevel !== 'none') {
      const painRec: CareRecommendation = {
        category: 'Pain Management',
        priority: patientAnswers.painLevel === 'severe' ? 'high' : 'medium',
        title: 'Managing Wound Discomfort',
        description: this.getPainDescription(patientAnswers.painLevel),
        steps: this.getPainManagementSteps(patientAnswers.painLevel),
        warnings: [],
      };

      if (patientAnswers.painLevel === 'severe') {
        painRec.warnings.push('Severe pain may indicate infection - consult doctor');
      }
      recommendations.push(painRec);
    }

    // Warning signs to watch for
    const warningRec: CareRecommendation = {
      category: 'Warning Signs',
      priority: analysis.riskLevel !== 'normal' ? 'urgent' : 'high',
      title: 'When to Seek Medical Help',
      description: 'Monitor for these signs that require immediate medical attention.',
      steps: [
        'Increasing redness spreading from wound',
        'Fever above 38°C (100.4°F)',
        'Pus or foul-smelling discharge',
        'Wound edges separating',
        'Increasing pain after day 3',
        'Red streaks extending from wound',
        'Numbness around wound area',
      ],
      warnings: this.getCurrentWarnings(analysis, patientAnswers),
    };

    // Use Backend API Warning Signs
    if (analysis.backendResults?.recommendation?.warningsSigns) {
      warningRec.steps = analysis.backendResults.recommendation.warningsSigns;
    }
    // Use Backend API "When to seek help"
    if (analysis.backendResults?.recommendation?.whenToSeekHelp) {
      warningRec.warnings.push(...analysis.backendResults.recommendation.whenToSeekHelp);
    }

    recommendations.push(warningRec);

    // Activity recommendations
    const activityRec: CareRecommendation = {
      category: 'Activity & Rest',
      priority: 'medium',
      title: 'Movement and Rest Guidelines',
      description: 'Balance rest with gentle movement for optimal healing.',
      steps: this.getActivitySteps(analysis, patientAnswers),
      warnings: ['Avoid strenuous activities that strain the wound'],
    };

    // Use Backend API Activity Restrictions
    if (analysis.backendResults?.recommendation?.activityRestrictions) {
      activityRec.steps = analysis.backendResults.recommendation.activityRestrictions;
    }

    recommendations.push(activityRec);

    // Stage-specific care
    const stageRec: CareRecommendation = {
      category: 'Stage-Specific Care',
      priority: 'medium',
      title: `${this.capitalizeFirst(analysis.healingStage)} Stage Care`,
      description: this.getStageDescription(analysis.healingStage),
      steps: this.getStageCareSteps(analysis.healingStage),
      warnings: [],
    };
    recommendations.push(stageRec);

    return recommendations.sort((a, b) => {
      const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }

  async getPersonalizedRecommendations(
    analysis: WoundAnalysisResult,
    answers: PatientAnswers
  ): Promise<any> {
    if (!analysis.backendResults?.classification?.classification_id) {
      console.warn("No classification ID available for personalized recommendations");
      return null;
    }

    try {
      const symptoms = {
        pain_level: answers.painLevel,
        fever: answers.fever,
        discharge_type: answers.discharge,
        redness_spread: answers.rednessSpread,
        days_since_surgery: answers.daysSinceSurgery,
        dressing_changed: answers.dressingChanged
      };

      console.log("Fetching personalized recommendations with symptoms:", symptoms);

      const newRecommendations = await backendAPI.getRecommendations(
        analysis.backendResults.classification.classification_id,
        analysis.backendResults.classification.wound_type,
        analysis.confidence,
        symptoms
      );

      return newRecommendations;
    } catch (e) {
      console.error("Failed to get personalized recommendations:", e);
      return null;
    }
  }

  private getCleaningDescription(analysis: WoundAnalysisResult): string {
    if (analysis.riskLevel === 'infected') {
      return 'Infected wounds require careful cleaning with antiseptic solution. Seek medical guidance for proper treatment.';
    } else if (analysis.riskLevel === 'warning') {
      return 'Monitor wound closely during cleaning. Look for any changes in color, odor, or discharge.';
    }
    return 'Regular gentle cleaning helps prevent infection and promotes healthy healing tissue formation.';
  }

  private getCleaningSteps(analysis: WoundAnalysisResult): string[] {
    const steps = [
      'Wash hands thoroughly with soap for 20 seconds',
      'Remove old dressing carefully, moistening if stuck',
      'Clean wound with sterile saline or clean water',
      'Pat dry with sterile gauze, do not rub',
      'Apply prescribed ointment if recommended',
    ];

    if (analysis.dischargeDetected) {
      steps.splice(3, 0, 'Gently remove any discharge or debris');
    }

    if (analysis.riskLevel === 'infected' || analysis.riskLevel === 'warning' || String(analysis.riskLevel).includes('Monitor closely')) {
      steps.push('Use antiseptic solution as directed by healthcare provider');
    }

    // Specific instruction from user
    if (String(analysis.riskLevel).includes('Monitor closely')) {
      steps.push('RESTRICTION: Do not pour alcohol, hydrogen peroxide, or iodine inside deep wounds — they damage tissue and delay healing.');
    }

    return steps;
  }

  private getDressingDescription(analysis: WoundAnalysisResult): string {
    if (analysis.healingStage === 'maturation') {
      return 'Wound may benefit from minimal coverage. Keep clean and protected from sun.';
    } else if (analysis.dischargeDetected) {
      return 'Use absorbent dressing to manage drainage while maintaining moist healing environment.';
    }
    return 'Proper dressing protects wound from contamination and maintains optimal healing conditions.';
  }

  private getDressingSteps(analysis: WoundAnalysisResult): string[] {
    const steps = [
      'Ensure wound and surrounding skin are clean and dry',
      'Apply non-stick primary dressing directly on wound',
      'Cover with secondary absorbent layer if needed',
      'Secure with medical tape or bandage',
      'Ensure dressing is snug but not too tight',
    ];

    if (String(analysis.riskLevel).includes('Monitor closely')) {
      steps.push('Use clean gauze or cloth and apply direct pressure on the wound');
      steps.push('Apply antibiotic ointment if available');
      steps.push('Cover with sterile gauze or a clean bandage');
    }

    if (analysis.dischargeDetected) {
      steps.splice(2, 0, 'Use extra absorbent padding for drainage');
    }

    return steps;
  }

  private getDressingFrequency(analysis: WoundAnalysisResult, _answers: PatientAnswers): string {
    if (analysis.dischargeDetected && analysis.dischargeType !== 'clear') {
      return 'Every 8-12 hours or when soiled';
    } else if (analysis.riskLevel === 'warning' || analysis.riskLevel === 'infected') {
      return 'Every 12 hours';
    }
    return 'Every 24 hours';
  }

  private getPainDescription(painLevel: string): string {
    if (painLevel === 'severe') {
      return 'Severe pain requires attention. While some discomfort is normal, increasing pain may indicate complications.';
    }
    return 'Mild pain is normal during healing. Managing discomfort helps you rest and promotes healing.';
  }

  private getPainManagementSteps(painLevel: string): string[] {
    const steps = [
      'Take prescribed pain medication as directed',
      'Apply cold pack wrapped in cloth near (not on) wound',
      'Elevate affected area when possible',
      'Wear loose, comfortable clothing',
      'Practice relaxation techniques',
    ];

    if (painLevel === 'severe') {
      steps.unshift('Contact healthcare provider about pain level');
    }

    return steps;
  }

  private getCurrentWarnings(analysis: WoundAnalysisResult, answers: PatientAnswers): string[] {
    const warnings: string[] = [];

    if (answers.fever) {
      warnings.push('⚠️ Fever reported - may indicate systemic infection');
    }
    if (answers.rednessSpread) {
      warnings.push('⚠️ Spreading redness - possible cellulitis');
    }
    if (analysis.dischargeType === 'green' || analysis.dischargeType === 'yellow') {
      warnings.push('⚠️ Abnormal discharge detected in image');
    }
    if (analysis.tissueColor.black > 10) {
      warnings.push('⚠️ Dark tissue detected - possible necrosis');
    }
    if (analysis.riskLevel === 'critical') {
      warnings.push('🚨 SEEK IMMEDIATE MEDICAL ATTENTION');
    }

    return warnings;
  }

  private getActivitySteps(_analysis: WoundAnalysisResult, answers: PatientAnswers): string[] {
    if (answers.daysSinceSurgery < 3) {
      return [
        'Prioritize rest for first 72 hours',
        'Avoid lifting anything heavy',
        'Keep wound area elevated when resting',
        'Short walks to prevent blood clots',
        'No bathing - use sponge bath',
      ];
    } else if (answers.daysSinceSurgery < 7) {
      return [
        'Gradually increase light activity',
        'Continue to avoid strenuous exercise',
        'Short walks several times daily',
        'May shower if wound is sealed',
        'No swimming or submerging wound',
      ];
    }
    return [
      'Resume normal light activities',
      'Avoid activities that stretch wound area',
      'Listen to your body - rest if tired',
      'Gradually increase activity level',
      'Protect wound from sun exposure',
    ];
  }

  private getStageDescription(stage: string): string {
    const descriptions: Record<string, string> = {
      hemostasis: 'Fresh wound stage where blood clotting occurs. Focus on keeping clean and protected.',
      inflammatory: 'Body is fighting potential infection. Some redness and swelling is normal.',
      proliferative: 'New tissue is forming. This is active healing - maintain moist environment.',
      maturation: 'Scar tissue is strengthening. Wound closure is occurring.',
    };
    return descriptions[stage] || descriptions.inflammatory;
  }

  private getStageCareSteps(stage: string): string[] {
    const stageSteps: Record<string, string[]> = {
      hemostasis: [
        'Apply gentle pressure if any bleeding',
        'Keep wound covered and sterile',
        'Avoid disturbing blood clot',
        'Monitor for excessive bleeding',
      ],
      inflammatory: [
        'Clean wound daily',
        'Monitor redness boundaries with marker',
        'Cold compress for swelling',
        'Watch for increasing pain or fever',
      ],
      proliferative: [
        'Maintain moist wound environment',
        'Increase protein intake',
        'Avoid disrupting new tissue',
        'Consider vitamin C supplementation',
      ],
      maturation: [
        'Protect scar from sun exposure',
        'Consider silicone scar sheets',
        'Gentle massage may help',
        'Keep area moisturized',
      ],
    };
    return stageSteps[stage] || stageSteps.inflammatory;
  }

  private capitalizeFirst(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Blends Backend AI tissue composition with Local Pixel analysis.
   * Priority: 
   *   - 100% Backend if Gemini analyzed the image (full vision capability)
   *   - 90% Backend if TFLite fallback used (clinically better than raw pixels)
   *   - Avoids "Pink" bias by distributing rounding errors proportionally
   */
  // Logic standardized to backend only. Blending removed.
  /**
   * Repairs legacy analysis data that might have incorrect scores (the 100% bug)
   * or "Unavailable" AI recommendations.
   */
  repairLegacyAnalysis(analysis: WoundAnalysisResult, classification?: any, recommendation?: any): WoundAnalysisResult {
    const hasIssues = (analysis.overallHealth >= 100 && (analysis.rednessLevel > 15 || analysis.dischargeDetected)) ||
      recommendation?.summary?.toLowerCase().includes('unavailable');

    if (!hasIssues) return analysis;

    console.log('Repairing legacy analysis data:', { id: analysis.timestamp, oldScore: analysis.overallHealth });

    // 1. Recalculate score if it's suspiciously high
    if (analysis.overallHealth >= 95 && (analysis.rednessLevel > 15 || analysis.dischargeDetected || analysis.riskLevel !== 'normal')) {
      const healingScore = this.calculateHealingScore(
        analysis.rednessLevel,
        0, // swelling not stored in top level typically
        analysis.edgeQuality,
        analysis.tissueColor,
        analysis.dischargeType,
        analysis.confidence || 80,
        analysis.riskLevel
      );
      analysis.overallHealth = healingScore;
      analysis.healingScore = healingScore;
    }

    // 1b. Sync risk level from recommendation if available
    if (recommendation && recommendation.risk_level) {
      const recRisk = recommendation.risk_level.toLowerCase();
      const riskPriority = { 'critical': 3, 'infected': 2, 'infected signs': 2, 'high': 2, 'warning': 1, 'moderate': 1, 'normal': 0, 'low': 0 };
      const currentPrio = riskPriority[analysis.riskLevel as keyof typeof riskPriority] || 0;
      const recPrio = riskPriority[recRisk as keyof typeof riskPriority] || 0;

      if (recPrio > currentPrio) {
        if (recRisk.includes('critical')) analysis.riskLevel = 'critical';
        else if (recRisk.includes('infected') || recRisk.includes('high')) analysis.riskLevel = 'infected';
        else if (recRisk.includes('warning') || recRisk.includes('moderate')) analysis.riskLevel = 'warning';
      }
    }

    // 2. Update status info based on final score and risk
    const statusInfo = this.generateStatusInfo(analysis.overallHealth, analysis.riskLevel);
    Object.assign(analysis, statusInfo);

    // 3. Fix 'Unavailable' summary locally if needed
    if (recommendation?.summary?.toLowerCase().includes('unavailable')) {
      const risk = analysis.riskLevel;
      if (risk === 'critical') {
        recommendation.summary = "CRITICAL: Urgent medical review required. Indications of necrosis or significant surgical complications detected.";
      } else if (risk === 'infected') {
        recommendation.summary = "INFECTION WARNING: Signs of active infection or significant inflammatory response. Please consult your surgical team.";
      } else if (risk === 'warning') {
        recommendation.summary = "MONITORING REQUIRED: Healing is progressing but shows some signs of delay or irritation. Ensure strict hygiene.";
      } else {
        recommendation.summary = "HEALING NORMALLY: Wound appears to be on track. Continue prescribed cleaning and dressing routine.";
      }
      recommendation.is_fallback = true;

      // Ensure other fields aren't empty
      if (!recommendation.cleaning_instructions || recommendation.cleaning_instructions.length === 0) {
        recommendation.cleaning_instructions = ["Clean with sterile saline", "Pat dry with fresh gauze"];
      }
      if (!recommendation.warning_signs || recommendation.warning_signs.length === 0) {
        recommendation.warning_signs = ["Increased pain", "Fever", "Spreading redness"];
      }
    }

    if (analysis.backendResults) {
      const clf = classification || analysis.backendResults.classification;
      const raw = analysis.backendResults.rawAnalysis;

      // Recover missing images from backend raw data if needed
      if (!analysis.boundaryImage) {
        analysis.boundaryImage = clf?.boundary_image || raw?.lab_metrics?.boundary_image;
      }
      if (!analysis.overlayImage) {
        analysis.overlayImage = clf?.overlay_image || raw?.lab_metrics?.overlay_image;
      }
    }

    return analysis;
  }
}

export const woundAnalysisService = new WoundAnalysisService();
