import { useState } from 'react';
import { Screen } from '../types';
import { WoundAnalysisResult } from '../services/WoundAnalysisService';

interface PreviewScreenProps {
  onNavigate: (screen: Screen) => void;
  currentImage: string | null;
  previousImage: string | null;
  compareMode: boolean;
  onToggleCompare: () => void;
  analysis?: WoundAnalysisResult | null;
  previousAnalysis?: WoundAnalysisResult | null;
  comparison?: any;
}

export function PreviewScreen({
  onNavigate,
  currentImage,
  previousImage,
  compareMode,
  onToggleCompare,
  analysis,
  previousAnalysis,
  comparison,
}: PreviewScreenProps) {
  const [viewMode, setViewMode] = useState<'original' | 'boundary' | 'tissue'>('original');


  const getRednessStatus = () => {
    if (!analysis) return { text: 'Analyzing...', change: '...', color: 'gray' };

    if (analysis.rednessLevel > 60) return { text: 'Elevated redness detected', change: `${analysis.rednessLevel}%`, color: 'red' };
    if (analysis.rednessLevel > 40) return { text: 'Moderate redness', change: `${analysis.rednessLevel}%`, color: 'yellow' };
    return { text: 'Normal redness level', change: `${analysis.rednessLevel}%`, color: 'green' };
  };

  const getDischargeStatus = () => {
    if (!analysis) return { text: 'Analyzing...', status: '...', color: 'gray' };

    if (!analysis.dischargeDetected) {
      return { text: 'No discharge detected', status: 'Clear', color: 'green' };
    }

    switch (analysis.dischargeType) {
      case 'clear':
        return { text: 'Serous drainage present', status: 'Monitor', color: 'yellow' };
      case 'yellow':
        return { text: 'Purulent discharge detected', status: 'Warning', color: 'red' };
      case 'green':
        return { text: 'Infection indicators present', status: 'Urgent', color: 'red' };
      default:
        return { text: 'No significant discharge', status: 'Clear', color: 'green' };
    }
  };

  const getHealingEdgeStatus = () => {
    if (!analysis) return { text: 'Analyzing...', status: '...', color: 'gray' };

    if (analysis.edgeQuality > 70) return { text: 'Well-approximated edges', status: 'Good', color: 'green' };
    if (analysis.edgeQuality > 50) return { text: 'Edges healing normally', status: 'Normal', color: 'yellow' };
    return { text: 'Edge separation detected', status: 'Monitor', color: 'red' };
  };

  const rednessStatus = getRednessStatus();
  const dischargeStatus = getDischargeStatus();
  const healingEdgeStatus = getHealingEdgeStatus();

  const getColorClasses = (color: string) => {
    switch (color) {
      case 'green': return { bg: 'bg-green-50', icon: 'bg-green-100', text: 'text-green-800', subtext: 'text-green-600', badge: 'text-green-600' };
      case 'red': return { bg: 'bg-red-50', icon: 'bg-red-100', text: 'text-red-800', subtext: 'text-red-600', badge: 'text-red-600' };
      case 'yellow': return { bg: 'bg-yellow-50', icon: 'bg-yellow-100', text: 'text-yellow-800', subtext: 'text-yellow-600', badge: 'text-yellow-600' };
      default: return { bg: 'bg-gray-50', icon: 'bg-gray-100', text: 'text-gray-800', subtext: 'text-gray-600', badge: 'text-gray-600' };
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FBFF] p-4 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4 pt-4 pb-6">
        <button
          onClick={() => onNavigate('questions')}
          className="w-10 h-10 bg-white rounded-xl shadow-md flex items-center justify-center"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Image Analysis</h1>
          <p className="text-sm text-gray-500">Review your results</p>
        </div>
      </div>

      {/* Image Display */}
      <div className="bg-white rounded-2xl p-4 shadow-md mb-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-gray-500">
            {compareMode ? 'Progress Comparison' : 'Current Image Analysis'}
          </p>
          <button
            onClick={onToggleCompare}
            className="text-xs font-semibold text-[#2F80ED] border border-[#2F80ED] px-2 py-1 rounded-lg hover:bg-blue-50"
          >
            {compareMode ? 'Show Current Only' : 'Compare with Previous'}
          </button>
        </div>

        <div className={`grid ${compareMode ? 'grid-cols-2' : 'grid-cols-1'} gap-3`}>
          <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden relative">
            {currentImage ? (
              <>
                <img
                  src={viewMode === 'boundary' && analysis?.boundaryImage ? analysis.boundaryImage : 
                       viewMode === 'tissue' && analysis?.overlayImage ? analysis.overlayImage : 
                       currentImage}
                  alt="Current wound"
                  className="w-full h-full object-cover transition-all duration-300"
                />
                {analysis?.woundLocation && viewMode === 'original' && (
                  <div
                    className="absolute border-2 border-blue-500 bg-blue-500/10 rounded-lg shadow-[0_0_15px_rgba(59,130,246,0.5)] flex items-start justify-start"
                    style={{
                      top: `${analysis.woundLocation[0] / 10}%`,
                      left: `${analysis.woundLocation[1] / 10}%`,
                      width: `${(analysis.woundLocation[3] - analysis.woundLocation[1]) / 10}%`,
                      height: `${(analysis.woundLocation[2] - analysis.woundLocation[0]) / 10}%`,
                    }}
                  >
                    <div className="bg-blue-500 text-white text-[10px] px-1.5 py-0.5 rounded-br-lg font-bold uppercase tracking-wider">
                      Wound Area
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-400">
                No image uploaded
              </div>
            )}
          </div>

          {!compareMode && (
            <div className="flex justify-center mt-6">
              <div className="bg-gray-100/80 p-1 rounded-full flex gap-1 shadow-inner">
                <button
                  onClick={() => setViewMode('original')}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    viewMode === 'original'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <svg className="w-3.5 h-3.5 text-indigo-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 9c-1.654 0-3 1.346-3 3s1.346 3 3 3 3-1.346 3-3-1.346-3-3-3zm0 4c-.551 0-1-.449-1-1s.449-1 1-1 1 .449 1 1-.449 1-1 1z"/>
                    <path d="M20 5h-2.586l-2.707-2.707A.996.996 0 0 0 14 2h-4a.996.996 0 0 0-.707.293L6.586 5H4c-1.103 0-2 .897-2 2v11c0 1.103.897 2 2 2h16c1.103 0 2-.897 2-2V7c0-1.103-.897-2-2-2zM12 17c-2.757 0-5-2.243-5-5s2.243-5 5-5 5 2.243 5 5-2.243 5-5 5z"/>
                  </svg>
                  Photo
                </button>
                <button
                  onClick={() => setViewMode('boundary')}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    viewMode === 'boundary'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <div className="w-2.5 h-2.5 bg-red-500 rounded-full" />
                  Bndry
                </button>
                <button
                  onClick={() => setViewMode('tissue')}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    viewMode === 'tissue'
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <svg className="w-3.5 h-3.5 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.167 12.67c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zm0-2.67c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zm-2.67 2.67c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zm0-2.67c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zm2.67 5.34c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zm-5.34-5.34c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zm2.67 2.67c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zm0 2.67c0 .06-.04.12-.1.12h-1.34c-.06 0-.1-.06-.1-.12v-1.34c0-.06.04-.12.1-.12h1.34c.06 0 .1.06.1.12v1.34zM19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z"/>
                  </svg>
                  Tissue
                </button>
              </div>
            </div>
          )}

          {compareMode && (
            <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden relative">
              {previousImage ? (
                <>
                  <img
                    src={previousImage}
                    alt="Previous wound"
                    className="w-full h-full object-cover opacity-80"
                  />
                  {previousAnalysis?.woundLocation && (
                    <div
                      className="absolute border-2 border-gray-500 bg-gray-500/10 rounded-lg flex items-start justify-start"
                      style={{
                        top: `${previousAnalysis.woundLocation[0] / 10}%`,
                        left: `${previousAnalysis.woundLocation[1] / 10}%`,
                        width: `${(previousAnalysis.woundLocation[3] - previousAnalysis.woundLocation[1]) / 10}%`,
                        height: `${(previousAnalysis.woundLocation[2] - previousAnalysis.woundLocation[0]) / 10}%`,
                      }}
                    >
                      <div className="bg-gray-500 text-white text-[10px] px-1.5 py-0.5 rounded-br-lg font-bold uppercase tracking-wider">
                        Previous
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs text-center p-2">
                  No previous image for comparison
                </div>
              )}
            </div>
          )}
        </div>

        {compareMode && comparison && (
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="bg-blue-50 p-2 rounded-lg border border-blue-100">
              <p className="text-[10px] text-blue-600 font-bold uppercase">Improvement</p>
              <p className={`text-lg font-bold ${comparison.improvement >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {comparison.improvement > 0 ? '+' : ''}{comparison.improvement}%
              </p>
            </div>
            <div className="bg-blue-50 p-2 rounded-lg border border-blue-100">
              <p className="text-[10px] text-blue-600 font-bold uppercase">Trend</p>
              <p className="text-lg font-bold text-blue-800 capitalize">
                {comparison.overallTrend}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Difference Highlights */}
      <div className="bg-white rounded-2xl p-4 shadow-md mb-4">
        <h3 className="font-semibold text-gray-800 mb-3">AI Detection Analysis</h3>
        <div className="space-y-3">
          {/* Redness */}
          {(() => {
            const colors = getColorClasses(rednessStatus.color);
            return (
              <div className={`flex items-center gap-3 p-3 ${colors.bg} rounded-xl`}>
                <div className={`w-10 h-10 ${colors.icon} rounded-lg flex items-center justify-center`}>
                  <svg className={`w-5 h-5 ${colors.badge}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className={`font-medium ${colors.text}`}>Red Area Detection</p>
                  <p className={`text-sm ${colors.subtext}`}>{rednessStatus.text}</p>
                </div>
                <span className={`text-sm font-bold ${colors.badge}`}>{rednessStatus.change}</span>
              </div>
            );
          })()}

          {/* Discharge */}
          {(() => {
            const colors = getColorClasses(dischargeStatus.color);
            return (
              <div className={`flex items-center gap-3 p-3 ${colors.bg} rounded-xl`}>
                <div className={`w-10 h-10 ${colors.icon} rounded-lg flex items-center justify-center`}>
                  <svg className={`w-5 h-5 ${colors.badge}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className={`font-medium ${colors.text}`}>Discharge Detection</p>
                  <p className={`text-sm ${colors.subtext}`}>{dischargeStatus.text}</p>
                </div>
                <span className={`text-sm font-bold ${colors.badge}`}>{dischargeStatus.status}</span>
              </div>
            );
          })()}

          {/* Healing Edge */}
          {(() => {
            const colors = getColorClasses(healingEdgeStatus.color);
            return (
              <div className={`flex items-center gap-3 p-3 ${colors.bg} rounded-xl`}>
                <div className={`w-10 h-10 ${colors.icon} rounded-lg flex items-center justify-center`}>
                  <svg className={`w-5 h-5 ${colors.badge}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className={`font-medium ${colors.text}`}>Healing Edge</p>
                  <p className={`text-sm ${colors.subtext}`}>{healingEdgeStatus.text}</p>
                </div>
                <span className={`text-sm font-bold ${colors.badge}`}>{healingEdgeStatus.status}</span>
              </div>
            );
          })()}
        </div>

        {/* Detected Features */}
        {analysis && analysis.detectedFeatures.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm text-gray-600 mb-2">Detected Features:</p>
            <div className="flex flex-wrap gap-2">
              {analysis.detectedFeatures.map((feature, idx) => (
                <span key={idx} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                  {feature}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tissue Composition */}
      {analysis && (
        <div className="bg-white rounded-2xl p-4 shadow-md mb-4">
          <h3 className="font-semibold text-gray-800 mb-3">Tissue Composition Analysis</h3>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 w-20">Pink (Healthy)</span>
              <div className="flex-1 bg-gray-200 h-3 rounded-full overflow-hidden">
                <div
                  className="bg-pink-400 h-full rounded-full transition-all"
                  style={{ width: `${analysis.tissueColor.pink}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700 w-12 text-right">{analysis.tissueColor.pink}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 w-20">Red (Active)</span>
              <div className="flex-1 bg-gray-200 h-3 rounded-full overflow-hidden">
                <div
                  className="bg-red-400 h-full rounded-full transition-all"
                  style={{ width: `${analysis.tissueColor.red}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700 w-12 text-right">{analysis.tissueColor.red}%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 w-20">Yellow (Slough)</span>
              <div className="flex-1 bg-gray-200 h-3 rounded-full overflow-hidden">
                <div
                  className="bg-yellow-400 h-full rounded-full transition-all"
                  style={{ width: `${analysis.tissueColor.yellow + (analysis.tissueColor.white || 0)}%` }}
                />
              </div>
              <span className="text-sm font-medium text-gray-700 w-12 text-right">
                {analysis.tissueColor.yellow + (analysis.tissueColor.white || 0)}%
              </span>
            </div>
            {analysis.tissueColor.black > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600 w-20">Black (Necrotic)</span>
                <div className="flex-1 bg-gray-200 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-gray-800 h-full rounded-full transition-all"
                    style={{ width: `${analysis.tissueColor.black}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700 w-12 text-right">{analysis.tissueColor.black}%</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Healing Score Display */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-4 mb-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-blue-800 font-semibold text-lg">Wound Healing Score:</span>
            <p className="text-blue-600 text-xs mt-0.5">Unified AI progress metric</p>
          </div>
          <div className="text-right">
            <span className="text-blue-800 text-3xl font-bold">{analysis?.healingScore || 0}%</span>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
        <div className="flex items-center justify-between">
          <span className="text-blue-800 font-medium">AI confidence:</span>
          <span className="text-blue-800 font-bold">{analysis?.confidence || 87}%</span>
        </div>
      </div>

      {/* AI Recommendations */}
      {analysis?.backendResults?.recommendation && (
        <div className="bg-white rounded-2xl p-4 shadow-md mb-4 border-l-4 border-blue-500">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            AI Care Recommendations
          </h3>
          <div className="space-y-3">
            <div>
              <p className="text-sm font-bold text-gray-800 mb-1">Summary:</p>
              <p className="text-sm text-gray-700">{analysis.backendResults.recommendation.summary}</p>
            </div>
            {analysis.backendResults.recommendation.cleaning_instructions?.length > 0 && (
              <div>
                <p className="text-sm font-bold text-gray-800 mb-1">Cleaning:</p>
                <p className="text-sm text-gray-700">
                  {analysis.backendResults.recommendation.cleaning_instructions[0]}
                </p>
              </div>
            )}
            {analysis.backendResults.recommendation.dressing_recommendations?.length > 0 && (
              <div>
                <p className="text-sm font-bold text-gray-800 mb-1">Dressing:</p>
                <p className="text-sm text-gray-700">
                  {analysis.backendResults.recommendation.dressing_recommendations[0]}
                </p>
              </div>
            )}
          </div>
          <button
            onClick={() => onNavigate('advice')}
            className="mt-4 w-full py-2 text-sm font-medium text-[#2F80ED] border border-[#2F80ED] rounded-xl hover:bg-blue-50 transition-colors"
          >
            View Full Detailed Plan
          </button>
        </div>
      )}

      {/* Continue Button */}
      <button
        onClick={() => onNavigate('advice')}
        className="w-full bg-[#2F80ED] hover:bg-[#2563eb] text-white py-4 px-6 rounded-2xl font-medium text-lg shadow-lg shadow-blue-200 transition-all duration-200 flex items-center justify-center gap-3"
      >
        View Care Advice
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}
