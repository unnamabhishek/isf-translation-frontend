import { useMemo, useState } from 'react';
import { TranslationPanel } from './components/TranslationPanel';
import { useTranslation } from './hooks/useTranslation';

function App() {
  const [livekitUrl, setLivekitUrl] = useState('');
  const [token, setToken] = useState('');
  const [showConfig, setShowConfig] = useState(true);

  const targetLanguageOptions = useMemo(
    () => [
      { id: 'hi-IN', label: 'हिन्दी (Hindi)' },
      { id: 'te-IN', label: 'తెలుగు (Telugu)' },
    ],
    []
  );

  const {
    sourceSegments,
    targetSegments,
    sourceStatus,
    targetStatus,
    connectionStatus,
    isSpeaking,
    microphoneEnabled,
    targetLanguage,
    targetLanguageLabel,
    activeTargetSegmentId,
    connectToRoom,
    disconnectFromRoom,
    setTargetLanguage,
    toggleMicrophone,
  } = useTranslation();

  const handleConnect = async () => {
    if (!livekitUrl || !token) {
      alert('Please enter both LiveKit URL and Token');
      return;
    }
    await connectToRoom(livekitUrl, token);
    setShowConfig(false);
  };

  const handleDisconnect = async () => {
    await disconnectFromRoom();
    setShowConfig(true);
  };

  return (
    <div className="w-full h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Real-time Translation POC
            </h1>
            <p className="text-sm text-gray-400">
              English → {targetLanguageLabel} Speech Pipeline
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {connectionStatus !== 'connected' && (
              <div className="flex items-center gap-2">
                <label htmlFor="target-language" className="text-sm text-gray-300">
                  Target language
                </label>
                <select
                  id="target-language"
                  value={targetLanguage}
                  onChange={(event) => {
                    void setTargetLanguage(event.target.value);
                  }}
                  className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {targetLanguageOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div
                className={`w-3 h-3 rounded-full ${
                  connectionStatus === 'connected'
                    ? 'bg-green-500'
                    : connectionStatus === 'connecting'
                    ? 'bg-yellow-500 animate-pulse'
                    : connectionStatus === 'error'
                    ? 'bg-red-500'
                    : 'bg-gray-500'
                }`}
              />
              <span className="text-sm text-gray-300 capitalize">
                {connectionStatus}
              </span>
            </div>
            {connectionStatus === 'connected' && (
              <>
                <button
                  onClick={() => void toggleMicrophone()}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    microphoneEnabled
                      ? 'bg-green-600/80 hover:bg-green-600 text-white'
                      : 'bg-gray-700 hover:bg-gray-600 text-gray-200'
                  }`}
                >
                  {microphoneEnabled ? 'Mic On' : 'Mic Off'}
                </button>
                <div className="flex items-center gap-2">
                  <label htmlFor="target-language-connected" className="text-sm text-gray-300">
                    Target language
                  </label>
                  <select
                    id="target-language-connected"
                    value={targetLanguage}
                    onChange={(event) => {
                      void setTargetLanguage(event.target.value);
                    }}
                    className="bg-gray-800 border border-gray-700 text-gray-100 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {targetLanguageOptions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
            {connectionStatus === 'connected' && (
              <button
                onClick={handleDisconnect}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
              >
                Disconnect
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Configuration Panel */}
      {showConfig && connectionStatus !== 'connected' && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="bg-gray-800 rounded-lg p-8 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold text-white mb-6">
              Connect to LiveKit Room
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  LiveKit Server URL
                </label>
                <input
                  type="text"
                  value={livekitUrl}
                  onChange={(e) => setLivekitUrl(e.target.value)}
                  placeholder="wss://your-server.livekit.cloud"
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Access Token
                </label>
                <textarea
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Your LiveKit access token"
                  rows={4}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={handleConnect}
                disabled={connectionStatus === 'connecting'}
                className={`w-full px-6 py-3 rounded-lg font-medium transition-colors ${
                  connectionStatus === 'connecting'
                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {connectionStatus === 'connecting' ? 'Connecting...' : 'Connect'}
              </button>
            </div>
            <div className="mt-6 p-4 bg-blue-900/30 border border-blue-700/50 rounded-lg">
              <p className="text-sm text-blue-200">
                <strong>Note:</strong> Make sure your Python agent is running
                before connecting. You'll need a LiveKit server URL and a valid
                access token.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Split Screen Translation View */}
      {connectionStatus === 'connected' && (
        <>
          {/* Debug info bar */}
          <div className="bg-gray-800 px-6 py-2 border-b border-gray-700 text-xs text-gray-400 font-mono">
            <div className="flex flex-wrap gap-6">
              <span>Source segments: {sourceSegments.length}</span>
              <span>Target segments: {targetSegments.length}</span>
              <span>Status: {sourceStatus} / {targetStatus}</span>
              <span>Target language: {targetLanguageLabel}</span>
            </div>
          </div>
          
          <div className="flex-1 grid grid-cols-2 gap-0">
            <TranslationPanel
              language="English"
              segments={sourceSegments}
              status={sourceStatus}
              isSource={true}
              isSpeaking={isSpeaking}
              microphoneEnabled={microphoneEnabled}
            />
            <TranslationPanel
              language={targetLanguageLabel}
              segments={targetSegments}
              status={targetStatus}
              isSource={false}
              activeSegmentId={activeTargetSegmentId}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default App;
