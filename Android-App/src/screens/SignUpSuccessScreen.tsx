import { Screen } from '../types';
import { useAppSettings } from '../context/AppSettingsContext';

interface SignUpSuccessScreenProps {
  onNavigate: (screen: Screen) => void;
}

export function SignUpSuccessScreen({ onNavigate }: SignUpSuccessScreenProps) {
  const { t } = useAppSettings();

  return (
    <div className="min-h-screen bg-medical-bg flex flex-col items-center justify-center p-6 text-center">
      <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-8 animate-bounce">
        <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h1 className="text-3xl font-bold text-gray-800 mb-4">
        {t('accountCreated' as any) || 'Account Created!'}
      </h1>
      
      <p className="text-gray-600 mb-12 max-w-xs leading-relaxed">
        {t('signupSuccessDesc' as any) || 'Your account has been verified successfully. You can now log in to start monitoring your wound recovery.'}
      </p>

      <button
        onClick={() => onNavigate('login')}
        className="w-full max-w-xs bg-[#2F80ED] hover:bg-blue-600 text-white py-4 rounded-2xl font-semibold text-lg shadow-lg shadow-blue-200 transition-all active:scale-95"
      >
        {t('continueToLogin' as any) || 'Continue to Login'}
      </button>

      <div className="mt-12">
        <p className="text-xs text-black"><strong>Powered by SIMATS Engineering</strong></p>
      </div>
    </div>
  );
}
