
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useWallet } from './App';

const GRID_SIZE = 25; // 5x5

function genMines(num) {
  const s = new Set();
  while (s.size < num) s.add(Math.floor(Math.random() * GRID_SIZE));
  return s;
}

export default function Dynamite() {
  const { wallet, selectedCurrency, updateWallet } = useWallet();
  const containerRef = useRef(null);
  const [theater, setTheater] = useState(false);

  const [numMines, setNumMines] = useState(3);
  const [bet, setBet] = useState(10);
  const [started, setStarted] = useState(false);
  const [mines, setMines] = useState(new Set());
  const [revealed, setRevealed] = useState(new Set());
  const [gameOver, setGameOver] = useState(false);
  const [lost, setLost] = useState(false);
  const [multiplier, setMultiplier] = useState(1);

  const minMines = 1;
  const maxMines = 24;

  function calcMultiplier(minesCount, safeRevealed) {
    const safeTotal = GRID_SIZE - minesCount;
    if (!started) return 1;
    const base = Math.max(1.05, (GRID_SIZE / (safeTotal || 1)) * 0.8);
    const growth = 0.22;
    return +(base + safeRevealed * growth).toFixed(2);
  }

  useEffect(() => {
    setMultiplier(calcMultiplier(numMines, revealed.size));
  }, [numMines, revealed.size, started]);

  const profit = useMemo(() => {
    if (!started) return 0;
    return Math.max(0, Math.floor(bet * multiplier) - bet);
  }, [bet, multiplier, started]);

  function startGame() {
    if (bet <= 0 || bet > wallet[selectedCurrency]) {
      alert('Invalid bet or insufficient balance.');
      return;
    }
    updateWallet(-bet);
    setMines(genMines(numMines));
    setRevealed(new Set());
    setGameOver(false);
    setLost(false);
    setStarted(true);
  }

  function reveal(i) {
    if (!started || gameOver || revealed.has(i)) return;
    if (mines.has(i)) {
      setLost(true);
      setGameOver(true);
      return;
    }
    const next = new Set(revealed);
    next.add(i);
    setRevealed(next);
  }

  function cashOut() {
    if (!started || gameOver) return;
    const win = Math.floor(bet * multiplier);
    updateWallet(win);
    setGameOver(true);
  }

  function reset() {
    setStarted(false);
    setGameOver(false);
    setLost(false);
    setRevealed(new Set());
    setMines(new Set());
    setMultiplier(1);
  }

  // width target: 18vw normal, 32vw theater, but also respect viewport height so no scroll
  const boardWidth = theater ? '32vw' : '18vw';

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-80px)] p-4">
      <div
        ref={containerRef}
        className="container-box rounded-2xl p-4 w-full max-w-5xl"
      >
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-xl font-semibold flex items-center gap-2">🧨 Dynamite</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheater(t => !t)}
              className="btn bg-white/10 border border-white/20 hover:bg-white/20"
              title="Toggle Theater"
            >
              {theater ? 'Exit Theater' : 'Theater Mode'}
            </button>
          </div>
        </div>

        {/* Two-column layout: left info, right board (boxed and centered) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Left: Controls and Stats */}
          <div className="container-box rounded-xl p-4">
            <div className="text-sm font-semibold mb-1">Bet Amount</div>
            <input
              type="number"
              min="1"
              max={wallet[selectedCurrency]}
              value={bet}
              onChange={(e) => setBet(Number(e.target.value))}
              className="input"
              disabled={started && !gameOver}
            />

            <div className="text-sm font-semibold mt-4 mb-1">Mines (1–24)</div>
            <select
              value={numMines}
              onChange={(e) => setNumMines(Number(e.target.value))}
              className="input"
              disabled={started && !gameOver}
            >
              {Array.from({length: 24}, (_, i) => i + 1).map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            {started && (
              <>
                <div className="text-sm font-semibold mt-4">Multiplier</div>
                <div className="statbox">{multiplier.toFixed(2)}x</div>
                <div className="text-sm font-semibold mt-4">Profit</div>
                <div className="statbox">{profit} {selectedCurrency}</div>
              </>
            )}

            <div className="flex gap-2 mt-4">
              {!started || gameOver ? (
                <button
                  onClick={startGame}
                  className="btn flex-1 bg-[#38b6ff] text-[#001f2b] hover:bg-[#1a84d0]"
                >
                  {started && gameOver ? 'New Game' : 'Start Game'}
                </button>
              ) : (
                <button
                  onClick={cashOut}
                  className="btn flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  Cash Out
                </button>
              )}
              {started && !gameOver && (
                <button
                  onClick={reset}
                  className="btn bg-gray-600 hover:bg-gray-700 text-white"
                >
                  Reset
                </button>
              )}
            </div>

            {gameOver && (
              <div className={`mt-3 text-center font-semibold ${lost ? 'text-red-400' : 'text-green-400'}`}>
                {lost ? 'Boom! You hit dynamite and lost your bet.' : `Cashed out for ${Math.floor(bet * multiplier)} ${selectedCurrency}.`}
              </div>
            )}
          </div>

          {/* Right: Board */}
          <div className="md:col-span-2 container-box rounded-xl p-4 flex items-center justify-center overflow-hidden">
            <div
              className="grid grid-cols-5 gap-1"
              style={{ width: boardWidth, maxWidth: '90vmin' }}
            >
              {[...Array(GRID_SIZE)].map((_, i) => {
                const isRevealed = revealed.has(i);
                const isMine = gameOver && mines.has(i);
                const canClick = started && !gameOver && !isRevealed;
                const classes = isMine
                  ? 'bg-red-700'
                  : isRevealed
                  ? 'bg-green-600'
                  : 'bg-white/5 hover:bg-white/20';

                return (
                  <button
                    key={i}
                    onClick={() => canClick && reveal(i)}
                    disabled={!canClick}
                    className={`aspect-square rounded border border-white/10 flex items-center justify-center text-lg font-bold ${classes}`}
                    aria-label={isMine ? 'Mine' : isRevealed ? 'Safe' : 'Hidden'}
                  >
                    {isMine ? '💥' : isRevealed ? '✔️' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
