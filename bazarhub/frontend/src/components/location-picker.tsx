/**
 * Location Picker Component - Allow users to set their location
 */

'use client';

import { useState, useEffect } from 'react';
import { useLocation } from '@/hooks/use-location';

interface LocationPickerProps {
  onLocationSet?: (location: { latitude: number; longitude: number }) => void;
  className?: string;
}

export function LocationPicker({ onLocationSet, className = '' }: LocationPickerProps) {
  const { currentLocation, detectLocation, updateLocation, isLoading, error } = useLocation();
  const [manualMode, setManualMode] = useState(false);
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [privacy, setPrivacy] = useState<'EXACT' | 'APPROXIMATE' | 'HIDDEN'>('APPROXIMATE');

  useEffect(() => {
    if (currentLocation?.latitude && currentLocation?.longitude) {
      setLatitude(currentLocation.latitude.toString());
      setLongitude(currentLocation.longitude.toString());
    }
  }, [currentLocation]);

  const handleDetectLocation = async () => {
    try {
      await detectLocation();
      if (onLocationSet && currentLocation?.latitude && currentLocation?.longitude) {
        onLocationSet({
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
        });
      }
    } catch (err) {
      console.error('Failed to detect location:', err);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lon)) {
      alert('Please enter valid coordinates');
      return;
    }

    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      alert('Invalid coordinates. Latitude: -90 to 90, Longitude: -180 to 180');
      return;
    }

    try {
      await updateLocation({
        latitude: lat,
        longitude: lon,
        privacy,
      });

      if (onLocationSet) {
        onLocationSet({ latitude: lat, longitude: lon });
      }

      setManualMode(false);
    } catch (err) {
      console.error('Failed to update location:', err);
    }
  };

  const getPrivacyIcon = (level: string) => {
    switch (level) {
      case 'EXACT':
        return '📍';
      case 'APPROXIMATE':
        return '🏙️';
      case 'HIDDEN':
        return '🔒';
      default:
        return '📍';
    }
  };

  const getPrivacyLabel = (level: string) => {
    switch (level) {
      case 'EXACT':
        return 'Exact Location';
      case 'APPROXIMATE':
        return 'City-Level (Approximate)';
      case 'HIDDEN':
        return 'District Only (Hidden)';
      default:
        return 'Unknown';
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Current Location Display */}
      {currentLocation && (
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-2xl">📍</span>
            <h3 className="font-semibold text-blue-900 dark:text-blue-100">
              Current Location
            </h3>
          </div>
          
          {currentLocation.locationName && (
            <p className="text-sm text-blue-700 dark:text-blue-300">
              {currentLocation.locationName}
            </p>
          )}
          
          {currentLocation.district && (
            <p className="text-sm text-blue-700 dark:text-blue-300">
              {currentLocation.district}
              {currentLocation.division && `, ${currentLocation.division}`}
            </p>
          )}
          
          {currentLocation.latitude && currentLocation.longitude && (
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-2 font-mono">
              {currentLocation.latitude.toFixed(6)}, {currentLocation.longitude.toFixed(6)}
            </p>
          )}
          
          <div className="flex items-center gap-2 mt-2 text-xs text-blue-600 dark:text-blue-400">
            <span>{getPrivacyIcon(currentLocation.privacy)}</span>
            <span>{getPrivacyLabel(currentLocation.privacy)}</span>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* Action Buttons */}
      {!manualMode ? (
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={handleDetectLocation}
            disabled={isLoading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <span className="animate-spin">⏳</span>
                Detecting...
              </>
            ) : (
              <>
                <span>🎯</span>
                Use My Current Location
              </>
            )}
          </button>
          
          <button
            onClick={() => setManualMode(true)}
            disabled={isLoading}
            className="flex-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-900 dark:text-gray-100 px-4 py-2 rounded-lg font-medium transition-colors"
          >
            Enter Manually
          </button>
        </div>
      ) : (
        /* Manual Entry Form */
        <form onSubmit={handleManualSubmit} className="space-y-4 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Latitude
              </label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="23.8103"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium mb-1">
                Longitude
              </label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="90.4125"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Location Privacy
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['EXACT', 'APPROXIMATE', 'HIDDEN'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPrivacy(level)}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    privacy === level
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div className="text-xl mb-1">{getPrivacyIcon(level)}</div>
                  <div className="text-xs font-medium">{getPrivacyLabel(level).split(' ')[0]}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Save Location
            </button>
            
            <button
              type="button"
              onClick={() => setManualMode(false)}
              disabled={isLoading}
              className="flex-1 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-gray-100 px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Helper Text */}
      <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <p>📍 <strong>Exact:</strong> Precise GPS coordinates for accurate nearby results</p>
        <p>🏙️ <strong>Approximate:</strong> City-level accuracy with slight randomization</p>
        <p>🔒 <strong>Hidden:</strong> Only district-level information is stored</p>
      </div>
    </div>
  );
}

export default LocationPicker;
