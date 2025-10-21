// src/components/AuthButton.tsx
'use client';

import { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/contexts/AuthContext';
import GuestMode from './GuestMode';

export default function AuthButton() {
  const { user, isGuest, setGuestMode } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [showAuthForm, setShowAuthForm] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      console.error('Authentication error:', error);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setGuestMode(false); // Exit guest mode when signing out
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  // Remove unused function
  // const handleGuestMode = () => {
  //   setGuestMode(true);
  // };

  // If user is signed in
  if (user) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-green-600 font-medium">Welcome, {user.email}!</p>
        <button
          onClick={handleSignOut}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
        >
          Sign Out
        </button>
      </div>
    );
  }

  // If user is in guest mode
  if (isGuest) {
    return (
      <div className="flex flex-col items-center gap-4">
        <p className="text-blue-600 font-medium">You&apos;re using the app as a guest</p>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAuthForm(true)}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            Sign In
          </button>
          <button
            onClick={() => setGuestMode(false)}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
          >
            Back to Options
          </button>
        </div>
      </div>
    );
  }

  // Show auth form if requested
  if (showAuthForm) {
    return (
      <div className="w-full max-w-md">
        <form onSubmit={handleAuth} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <button
            type="submit"
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            {isSignUp ? 'Sign Up' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-blue-500 underline hover:text-blue-700"
          >
            {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Sign Up"}
          </button>
          <button
            type="button"
            onClick={() => setShowAuthForm(false)}
            className="text-gray-500 underline hover:text-gray-700"
          >
            Cancel
          </button>
        </form>
      </div>
    );
  }

  // Default view - show options
  return (
    <div className="w-full max-w-md space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-700 mb-4">
          Choose how to continue
        </h2>
      </div>
      
      <div className="space-y-4">
        <button
          onClick={() => setShowAuthForm(true)}
          className="w-full px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          Sign In / Sign Up
        </button>
        
        <GuestMode />
      </div>
    </div>
  );
}