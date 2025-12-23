const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

/**
 * Tracks test execution history over time
 */
class TestHistory {
    constructor() {
        this.historyFile = path.join(
            vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || '',
            '.vscode',
            'better-pest',
            'test-history.json'
        );
        this.history = this.loadHistory();
        this.maxHistorySize = 1000; // Keep last 1000 test runs
    }

    /**
     * Load history from file
     * @returns {Array} History array
     */
    loadHistory() {
        try {
            if (fs.existsSync(this.historyFile)) {
                const content = fs.readFileSync(this.historyFile, 'utf8');
                return JSON.parse(content);
            }
        } catch (error) {
            console.error('Error loading test history:', error);
        }
        return [];
    }

    /**
     * Save history to file
     */
    saveHistory() {
        try {
            const dir = path.dirname(this.historyFile);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            fs.writeFileSync(this.historyFile, JSON.stringify(this.history, null, 2));
        } catch (error) {
            console.error('Error saving test history:', error);
        }
    }

    /**
     * Add a test execution to history
     * @param {Object} execution - Test execution data
     * @param {string} execution.testPath - Path to the test
     * @param {string} execution.status - Test status
     * @param {number} execution.duration - Duration in milliseconds
     * @param {string} execution.message - Optional message
     */
    addExecution(execution) {
        const entry = {
            timestamp: Date.now(),
            date: new Date().toISOString(),
            testPath: execution.testPath,
            status: execution.status,
            duration: execution.duration || 0,
            message: execution.message || null
        };

        this.history.push(entry);

        // Keep only recent history
        if (this.history.length > this.maxHistorySize) {
            this.history = this.history.slice(-this.maxHistorySize);
        }

        this.saveHistory();
    }

    /**
     * Get history for a specific test
     * @param {string} testPath - Path to the test
     * @param {number} limit - Maximum number of entries to return
     * @returns {Array} History entries for the test
     */
    getTestHistory(testPath, limit = 50) {
        return this.history
            .filter(entry => entry.testPath === testPath)
            .slice(-limit)
            .reverse();
    }

    /**
     * Get recent history
     * @param {number} limit - Maximum number of entries
     * @returns {Array} Recent history entries
     */
    getRecentHistory(limit = 100) {
        return this.history.slice(-limit).reverse();
    }

    /**
     * Get history statistics
     * @param {string} testPath - Optional test path to filter by
     * @returns {Object} Statistics object
     */
    getStatistics(testPath = null) {
        const entries = testPath 
            ? this.history.filter(e => e.testPath === testPath)
            : this.history;

        if (entries.length === 0) {
            return {
                total: 0,
                passed: 0,
                failed: 0,
                skipped: 0,
                passRate: 0,
                avgDuration: 0,
                flakiness: 0
            };
        }

        const passed = entries.filter(e => e.status === 'pass').length;
        const failed = entries.filter(e => e.status === 'fail').length;
        const skipped = entries.filter(e => e.status === 'skip').length;
        const durations = entries.filter(e => e.duration > 0).map(e => e.duration);
        const avgDuration = durations.length > 0 
            ? durations.reduce((a, b) => a + b, 0) / durations.length 
            : 0;

        // Calculate flakiness (tests that sometimes pass, sometimes fail)
        const flakiness = this.calculateFlakiness(entries);

        return {
            total: entries.length,
            passed,
            failed,
            skipped,
            passRate: entries.length > 0 ? (passed / entries.length) * 100 : 0,
            avgDuration,
            flakiness
        };
    }

    /**
     * Calculate flakiness score (0-100)
     * @param {Array} entries - History entries
     * @returns {number} Flakiness score
     */
    calculateFlakiness(entries) {
        if (entries.length < 2) {
            return 0;
        }

        const statuses = entries.map(e => e.status);
        const hasPass = statuses.includes('pass');
        const hasFail = statuses.includes('fail');

        // If test has both passes and failures, it's flaky
        if (hasPass && hasFail) {
            const passCount = statuses.filter(s => s === 'pass').length;
            const failCount = statuses.filter(s => s === 'fail').length;
            // Flakiness is the percentage of inconsistent results
            return Math.min(passCount, failCount) / entries.length * 100;
        }

        return 0;
    }

    /**
     * Get flaky tests (tests with inconsistent results)
     * @param {number} minRuns - Minimum number of runs to consider
     * @param {number} flakinessThreshold - Minimum flakiness score
     * @returns {Array} Array of flaky test information
     */
    getFlakyTests(minRuns = 5, flakinessThreshold = 20) {
        const testPaths = [...new Set(this.history.map(e => e.testPath))];
        const flakyTests = [];

        for (const testPath of testPaths) {
            const stats = this.getStatistics(testPath);
            if (stats.total >= minRuns && stats.flakiness >= flakinessThreshold) {
                flakyTests.push({
                    testPath,
                    ...stats
                });
            }
        }

        return flakyTests.sort((a, b) => b.flakiness - a.flakiness);
    }

    /**
     * Get trends over time
     * @param {number} days - Number of days to analyze
     * @returns {Object} Trends data
     */
    getTrends(days = 7) {
        const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
        const recent = this.history.filter(e => e.timestamp >= cutoff);

        // Group by day
        const byDay = {};
        recent.forEach(entry => {
            const date = new Date(entry.timestamp).toISOString().split('T')[0];
            if (!byDay[date]) {
                byDay[date] = { total: 0, passed: 0, failed: 0, skipped: 0 };
            }
            byDay[date].total++;
            byDay[date][entry.status]++;
        });

        return {
            days: Object.entries(byDay).map(([date, stats]) => ({
                date,
                ...stats,
                passRate: stats.total > 0 ? (stats.passed / stats.total) * 100 : 0
            })).sort((a, b) => a.date.localeCompare(b.date))
        };
    }

    /**
     * Clear history
     */
    clear() {
        this.history = [];
        this.saveHistory();
    }
}

module.exports = TestHistory;

