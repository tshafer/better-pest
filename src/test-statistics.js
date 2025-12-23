const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

/**
 * Provides test statistics and analytics dashboard
 */
class TestStatistics {
    constructor(testResults, performanceTracker) {
        this.testResults = testResults;
        this.performanceTracker = performanceTracker;
        this.panel = null;
    }

    /**
     * Show statistics dashboard in a webview
     */
    async showDashboard() {
        if (this.panel) {
            this.panel.reveal();
            return;
        }

        this.panel = vscode.window.createWebviewPanel(
            'testStatistics',
            'Test Statistics',
            vscode.ViewColumn.Two,
            {
                enableScripts: true,
                retainContextWhenHidden: true
            }
        );

        this.panel.onDidDispose(() => {
            this.panel = null;
        });

        this.updateDashboard();
    }

    /**
     * Update the dashboard content
     */
    updateDashboard() {
        if (!this.panel) {
            return;
        }

        const stats = this.calculateStatistics();
        const html = this.generateHtml(stats);

        this.panel.webview.html = html;
    }

    /**
     * Calculate statistics from test results and performance data
     * @returns {Object} Statistics object
     */
    calculateStatistics() {
        const results = this.testResults.getResults();
        const slowTests = this.performanceTracker.getSlowTests();
        const failedTests = this.testResults.getFailedTests();

        const total = results.length;
        const passed = results.filter(r => r.status === 'pass').length;
        const failed = results.filter(r => r.status === 'fail').length;
        const skipped = results.filter(r => r.status === 'skip').length;

        const avgTime = this.performanceTracker.getAverageTime();
        const totalTime = results.reduce((sum, r) => sum + (r.duration || 0), 0);

        // Group by file
        const byFile = {};
        results.forEach(result => {
            const file = path.basename(result.path || 'unknown');
            if (!byFile[file]) {
                byFile[file] = { total: 0, passed: 0, failed: 0, skipped: 0, time: 0 };
            }
            byFile[file].total++;
            byFile[file][result.status]++;
            byFile[file].time += result.duration || 0;
        });

        // Test execution trends (last 10 runs)
        const trends = this.calculateTrends(results);

        return {
            total,
            passed,
            failed,
            skipped,
            passRate: total > 0 ? ((passed / total) * 100).toFixed(1) : 0,
            avgTime: avgTime || 0,
            totalTime,
            slowTests: slowTests.length,
            failedTests: failedTests.length,
            byFile: Object.entries(byFile)
                .map(([file, stats]) => ({ file, ...stats }))
                .sort((a, b) => b.total - a.total)
                .slice(0, 10),
            trends
        };
    }

    /**
     * Calculate execution trends
     * @param {Array} results - Test results
     * @returns {Object} Trends data
     */
    calculateTrends(results) {
        // Group by timestamp (simplified - in real implementation, track timestamps)
        const recent = results.slice(-50); // Last 50 results
        const passed = recent.filter(r => r.status === 'pass').length;
        const failed = recent.filter(r => r.status === 'fail').length;

        return {
            recent: recent.length,
            recentPassed: passed,
            recentFailed: failed,
            recentPassRate: recent.length > 0 ? ((passed / recent.length) * 100).toFixed(1) : 0
        };
    }

    /**
     * Generate HTML for the dashboard
     * @param {Object} stats - Statistics object
     * @returns {string} HTML content
     */
    generateHtml(stats) {
        return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Test Statistics</title>
    <style>
        body {
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            background: var(--vscode-editor-background);
            padding: 20px;
            margin: 0;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-bottom: 30px;
        }
        .stat-card {
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 4px;
            padding: 15px;
            text-align: center;
        }
        .stat-value {
            font-size: 32px;
            font-weight: bold;
            margin: 10px 0;
        }
        .stat-label {
            font-size: 12px;
            opacity: 0.7;
            text-transform: uppercase;
        }
        .stat-pass { color: #4caf50; }
        .stat-fail { color: #f44336; }
        .stat-skip { color: #ff9800; }
        .stat-time { color: #2196f3; }
        h2 {
            margin-top: 30px;
            margin-bottom: 15px;
            font-size: 18px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        th, td {
            padding: 10px;
            text-align: left;
            border-bottom: 1px solid var(--vscode-panel-border);
        }
        th {
            background: var(--vscode-editor-background);
            font-weight: 600;
        }
        .progress-bar {
            width: 100%;
            height: 20px;
            background: var(--vscode-progressBar-background);
            border-radius: 10px;
            overflow: hidden;
            margin: 10px 0;
        }
        .progress-fill {
            height: 100%;
            background: #4caf50;
            transition: width 0.3s;
        }
    </style>
</head>
<body>
    <h1>Test Statistics Dashboard</h1>
    
    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-label">Total Tests</div>
            <div class="stat-value">${stats.total}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Passed</div>
            <div class="stat-value stat-pass">${stats.passed}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Failed</div>
            <div class="stat-value stat-fail">${stats.failed}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Skipped</div>
            <div class="stat-value stat-skip">${stats.skipped}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Pass Rate</div>
            <div class="stat-value">${stats.passRate}%</div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${stats.passRate}%"></div>
            </div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Avg Time</div>
            <div class="stat-value stat-time">${this.formatDuration(stats.avgTime)}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Total Time</div>
            <div class="stat-value stat-time">${this.formatDuration(stats.totalTime)}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Slow Tests</div>
            <div class="stat-value">${stats.slowTests}</div>
        </div>
    </div>

    <h2>Top Test Files</h2>
    <table>
        <thead>
            <tr>
                <th>File</th>
                <th>Total</th>
                <th>Passed</th>
                <th>Failed</th>
                <th>Skipped</th>
                <th>Time</th>
            </tr>
        </thead>
        <tbody>
            ${stats.byFile.map(file => `
                <tr>
                    <td>${file.file}</td>
                    <td>${file.total}</td>
                    <td class="stat-pass">${file.passed}</td>
                    <td class="stat-fail">${file.failed}</td>
                    <td class="stat-skip">${file.skipped}</td>
                    <td>${this.formatDuration(file.time)}</td>
                </tr>
            `).join('')}
        </tbody>
    </table>

    <h2>Recent Trends</h2>
    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-label">Recent Tests</div>
            <div class="stat-value">${stats.trends.recent}</div>
        </div>
        <div class="stat-card">
            <div class="stat-label">Recent Pass Rate</div>
            <div class="stat-value">${stats.trends.recentPassRate}%</div>
        </div>
    </div>

    <script>
        // Auto-refresh every 5 seconds
        setInterval(() => {
            // Request update from extension
            vscode.postMessage({ command: 'refresh' });
        }, 5000);
    </script>
</body>
</html>`;
    }

    /**
     * Format duration in milliseconds
     * @param {number} ms - Duration in milliseconds
     * @returns {string} Formatted duration
     */
    formatDuration(ms) {
        if (!ms || ms < 1000) {
            return `${Math.round(ms || 0)}ms`;
        } else if (ms < 60000) {
            return `${(ms / 1000).toFixed(2)}s`;
        } else {
            const minutes = Math.floor(ms / 60000);
            const seconds = ((ms % 60000) / 1000).toFixed(2);
            return `${minutes}m ${seconds}s`;
        }
    }

    /**
     * Dispose of the dashboard
     */
    dispose() {
        if (this.panel) {
            this.panel.dispose();
            this.panel = null;
        }
    }
}

module.exports = TestStatistics;

