import React, { useState, useEffect } from 'react';
import { useApi } from '../hooks/useApi';
import { Card } from '../components/Card';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Settings as SettingsIcon } from 'lucide-react';

function Settings() {
  const [settings, setSettings] = useState({
    weightThreshold: 100,
    tiltThreshold: 15000,
    esp32Url: 'http://192.168.1.100',
    pollingInterval: 3000,
    baselineWeight: 1500
  });
  const [saved, setSaved] = useState(false);
  const { get, put, loading } = useApi();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const result = await get('/api/settings');
    if (result.success) {
      setSettings(result.data);
    }
  };

  const saveSettings = async () => {
    const result = await put('/api/settings', settings);
    if (result.success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-2">
          <SettingsIcon className="text-primary" />
          SETTINGS
        </h1>
        <p className="text-gray-500 text-sm mt-1 font-mono">
          // SYSTEM CONFIGURATION
        </p>
      </div>

      <Card>
        {loading ? (
          <div className="py-12">
            <LoadingSpinner />
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <label className="block text-gray-400 text-sm font-mono mb-2">
                Weight Deviation Threshold (grams)
              </label>
              <input
                type="number"
                value={settings.weightThreshold}
                onChange={(e) => setSettings({ ...settings, weightThreshold: parseInt(e.target.value) })}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-gray-400 text-sm font-mono mb-2">
                Tilt Threshold (raw units)
              </label>
              <input
                type="number"
                value={settings.tiltThreshold}
                onChange={(e) => setSettings({ ...settings, tiltThreshold: parseInt(e.target.value) })}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-gray-400 text-sm font-mono mb-2">
                ESP32 URL
              </label>
              <input
                type="text"
                value={settings.esp32Url}
                onChange={(e) => setSettings({ ...settings, esp32Url: e.target.value })}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-gray-400 text-sm font-mono mb-2">
                Baseline Weight (grams)
              </label>
              <input
                type="number"
                value={settings.baselineWeight}
                onChange={(e) => setSettings({ ...settings, baselineWeight: parseInt(e.target.value) })}
                className="w-full bg-dark-700 border border-dark-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={saveSettings}
                className="btn-primary"
                disabled={loading}
              >
                Save Settings
              </button>
              {saved && (
                <span className="text-green-500 text-sm font-mono">✓ Settings saved successfully</span>
              )}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

export default Settings;
