const vscode = require('vscode');
const path = require('path');
const PestCommand = require('./pest-command');
const RemotePestCommand = require('./remote-pest-command');
const DockerPestCommand = require('./docker-pest-command');

/**
 * Handles automatic retry logic for failed tests
 */
class TestRetry {
    constructor(testResults) {
        this.testResults = testResults;
        this.config = vscode.workspace.getConfiguration('better-pest.retry');
        this.maxRetries = this.config.get('maxRetries', 3);
        this.retryDelay = this.config.get('retryDelay', 1000); // milliseconds
        this.autoRetry = this.config.get('autoRetry', false);
    }

    /**
     * Retry a failed test
     * @param {string} testPath - Path to the test file or method
     * @param {number} retryCount - Current retry attempt number
     * @returns {Promise<boolean>} True if test passed after retry
     */
    async retryTest(testPath, retryCount = 1) {
        if (retryCount > this.maxRetries) {
            vscode.window.showWarningMessage(
                `Test failed after ${this.maxRetries} retries: ${path.basename(testPath)}`
            );
            return false;
        }

        // Show progress notification
        if (retryCount > 1) {
            vscode.window.showInformationMessage(
                `Retrying test (attempt ${retryCount}/${this.maxRetries}): ${path.basename(testPath)}`
            );
        }

        // Wait before retrying
        if (retryCount > 1) {
            await this.delay(this.retryDelay);
        }

        // Run the test
        const passed = await this.runTest(testPath);

        if (!passed && retryCount < this.maxRetries) {
            return await this.retryTest(testPath, retryCount + 1);
        }

        return passed;
    }

    /**
     * Retry all failed tests
     * @returns {Promise<Object>} Summary of retry results
     */
    async retryFailedTests() {
        const failedTests = this.testResults.getFailedTests();
        
        if (failedTests.length === 0) {
            vscode.window.showInformationMessage('No failed tests to retry');
            return { retried: 0, passed: 0, failed: 0 };
        }

        const progressOptions = {
            location: vscode.ProgressLocation.Notification,
            title: 'Retrying Failed Tests',
            cancellable: true
        };

        let retried = 0;
        let passed = 0;
        let failed = 0;

        await vscode.window.withProgress(progressOptions, async (progress, token) => {
            for (let i = 0; i < failedTests.length; i++) {
                if (token.isCancellationRequested) {
                    break;
                }

                const test = failedTests[i];
                progress.report({
                    increment: (100 / failedTests.length),
                    message: `Retrying ${path.basename(test.path)} (${i + 1}/${failedTests.length})`
                });

                retried++;
                const result = await this.retryTest(test.path, 1);
                
                if (result) {
                    passed++;
                } else {
                    failed++;
                }
            }
        });

        const message = `Retry complete: ${passed} passed, ${failed} still failing`;
        if (failed > 0) {
            vscode.window.showWarningMessage(message, 'View Failed Tests').then(selection => {
                if (selection === 'View Failed Tests') {
                    vscode.commands.executeCommand('better-pest.showFailedTests');
                }
            });
        } else {
            vscode.window.showInformationMessage(message);
        }

        return { retried, passed, failed };
    }

    /**
     * Run a test and check if it passed
     * @param {string} testPath - Path to the test
     * @returns {Promise<boolean>} True if test passed
     */
    async runTest(testPath) {
        return new Promise((resolve) => {
            let command;

            if (vscode.workspace.getConfiguration("better-pest").get("docker.enable")) {
                command = new DockerPestCommand({ testPath });
            } else if (vscode.workspace.getConfiguration("better-pest").get("ssh.enable")) {
                command = new RemotePestCommand({ testPath });
            } else {
                command = new PestCommand({ testPath });
            }

            // Create a task to run the test
            const task = new vscode.Task(
                { type: 'better-pest' },
                vscode.TaskScope.Workspace,
                'Retry Test',
                'better-pest',
                new vscode.ShellExecution(command.output)
            );

            // Execute the task
            vscode.tasks.executeTask(task).then(() => {
                // Wait a bit for the task to complete, then check results
                setTimeout(() => {
                    const results = this.testResults.getResults();
                    const testResult = results.find(r => r.path === testPath);
                    resolve(testResult && testResult.status === 'pass');
                }, 2000);
            });
        });
    }

    /**
     * Delay execution
     * @param {number} ms - Milliseconds to delay
     * @returns {Promise<void>}
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Check if auto-retry should be enabled for a test result
     * @param {Object} result - Test result
     * @returns {boolean} True if should auto-retry
     */
    shouldAutoRetry(result) {
        if (!this.autoRetry) {
            return false;
        }

        // Only auto-retry on failure, not on skip
        return result.status === 'fail';
    }

    /**
     * Update configuration
     */
    updateConfig() {
        this.config = vscode.workspace.getConfiguration('better-pest.retry');
        this.maxRetries = this.config.get('maxRetries', 3);
        this.retryDelay = this.config.get('retryDelay', 1000);
        this.autoRetry = this.config.get('autoRetry', false);
    }
}

module.exports = TestRetry;

