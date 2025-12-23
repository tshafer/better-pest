const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

/**
 * Test results manager - tracks test execution history and status
 */
class TestResults {
    constructor() {
        this.results = new Map(); // filePath -> { status, timestamp, duration, output }
        this.storagePath = null;
        this.loadResults();
    }

    /**
     * Gets storage path for results
     */
    getStoragePath() {
        if (this.storagePath) {
            return this.storagePath;
        }

        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders && workspaceFolders.length > 0) {
            const workspaceRoot = workspaceFolders[0].uri.fsPath;
            const storageDir = path.join(workspaceRoot, '.vscode', 'better-pest');
            
            if (!fs.existsSync(storageDir)) {
                fs.mkdirSync(storageDir, { recursive: true });
            }
            
            this.storagePath = path.join(storageDir, 'test-results.json');
            return this.storagePath;
        }

        return null;
    }

    /**
     * Loads results from disk
     */
    loadResults() {
        try {
            const storagePath = this.getStoragePath();
            if (storagePath && fs.existsSync(storagePath)) {
                const data = fs.readFileSync(storagePath, 'utf8');
                const parsed = JSON.parse(data);
                this.results = new Map(Object.entries(parsed));
            }
        } catch (error) {
            console.warn('Better Pest: Could not load test results:', error.message);
        }
    }

    /**
     * Saves results to disk
     */
    saveResults() {
        try {
            const storagePath = this.getStoragePath();
            if (storagePath) {
                const data = Object.fromEntries(this.results);
                fs.writeFileSync(storagePath, JSON.stringify(data, null, 2), 'utf8');
            }
        } catch (error) {
            console.warn('Better Pest: Could not save test results:', error.message);
        }
    }

    /**
     * Records a test result
     */
    recordResult(filePath, status, duration = null, output = null) {
        const result = {
            status: status, // 'pass', 'fail', 'error', 'skipped'
            timestamp: Date.now(),
            duration: duration,
            output: output ? output.substring(0, 1000) : null // Limit output size
        };

        this.results.set(filePath, result);
        this.saveResults();
    }

    /**
     * Gets result for a file
     */
    getResult(filePath) {
        return this.results.get(filePath) || null;
    }

    /**
     * Gets all results as an array
     * @returns {Array} Array of results with filePath included
     */
    getResults() {
        const results = [];
        for (const [filePath, result] of this.results.entries()) {
            results.push({
                path: filePath,
                filePath: filePath,
                ...result
            });
        }
        return results;
    }

    /**
     * Gets status icon for a file
     */
    getStatusIcon(filePath) {
        const result = this.getResult(filePath);
        if (!result) {
            return null;
        }

        const icons = {
            'pass': '$(check)',
            'fail': '$(x)',
            'error': '$(error)',
            'skipped': '$(circle-slash)'
        };

        return icons[result.status] || null;
    }

    /**
     * Gets all failed tests
     */
    getFailedTests() {
        const failed = [];
        for (const [filePath, result] of this.results.entries()) {
            if (result.status === 'fail' || result.status === 'error') {
                failed.push({ filePath, ...result });
            }
        }
        return failed;
    }

    /**
     * Gets slow tests (over threshold)
     */
    getSlowTests(thresholdMs = 1000) {
        const slow = [];
        for (const [filePath, result] of this.results.entries()) {
            if (result.duration && result.duration > thresholdMs) {
                slow.push({ filePath, ...result });
            }
        }
        return slow.sort((a, b) => b.duration - a.duration);
    }

    /**
     * Clears all results
     */
    clear() {
        this.results.clear();
        this.saveResults();
    }
}

module.exports = TestResults;

