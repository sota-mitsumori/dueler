// src/components/TicTacToe.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { doc, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface GameState {
  board: (string | null)[];
  currentPlayer: 'X' | 'O';
  gameStatus: 'waiting' | 'playing' | 'finished';
  winner: string | null;
  players: {
    X: string | null;
    O: string | null;
  };
  roomId: string;
}

interface TicTacToeProps {
  roomId: string;
}

export default function TicTacToe({ roomId }: TicTacToeProps) {
  const { user, isGuest } = useAuth();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);

  // Set player ID on component mount
  useEffect(() => {
    if (user) {
      setPlayerId(user.uid);
    } else if (isGuest) {
      // Generate a unique ID for guest users
      const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setPlayerId(guestId);
    }
  }, [user, isGuest]);

  useEffect(() => {
    if (!roomId) return;

    const gameRef = doc(db, 'games', roomId);
    
    const unsubscribe = onSnapshot(gameRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setGameState({
          board: data.board || Array(9).fill(null),
          currentPlayer: data.currentPlayer || 'X',
          gameStatus: data.gameStatus || 'waiting',
          winner: data.winner || null,
          players: data.players || { X: null, O: null },
          roomId: roomId
        });
        setLoading(false);
      } else {
        setError('Game room not found');
        setLoading(false);
      }
    }, (error) => {
      console.error('Error listening to game updates:', error);
      setError('Failed to connect to game');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [roomId]);

  const joinGame = async () => {
    if (!gameState || !playerId) return;

    const gameRef = doc(db, 'games', roomId);
    
    try {
      // Check if user is already in the game
      if (gameState.players.X === playerId || gameState.players.O === playerId) {
        setError('You are already in this game');
        return;
      }

      // Check if game is full
      if (gameState.players.X && gameState.players.O) {
        setError('Game room is full');
        return;
      }

      // Determine which player slot to fill
      let playerSymbol: 'X' | 'O' = 'X';
      if (gameState.players.X && !gameState.players.O) {
        playerSymbol = 'O';
      } else if (!gameState.players.X && !gameState.players.O) {
        playerSymbol = 'X';
      }

      // Update the game state
      const newPlayers = {
        ...gameState.players,
        [playerSymbol]: playerId
      };

      const isGameReady = newPlayers.X && newPlayers.O;

      await updateDoc(gameRef, {
        [`players.${playerSymbol}`]: playerId,
        gameStatus: isGameReady ? 'playing' : 'waiting',
        updatedAt: serverTimestamp()
      });

      setError(null); // Clear any previous errors
    } catch (error) {
      console.error('Error joining game:', error);
      setError('Failed to join game');
    }
  };

  const makeMove = async (index: number) => {
    if (!gameState || !playerId || gameState.gameStatus !== 'playing') return;
    
    const isPlayerX = gameState.players.X === playerId;
    const isPlayerO = gameState.players.O === playerId;
    
    if (!isPlayerX && !isPlayerO) {
      setError('You are not a player in this game');
      return;
    }

    const currentPlayerSymbol = isPlayerX ? 'X' : 'O';
    if (gameState.currentPlayer !== currentPlayerSymbol) {
      setError('Not your turn');
      return;
    }

    if (gameState.board[index] !== null) {
      setError('This cell is already taken');
      return;
    }

    const newBoard = [...gameState.board];
    newBoard[index] = currentPlayerSymbol;
    
    const winner = checkWinner(newBoard);
    const isDraw = !winner && newBoard.every(cell => cell !== null);
    
    const gameRef = doc(db, 'games', roomId);
    try {
      await updateDoc(gameRef, {
        board: newBoard,
        currentPlayer: gameState.currentPlayer === 'X' ? 'O' : 'X',
        gameStatus: winner || isDraw ? 'finished' : 'playing',
        winner: winner || null,
        updatedAt: serverTimestamp()
      });
      setError(null);
    } catch (error) {
      console.error('Error making move:', error);
      setError('Failed to make move');
    }
  };

  const checkWinner = (board: (string | null)[]): string | null => {
    const winningCombinations = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
      [0, 4, 8], [2, 4, 6] // Diagonals
    ];

    for (const combination of winningCombinations) {
      const [a, b, c] = combination;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return board[a];
      }
    }
    return null;
  };

  const resetGame = async () => {
    if (!gameState || !playerId) return;
    
    const gameRef = doc(db, 'games', roomId);
    try {
      await updateDoc(gameRef, {
        board: Array(9).fill(null),
        currentPlayer: 'X',
        gameStatus: 'playing',
        winner: null,
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error resetting game:', error);
      setError('Failed to reset game');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg text-gray-600">Loading game...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center">
        <div className="text-red-600 mb-4">{error}</div>
        <button
          onClick={() => setError(null)}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!gameState) {
    return (
      <div className="text-center">
        <div className="text-gray-600">Game not found</div>
      </div>
    );
  }

  const isPlayerX = gameState.players.X === playerId;
  const isPlayerO = gameState.players.O === playerId;
  const isPlayer = isPlayerX || isPlayerO;
  const canJoin = !isPlayer && gameState.gameStatus === 'waiting';

  return (
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Tic-Tac-Toe</h2>
        <p className="text-gray-600">Room ID: {roomId}</p>
        
        {gameState.gameStatus === 'waiting' && (
          <p className="text-blue-600">Waiting for players...</p>
        )}
        
        {gameState.gameStatus === 'playing' && (
          <p className="text-green-600">
            Current turn: Player {gameState.currentPlayer}
          </p>
        )}
        
        {gameState.gameStatus === 'finished' && (
          <div>
            {gameState.winner ? (
              <p className="text-green-600 font-bold">
                Player {gameState.winner} wins!
              </p>
            ) : (
              <p className="text-gray-600 font-bold">It&apos;s a draw!</p>
            )}
          </div>
        )}
      </div>

      {/* Player Status */}
      <div className="mb-4 text-sm">
        <p>Player X: {gameState.players.X ? 'Joined' : 'Waiting'}</p>
        <p>Player O: {gameState.players.O ? 'Joined' : 'Waiting'}</p>
        {isPlayer && (
          <p className="text-blue-600">
            You are Player {isPlayerX ? 'X' : 'O'}
          </p>
        )}
      </div>

      {/* Join Game Button */}
      {canJoin && (
        <div className="text-center mb-4">
          <button
            onClick={joinGame}
            className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600"
          >
            Join Game
          </button>
        </div>
      )}

      {/* Game Board */}
      <div className="grid grid-cols-3 gap-2 mb-4">
        {gameState.board.map((cell, index) => (
          <button
            key={index}
            onClick={() => makeMove(index)}
            disabled={!isPlayer || gameState.gameStatus !== 'playing' || cell !== null}
            className={`w-16 h-16 text-2xl font-bold rounded border-2 transition-colors ${
              cell === 'X' 
                ? 'bg-blue-100 text-blue-600 border-blue-300' 
                : cell === 'O' 
                ? 'bg-red-100 text-red-600 border-red-300'
                : 'bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100'
            } ${
              !isPlayer || gameState.gameStatus !== 'playing' || cell !== null
                ? 'cursor-not-allowed opacity-50'
                : 'cursor-pointer hover:bg-gray-100'
            }`}
          >
            {cell}
          </button>
        ))}
      </div>

      {/* Game Controls */}
      {gameState.gameStatus === 'finished' && isPlayer && (
        <div className="text-center">
          <button
            onClick={resetGame}
            className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}
