// src/components/GameLobby.tsx
'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { collection, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import TicTacToe from './TicTacToe';
import Battleship from './Battleship';
import FirebaseStatus from './FirebaseStatus';

export default function GameLobby() {
  const { user, isGuest } = useAuth();
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [roomIdInput, setRoomIdInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedGame, setSelectedGame] = useState<'tic-tac-toe' | 'battleship'>('tic-tac-toe');

  const createRoom = async () => {
    if (!user && !isGuest) {
      setError('Please sign in or continue as guest to create a room');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Check if Firebase is properly configured
      if (!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID) {
        throw new Error('Firebase not configured. Please check your .env.local file.');
      }

      const playerId = user?.uid || `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      let gameData: Record<string, unknown>;
      let collectionName: string;

      if (selectedGame === 'tic-tac-toe') {
        collectionName = 'games';
        gameData = {
          board: Array(9).fill(null),
          currentPlayer: 'X',
          gameStatus: 'waiting',
          winner: null,
          players: {
            X: playerId,
            O: null
          },
          createdAt: new Date(),
          updatedAt: new Date()
        };
      } else {
        collectionName = 'battleship_games';
        gameData = {
          gameStatus: 'setup',
          currentPlayer: 'player1',
          winner: null,
          players: {
            player1: playerId,
            player2: null
          },
          player1Ships: [],
          player2Ships: [],
          player1Board: Array(100).fill('empty'), // Flattened 10x10 board
          player2Board: Array(100).fill('empty'), // Flattened 10x10 board
          player1Attacks: [],
          player2Attacks: [],
          createdAt: new Date(),
          updatedAt: new Date()
        };
      }

      const docRef = await addDoc(collection(db, collectionName), gameData);
      setCurrentRoomId(docRef.id);
    } catch (error) {
      console.error('Error creating room:', error);
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError('Failed to create room. Please check your Firebase configuration.');
      }
    } finally {
      setLoading(false);
    }
  };

  const joinRoom = async () => {
    if (!roomIdInput.trim()) {
      setError('Please enter a room ID');
      return;
    }

    if (!user && !isGuest) {
      setError('Please sign in or continue as guest to join a room');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Try both game collections
      let gameRef = doc(db, 'games', roomIdInput.trim());
      let gameDoc = await getDoc(gameRef);
      
      if (!gameDoc.exists()) {
        gameRef = doc(db, 'battleship_games', roomIdInput.trim());
        gameDoc = await getDoc(gameRef);
      }
      
      if (!gameDoc.exists()) {
        setError('Room not found');
        return;
      }

      const gameData = gameDoc.data();
      
      // Determine game type based on data structure
      const isTicTacToe = gameData.board !== undefined;
      const isBattleship = gameData.player1Ships !== undefined;
      
      if (isTicTacToe) {
        setSelectedGame('tic-tac-toe');
        if (gameData.gameStatus === 'finished') {
          setError('This game has already finished');
          return;
        }
        if (gameData.players.X && gameData.players.O) {
          setError('Room is full');
          return;
        }
      } else if (isBattleship) {
        setSelectedGame('battleship');
        if (gameData.gameStatus === 'finished') {
          setError('This game has already finished');
          return;
        }
        if (gameData.players.player1 && gameData.players.player2) {
          setError('Room is full');
          return;
        }
      } else {
        setError('Invalid game room');
        return;
      }

      setCurrentRoomId(roomIdInput.trim());
    } catch (error) {
      console.error('Error joining room:', error);
      setError('Failed to join room');
    } finally {
      setLoading(false);
    }
  };

  const leaveRoom = () => {
    setCurrentRoomId(null);
    setRoomIdInput('');
    setError(null);
  };

  // If user is in a room, show the game
  if (currentRoomId) {
    return (
      <div>
        <div className="mb-4 text-center">
          <button
            onClick={leaveRoom}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
          >
            Leave Room
          </button>
        </div>
        {selectedGame === 'tic-tac-toe' ? (
          <TicTacToe roomId={currentRoomId} />
        ) : (
          <Battleship roomId={currentRoomId} />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Game Lobby</h2>
        <p className="text-gray-600">Choose how to start playing Tic-Tac-Toe</p>
      </div>

      <FirebaseStatus />

      {error && (
        <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {/* Game Selection */}
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-3">Choose Game</h3>
          <div className="flex gap-4 justify-center mb-4">
            <button
              onClick={() => setSelectedGame('tic-tac-toe')}
              className={`px-4 py-2 rounded ${
                selectedGame === 'tic-tac-toe'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Tic-Tac-Toe
            </button>
            <button
              onClick={() => setSelectedGame('battleship')}
              className={`px-4 py-2 rounded ${
                selectedGame === 'battleship'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Battleship
            </button>
          </div>
        </div>

        {/* Create Room */}
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-2">Create New Room</h3>
          <p className="text-sm text-gray-600 mb-3">
            Start a new {selectedGame === 'tic-tac-toe' ? 'Tic-Tac-Toe' : 'Battleship'} game and invite friends to join
          </p>
          <button
            onClick={createRoom}
            disabled={loading}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Creating...' : 'Create Room'}
          </button>
        </div>

        <div className="text-center text-gray-400">or</div>

        {/* Join Room */}
        <div className="text-center">
          <h3 className="text-lg font-semibold mb-2">Join Existing Room</h3>
          <p className="text-sm text-gray-600 mb-3">
            Enter a room ID to join an existing game
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Enter Room ID"
              value={roomIdInput}
              onChange={(e) => setRoomIdInput(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              onKeyPress={(e) => e.key === 'Enter' && joinRoom()}
            />
            <button
              onClick={joinRoom}
              disabled={loading || !roomIdInput.trim()}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Joining...' : 'Join'}
            </button>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">How to Play:</h4>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• Create a room and share the Room ID with a friend</li>
          <li>• Or join an existing room using a Room ID</li>
          {selectedGame === 'tic-tac-toe' ? (
            <>
              <li>• Players take turns placing X and O on the board</li>
              <li>• First to get 3 in a row wins!</li>
            </>
          ) : (
            <>
              <li>• Place your ships on the 10x10 grid</li>
              <li>• Take turns attacking opponent&apos;s board</li>
              <li>• First to sink all enemy ships wins!</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
}
