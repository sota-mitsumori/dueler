// src/components/Battleship.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { doc, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';

interface Ship {
  id: string;
  name: string;
  size: number;
  positions: { row: number; col: number }[];
  sunk: boolean;
}

interface GameState {
  gameStatus: 'setup' | 'playing' | 'finished';
  currentPlayer: 'player1' | 'player2';
  winner: string | null;
  players: {
    player1: string | null;
    player2: string | null;
  };
  player1Ships: Ship[];
  player2Ships: Ship[];
  player1Board: string[]; // Flattened 10x10 board: 'ship', 'hit', 'miss', 'empty'
  player2Board: string[];
  player1Attacks: { row: number; col: number }[];
  player2Attacks: { row: number; col: number }[];
  roomId: string;
}

interface BattleshipProps {
  roomId: string;
}

const SHIPS = [
  { id: 'carrier', name: 'Carrier', size: 5 },
  { id: 'battleship', name: 'Battleship', size: 4 },
  { id: 'cruiser', name: 'Cruiser', size: 3 },
  { id: 'submarine', name: 'Submarine', size: 3 },
  { id: 'destroyer', name: 'Destroyer', size: 2 },
];

const BOARD_SIZE = 10;

export default function Battleship({ roomId }: BattleshipProps) {
  const { user, isGuest } = useAuth();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [selectedShip, setSelectedShip] = useState<string | null>(null);
  const [shipOrientation, setShipOrientation] = useState<'horizontal' | 'vertical'>('horizontal');

  // Set player ID on component mount
  useEffect(() => {
    if (user) {
      setPlayerId(user.uid);
    } else if (isGuest) {
      const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      setPlayerId(guestId);
    }
  }, [user, isGuest]);

  useEffect(() => {
    if (!roomId) return;

    const gameRef = doc(db, 'battleship_games', roomId);
    
    const unsubscribe = onSnapshot(gameRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data();
        setGameState({
          gameStatus: data.gameStatus || 'setup',
          currentPlayer: data.currentPlayer || 'player1',
          winner: data.winner || null,
          players: data.players || { player1: null, player2: null },
          player1Ships: data.player1Ships || [],
          player2Ships: data.player2Ships || [],
          player1Board: data.player1Board || Array(BOARD_SIZE * BOARD_SIZE).fill('empty'),
          player2Board: data.player2Board || Array(BOARD_SIZE * BOARD_SIZE).fill('empty'),
          player1Attacks: data.player1Attacks || [],
          player2Attacks: data.player2Attacks || [],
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

    const gameRef = doc(db, 'battleship_games', roomId);
    
    try {
      // Check if user is already in the game
      if (gameState.players.player1 === playerId || gameState.players.player2 === playerId) {
        setError('You are already in this game');
        return;
      }

      // Check if game is full
      if (gameState.players.player1 && gameState.players.player2) {
        setError('Game room is full');
        return;
      }

      // Determine which player slot to fill
      let playerSlot: 'player1' | 'player2' = 'player1';
      if (gameState.players.player1 && !gameState.players.player2) {
        playerSlot = 'player2';
      }

      await updateDoc(gameRef, {
        [`players.${playerSlot}`]: playerId,
        updatedAt: serverTimestamp()
      });

      setError(null);
    } catch (error) {
      console.error('Error joining game:', error);
      setError('Failed to join game');
    }
  };

  const placeShip = async (row: number, col: number) => {
    if (!gameState || !playerId || !selectedShip || gameState.gameStatus !== 'setup') return;

    const isPlayer1 = gameState.players.player1 === playerId;
    const isPlayer2 = gameState.players.player2 === playerId;
    
    if (!isPlayer1 && !isPlayer2) {
      setError('You are not a player in this game');
      return;
    }

    const shipConfig = SHIPS.find(s => s.id === selectedShip);
    if (!shipConfig) return;

    const currentShips = isPlayer1 ? gameState.player1Ships : gameState.player2Ships;
    const currentBoard = isPlayer1 ? gameState.player1Board : gameState.player2Board;

    // Check if ship is already placed
    if (currentShips.some(ship => ship.id === selectedShip)) {
      setError('This ship is already placed');
      return;
    }

    // Calculate ship positions
    const positions: { row: number; col: number }[] = [];
    for (let i = 0; i < shipConfig.size; i++) {
      const newRow = shipOrientation === 'horizontal' ? row : row + i;
      const newCol = shipOrientation === 'horizontal' ? col + i : col;
      
      // Check bounds
      if (newRow >= BOARD_SIZE || newCol >= BOARD_SIZE) {
        setError('Ship would be out of bounds');
        return;
      }
      
      // Check for overlaps (convert 2D coordinates to 1D index)
      const boardIndex = newRow * BOARD_SIZE + newCol;
      if (currentBoard[boardIndex] === 'ship') {
        setError('Ship would overlap with another ship');
        return;
      }
      
      positions.push({ row: newRow, col: newCol });
    }

    // Create ship object
    const newShip: Ship = {
      id: selectedShip,
      name: shipConfig.name,
      size: shipConfig.size,
      positions,
      sunk: false
    };

    // Update board (flattened)
    const newBoard = [...currentBoard];
    positions.forEach(pos => {
      const boardIndex = pos.row * BOARD_SIZE + pos.col;
      newBoard[boardIndex] = 'ship';
    });

    const gameRef = doc(db, 'battleship_games', roomId);
    try {
      const updateData: Record<string, unknown> = {
        updatedAt: serverTimestamp()
      };

      if (isPlayer1) {
        updateData.player1Ships = [...currentShips, newShip];
        updateData.player1Board = newBoard;
      } else {
        updateData.player2Ships = [...currentShips, newShip];
        updateData.player2Board = newBoard;
      }

      await updateDoc(gameRef, updateData);
      setSelectedShip(null);
      setError(null);
    } catch (error) {
      console.error('Error placing ship:', error);
      setError('Failed to place ship');
    }
  };

  const attack = async (row: number, col: number) => {
    if (!gameState || !playerId || gameState.gameStatus !== 'playing') return;

    const isPlayer1 = gameState.players.player1 === playerId;
    const isPlayer2 = gameState.players.player2 === playerId;
    
    if (!isPlayer1 && !isPlayer2) {
      setError('You are not a player in this game');
      return;
    }

    // Check if it's the current player's turn
    const isCurrentPlayer = (isPlayer1 && gameState.currentPlayer === 'player1') || 
                           (isPlayer2 && gameState.currentPlayer === 'player2');
    
    if (!isCurrentPlayer) {
      setError('Not your turn');
      return;
    }

    // Check if position was already attacked
    const currentAttacks = isPlayer1 ? gameState.player1Attacks : gameState.player2Attacks;
    if (currentAttacks.some(attack => attack.row === row && attack.col === col)) {
      setError('You already attacked this position');
      return;
    }

    // Determine target board and ships
    const targetBoard = isPlayer1 ? gameState.player2Board : gameState.player1Board;
    const targetShips = isPlayer1 ? gameState.player2Ships : gameState.player1Ships;

    // Check if it's a hit (convert 2D coordinates to 1D index)
    const boardIndex = row * BOARD_SIZE + col;
    const isHit = targetBoard[boardIndex] === 'ship';
    
    // Update attacks
    const newAttacks = [...currentAttacks, { row, col }];
    
    // Update target board (flattened)
    const newTargetBoard = [...targetBoard];
    newTargetBoard[boardIndex] = isHit ? 'hit' : 'miss';

    // Check if ship is sunk
    const newTargetShips = [...targetShips];
    if (isHit) {
      const hitShip = newTargetShips.find(ship => 
        ship.positions.some(pos => pos.row === row && pos.col === col)
      );
      
      if (hitShip) {
        const shipPositions = hitShip.positions;
        const isShipSunk = shipPositions.every(pos => {
          const posIndex = pos.row * BOARD_SIZE + pos.col;
          return newTargetBoard[posIndex] === 'hit';
        });
        
        if (isShipSunk) {
          hitShip.sunk = true;
        }
      }
    }

    // Check win condition
    const allShipsSunk = newTargetShips.every(ship => ship.sunk);
    const winner = allShipsSunk ? playerId : null;

    const gameRef = doc(db, 'battleship_games', roomId);
    try {
      const updateData: Record<string, unknown> = {
        currentPlayer: gameState.currentPlayer === 'player1' ? 'player2' : 'player1',
        gameStatus: winner ? 'finished' : 'playing',
        winner,
        updatedAt: serverTimestamp()
      };

      if (isPlayer1) {
        updateData.player1Attacks = newAttacks;
        updateData.player2Board = newTargetBoard;
        updateData.player2Ships = newTargetShips;
      } else {
        updateData.player2Attacks = newAttacks;
        updateData.player1Board = newTargetBoard;
        updateData.player1Ships = newTargetShips;
      }

      await updateDoc(gameRef, updateData);
      setError(null);
    } catch (error) {
      console.error('Error making attack:', error);
      setError('Failed to make attack');
    }
  };

  const startGame = async () => {
    if (!gameState || !playerId) return;

    const isPlayer1 = gameState.players.player1 === playerId;
    const isPlayer2 = gameState.players.player2 === playerId;
    
    if (!isPlayer1 && !isPlayer2) return;

    const currentShips = isPlayer1 ? gameState.player1Ships : gameState.player2Ships;
    
    if (currentShips.length !== SHIPS.length) {
      setError('You must place all ships before starting the game');
      return;
    }

    // Check if both players are ready
    const player1Ready = gameState.player1Ships.length === SHIPS.length;
    const player2Ready = gameState.player2Ships.length === SHIPS.length;
    
    if (!player1Ready || !player2Ready) {
      setError('Both players must place all ships before starting');
      return;
    }

    const gameRef = doc(db, 'battleship_games', roomId);
    try {
      await updateDoc(gameRef, {
        gameStatus: 'playing',
        currentPlayer: 'player1',
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      console.error('Error starting game:', error);
      setError('Failed to start game');
    }
  };

  const resetGame = async () => {
    if (!gameState || !playerId) return;
    
    const gameRef = doc(db, 'battleship_games', roomId);
    try {
      await updateDoc(gameRef, {
        gameStatus: 'setup',
        currentPlayer: 'player1',
        winner: null,
        player1Ships: [],
        player2Ships: [],
        player1Board: Array(BOARD_SIZE * BOARD_SIZE).fill('empty'),
        player2Board: Array(BOARD_SIZE * BOARD_SIZE).fill('empty'),
        player1Attacks: [],
        player2Attacks: [],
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

  const isPlayer1 = gameState.players.player1 === playerId;
  const isPlayer2 = gameState.players.player2 === playerId;
  const isPlayer = isPlayer1 || isPlayer2;
  const canJoin = !isPlayer && gameState.gameStatus === 'setup';
  const isCurrentPlayer = (isPlayer1 && gameState.currentPlayer === 'player1') || 
                         (isPlayer2 && gameState.currentPlayer === 'player2');

  const currentShips = isPlayer1 ? gameState.player1Ships : gameState.player2Ships;
  const currentBoard = isPlayer1 ? gameState.player1Board : gameState.player2Board;
  const currentAttacks = isPlayer1 ? gameState.player1Attacks : gameState.player2Attacks;
  const targetBoard = isPlayer1 ? gameState.player2Board : gameState.player1Board;

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white rounded-lg shadow-lg">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Battleship</h2>
        <p className="text-gray-600">Room ID: {roomId}</p>
        
        {gameState.gameStatus === 'setup' && (
          <p className="text-blue-600">Setting up ships...</p>
        )}
        
        {gameState.gameStatus === 'playing' && (
          <p className="text-green-600">
            Current turn: {isCurrentPlayer ? 'Your turn' : 'Opponent&apos;s turn'}
          </p>
        )}
        
        {gameState.gameStatus === 'finished' && (
          <div>
            {gameState.winner === playerId ? (
              <p className="text-green-600 font-bold">You win!</p>
            ) : (
              <p className="text-red-600 font-bold">You lose!</p>
            )}
          </div>
        )}
      </div>

      {/* Player Status */}
      <div className="mb-4 text-sm text-center">
        <p>Player 1: {gameState.players.player1 ? 'Joined' : 'Waiting'} 
           {gameState.player1Ships.length === SHIPS.length ? ' (Ready)' : ''}</p>
        <p>Player 2: {gameState.players.player2 ? 'Joined' : 'Waiting'} 
           {gameState.player2Ships.length === SHIPS.length ? ' (Ready)' : ''}</p>
        {isPlayer && (
          <p className="text-blue-600">
            You are Player {isPlayer1 ? '1' : '2'}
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

      {/* Ship Selection (Setup Phase) */}
      {gameState.gameStatus === 'setup' && isPlayer && (
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-3">Place Your Ships</h3>
          <div className="flex flex-wrap gap-2 mb-4">
            {SHIPS.map(ship => {
              const isPlaced = currentShips.some(s => s.id === ship.id);
              return (
                <button
                  key={ship.id}
                  onClick={() => setSelectedShip(ship.id)}
                  disabled={isPlaced}
                  className={`px-3 py-2 rounded text-sm ${
                    selectedShip === ship.id
                      ? 'bg-blue-500 text-white'
                      : isPlaced
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {ship.name} ({ship.size})
                </button>
              );
            })}
          </div>
          
          <div className="flex gap-4 mb-4">
            <button
              onClick={() => setShipOrientation('horizontal')}
              className={`px-4 py-2 rounded ${
                shipOrientation === 'horizontal'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Horizontal
            </button>
            <button
              onClick={() => setShipOrientation('vertical')}
              className={`px-4 py-2 rounded ${
                shipOrientation === 'vertical'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700'
              }`}
            >
              Vertical
            </button>
          </div>

          {currentShips.length === SHIPS.length && (
            <div className="text-center">
              <button
                onClick={startGame}
                className="px-6 py-2 bg-green-500 text-white rounded hover:bg-green-600"
              >
                Start Game
              </button>
            </div>
          )}
        </div>
      )}

      {/* Game Boards */}
      {isPlayer && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Your Board */}
          <div>
            <h3 className="text-lg font-semibold mb-2">Your Fleet</h3>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: BOARD_SIZE }, (_, rowIndex) =>
                Array.from({ length: BOARD_SIZE }, (_, colIndex) => {
                  const cellIndex = rowIndex * BOARD_SIZE + colIndex;
                  const cell = currentBoard[cellIndex];
                  return (
                    <button
                      key={`${rowIndex}-${colIndex}`}
                      onClick={() => {
                        if (gameState.gameStatus === 'setup' && selectedShip) {
                          placeShip(rowIndex, colIndex);
                        }
                      }}
                      disabled={gameState.gameStatus !== 'setup' || !selectedShip}
                      className={`w-8 h-8 text-xs border ${
                        cell === 'ship'
                          ? 'bg-blue-500 text-white'
                          : cell === 'hit'
                          ? 'bg-red-500 text-white'
                          : cell === 'miss'
                          ? 'bg-gray-300 text-gray-600'
                          : 'bg-gray-100 hover:bg-gray-200'
                      } ${
                        gameState.gameStatus !== 'setup' || !selectedShip
                          ? 'cursor-not-allowed'
                          : 'cursor-pointer'
                      }`}
                    >
                      {cell === 'hit' ? 'X' : cell === 'miss' ? 'O' : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Target Board */}
          <div>
            <h3 className="text-lg font-semibold mb-2">Attack Board</h3>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: BOARD_SIZE }, (_, rowIndex) =>
                Array.from({ length: BOARD_SIZE }, (_, colIndex) => {
                  const cellIndex = rowIndex * BOARD_SIZE + colIndex;
                  const cell = targetBoard[cellIndex];
                  const wasAttacked = currentAttacks.some(attack => 
                    attack.row === rowIndex && attack.col === colIndex
                  );
                  
                  return (
                    <button
                      key={`${rowIndex}-${colIndex}`}
                      onClick={() => {
                        if (gameState.gameStatus === 'playing' && isCurrentPlayer) {
                          attack(rowIndex, colIndex);
                        }
                      }}
                      disabled={gameState.gameStatus !== 'playing' || !isCurrentPlayer || wasAttacked}
                      className={`w-8 h-8 text-xs border ${
                        wasAttacked
                          ? cell === 'ship'
                            ? 'bg-red-500 text-white'
                            : 'bg-gray-300 text-gray-600'
                          : 'bg-gray-100 hover:bg-gray-200'
                      } ${
                        gameState.gameStatus !== 'playing' || !isCurrentPlayer || wasAttacked
                          ? 'cursor-not-allowed'
                          : 'cursor-pointer'
                      }`}
                    >
                      {wasAttacked ? (cell === 'ship' ? 'X' : 'O') : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Game Controls */}
      {gameState.gameStatus === 'finished' && isPlayer && (
        <div className="text-center mt-6">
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
