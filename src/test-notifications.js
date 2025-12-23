const vscode = require('vscode');

/**
 * Handles desktop notifications for test execution results
 */
class TestNotifications {
    constructor() {
        this.config = vscode.workspace.getConfiguration('better-pest.notifications');
        this.enabled = this.config.get('enabled', true);
        this.showSuccess = this.config.get('showSuccess', false);
        this.showFailure = this.config.get('showFailure', true);
        this.showSlow = this.config.get('showSlow', true);
    }

    /**
     * Show notification for test completion
     * @param {Object} result - Test execution result
     * @param {string} result.status - 'pass', 'fail', 'skip'
     * @param {string} result.testName - Name of the test
     * @param {number} result.duration - Duration in milliseconds
     * @param {string} result.message - Optional message
     */
    notify(result) {
        if (!this.enabled) {
            return;
        }

        const { status, testName, duration, message } = result;

        switch (status) {
            case 'pass':
                if (this.showSuccess) {
                    const durationText = duration ? ` (${this.formatDuration(duration)})` : '';
                    vscode.window.showInformationMessage(
                        `✓ Test passed: ${testName}${durationText}`,
                        'View Results'
                    ).then(selection => {
                        if (selection === 'View Results') {
                            vscode.commands.executeCommand('better-pest.showTestResults');
                        }
                    });
                }
                break;

            case 'fail':
                if (this.showFailure) {
                    vscode.window.showErrorMessage(
                        `✗ Test failed: ${testName}${message ? ` - ${message}` : ''}`,
                        'Retry Test',
                        'View Details'
                    ).then(selection => {
                        if (selection === 'Retry Test') {
                            vscode.commands.executeCommand('better-pest.run-previous');
                        } else if (selection === 'View Details') {
                            vscode.commands.executeCommand('better-pest.showFailedTests');
                        }
                    });
                }
                break;

            case 'slow':
                if (this.showSlow && duration) {
                    vscode.window.showWarningMessage(
                        `⚠ Slow test: ${testName} (${this.formatDuration(duration)})`,
                        'View Slow Tests'
                    ).then(selection => {
                        if (selection === 'View Slow Tests') {
                            vscode.commands.executeCommand('better-pest.showSlowTests');
                        }
                    });
                }
                break;
        }
    }

    /**
     * Show notification for test suite completion
     * @param {Object} summary - Test suite summary
     * @param {number} summary.passed - Number of passed tests
     * @param {number} summary.failed - Number of failed tests
     * @param {number} summary.skipped - Number of skipped tests
     * @param {number} summary.duration - Total duration in milliseconds
     */
    notifySuite(summary) {
        if (!this.enabled) {
            return;
        }

        const { passed, failed, skipped, duration } = summary;
        const total = passed + failed + skipped;

        if (failed > 0) {
            vscode.window.showErrorMessage(
                `Test suite completed: ${failed} failed, ${passed} passed, ${skipped} skipped (${this.formatDuration(duration)})`,
                'View Failed Tests',
                'Retry Failed'
            ).then(selection => {
                if (selection === 'View Failed Tests') {
                    vscode.commands.executeCommand('better-pest.showFailedTests');
                } else if (selection === 'Retry Failed') {
                    vscode.commands.executeCommand('better-pest.retryFailedTests');
                }
            });
        } else if (this.showSuccess) {
            vscode.window.showInformationMessage(
                `✓ All tests passed: ${passed} passed, ${skipped} skipped (${this.formatDuration(duration)})`
            );
        }
    }

    /**
     * Format duration in milliseconds to human-readable string
     * @param {number} ms - Duration in milliseconds
     * @returns {string} Formatted duration
     */
    formatDuration(ms) {
        if (ms < 1000) {
            return `${Math.round(ms)}ms`;
        } else if (ms < 60000) {
            return `${(ms / 1000).toFixed(2)}s`;
        } else {
            const minutes = Math.floor(ms / 60000);
            const seconds = ((ms % 60000) / 1000).toFixed(2);
            return `${minutes}m ${seconds}s`;
        }
    }

    /**
     * Update configuration
     */
    updateConfig() {
        this.config = vscode.workspace.getConfiguration('better-pest.notifications');
        this.enabled = this.config.get('enabled', true);
        this.showSuccess = this.config.get('showSuccess', false);
        this.showFailure = this.config.get('showFailure', true);
        this.showSlow = this.config.get('showSlow', true);
    }
}

module.exports = TestNotifications;

