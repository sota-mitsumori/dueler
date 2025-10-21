// src/components/FirebaseStatus.tsx
'use client';

export default function FirebaseStatus() {
  const hasApiKey = !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const hasProjectId = !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const hasAuthDomain = !!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  
  const isConfigured = hasApiKey && hasProjectId && hasAuthDomain;

  if (isConfigured) {
    return (
      <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
        ✅ Firebase is properly configured
      </div>
    );
  }

  return (
    <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
      ❌ Firebase not configured. Missing:
      <ul className="mt-2 text-sm">
        {!hasApiKey && <li>• NEXT_PUBLIC_FIREBASE_API_KEY</li>}
        {!hasProjectId && <li>• NEXT_PUBLIC_FIREBASE_PROJECT_ID</li>}
        {!hasAuthDomain && <li>• NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN</li>}
      </ul>
      <p className="mt-2 text-sm">
        Please create a .env.local file with your Firebase configuration.
      </p>
    </div>
  );
}
