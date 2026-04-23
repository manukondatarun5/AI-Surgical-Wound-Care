<<<<<<< HEAD
import { useState } from 'react';
=======
>>>>>>> origin/main
import { Screen, WoundType } from '../types';
import { useAppSettings } from '../context/AppSettingsContext';

interface WoundDetailScreenProps {
  onNavigate: (screen: Screen) => void;
  woundType: WoundType | null;
}

export function WoundDetailScreen({ onNavigate, woundType }: WoundDetailScreenProps) {
  const { t } = useAppSettings();
<<<<<<< HEAD
  const [showImageModal, setShowImageModal] = useState(false);
=======
>>>>>>> origin/main

  if (!woundType) {
    return (
      <div className="min-h-screen bg-[#F9FBFF] p-4 flex items-center justify-center">
        <p className="text-gray-500">{t('noWoundTypeSelected')}</p>
      </div>
    );
  }

  // Helper to get translated content for the specific wound type
  const getWoundLabel = (field: string, defaultVal: string) => {
    let key = woundType.id;
    if (field === 'definition') key = `${woundType.id}Desc`;
    else if (field !== 'name') key = `${woundType.id}${field.charAt(0).toUpperCase() + field.slice(1)}`;

    // Convert id like 'clean-contaminated' to 'cleanContaminated' for keys
    const camelKey = key.replace(/-([a-z])/g, (g) => g[1].toUpperCase());

    const translated = t(camelKey as any);
    return translated !== camelKey ? translated : defaultVal;
  };

  const healingTimeKeyMap: Record<string, string> = {
    '7-14 days': 'days7_14',
    '10-21 days': 'days10_21',
    '21-42 days': 'days21_42',
    '42-90+ days': 'days42_90',
    '14-28 days': 'days14_28',
    '7-21 days': 'days7_21',
    '14-28 days after drain removal': 'daysAfterRemoval'
  };

  const getWoundArray = (field: string, defaultArr: string[]) => {
    const content = getWoundLabel(field, '');
    if (content) {
      return content.split(',').map(s => s.trim());
    }
    return defaultArr;
  };

  const translatedHealingTime = t(healingTimeKeyMap[woundType.healingTime] as any || woundType.healingTime);

  return (
    <div className="min-h-screen bg-[#F9FBFF] p-4 pb-20">
      {/* Header */}
      <div className="flex items-center gap-4 pt-4 pb-6">
        <button
          onClick={() => onNavigate('wound-types')}
          className="w-10 h-10 bg-white rounded-xl shadow-md flex items-center justify-center"
        >
          <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h1 className="text-xl font-semibold text-gray-800">{getWoundLabel('name', woundType.name)}</h1>
          <p className="text-sm text-gray-500">
            {woundType.category === 'classification' ? t('classification') : t('woundType')}
          </p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-4">
        <div className="flex gap-3">
          <svg className="w-5 h-5 text-[#2F80ED] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-blue-800">
            {t('generalClinicalGuidelines')}
          </p>
        </div>
      </div>

      {/* Definition */}
      <div className="bg-white rounded-2xl p-4 shadow-md mb-4">
        <h3 className="font-semibold text-gray-800 mb-2">{t('definition')}</h3>
        <p className="text-sm text-gray-600">{getWoundLabel('definition', woundType.definition)}</p>
      </div>

      {/* Common Examples */}
      <div className="bg-white rounded-2xl p-4 shadow-md mb-4">
        <h3 className="font-semibold text-gray-800 mb-2">{t('commonExamples')}</h3>
        <div className="flex flex-wrap gap-2">
          {getWoundArray('examples', woundType.examples).map((example, index) => (
            <span
              key={index}
              className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm"
            >
              {example}
            </span>
          ))}
        </div>
      </div>

      {/* Healing Time & Normal Appearance */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-white rounded-2xl p-4 shadow-md">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mb-2">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h4 className="font-medium text-gray-800 text-sm">{t('healingTimeline')}</h4>
          <p className="text-xs text-gray-500 mt-1">{translatedHealingTime}</p>
        </div>
<<<<<<< HEAD
        <div 
          className="bg-white rounded-2xl p-4 shadow-md cursor-pointer hover:shadow-lg transition-shadow relative overflow-hidden group"
          onClick={() => woundType.imageUrl && setShowImageModal(true)}
        >
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-2 relative z-10">
            {woundType.imageUrl ? (
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            )}
          </div>
          <h4 className="font-medium text-gray-800 text-sm relative z-10">{t('normalLook')}</h4>
          <p className="text-xs text-gray-500 mt-1 line-clamp-2 relative z-10">
            {getWoundLabel('normalAppearance', woundType.normalAppearance)
              .split('\n')
              .join(', ')}
          </p>
          
          {woundType.imageUrl && (
            <div className="absolute inset-0 bg-blue-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
              <span className="text-xs font-semibold text-blue-700 mt-auto">Tap to view image</span>
            </div>
          )}
        </div>
      </div>

      {/* Characteristics (formerly Normal Appearance Full) */}
      <div className="bg-white rounded-2xl p-4 shadow-md mb-4">
        <h3 className="font-semibold text-gray-800 mb-3">{woundType.category === 'type' ? 'Characteristics' : t('normalAppearance')}</h3>
        <ul className="space-y-2">
          {getWoundLabel('normalAppearance', woundType.normalAppearance).split('\n').map((item, index) => (
            <li key={index} className="flex items-start gap-2">
              <span className="w-1 h-1 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
              <span className="text-sm text-gray-600">{item}</span>
            </li>
          ))}
        </ul>
=======
        <div className="bg-white rounded-2xl p-4 shadow-md">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-2">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </div>
          <h4 className="font-medium text-gray-800 text-sm">{t('normalLook')}</h4>
          <p className="text-xs text-gray-500 mt-1 line-clamp-2">{getWoundLabel('normalAppearance', woundType.normalAppearance)}</p>
        </div>
      </div>

      {/* Normal Appearance Full */}
      <div className="bg-white rounded-2xl p-4 shadow-md mb-4">
        <h3 className="font-semibold text-gray-800 mb-2">{t('normalAppearance')}</h3>
        <p className="text-sm text-gray-600">{getWoundLabel('normalAppearance', woundType.normalAppearance)}</p>
>>>>>>> origin/main
      </div>

      {/* Danger Signs */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="font-semibold text-red-800">{t('dangerSigns')}</h3>
        </div>
        <ul className="space-y-2">
          {getWoundArray('dangerSigns', woundType.dangerSigns).map((sign, index) => (
            <li key={index} className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 bg-red-500 rounded-full mt-2 flex-shrink-0" />
              <span className="text-sm text-red-700">{sign}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Basic Care Steps */}
      <div className="bg-green-50 border border-green-200 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-3">
          <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="font-semibold text-green-800">{t('basicCareSteps')}</h3>
        </div>
        <ul className="space-y-2">
          {getWoundArray('careSteps', woundType.careSteps).map((step, index) => (
            <li key={index} className="flex items-start gap-2">
              <span className="w-5 h-5 bg-green-200 rounded-full flex items-center justify-center text-xs text-green-800 font-medium flex-shrink-0">
                {index + 1}
              </span>
              <span className="text-sm text-green-700">{step}</span>
            </li>
          ))}
        </ul>
      </div>
<<<<<<< HEAD

      {/* Important Notes */}
      {woundType.importantNotes && (
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4 mt-4">
          <div className="flex items-center gap-2 mb-3">
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="font-semibold text-gray-700">Important Notes</h3>
          </div>
          <p className="text-sm text-gray-600 leading-relaxed">
            {woundType.importantNotes}
          </p>
        </div>
      )}

      {/* Image Modal */}
      {showImageModal && woundType.imageUrl && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setShowImageModal(false)}
        >
          <div className="relative max-w-4xl w-full flex flex-col items-center">
            <div className="w-full flex justify-end mb-4">
              <button 
                className="text-white p-2 hover:bg-white/10 rounded-full transition-colors"
                onClick={() => setShowImageModal(false)}
              >
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <img
              src={woundType.imageUrl}
              alt={getWoundLabel('name', woundType.name)}
              className="w-full h-auto max-h-[80vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
=======
>>>>>>> origin/main
    </div>
  );
}
