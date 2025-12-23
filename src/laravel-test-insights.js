const vscode = require('vscode');
const path = require('path');
const LaravelTestDetector = require('./laravel-test-detector');

/**
 * Provides Laravel-specific test insights and analytics
 */
class LaravelTestInsights {
    constructor(testResults, performanceTracker) {
        this.testResults = testResults;
        this.performanceTracker = performanceTracker;
    }

    /**
     * Get test coverage by Laravel component type
     * @returns {Promise<Object>} Coverage statistics by component
     */
    async getComponentCoverage() {
        const testsByComponent = await LaravelTestDetector.getTestsByComponent();
        const results = this.testResults.getResults();
        
        const coverage = {};
        
        for (const [component, testFiles] of Object.entries(testsByComponent)) {
            const componentTests = testFiles.map(file => {
                const result = results.find(r => r.path === file);
                return {
                    path: file,
                    status: result?.status || 'unknown',
                    duration: result?.duration || 0
                };
            });
            
            const total = componentTests.length;
            const passed = componentTests.filter(t => t.status === 'pass').length;
            const failed = componentTests.filter(t => t.status === 'fail').length;
            const avgDuration = componentTests.length > 0
                ? componentTests.reduce((sum, t) => sum + t.duration, 0) / componentTests.length
                : 0;
            
            coverage[component] = {
                total,
                passed,
                failed,
                passRate: total > 0 ? (passed / total) * 100 : 0,
                avgDuration
            };
        }
        
        return coverage;
    }

    /**
     * Get test statistics by type (Feature vs Unit)
     * @returns {Promise<Object>} Statistics by test type
     */
    async getStatisticsByType() {
        const { feature, unit } = await LaravelTestDetector.getTestsByType();
        const results = this.testResults.getResults();
        
        const getStats = (testFiles) => {
            const testResults = testFiles.map(file => {
                const result = results.find(r => r.path === file);
                return {
                    path: file,
                    status: result?.status || 'unknown',
                    duration: result?.duration || 0
                };
            });
            
            const total = testResults.length;
            const passed = testResults.filter(t => t.status === 'pass').length;
            const failed = testResults.filter(t => t.status === 'fail').length;
            const skipped = testResults.filter(t => t.status === 'skip').length;
            const avgDuration = testResults.length > 0
                ? testResults.reduce((sum, t) => sum + t.duration, 0) / testResults.length
                : 0;
            
            return {
                total,
                passed,
                failed,
                skipped,
                passRate: total > 0 ? (passed / total) * 100 : 0,
                avgDuration
            };
        };
        
        return {
            feature: getStats(feature),
            unit: getStats(unit)
        };
    }

    /**
     * Show Laravel test insights in a quick pick
     */
    async showInsights() {
        const [componentCoverage, typeStats] = await Promise.all([
            this.getComponentCoverage(),
            this.getStatisticsByType()
        ]);

        const items = [
            {
                label: '$(graph) Test Coverage by Component',
                description: 'View coverage by Models, Controllers, etc.',
                detail: `${Object.keys(componentCoverage).length} component types`,
                action: 'component'
            },
            {
                label: '$(split) Feature vs Unit Tests',
                description: 'View statistics by test type',
                detail: `Feature: ${typeStats.feature.total}, Unit: ${typeStats.unit.total}`,
                action: 'type'
            },
            {
                label: '$(list-ordered) Component Details',
                description: 'Detailed breakdown by component',
                action: 'details'
            }
        ];

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: 'Select insight to view'
        });

        if (!selected) {
            return;
        }

        switch (selected.action) {
            case 'component':
                await this.showComponentCoverage(componentCoverage);
                break;
            case 'type':
                await this.showTypeStatistics(typeStats);
                break;
            case 'details':
                await this.showComponentDetails(componentCoverage);
                break;
        }
    }

    /**
     * Show component coverage
     */
    async showComponentCoverage(coverage) {
        const items = Object.entries(coverage)
            .map(([component, stats]) => ({
                label: `$(circle-filled) ${component}`,
                description: `${stats.passed}/${stats.total} passed (${stats.passRate.toFixed(1)}%)`,
                detail: `Avg: ${this.formatDuration(stats.avgDuration)}`,
                component,
                stats
            }))
            .sort((a, b) => b.stats.total - a.stats.total);

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: 'Component test coverage'
        });

        if (selected) {
            vscode.window.showInformationMessage(
                `${selected.component}: ${selected.stats.passed} passed, ${selected.stats.failed} failed out of ${selected.stats.total} tests`
            );
        }
    }

    /**
     * Show type statistics
     */
    async showTypeStatistics(stats) {
        const message = `Feature Tests: ${stats.feature.total} total, ${stats.feature.passed} passed (${stats.feature.passRate.toFixed(1)}%)\n` +
                       `Unit Tests: ${stats.unit.total} total, ${stats.unit.passed} passed (${stats.unit.passRate.toFixed(1)}%)`;
        
        vscode.window.showInformationMessage(message);
    }

    /**
     * Show component details
     */
    async showComponentDetails(coverage) {
        const output = vscode.window.createOutputChannel('Laravel Test Insights');
        output.show();
        
        output.appendLine('Laravel Test Coverage by Component\n');
        output.appendLine('='.repeat(50));
        
        for (const [component, stats] of Object.entries(coverage)) {
            output.appendLine(`\n${component}:`);
            output.appendLine(`  Total: ${stats.total}`);
            output.appendLine(`  Passed: ${stats.passed}`);
            output.appendLine(`  Failed: ${stats.failed}`);
            output.appendLine(`  Pass Rate: ${stats.passRate.toFixed(1)}%`);
            output.appendLine(`  Avg Duration: ${this.formatDuration(stats.avgDuration)}`);
        }
    }

    /**
     * Format duration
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
}

module.exports = LaravelTestInsights;

