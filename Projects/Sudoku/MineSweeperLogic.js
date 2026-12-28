const backendUrl = "https://sudoku-589270754733.europe-central2.run.app/";
let currentGrid = null; // Store the current grid globally
const OFFLINE = true; // run the game in the browser instead of calling the Spring backend

// ---- In-browser engine: same rules and byte format as the backend ----
// header: [bombRevealed, height, width], then one byte per square:
// bits 0-3 = count (9 = bomb), bit 4 = revealed, bit 5 = flagged
const SIZES = { 1: [9, 9, 10], 2: [16, 16, 40], 3: [16, 30, 99] };

function localGenerate(difficulty) {
  const [h, w, bombs] = SIZES[difficulty] || SIZES[1];
  const g = new Uint8Array(3 + h * w);
  g[1] = h; g[2] = w;
  let placed = 0;
  while (placed < bombs) {
    const i = Math.floor(Math.random() * h * w);
    if (g[3 + i] !== 9) { g[3 + i] = 9; placed++; }
  }
  updateCounts(g);
  return g;
}

const isBomb = (g, i) => (g[3 + i] & 0x0f) === 9;

// Write the number of neighbouring bombs on every other square, leaving bits 4-5 alone
function updateCounts(g) {
  for (let i = 0; i < g.length - 3; i++) {
    if (isBomb(g, i)) continue;
    const count = neighbours(g, i).filter(j => isBomb(g, j)).length;
    g[3 + i] = (g[3 + i] & 0xf0) | count;
  }
}

// The first reveal is never a bomb: if it would be, that bomb moves to a free square
function makeFirstRevealSafe(grid, square) {
  const started = grid.slice(3).some(cell => cell & 0x10);
  if (started || !isBomb(grid, square) || (grid[3 + square] & 0x20)) return grid;
  const g = new Uint8Array(grid);
  let target;
  do {
    target = Math.floor(Math.random() * (g.length - 3));
  } while (isBomb(g, target));
  g[3 + target] = (g[3 + target] & 0xf0) | 9;
  g[3 + square] &= 0xf0;
  updateCounts(g);
  return g;
}

function neighbours(g, i) {
  const h = g[1], w = g[2], r = Math.floor(i / w), c = i % w, out = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const rr = r + dr, cc = c + dc;
    if ((dr || dc) && rr >= 0 && rr < h && cc >= 0 && cc < w) out.push(rr * w + cc);
  }
  return out;
}

function localReveal(grid, square) {
  const g = new Uint8Array(grid);
  if (g[3 + square] & 0x30) return g; // already revealed or flagged
  if ((g[3 + square] & 0x0f) === 9) { g[3 + square] |= 0x10; g[0] = 1; return g; }
  const stack = [square];
  while (stack.length) {
    const i = stack.pop();
    if (g[3 + i] & 0x30) continue;
    g[3 + i] |= 0x10;
    if ((g[3 + i] & 0x0f) === 0) stack.push(...neighbours(g, i));
  }
  return g;
}

function localFlag(grid, square) {
  const g = new Uint8Array(grid);
  if (!(g[3 + square] & 0x10)) g[3 + square] ^= 0x20;
  return g;
}


// Won when every square without a bomb is revealed
function isWon(grid) {
  return grid[0] === 0 && grid.slice(3).every(cell => (cell & 0x0f) === 9 || (cell & 0x10));
}

// Generate the board based on difficulty
async function generateBoard(difficulty) {
  const boardContainer = document.getElementById('board');
  boardContainer.innerText = "Loading board..."; // Feedback while loading

  if (OFFLINE) {
    currentGrid = localGenerate(difficulty);
    mineSweeperLogic(currentGrid);
    document.getElementById('message').innerHTML = "";
    return;
  }
  try {
    const response = await fetch(`${backendUrl}generateBoard?difficulty=${difficulty}`);

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    // Parse the response as an ArrayBuffer
    const arrayBuffer = await response.arrayBuffer();
    const byteArray = new Uint8Array(arrayBuffer); // Convert to Uint8Array
    currentGrid = byteArray; // Store the grid globally

    // Render the board
    mineSweeperLogic(byteArray);
  } catch (error) {
    console.error('Error fetching data:', error);
    boardContainer.innerText = "Error loading board.";
  }
  document.getElementById('message').innerHTML = "";

}

function mineSweeperLogic(byteArray) {
  const boardContainer = document.getElementById('board');
  boardContainer.innerHTML = ''; // Clear existing board
  const header_size = 3;
  const bombRevealed = byteArray[0];
  const height = byteArray[1];
  const width = byteArray[2];
  const boardData = byteArray.slice(3); // Extract the grid data

  for (let row = 0; row < height; row++) {
    const rowElement = document.createElement('div');
    rowElement.classList.add('row');

    for (let col = 0; col < width; col++) {
      const squareIndex = row * width + col; // Skip metadata
      const cellData = boardData[squareIndex];
      const isRevealed = (cellData & 0b00010000) !== 0; // Bit 4 indicates revealed
      const content = cellData & 0b00001111; // Bits 0–3 for bombs/count
      const cellElement = document.createElement('div');
      cellElement.classList.add('cell');

      // Display content if revealed


      // Add flagged appearance (server-side logic should include flag state in the byte array if needed)
      if ((cellData & 0b00100000) !== 0) {
        cellElement.classList.add('flagged');
        cellElement.textContent = '🚩';
      } else if (isRevealed) {
        cellElement.classList.add('revealed');
        if (content == 9) {
          cellElement.textContent = '💣';
          cellElement.classList.add('revealed-bomb');
        } else if (content != 0) {
          cellElement.textContent = content;
          cellElement.classList.add(`num-${content}`)
        }
      } else if (bombRevealed && content == 9) {
        cellElement.classList.add('revealed');
        cellElement.textContent = '💣';
      } else {
        cellElement.classList.add('blank');
      }
      cellElement.addEventListener('click', () => {
        // Flag mode lets touch screens, which have no right-click, place flags
        if (document.getElementById('flagMode').checked) {
          handleRightClick(squareIndex);
        } else {
          handleLeftClick(squareIndex);
        }
      });
      cellElement.addEventListener('contextmenu', (event) => {
        event.preventDefault(); // Prevent default right-click menu
        handleRightClick(squareIndex);
      });
      rowElement.appendChild(cellElement);
    }
    boardContainer.appendChild(rowElement);
  }

  document.getElementById('flagCount').textContent = boardData.filter(cell => cell & 0b00100000).length;
  document.getElementById('totalBombs').textContent = boardData.filter(cell => (cell & 0b00001111) === 9).length;

  const message = document.getElementById('message');
  const won = isWon(byteArray);
  message.classList.toggle('won', won);
  if (bombRevealed === 0b1) {
    message.textContent = "GAME OVER";
  } else if (won) {
    message.textContent = "YOU WIN!";
  }
}

async function handleLeftClick(squareIndex) {
  if (currentGrid[0] === 0b1 || isWon(currentGrid)) {
    return;
  }
  if (OFFLINE) {
    currentGrid = localReveal(makeFirstRevealSafe(currentGrid, squareIndex), squareIndex);
    mineSweeperLogic(currentGrid);
    return;
  }
  try {
    const response = await fetch(`${backendUrl}updateBoard`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grid: Array.from(currentGrid), // Convert Uint8Array to an Array for JSON serialization
        square: squareIndex,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const updatedArrayBuffer = await response.arrayBuffer();
    const updatedGrid = new Uint8Array(updatedArrayBuffer);
    currentGrid = updatedGrid; // Update the current grid

    // Re-render the updated board
    mineSweeperLogic(updatedGrid);
  } catch (error) {
    console.error('Error updating board:', error);
  }
}

async function handleRightClick(squareIndex) {
  if (currentGrid[0] === 0b1 || isWon(currentGrid)) {
    return;
  }
  if (OFFLINE) {
    currentGrid = localFlag(currentGrid, squareIndex);
    mineSweeperLogic(currentGrid);
    return;
  }
  try {
    const response = await fetch(`${backendUrl}flagSquare`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grid: Array.from(currentGrid), // Convert Uint8Array to an Array for JSON serialization
        square: squareIndex,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const updatedArrayBuffer = await response.arrayBuffer();
    const updatedGrid = new Uint8Array(updatedArrayBuffer);
    currentGrid = updatedGrid; // Update the current grid

    // Re-render the updated board
    mineSweeperLogic(updatedGrid);
  } catch (error) {
    console.error('Error updating board:', error);
  }
}

