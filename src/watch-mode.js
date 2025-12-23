const vscode = require('vscode');
const path = require('path');

/**
 * Watch mode - automatically runs tests when files change
 */
class WatchMode {
    constructor() {
        this.isWatching = false;
        this.watchedFiles = new Set();
        this.debounceTimer = null;
        this.debounceDelay = 1000; // 1 second delay
        this.disposables = [];
    }

    /**
     * Starts watch mode
     */
    start() {
        if (this.isWatching) {
            return;
        }

        this.isWatching = true;
        
        // Watch for file saves
        const saveDisposable = vscode.workspace.onDidSaveTextDocument((document) => {
            if (this.shouldWatchFile(document)) {
                this.debouncedRunTest(document);
            }
        });

        // Watch for file changes
        const changeDisposable = vscode.workspace.onDidChangeTextDocument((event) => {
            if (this.shouldWatchFile(event.document)) {
                this.watchedFiles.add(event.document.fileName);
            }
        });

        this.disposables.push(saveDisposable, changeDisposable);
        
        vscode.window.showInformationMessage('Better Pest: Watch mode enabled - tests will run automatically on save');
    }

    /**
     * Stops watch mode
     */
    stop() {
        if (!this.isWatching) {
            return;
        }

        this.isWatching = false;
        this.disposables.forEach(d => d.dispose());
        this.disposables = [];
        this.watchedFiles.clear();
        
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = null;
        }

        vscode.window.showInformationMessage('Better Pest: Watch mode disabled');
    }

    /**
     * Toggles watch mode
     */
    toggle() {
        if (this.isWatching) {
            this.stop();
        } else {
            this.start();
        }
    }

    /**
     * Checks if a file should be watched
     */
    shouldWatchFile(document) {
        // Only watch PHP files
        if (document.languageId !== 'php') {
            return false;
        }

        const fileName = document.fileName;
        
        // Don't watch test files themselves (unless configured)
        const watchTestFiles = vscode.workspace.getConfiguration('better-pest').get('watch.testFiles', false);
        if (!watchTestFiles && (fileName.includes('Test.php') || fileName.includes('tests/'))) {
            return false;
        }

        // Check if file is in watched directories
        const watchDirs = vscode.workspace.getConfiguration('better-pest').get('watch.directories', []);
        if (watchDirs.length > 0) {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (workspaceFolders && workspaceFolders.length > 0) {
                const workspaceRoot = workspaceFolders[0].uri.fsPath;
                const relativePath = path.relative(workspaceRoot, fileName);
                return watchDirs.some(dir => relativePath.startsWith(dir));
            }
        }

        return true;
    }

    /**
     * Debounced test runner
     */
    debouncedRunTest(document) {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        this.debounceTimer = setTimeout(() => {
            this.runTest(document);
        }, this.debounceDelay);
    }

    /**
     * Runs test for the changed file
     */
    async runTest(document) {
        try {
            // Determine what to run
            const fileName = document.fileName;
            const runMode = vscode.workspace.getConfiguration('better-pest').get('watch.runMode', 'file');
            
            if (fileName.includes('Test.php') || fileName.includes('tests/')) {
                // Test file changed - run that test file
                await vscode.commands.executeCommand('better-pest.run-file');
            } else if (runMode === 'file') {
                // Source file changed - run related test file
                await vscode.commands.executeCommand('better-pest.run-file');
            } else if (runMode === 'suite') {
                // Run full suite
                await vscode.commands.executeCommand('better-pest.run-suite');
            }
        } catch (error) {
            console.error('Better Pest: Watch mode error:', error);
        }
    }

    /**
     * Gets watch mode status
     */
    getStatus() {
        return {
            isWatching: this.isWatching,
            watchedFilesCount: this.watchedFiles.size
        };
    }

    /**
     * Disposes watch mode
     */
    dispose() {
        this.stop();
    }
}

module.exports = WatchMode;

