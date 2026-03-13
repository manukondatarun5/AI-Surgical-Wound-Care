import { useState, useRef, useMemo } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area } from 'recharts';
import { Screen, WoundImage, PatientAnswers } from '../types';
import { useAnalysis } from '../context/AnalysisContext';
import { WoundAnalysisResult } from '../services/WoundAnalysisService';
import { useAppSettings } from '../context/AppSettingsContext';
import { reportGenerator } from '../utils/ReportGenerator';

interface WoundProgressScreenProps {
  onNavigate: (screen: Screen) => void;
  onGoBack: () => void;
  woundHistory: WoundImage[];
  onAddNewScan: (image: WoundImage) => void;
  selectedWound?: WoundImage | null;
}

export function WoundProgressScreen({ onNavigate, onGoBack, woundHistory, onAddNewScan }: WoundProgressScreenProps) {
  const { t, showToast } = useAppSettings();
  const {
    isAnalyzing,
    analyzeImage,
    compareWithPrevious,
    woundHistory: contextHistory,
    addWoundToHistory,
    currentCase
  } = useAnalysis();


  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [uploadedAnalysis, setUploadedAnalysis] = useState<WoundAnalysisResult | null>(null);
  const [analysisComplete, setAnalysisComplete] = useState(false);

  const [showWoundDetailModal, setShowWoundDetailModal] = useState(false);
  const [selectedWoundForDetail, setSelectedWoundForDetail] = useState<any>(null);
  const [imageView, setImageView] = useState<'original' | 'boundary' | 'overlay'>('original');
  const [showReportOptions, setShowReportOptions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [answers, setAnswers] = useState<PatientAnswers>({
    daysSinceSurgery: 0,
    painLevel: 'none',
    discharge: 'no',
    fever: false,
    rednessSpread: false,
    dressingChanged: true,
  });
  const [showQuestions, setShowQuestions] = useState(false);

  // Use context history if available, otherwise use props
  const actualHistory = contextHistory.length > 0 ? contextHistory.map(w => ({
    id: w.id,
    url: w.imageData,
    date: new Date(w.timestamp),
    status: w.analysis.riskLevel as any,
    healingStage: w.analysis.healingStage,
    analysis: w.analysis,
    comparison: w.comparison
  })) : woundHistory;

  // Sort history by date (newest first)
  const sortedHistory = useMemo(() => {
    if (!actualHistory || actualHistory.length === 0) return [];
    return [...actualHistory].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [actualHistory]);



  // Get current healing score (Unified)
  const currentScore = sortedHistory.length > 0 ? (
    sortedHistory[0].analysis?.healingScore || 0
  ) : 0;

  // Calculate improvement accurately
  const firstScan = sortedHistory[sortedHistory.length - 1];
  const firstScore = sortedHistory.length > 0 ? firstScan.analysis?.healingScore || 0 : 0;

  // Calculate improvement (Recent scan vs previous scan)
  const improvement = sortedHistory.length > 0 && (sortedHistory[0] as any).comparison
    ? (sortedHistory[0] as any).comparison.improvement
    : (currentScore - firstScore);

  // Generate chart data using unified score
  const chartData = useMemo(() => {
    if (!sortedHistory || sortedHistory.length === 0) return [];
    const chronologicalHistory = [...sortedHistory].reverse();
    return chronologicalHistory.map((scan) => ({
      date: new Date(scan.date).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' }),
      healingScore: Math.min(100, Math.max(0, scan.analysis?.healingScore || 0)),
    }));
  }, [sortedHistory]);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (date: Date) => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const getStatusMessage = (scan: any): string => {
    if (scan.analysis?.statusLabel) return scan.analysis.statusLabel;
    const score = scan.analysis?.healingScore || 0;
    if (score >= 80) return 'Healing excellently — keep it up!';
    if (score >= 65) return 'Healing well — maintain your routine';
    if (score >= 50) return 'Stable — continue treatment as directed';
    if (score >= 35) return 'Needs monitoring — review care steps';
    if (score >= 20) return 'Stalled — consider medical consultation';
    return 'At risk — seek medical attention';
  };



  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const imageUrl = reader.result as string;
        setUploadedImageUrl(imageUrl);
        setShowQuestions(true);
        setAnalysisComplete(false);
        setShowUploadModal(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartAnalysis = async () => {
    if (!uploadedImageUrl || !currentCase) return;

    try {
      // Analyze with collected symptoms
      const analysis = await analyzeImage(uploadedImageUrl, currentCase.id, answers);

      if (analysis.backendResults?.isInvalidImage) {
        showToast(analysis.backendResults.error || "Invalid Image: This does not appear to be a clinical wound photo.", "error");
        setUploadedImageUrl(null);
        setShowQuestions(false);
        return;
      }

      let backendWoundId = Date.now().toString(); // Fallback
      if (analysis.backendResults?.upload?.wound_id) {
        backendWoundId = analysis.backendResults.upload.wound_id.toString();
      }

      // Comparison with previous scan if available
      let comparison = null;
      if (sortedHistory.length > 0) {
        comparison = compareWithPrevious(analysis);
        if (comparison) {
          (analysis as any).improvement = comparison.improvement;
        }
      }

      setUploadedAnalysis(analysis);
      setShowQuestions(false);
      setAnalysisComplete(true);

      // Save to history (if not healed/invalid)
      const isHealed = analysis.backendResults?.is_healed ||
        ['Scar', 'Normal Skin', 'Invalid Screenshot', 'Invalid Object'].includes(analysis.backendResults?.classification?.wound_type);

      if (!isHealed) {
        addWoundToHistory(uploadedImageUrl, analysis, answers, comparison);

        const newScan: WoundImage = {
          id: backendWoundId,
          caseId: currentCase.id,
          url: uploadedImageUrl,
          date: new Date(),
          status: analysis.riskLevel as any,
          healingStage: analysis.healingStage,
          analysis: analysis,
        };

        onAddNewScan(newScan);
      }
    } catch (error) {
      console.error('Error analyzing image:', error);
      showToast('Failed to analyze image. Please try again.', 'error');
    }
  };

  const handleDownloadReport = async () => {
    if (!currentCase || sortedHistory.length === 0) return;
    setShowReportOptions(false);
    try {
      await reportGenerator.downloadReport(currentCase, sortedHistory, currentScore, improvement, t, showToast);
    } catch (e) {
      showToast('Failed to generate report', 'error');
    }
  };

  const handleShareReport = async () => {
    if (!currentCase || sortedHistory.length === 0) return;
    setShowReportOptions(false);
    try {
      await reportGenerator.shareReport(currentCase, sortedHistory, currentScore, improvement, t, showToast);
    } catch (e) {
      showToast('Failed to share report', 'error');
    }
  };

  const updateAnswer = (field: keyof PatientAnswers, value: any) => {
    setAnswers(prev => ({ ...prev, [field]: value }));
  };

  // Empty state
  if (!woundHistory || woundHistory.length === 0) {
    return (
      <div className="min-h-screen bg-[#F9FBFF] p-4">
        <div className="flex items-center gap-4 pt-4 pb-6">
          <button onClick={onGoBack} className="w-10 h-10 bg-white rounded-xl shadow-md flex items-center justify-center">
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#2F80ED] rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-xl font-semibold text-gray-800">Wound History</h1>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center py-16">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">No Wound Scans Yet</h2>
          <p className="text-gray-500 text-center mb-6 max-w-xs">Upload your first wound image to start tracking your healing progress.</p>
          <button onClick={() => onNavigate('upload')} className="bg-gradient-to-r from-[#8B5CF6] to-[#A855F7] text-white px-6 py-3 rounded-xl font-medium shadow-md flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Capture First Image
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FBFF] p-4 pb-24">
      {/* Header */}
      <div className="flex items-center gap-4 pt-4 pb-6">
        <button onClick={onGoBack} className="w-10 h-10 bg-white rounded-xl shadow-md flex items-center justify-center">
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#2F80ED] rounded-xl flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-semibold text-gray-800">{currentCase ? currentCase.name : 'Wound History'}</h1>
            {currentCase && <p className="text-sm text-gray-500">Case #{currentCase.id}</p>}
          </div>
        </div>
        {currentCase && sortedHistory.length > 0 && (
          <button onClick={() => setShowReportOptions(true)} className="ml-auto flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100 text-[#8B5CF6] font-medium hover:bg-gray-50 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            <span className="hidden sm:inline">Report</span>
          </button>
        )}
      </div>

      {/* Healed Status Banner */}
      {(currentCase?.status === 'Healed' || currentScore >= 95) && (
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-2xl p-6 shadow-lg mb-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-20">
            <svg className="w-24 h-24" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
          </div>
          <div className="relative z-10 text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 scale-110">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-2xl font-bold mb-2">Wound Fully Healed!</h2>
            <p className="text-white/90 mb-4 px-4">The clinical analysis shows your wound has reached recovery status. No further check progress needed.</p>
            <div className="inline-block bg-white text-emerald-600 px-4 py-2 rounded-full font-bold text-sm shadow-sm">Status: Recovered</div>
          </div>
        </div>
      )}

      {/* Healing Status Card */}
      {(currentCase?.status !== 'Healed' && currentScore < 95) && (
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-4 border-l-4 transition-colors" style={{ borderLeftColor: sortedHistory[0]?.analysis?.statusColor || '#27AE60' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center transition-colors" style={{ backgroundColor: sortedHistory[0]?.analysis?.statusColor || '#27AE60' }}>
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-lg" style={{ color: sortedHistory[0]?.analysis?.statusColor || '#27AE60' }}>{sortedHistory[0]?.analysis?.statusLabel || 'Healing'}</span>
                </div>
                <p className="text-gray-500 text-sm">
                  {sortedHistory[0]?.analysis?.riskLevel === 'critical' ? 'Urgent medical attention may be needed.' :
                    sortedHistory[0]?.analysis?.riskLevel === 'infected' ? 'Possible signs of infection detected.' :
                      improvement > 0 ? 'Your wound is showing improvement!' : 'Maintain your current care routine.'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold" style={{ color: sortedHistory[0]?.analysis?.statusColor || '#27AE60' }}>{currentScore}%</div>
              <p className="text-gray-400 text-xs">Current Score</p>
            </div>
          </div>
        </div>
      )}

      {/* Healing Progress Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="healingGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.2} /><stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} stroke="#E5E7EB" axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fontSize: 10, fill: '#9CA3AF' }} stroke="#E5E7EB" axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="healingScore" stroke="none" fill="url(#healingGradient)" />
                <Line type="monotone" dataKey="healingScore" stroke="#8B5CF6" strokeWidth={2} dot={{ fill: '#8B5CF6', r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Capture Button */}
      {(currentCase?.status !== 'Healed' && currentScore < 95) ? (
        <button onClick={() => fileInputRef.current?.click()} className="w-full bg-gradient-to-r from-[#8B5CF6] to-[#A855F7] text-white py-4 rounded-2xl font-medium shadow-lg flex items-center justify-center gap-3 mb-4">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          Capture New Image
        </button>
      ) : (
        <div className="w-full bg-gray-100 text-gray-400 py-4 rounded-2xl font-medium flex items-center justify-center gap-3 mb-4 border border-dashed border-gray-300">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
          Case Successfully Concluded
        </div>
      )}

      <input ref={fileInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileSelect} className="hidden" />

      {/* Image History List */}
      <div className="bg-white rounded-2xl p-4 shadow-sm mb-4">
        <h2 className="font-semibold text-gray-800 mb-4">Image History ({sortedHistory.length} captures)</h2>
        <div className="space-y-4">
          {sortedHistory.map((scan, index) => (
            <div key={scan.id} onClick={() => { setSelectedWoundForDetail(scan); setShowWoundDetailModal(true); setImageView('original'); }} className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer">
              <div className="relative">
                <div className="w-16 h-16 rounded-xl overflow-hidden"><img src={scan.url} alt="Scan" className="w-full h-full object-cover" /></div>
                <div className="absolute -top-1 -left-1 w-5 h-5 bg-[#27AE60] rounded-full flex items-center justify-center text-white text-[10px] font-bold">{sortedHistory.length - index}</div>
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-500 text-xs">{formatDate(scan.date)} • {formatTime(scan.date)}</span>
                </div>
                <p className="font-bold text-sm" style={{ color: scan.analysis?.statusColor || '#6B7280' }}>{scan.analysis?.healingScore || 0}% Healing Score</p>
                <p className="text-gray-600 text-[11px] truncate">{getStatusMessage(scan)}</p>
              </div>
              <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </div>
          ))}
        </div>
      </div>



      {/* Upload/Symptom Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/70 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 pb-2 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">New Analysis</h2>
              <button onClick={() => { setShowUploadModal(false); setUploadedImageUrl(null); }} className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center"><svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>

            <div className="overflow-y-auto p-6 pt-2">
              {uploadedImageUrl && <img src={uploadedImageUrl} className="w-full h-40 object-cover rounded-2xl mb-6 shadow-sm" />}

              {showQuestions ? (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-bold text-gray-800 mb-1">Clincal Symptoms</h3>
                    <p className="text-sm text-gray-500 mb-4">Tell us how you're feeling for a more accurate score.</p>
                  </div>

                  {/* Pain Level */}
                  <div className="space-y-3">
                    <label className="text-sm font-semibold text-gray-700">How would you rate your pain?</label>
                    <div className="grid grid-cols-4 gap-2">
                      {['none', 'mild', 'moderate', 'severe'].map((level) => (
                        <button key={level} onClick={() => updateAnswer('painLevel', level)} className={`py-2 rounded-xl text-xs font-bold transition-all ${answers.painLevel === level ? 'bg-[#8B5CF6] text-white shadow-lg' : 'bg-gray-50 text-gray-500'}`}>
                          {level.charAt(0).toUpperCase() + level.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Yes/No Toggles */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                      <div><p className="font-bold text-gray-800">Fever</p><p className="text-xs text-gray-500">Feeling unusually warm?</p></div>
                      <button onClick={() => updateAnswer('fever', !answers.fever)} className={`w-14 h-8 rounded-full relative transition-colors ${answers.fever ? 'bg-[#8B5CF6]' : 'bg-gray-300'}`}><div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${answers.fever ? 'left-7' : 'left-1'}`} /></button>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                      <div><p className="font-bold text-gray-800">Redness Spread</p><p className="text-xs text-gray-500">Is the red area getting larger?</p></div>
                      <button onClick={() => updateAnswer('rednessSpread', !answers.rednessSpread)} className={`w-14 h-8 rounded-full relative transition-colors ${answers.rednessSpread ? 'bg-[#8B5CF6]' : 'bg-gray-300'}`}><div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${answers.rednessSpread ? 'left-7' : 'left-1'}`} /></button>
                    </div>
                  </div>

                  {/* Discharge Selection */}
                  <div className="space-y-3">
                    <label className="text-sm font-semibold text-gray-700">Any unusual discharge?</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['no', 'serous', 'bloody', 'purulent'].map((type) => (
                        <button key={type} onClick={() => updateAnswer('discharge', type)} className={`py-3 px-4 rounded-xl text-xs font-bold text-left transition-all ${answers.discharge === type ? 'bg-[#8B5CF6] text-white shadow-md' : 'bg-gray-50 text-gray-600'}`}>
                          {type === 'no' ? 'None' : type.charAt(0).toUpperCase() + type.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button onClick={handleStartAnalysis} disabled={isAnalyzing} className="w-full bg-gradient-to-r from-[#8B5CF6] to-[#A855F7] text-white py-4 rounded-2xl font-bold shadow-xl mt-4 flex items-center justify-center gap-2">
                    {isAnalyzing ? <><svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg> Analyzing...</> : 'Analyze Wound'}
                  </button>
                </div>
              ) : analysisComplete ? (
                <div className="space-y-6">
                  {/* Result Summary */}
                  <div className="text-center pb-4">
                    <div className="text-5xl font-black mb-1" style={{ color: uploadedAnalysis?.statusColor }}>{uploadedAnalysis?.healingScore}%</div>
                    <p className="text-gray-500 font-bold uppercase tracking-wider text-xs">Healing Score</p>
                  </div>

                  {/* Comparison Trend removed per user request */}

                  <button onClick={() => { setShowUploadModal(false); setUploadedImageUrl(null); }} className="w-full bg-[#8B5CF6] text-white py-4 rounded-2xl font-bold shadow-lg">View Detailed Progress</button>
                </div>
              ) : (
                <div className="py-12 flex flex-col items-center">
                  <div className="w-16 h-16 border-4 border-[#8B5CF6]/20 border-t-[#8B5CF6] rounded-full animate-spin mb-4" />
                  <p className="text-gray-600 font-bold">Processing clinical data...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}



      {/* Detail Modal */}
      {showWoundDetailModal && selectedWoundForDetail && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-0 sm:p-4" onClick={() => setShowWoundDetailModal(false)}>
          <div className="bg-white w-full h-full sm:h-auto sm:max-w-2xl sm:rounded-[40px] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
              <img
                src={
                  imageView === 'boundary' && selectedWoundForDetail.analysis?.boundaryImage ? selectedWoundForDetail.analysis.boundaryImage :
                    imageView === 'overlay' && selectedWoundForDetail.analysis?.overlayImage ? selectedWoundForDetail.analysis.overlayImage :
                      selectedWoundForDetail.url
                }
                alt="Wound Detail"
                className="w-full h-full object-cover"
              />
              <button
                onClick={() => setShowWoundDetailModal(false)}
                className="absolute top-6 right-6 w-10 h-10 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

            <div className="flex-1 overflow-y-auto p-8 rounded-t-[40px] -mt-10 bg-white relative z-10">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-3xl font-black text-gray-900">{selectedWoundForDetail.analysis?.healingScore}%</h2>
                  <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px] mt-1">Healing Progress Score</p>
                </div>
                <div className="text-right">
                  <div className="px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm" style={{ backgroundColor: selectedWoundForDetail.analysis?.statusColor + '20', color: selectedWoundForDetail.analysis?.statusColor }}>{selectedWoundForDetail.analysis?.riskLevel} Risk</div>
                  <p className="text-gray-400 font-bold text-[10px] mt-2 italic">{formatDate(selectedWoundForDetail.date)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-8">
                {(selectedWoundForDetail.analysis?.tissueColor && Object.values(selectedWoundForDetail.analysis.tissueColor).some((v: any) => v > 0)) ? (
                  <div className="bg-gray-50 p-5 rounded-3xl border border-gray-100">
                    <p className="text-[10px] font-black text-gray-400 uppercase mb-3">Tissue Breakdown</p>
                    <div className="space-y-3">
                      {['Red', 'Pink', 'Yellow', 'Black'].map(color => {
                        const val = (selectedWoundForDetail.analysis?.tissueColor?.[color.toLowerCase() as keyof typeof selectedWoundForDetail.analysis.tissueColor] || 0);
                        return (
                          <div key={color} className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full shadow-sm" style={{ backgroundColor: color.toLowerCase() }} />
                            <span className="text-xs font-bold text-gray-700 flex-1">{color}</span>
                            <span className="text-xs font-black text-gray-900">{val}%</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 p-5 rounded-3xl border border-gray-100 flex flex-col items-center justify-center text-center h-full">
                    <svg className="w-8 h-8 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" /></svg>
                    <p className="text-gray-500 font-bold text-sm">{selectedWoundForDetail.analysis?.backendResults?.classification?.wound_type || 'Wound Analysis'}</p>
                    <p className="text-[10px] text-gray-400 mt-1">Standard tissue breakdown unavailable</p>
                  </div>
                )}
                <div className="bg-gray-50 p-5 rounded-3xl border border-gray-100 flex flex-col">
                  <p className="text-[10px] font-black text-gray-400 uppercase mb-4">Vital Signs</p>
                  <div className="flex-1 space-y-4">
                    <div className="flex justify-between items-center"><span className="text-xs font-bold text-gray-600">Redness</span><span className="text-xs font-black text-gray-900">{selectedWoundForDetail.analysis?.rednessLevel}%</span></div>
                    <div className="flex justify-between items-center"><span className="text-xs font-bold text-gray-600">Swelling</span><span className="text-xs font-black text-gray-900">{selectedWoundForDetail.analysis?.swellingLevel}%</span></div>
                    <div className="flex justify-between items-center"><span className="text-xs font-bold text-gray-600">Discharge</span><span className="text-xs font-black text-yellow-600">{selectedWoundForDetail.analysis?.dischargeType === 'none' ? 'None' : 'Detected'}</span></div>
                  </div>
                </div>
              </div>

              {selectedWoundForDetail.analysis?.backendResults?.recommendation && (
                <div className="space-y-6">
                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-[32px] border border-green-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-4"><div className="w-10 h-10 bg-green-500 rounded-2xl flex items-center justify-center text-white shadow-lg"><svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" /></svg></div><h3 className="text-lg font-black text-green-900">Clinical Guide</h3></div>
                    <p className="text-sm text-green-800 leading-relaxed font-medium mb-6">{selectedWoundForDetail.analysis.backendResults.recommendation.summary}</p>

                    <div className="space-y-4">
                      <h4 className="text-[10px] font-black text-green-600 uppercase tracking-widest">Action Checklist</h4>
                      {[...(selectedWoundForDetail.analysis.backendResults.recommendation.cleaning_instructions || []), ...(selectedWoundForDetail.analysis.backendResults.recommendation.dressing_recommendations || [])].slice(0, 4).map((item, idx) => (
                        <div key={idx} className="flex gap-4 items-start bg-white/50 p-3 rounded-2xl">
                          <div className="w-5 h-5 rounded-full border-2 border-green-500 mt-0.5 flex-shrink-0" />
                          <span className="text-xs text-green-900 font-bold">{typeof item === 'string' ? item : item.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Report Options Sheet */}
      {showReportOptions && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-end justify-center" onClick={() => setShowReportOptions(false)}>
          <div className="bg-white w-full max-w-md rounded-t-[40px] p-8 animate-slide-up" onClick={e => e.stopPropagation()}>
            <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-8" />
            <h2 className="text-2xl font-black text-gray-900 mb-8">Clinical Reporting</h2>
            <div className="space-y-4">
              <button onClick={handleShareReport} className="w-full flex items-center gap-6 p-6 bg-blue-50 rounded-[28px] text-left transition-transform active:scale-95"><div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center text-blue-600"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg></div><div><p className="font-black text-gray-900 text-lg">Send to Clinician</p><p className="text-sm text-blue-600 font-bold">PDF via Secure Share</p></div></button>
              <button onClick={handleDownloadReport} className="w-full flex items-center gap-6 p-6 bg-purple-50 rounded-[28px] text-left transition-transform active:scale-95"><div className="w-14 h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center text-purple-600"><svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg></div><div><p className="font-black text-gray-900 text-lg">Save Offline</p><p className="text-sm text-purple-600 font-bold">Local Storage Export</p></div></button>
            </div>
            <button onClick={() => setShowReportOptions(false)} className="w-full mt-10 py-5 font-black text-gray-400 text-sm tracking-widest uppercase">Dismiss</button>
          </div>
        </div>
      )}
    </div>
  );
}
