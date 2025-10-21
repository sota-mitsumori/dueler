// src/components/AppContent.tsx
'use client';

import { useAuth } from '@/contexts/AuthContext';
import GameLobby from './GameLobby';

export default function AppContent() {
  const { user, isGuest, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Message */}
      <div className="text-center">
        {user ? (
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome back, {user.email?.split('@')[0]}!
            </h2>
            <p className="text-lg text-gray-600">
              You have full access to all features.
            </p>
          </div>
        ) : isGuest ? (
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome, Guest!
            </h2>
            <p className="text-lg text-gray-600">
              You&apos;re using the app in guest mode. Some features may be limited.
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Welcome to Dueler!
            </h2>
            <p className="text-lg text-gray-600">
              Choose how you&apos;d like to continue using the app.
            </p>
          </div>
        )}
      </div>

      {/* Game Section */}
      <div className="mb-8">
        <GameLobby />
      </div>

      {/* App Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <FeatureCard 
          title="Tic-Tac-Toe" 
          description="Classic 3x3 grid game with real-time multiplayer"
          available={true}
        />
        <FeatureCard 
          title="Battleship" 
          description="Strategic naval warfare game with ship placement and attacks"
          available={true}
        />
        <FeatureCard 
          title="Game History" 
          description="View your past games and statistics"
          available={!!user}
        />
      </div>
    </div>
  );
}

// Feature card component
function FeatureCard({ title, description, available }: { 
  title: string; 
  description: string; 
  available: boolean; 
}) {
  return (
    <div className={`p-6 rounded-lg border-2 ${
      available 
        ? 'border-green-200 bg-green-50' 
        : 'border-gray-200 bg-gray-50 opacity-60'
    }`}>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-gray-600 mb-4">{description}</p>
      <button 
        className={`px-4 py-2 rounded ${
          available 
            ? 'bg-green-500 text-white hover:bg-green-600' 
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
        disabled={!available}
      >
        {available ? 'Use Feature' : 'Sign In Required'}
      </button>
    </div>
  );
}
