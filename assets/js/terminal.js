const inputElement = document.getElementById('input');
const terminalElement = document.getElementById('terminal');
const outputContainer = document.getElementById('output-container');
const tttPad = document.getElementById('ttt-pad');
const touchScreen = window.matchMedia('(pointer: coarse)');
const MAIN_SITE = 'https://mikkel-frandsen.github.io/Portfolio/';


let commandHistory = [];
let currentCommandIndex = -1;
let projectsList = ['flowfields', 'fractal', 'minesweeper', 'tictactoe'];
const projectPaths = { minesweeper: 'Sudoku/sudoku.html' };

// Ensure projects are loaded before any command handling
window.addEventListener('load', async () => {
    displayMessage(displayWelcome());
});

function displayMessage(message) {
    const resultNode = document.createElement('p');
    resultNode.innerHTML = message.replace(/\n/g, '<br>');
    outputContainer.appendChild(resultNode);
    inputElement.value = '';
    scrollToBottom(); // Scroll to the bottom of the terminal
}

// A command name in the output that also runs when it is clicked or tapped
function commandButton(command) {
    return `<button type="button" class="cmd" data-command="${command}">${command}</button>`;
}

function displayWelcome() {
    return`
Welcome to My Web Terminal
========================
This is the terminal for Mikkel Frandsen's projects
${commandButton('help')}      - Display the help message
${commandButton('projects')}  - Displays a list of current projects
`
}

function displayHelp() {
    return `
Help - Available Commands
=========================
${commandButton('help')}      - Display this help message
${commandButton('greet')}     - Display a greeting message
${commandButton('date')}      - Show current date and time
${commandButton('projects')}  - Displays a list of current projects
${commandButton('clear')}     - Clears the terminal output but keeps the welcome message
${commandButton('exit')}      - Back to the main site
    `;
}

function handleCommand(command) {
    return new Promise((resolve) => {
        switch (command.toLowerCase()) {
            case 'help':
                resolve(displayHelp());
                break;
            case 'greet':
                resolve(`
Hello! Hope you're having a great day!
                `);
                break;
            case 'date':
                const date = new Date().toString();
                resolve(`
${date}
                `);
                break;
            case 'projects':
                resolve(fetchProjects());
                break;
            case 'tictactoe':
                startTicTacToe();
                resolve('');
                break;
            case 'exit':
                window.location.href = MAIN_SITE;
                resolve('');
                break;
            case 'clear':
                clearTerminal();
                resolve('');
                break;
            default:
                if (projectsList.some(project => project.toLowerCase() === command.toLowerCase())) {
                    const matchedProject = projectsList.find(
                        project => project.toLowerCase() === command.toLowerCase());
                    const name = matchedProject.toLowerCase();
                    window.location.href = `Projects/${projectPaths[name] || `${name}/${name}.html`}`;
                } else {
                    resolve(`
Unknown command: ${command}
                    `);
                }
        }
    });
}

function scrollToBottom() {
    outputContainer.scrollTop = outputContainer.scrollHeight;
}

function clearTerminal() {
    const childrenToRemove = Array.from(outputContainer.children).filter(
        child => child.id !== 'initial-message');
    childrenToRemove.forEach(child => outputContainer.removeChild(child));
    inputElement.value = '';  // Clear current input
    commandHistory = []; // Clear command history to avoid navigating to old commands
    currentCommandIndex = -1;
}

async function fetchProjects() {
    return `
Here are my current projects:
${projectsList.map(project => `    ${commandButton(project)}`).join('\n')}

Type a name to open it, or select it here.
    `;
}

function runCommand(command) {
    if (command.toLowerCase() !== 'clear') {
        // Save command to history if it's not the "clear" command
        commandHistory.push(command);
        currentCommandIndex = commandHistory.length;
    }

    const pending = handleCommand(command);
    updatePad();
    pending.then((result) => {
        if (result !== '') {
            result = `> ${command}` + result
            displayMessage(result)
        }
    });
}

inputElement.addEventListener('keydown', function(event) {
    // Tab stays free so keyboard users can leave the terminal during a game
    if (ttt && event.key !== 'Tab') {
        tttKey(event);
        updatePad();
        return;
    }
    if (event.key === 'Enter') {
        runCommand(inputElement.value.trim());
    } else if (event.key === 'ArrowUp') {
        if (currentCommandIndex > 0) {
            currentCommandIndex--;
            inputElement.value = commandHistory[currentCommandIndex];
        }
    } else if (event.key === 'ArrowDown') {
        if (currentCommandIndex < commandHistory.length - 1) {
            currentCommandIndex++;
            inputElement.value = commandHistory[currentCommandIndex];
        } else {
            currentCommandIndex = commandHistory.length;
            inputElement.value = '';
        }
    }
});

// Tic-tac-toe buttons for touch screens, shown only while a game is running
function updatePad() {
    tttPad.hidden = !ttt;
    scrollToBottom();
}

tttPad.addEventListener('click', function(event) {
    const button = event.target.closest('button');
    if (button && ttt) {
        tttKey({ key: button.dataset.key, preventDefault() {} });
        updatePad();
    }
});

// Command names in the output
outputContainer.addEventListener('click', function(event) {
    const button = event.target.closest('.cmd');
    if (button && !ttt) {
        runCommand(button.dataset.command);
    }
});

// Focusing the input on a touch screen opens the keyboard, so only do that when asked to
function focusInput() {
    if (!touchScreen.matches) {
        inputElement.focus({ preventScroll: true });
    }
}

terminalElement.addEventListener('click', function(event) {
    if (ttt || event.target.closest('.cmd')) {
        focusInput();
    } else {
        inputElement.focus();
    }
});

focusInput();
scrollToBottom(); // Ensure the container is scrolled to the bottom on load
