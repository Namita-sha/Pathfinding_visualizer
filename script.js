// ===== GLOBAL VARIABLES =====
let GRID_ROWS = 20;
let GRID_COLS = 50;
let grid = [];
let startNode = null;
let endNode = null;
let isRunning = false;
let currentDrawingMode = 'wall';
let weightValue = 5;
let animationSpeed = 5;
let isMouseDown = false;
let isDraggingStart = false;
let isDraggingEnd = false;

// Algorithm complexities
const ALGORITHM_COMPLEXITIES = {
    dijkstra: { time: 'O(V²)', space: 'O(V)' },
    astar: { time: 'O(b^d)', space: 'O(b^d)' },
    bfs: { time: 'O(V + E)', space: 'O(V)' },
    dfs: { time: 'O(V + E)', space: 'O(V)' }
};

// ===== DOM ELEMENTS =====
const gridElement = document.getElementById('grid');
const algorithmSelect = document.getElementById('algorithmSelect');
const speedSlider = document.getElementById('speedSlider');
const speedLabel = document.getElementById('speedLabel');
const startBtn = document.getElementById('startBtn');
const clearPathBtn = document.getElementById('clearPathBtn');
const resetBtn = document.getElementById('resetBtn');
const themeToggle = document.getElementById('themeToggle');
const modeButtons = document.querySelectorAll('.mode-btn');
const weightInput = document.getElementById('weightValue');

// Stats elements
const currentAlgorithmSpan = document.getElementById('currentAlgorithm');
const timeComplexitySpan = document.getElementById('timeComplexity');
const spaceComplexitySpan = document.getElementById('spaceComplexity');
const nodesVisitedSpan = document.getElementById('nodesVisited');
const pathLengthSpan = document.getElementById('pathLength');
const executionTimeSpan = document.getElementById('executionTime');

// ===== NODE CLASS =====
class Node {
    constructor(row, col) {
        this.row = row;
        this.col = col;
        this.isStart = false;
        this.isEnd = false;
        this.isWall = false;
        this.isWeight = false;
        this.weight = 1;
        this.isVisited = false;
        this.isPath = false;
        this.distance = Infinity;
        this.heuristic = 0;
        this.fScore = Infinity;
        this.previousNode = null;
        this.element = null;
    }

    reset() {
        this.isVisited = false;
        this.isPath = false;
        this.distance = Infinity;
        this.heuristic = 0;
        this.fScore = Infinity;
        this.previousNode = null;
        this.updateVisual();
    }

    updateVisual() {
        if (!this.element) return;
        
        this.element.className = 'node';
        this.element.textContent = '';
        
        if (this.isStart) {
            this.element.classList.add('start');
            this.element.textContent = '🚀';
        } else if (this.isEnd) {
            this.element.classList.add('end');
            this.element.textContent = '🎯';
        } else if (this.isWall) {
            this.element.classList.add('wall');
        } else if (this.isWeight) {
            this.element.classList.add('weight');
            this.element.textContent = this.weight;
        } else if (this.isPath) {
            this.element.classList.add('path');
        } else if (this.isVisited) {
            this.element.classList.add('visited');
        }
    }

    setWall(isWall) {
        if (this.isStart || this.isEnd) return;
        this.isWall = isWall;
        this.isWeight = false;
        this.weight = 1;
        this.updateVisual();
    }

    setWeight(weight) {
        if (this.isStart || this.isEnd) return;
        this.isWeight = weight > 1;
        this.isWall = false;
        this.weight = weight;
        this.updateVisual();
    }

    clear() {
        if (this.isStart || this.isEnd) return;
        this.isWall = false;
        this.isWeight = false;
        this.weight = 1;
        this.updateVisual();
    }
}

// ===== INITIALIZATION =====
function initializeGrid() {
    // Adjust grid size for mobile
    if (window.innerWidth <= 1200) {
        GRID_ROWS = 15;
        GRID_COLS = 40;
    }
    if (window.innerWidth <= 768) {
        GRID_ROWS = 15;
        GRID_COLS = 25;
    }
    if (window.innerWidth <= 480) {
        GRID_ROWS = 12;
        GRID_COLS = 20;
    }

    gridElement.style.gridTemplateColumns = `repeat(${GRID_COLS}, 1fr)`;
    gridElement.style.gridTemplateRows = `repeat(${GRID_ROWS}, 1fr)`;
    
    grid = [];
    gridElement.innerHTML = '';

    for (let row = 0; row < GRID_ROWS; row++) {
        const currentRow = [];
        for (let col = 0; col < GRID_COLS; col++) {
            const node = new Node(row, col);
            const nodeElement = document.createElement('div');
            nodeElement.className = 'node';
            nodeElement.dataset.row = row;
            nodeElement.dataset.col = col;
            
            node.element = nodeElement;
            currentRow.push(node);
            gridElement.appendChild(nodeElement);

            // Add event listeners
            nodeElement.addEventListener('mousedown', handleMouseDown);
            nodeElement.addEventListener('mouseenter', handleMouseEnter);
            nodeElement.addEventListener('mouseup', handleMouseUp);
        }
        grid.push(currentRow);
    }

    // Set default start and end positions
    const startRow = Math.floor(GRID_ROWS / 2);
    const endRow = Math.floor(GRID_ROWS / 2);
    const startCol = Math.floor(GRID_COLS / 4);
    const endCol = Math.floor(3 * GRID_COLS / 4);

    setStartNode(startRow, startCol);
    setEndNode(endRow, endCol);
}

function setStartNode(row, col) {
    if (startNode) {
        startNode.isStart = false;
        startNode.updateVisual();
    }
    startNode = grid[row][col];
    startNode.isStart = true;
    startNode.isWall = false;
    startNode.isWeight = false;
    startNode.weight = 1;
    startNode.updateVisual();
}

function setEndNode(row, col) {
    if (endNode) {
        endNode.isEnd = false;
        endNode.updateVisual();
    }
    endNode = grid[row][col];
    endNode.isEnd = true;
    endNode.isWall = false;
    endNode.isWeight = false;
    endNode.weight = 1;
    endNode.updateVisual();
}

// ===== MOUSE EVENTS =====
function handleMouseDown(e) {
    e.preventDefault();
    const row = parseInt(e.target.dataset.row);
    const col = parseInt(e.target.dataset.col);
    const node = grid[row][col];

    if (node.isStart) {
        isDraggingStart = true;
        return;
    }
    if (node.isEnd) {
        isDraggingEnd = true;
        return;
    }

    isMouseDown = true;
    drawOnNode(node);
}

function handleMouseEnter(e) {
    if (isRunning) return;
    
    const row = parseInt(e.target.dataset.row);
    const col = parseInt(e.target.dataset.col);
    const node = grid[row][col];

    if (isDraggingStart) {
        setStartNode(row, col);
        return;
    }
    if (isDraggingEnd) {
        setEndNode(row, col);
        return;
    }

    if (isMouseDown) {
        drawOnNode(node);
    }
}

function handleMouseUp() {
    isMouseDown = false;
    isDraggingStart = false;
    isDraggingEnd = false;
}

function drawOnNode(node) {
    if (node.isStart || node.isEnd) return;

    switch (currentDrawingMode) {
        case 'wall':
            node.setWall(true);
            break;
        case 'weight':
            node.setWeight(weightValue);
            break;
        case 'erase':
            node.clear();
            break;
    }
}

// ===== CONTROL EVENTS =====
function setupEventListeners() {
    // Algorithm selection
    algorithmSelect.addEventListener('change', updateAlgorithmInfo);

    // Speed control
    speedSlider.addEventListener('input', (e) => {
        animationSpeed = parseInt(e.target.value);
        const speedLabels = ['Slowest', 'Slow', 'Slow', 'Normal', 'Normal', 'Normal', 'Fast', 'Fast', 'Faster', 'Fastest'];
        speedLabel.textContent = speedLabels[animationSpeed - 1];
    });

    // Buttons
    startBtn.addEventListener('click', startVisualization);
    clearPathBtn.addEventListener('click', clearPath);
    resetBtn.addEventListener('click', resetGrid);
    themeToggle.addEventListener('click', toggleTheme);

    // Mode buttons
    modeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            modeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentDrawingMode = btn.dataset.mode;
        });
    });

    // Weight input
    weightInput.addEventListener('change', (e) => {
        weightValue = parseInt(e.target.value);
    });

    // Global mouse events
    document.addEventListener('mouseup', handleMouseUp);
}

function updateAlgorithmInfo() {
    const algorithm = algorithmSelect.value;
    const algorithmNames = {
        dijkstra: "Dijkstra's Algorithm",
        astar: "A* Search",
        bfs: "Breadth-First Search",
        dfs: "Depth-First Search"
    };

    currentAlgorithmSpan.textContent = algorithmNames[algorithm];
    timeComplexitySpan.textContent = ALGORITHM_COMPLEXITIES[algorithm].time;
    spaceComplexitySpan.textContent = ALGORITHM_COMPLEXITIES[algorithm].space;
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    themeToggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
}

// ===== VISUALIZATION FUNCTIONS =====
async function startVisualization() {
    if (isRunning) return;
    if (!startNode || !endNode) {
        alert('Please set start and end nodes!');
        return;
    }

    isRunning = true;
    startBtn.disabled = true;
    startBtn.textContent = '⏸️ Running...';
    
    clearPath();
    
    const startTime = performance.now();
    const algorithm = algorithmSelect.value;
    let result;

    try {
        switch (algorithm) {
            case 'dijkstra':
                result = await dijkstra();
                break;
            case 'astar':
                result = await aStar();
                break;
            case 'bfs':
                result = await bfs();
                break;
            case 'dfs':
                result = await dfs();
                break;
        }

        const endTime = performance.now();
        const executionTime = Math.round(endTime - startTime);

        // Update stats
        nodesVisitedSpan.textContent = result.visitedNodes;
        pathLengthSpan.textContent = result.pathLength;
        executionTimeSpan.textContent = `${executionTime}ms`;

        if (result.path.length > 0) {
            await animatePath(result.path);
        } else {
            alert('No path found!');
        }

    } catch (error) {
        console.error('Algorithm error:', error);
        alert('An error occurred during pathfinding!');
    }

    isRunning = false;
    startBtn.disabled = false;
    startBtn.textContent = '▶️ Start';
}

function clearPath() {
    grid.forEach(row => {
        row.forEach(node => {
            node.reset();
        });
    });
    
    // Reset stats
    nodesVisitedSpan.textContent = '0';
    pathLengthSpan.textContent = '0';
    executionTimeSpan.textContent = '0ms';
}

function resetGrid() {
    if (isRunning) return;
    
    grid.forEach(row => {
        row.forEach(node => {
            node.isWall = false;
            node.isWeight = false;
            node.weight = 1;
            node.reset();
        });
    });
    
    // Reset start and end positions
    const startRow = Math.floor(GRID_ROWS / 2);
    const endRow = Math.floor(GRID_ROWS / 2);
    const startCol = Math.floor(GRID_COLS / 4);
    const endCol = Math.floor(3 * GRID_COLS / 4);

    setStartNode(startRow, startCol);
    setEndNode(endRow, endCol);
    
    // Reset stats
    nodesVisitedSpan.textContent = '0';
    pathLengthSpan.textContent = '0';
    executionTimeSpan.textContent = '0ms';
}

// ===== PATHFINDING ALGORITHMS =====

// Dijkstra's Algorithm
async function dijkstra() {
    const visitedNodesInOrder = [];
    const unvisitedNodes = [];
    
    // Initialize all nodes
    grid.forEach(row => {
        row.forEach(node => {
            node.distance = node === startNode ? 0 : Infinity;
            unvisitedNodes.push(node);
        });
    });

    while (unvisitedNodes.length > 0) {
        // Sort by distance
        unvisitedNodes.sort((a, b) => a.distance - b.distance);
        const currentNode = unvisitedNodes.shift();

        if (currentNode.distance === Infinity) break;
        if (currentNode.isWall) continue;

        currentNode.isVisited = true;
        visitedNodesInOrder.push(currentNode);

        // Add current node animation
        if (currentNode !== startNode && currentNode !== endNode) {
            currentNode.element.classList.add('current');
            await sleep(getAnimationDelay());
            currentNode.element.classList.remove('current');
            currentNode.updateVisual();
        }

        if (currentNode === endNode) {
            const path = reconstructPath(endNode);
            return {
                visitedNodes: visitedNodesInOrder.length,
                pathLength: path.length,
                path: path
            };
        }

        const neighbors = getNeighbors(currentNode);
        for (const neighbor of neighbors) {
            if (neighbor.isWall || neighbor.isVisited) continue;
            
            const distance = currentNode.distance + neighbor.weight;
            if (distance < neighbor.distance) {
                neighbor.distance = distance;
                neighbor.previousNode = currentNode;
            }
        }
    }

    return {
        visitedNodes: visitedNodesInOrder.length,
        pathLength: 0,
        path: []
    };
}

// A* Search Algorithm
async function aStar() {
    const visitedNodesInOrder = [];
    const openSet = [startNode];
    const closedSet = [];

    startNode.distance = 0;
    startNode.heuristic = heuristicDistance(startNode, endNode);
    startNode.fScore = startNode.heuristic;

    while (openSet.length > 0) {
        // Find node with lowest fScore
        openSet.sort((a, b) => a.fScore - b.fScore);
        const currentNode = openSet.shift();

        if (currentNode.isWall) continue;

        currentNode.isVisited = true;
        visitedNodesInOrder.push(currentNode);
        closedSet.push(currentNode);

        // Add current node animation
        if (currentNode !== startNode && currentNode !== endNode) {
            currentNode.element.classList.add('current');
            await sleep(getAnimationDelay());
            currentNode.element.classList.remove('current');
            currentNode.updateVisual();
        }

        if (currentNode === endNode) {
            const path = reconstructPath(endNode);
            return {
                visitedNodes: visitedNodesInOrder.length,
                pathLength: path.length,
                path: path
            };
        }

        const neighbors = getNeighbors(currentNode);
        for (const neighbor of neighbors) {
            if (neighbor.isWall || closedSet.includes(neighbor)) continue;

            const tentativeDistance = currentNode.distance + neighbor.weight;

            if (!openSet.includes(neighbor)) {
                openSet.push(neighbor);
            } else if (tentativeDistance >= neighbor.distance) {
                continue;
            }

            neighbor.previousNode = currentNode;
            neighbor.distance = tentativeDistance;
            neighbor.heuristic = heuristicDistance(neighbor, endNode);
            neighbor.fScore = neighbor.distance + neighbor.heuristic;
        }
    }

    return {
        visitedNodes: visitedNodesInOrder.length,
        pathLength: 0,
        path: []
    };
}

// Breadth-First Search
async function bfs() {
    const visitedNodesInOrder = [];
    const queue = [startNode];
    startNode.isVisited = true;

    while (queue.length > 0) {
        const currentNode = queue.shift();
        visitedNodesInOrder.push(currentNode);

        // Add current node animation
        if (currentNode !== startNode && currentNode !== endNode) {
            currentNode.element.classList.add('current');
            await sleep(getAnimationDelay());
            currentNode.element.classList.remove('current');
            currentNode.updateVisual();
        }

        if (currentNode === endNode) {
            const path = reconstructPath(endNode);
            return {
                visitedNodes: visitedNodesInOrder.length,
                pathLength: path.length,
                path: path
            };
        }

        const neighbors = getNeighbors(currentNode);
        for (const neighbor of neighbors) {
            if (neighbor.isWall || neighbor.isVisited) continue;
            
            neighbor.isVisited = true;
            neighbor.previousNode = currentNode;
            queue.push(neighbor);
        }
    }

    return {
        visitedNodes: visitedNodesInOrder.length,
        pathLength: 0,
        path: []
    };
}

// Depth-First Search
async function dfs() {
    const visitedNodesInOrder = [];
    const stack = [startNode];

    while (stack.length > 0) {
        const currentNode = stack.pop();
        
        if (currentNode.isVisited || currentNode.isWall) continue;
        
        currentNode.isVisited = true;
        visitedNodesInOrder.push(currentNode);

        // Add current node animation
        if (currentNode !== startNode && currentNode !== endNode) {
            currentNode.element.classList.add('current');
            await sleep(getAnimationDelay());
            currentNode.element.classList.remove('current');
            currentNode.updateVisual();
        }

        if (currentNode === endNode) {
            const path = reconstructPath(endNode);
            return {
                visitedNodes: visitedNodesInOrder.length,
                pathLength: path.length,
                path: path
            };
        }

        const neighbors = getNeighbors(currentNode);
        // Shuffle neighbors for more interesting DFS
        for (let i = neighbors.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [neighbors[i], neighbors[j]] = [neighbors[j], neighbors[i]];
        }

        for (const neighbor of neighbors) {
            if (!neighbor.isVisited && !neighbor.isWall) {
                neighbor.previousNode = currentNode;
                stack.push(neighbor);
            }
        }
    }

    return {
        visitedNodes: visitedNodesInOrder.length,
        pathLength: 0,
        path: []
    };
}

// ===== HELPER FUNCTIONS =====
function getNeighbors(node) {
    const neighbors = [];
    const { row, col } = node;

    // Up, Down, Left, Right
    const directions = [
        [-1, 0], [1, 0], [0, -1], [0, 1]
    ];

    for (const [dRow, dCol] of directions) {
        const newRow = row + dRow;
        const newCol = col + dCol;

        if (newRow >= 0 && newRow < GRID_ROWS && newCol >= 0 && newCol < GRID_COLS) {
            neighbors.push(grid[newRow][newCol]);
        }
    }

    return neighbors;
}

function heuristicDistance(nodeA, nodeB) {
    // Manhattan distance
    return Math.abs(nodeA.row - nodeB.row) + Math.abs(nodeA.col - nodeB.col);
}

function reconstructPath(endNode) {
    const path = [];
    let currentNode = endNode;

    while (currentNode !== null) {
        path.unshift(currentNode);
        currentNode = currentNode.previousNode;
    }

    return path;
}

async function animatePath(path) {
    for (let i = 1; i < path.length - 1; i++) {
        const node = path[i];
        node.isPath = true;
        node.updateVisual();
        await sleep(50); // Fixed delay for path animation
    }
}

function getAnimationDelay() {
    // Convert speed (1-10) to delay (100ms-10ms)
    return Math.max(110 - animationSpeed * 10, 10);
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    initializeGrid();
    setupEventListeners();
    updateAlgorithmInfo();
    
    // Set initial theme
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        toggleTheme();
    }
});

// Handle window resize
window.addEventListener('resize', () => {
    if (!isRunning) {
        initializeGrid();
    }
});

