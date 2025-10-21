// src/components/GuestMode.tsx
'use client';

import { useAuth } from '@/contexts/AuthContext';

export default function GuestMode() {
  const { setGuestMode } = useAuth();

  return (
    <div className="text-center">
      <h2 className="text-xl font-semibold text-gray-700 mb-4">
        Continue as Guest
      </h2>
      <p className="text-gray-600 mb-6">
        You can use the app without signing in. Some features may be limited.
      </p>
      <button
        onClick={() => setGuestMode(true)}
        className="px-6 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
      >
        Continue as Guest
      </button>
    </div>
  );
}