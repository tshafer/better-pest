const vscode = require('vscode');
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const PestCommand = require('./pest-command');
const RemotePestCommand = require('./remote-pest-command.js');
const DockerPestCommand = require('./docker-pest-command.js');

// Try to load TestTreeProvider, but don't fail if it's not available
let TestTreeProvider;
try {
    TestTreeProvider = require('./test-tree-provider');
} catch (error) {
    console.warn('Better Pest: Could not load test tree provider:', error.message);
}

// Try to load test generator and code lens provider
let TestGenerator;
let TestCodeLensProvider;
try {
    TestGenerator = require('./test-generator');
    TestCodeLensProvider = require('./test-codelens-provider');
    console.log('Better Pest: Test generator modules loaded successfully');
} catch (error) {
    console.error('Better Pest: Could not load test generator:', error);
    console.error('Better Pest: Error stack:', error.stack);
}

// Load new feature modules
let WatchMode, TestNavigator, TestResults, TestSnippets, PerformanceTracker, TestMethodCodeLensProvider;
let TestNotifications, TestRetry, TestSearch, TestStatistics, TestHistory;
let LaravelSnippets, LaravelTestDetector, LaravelTestGenerator, LaravelTestInsights;
let LaravelResolver, LaravelErrorLogMonitor;
try {
    WatchMode = require('./watch-mode');
    TestNavigator = require('./test-navigator');
    TestResults = require('./test-results');
    TestSnippets = require('./test-snippets');
    PerformanceTracker = require('./performance-tracker');
    TestMethodCodeLensProvider = require('./test-method-codelens');
    TestNotifications = require('./test-notifications');
    TestRetry = require('./test-retry');
    TestSearch = require('./test-search');
    TestStatistics = require('./test-statistics');
    TestHistory = require('./test-history');
    LaravelSnippets = require('./laravel-snippets');
    LaravelTestDetector = require('./laravel-test-detector');
    LaravelTestGenerator = require('./laravel-test-generator');
    LaravelTestInsights = require('./laravel-test-insights');
    LaravelResolver = require('./laravel-resolver');
    LaravelErrorLogMonitor = require('./laravel-error-log');
    console.log('Better Pest: Feature modules loaded successfully');
} catch (error) {
    console.error('Better Pest: Could not load feature modules:', error);
}

/**
 * Global command instance used for task provider and run-previous command
 * @type {PestCommand|RemotePestCommand|DockerPestCommand|null}
 */
var globalCommand;

/**
 * Test tree provider instance
 * @type {TestTreeProvider|null}
 */
var testTreeProvider;

/**
 * Activates the Better Pest extension
 * @param {vscode.ExtensionContext} context - The extension context
 */
module.exports.activate = function (context) {
    console.log('=== Better Pest: Extension ACTIVATING ===');
    try {
    let disposables = [];

    // Register Better Pest menu command
    disposables.push(vscode.commands.registerCommand('better-pest.showMenu', async () => {
        let isLaravel = false;
        try {
            if (LaravelTestDetector) {
                isLaravel = LaravelTestDetector.isLaravelProject();
            }
        } catch (error) {
            // Laravel detector not available
        }

        const menuItems = [
            {
                label: '$(play) Run Tests',
                submenu: [
                    { label: 'Run Test Method', command: 'better-pest.run' },
                    { label: 'Run Test File', command: 'better-pest.run-file' },
                    { label: 'Run Test Suite', command: 'better-pest.run-suite' },
                    { label: 'Run Previous Test', command: 'better-pest.run-previous' },
                    { type: 'separator' },
                    { label: 'Run Feature Tests', command: 'better-pest.runFeatureTests', when: isLaravel },
                    { label: 'Run Unit Tests', command: 'better-pest.runUnitTests', when: isLaravel }
                ]
            },
            { type: 'separator' },
            {
                label: '$(beaker) Generate Tests',
                submenu: [
                    { label: 'Generate Test', command: 'better-pest.generateTest' },
                    { label: 'Add Test Case', command: 'better-pest.addTestCase' },
                    { label: 'View Tests', command: 'better-pest.viewTests' },
                    { type: 'separator' },
                    { label: 'Generate Feature Test', command: 'better-pest.generateLaravelFeatureTest', when: isLaravel },
                    { label: 'Generate Unit Test', command: 'better-pest.generateLaravelUnitTest', when: isLaravel }
                ]
            },
            { type: 'separator' },
            {
                label: '$(arrow-right) Navigation',
                submenu: [
                    { label: 'Go to Test', command: 'better-pest.goToTest' },
                    { label: 'Go to Source', command: 'better-pest.goToSource' },
                    { label: 'Search Tests', command: 'better-pest.searchTests' }
                ]
            },
            { type: 'separator' },
            {
                label: '$(graph) Analysis',
                submenu: [
                    { label: 'Show Statistics', command: 'better-pest.showStatistics' },
                    { label: 'Show Test History', command: 'better-pest.showTestHistory' },
                    { label: 'Show Failed Tests', command: 'better-pest.showFailedTests' },
                    { label: 'Show Slow Tests', command: 'better-pest.showSlowTests' },
                    { label: 'Show Flaky Tests', command: 'better-pest.showFlakyTests' },
                    { type: 'separator' },
                    { label: 'Show Laravel Insights', command: 'better-pest.showLaravelInsights', when: isLaravel }
                ]
            },
            { type: 'separator' },
            {
                label: '$(sync) Actions',
                submenu: [
                    { label: 'Retry Failed Tests', command: 'better-pest.retryFailedTests' },
                    { label: 'Toggle Watch Mode', command: 'better-pest.toggleWatchMode' },
                    { label: 'Refresh Test View', command: 'better-pest.refreshTestView' },
                    { label: 'Clear Test Results', command: 'better-pest.clearTestResults' }
                ]
            }
        ];

        // Add Laravel Resolver section if Laravel project
        if (isLaravel) {
            menuItems.push(
                { type: 'separator' },
                {
                    label: '$(symbol-namespace) Laravel Resolver',
                    submenu: [
                        { label: 'Generate Namespace', command: 'better-pest.generateNamespace' },
                        { label: 'Import Class', command: 'better-pest.importClass' },
                        { label: 'Import All Classes', command: 'better-pest.importAllClasses' },
                        { label: 'Sort Imports', command: 'better-pest.sortImports' },
                        { type: 'separator' },
                        { label: 'Format with Pint', command: 'better-pest.formatWithPint' },
                        { label: 'Test Pint Formatting', command: 'better-pest.testPint' },
                        { type: 'separator' },
                        { label: 'Start Error Log Monitor', command: 'better-pest.startErrorLogMonitor' },
                        { label: 'Stop Error Log Monitor', command: 'better-pest.stopErrorLogMonitor' },
                        { label: 'Clear Error Log Channel', command: 'better-pest.clearErrorLogChannel' }
                    ]
                }
            );
        }

        // Create a simplified quick pick menu
        const quickPickItems = [
            { label: '$(play) Run Test Method', description: 'Run test at cursor', command: 'better-pest.run' },
            { label: '$(play) Run Test File', description: 'Run current test file', command: 'better-pest.run-file' },
            { label: '$(play) Run Test Suite', description: 'Run all tests', command: 'better-pest.run-suite' },
            { label: '$(play) Run Previous', description: 'Re-run last test', command: 'better-pest.run-previous' },
            { type: 'separator', label: '' },
            { label: '$(beaker) Generate Test', description: 'Create new test file', command: 'better-pest.generateTest' },
            { label: '$(add) Add Test Case', description: 'Add to existing test', command: 'better-pest.addTestCase' },
            { label: '$(eye) View Tests', description: 'View related tests', command: 'better-pest.viewTests' },
            { type: 'separator', label: '' },
            { label: '$(arrow-right) Go to Test', description: 'Navigate to test file', command: 'better-pest.goToTest' },
            { label: '$(arrow-left) Go to Source', description: 'Navigate to source file', command: 'better-pest.goToSource' },
            { label: '$(search) Search Tests', description: 'Search for tests', command: 'better-pest.searchTests' },
            { type: 'separator', label: '' },
            { label: '$(graph) Statistics Dashboard', description: 'View test statistics', command: 'better-pest.showStatistics' },
            { label: '$(history) Test History', description: 'View execution history', command: 'better-pest.showTestHistory' },
            { label: '$(error) Failed Tests', description: 'View failed tests', command: 'better-pest.showFailedTests' },
            { label: '$(clock) Slow Tests', description: 'View slow tests', command: 'better-pest.showSlowTests' },
            { label: '$(warning) Flaky Tests', description: 'View flaky tests', command: 'better-pest.showFlakyTests' },
            { type: 'separator', label: '' },
            { label: '$(sync) Retry Failed Tests', description: 'Retry all failed tests', command: 'better-pest.retryFailedTests' },
            { label: '$(watch) Toggle Watch Mode', description: 'Auto-run on save', command: 'better-pest.toggleWatchMode' },
            { label: '$(refresh) Refresh Test View', description: 'Refresh sidebar', command: 'better-pest.refreshTestView' },
            { label: 'Clear Test Results', description: 'Clear history', command: 'better-pest.clearTestResults' }
        ];

        // Add Laravel Resolver commands if Laravel project
        if (isLaravel) {
            quickPickItems.push(
                { type: 'separator', label: 'Laravel Resolver' },
                { label: '$(symbol-namespace) Generate Namespace', description: 'Generate namespace for file', command: 'better-pest.generateNamespace' },
                { label: '$(add) Import Class', description: 'Import class at cursor', command: 'better-pest.importClass' },
                { label: '$(add) Import All Classes', description: 'Import all unimported classes', command: 'better-pest.importAllClasses' },
                { label: '$(sort-precedence) Sort Imports', description: 'Sort use statements', command: 'better-pest.sortImports' },
                { type: 'separator', label: '' },
                { label: '$(beaker) Format with Pint', description: 'Format code with Laravel Pint', command: 'better-pest.formatWithPint' },
                { label: '$(check) Test Pint Formatting', description: 'Check if code needs formatting', command: 'better-pest.testPint' },
                { type: 'separator', label: '' },
                { label: '$(play) Start Error Log Monitor', description: 'Monitor PHP error log', command: 'better-pest.startErrorLogMonitor' },
                { label: '$(stop) Stop Error Log Monitor', description: 'Stop monitoring', command: 'better-pest.stopErrorLogMonitor' },
                { label: '$(clear-all) Clear Error Log Channel', description: 'Clear log output', command: 'better-pest.clearErrorLogChannel' }
            );
        }

        // Check if Laravel project and add Laravel-specific items
        let LaravelTestDetector;
        try {
            LaravelTestDetector = require('./laravel-test-detector');
            if (LaravelTestDetector && LaravelTestDetector.isLaravelProject()) {
                quickPickItems.splice(4, 0, 
                    { type: 'separator', label: 'Laravel Tests' },
                    { label: '$(play) Run Feature Tests', description: 'Run all Feature tests', command: 'better-pest.runFeatureTests' },
                    { label: '$(play) Run Unit Tests', description: 'Run all Unit tests', command: 'better-pest.runUnitTests' },
                    { type: 'separator', label: '' },
                    { label: '$(beaker) Generate Feature Test', description: 'Create Feature test', command: 'better-pest.generateLaravelFeatureTest' },
                    { label: '$(beaker) Generate Unit Test', description: 'Create Unit test', command: 'better-pest.generateLaravelUnitTest' },
                    { type: 'separator', label: '' },
                    { label: '$(graph) Laravel Insights', description: 'View Laravel test insights', command: 'better-pest.showLaravelInsights' }
                );
            }
        } catch (error) {
            // Laravel features not available
        }

        const selected = await vscode.window.showQuickPick(quickPickItems.filter(item => item.label !== ''), {
            placeHolder: 'Better Pest - Select a command...',
            matchOnDescription: true
        });

        if (selected && selected.command) {
            await vscode.commands.executeCommand(selected.command);
        }
    }));

    disposables.push(vscode.commands.registerCommand('better-pest.run', async () => {
            try {
        let command;

        if (vscode.workspace.getConfiguration("better-pest").get("docker.enable")) {
            command = new DockerPestCommand;
        } else if (vscode.workspace.getConfiguration("better-pest").get("ssh.enable")) {
            command = new RemotePestCommand;
        } else {
            command = new PestCommand;
        }

        await runCommand(command);
            } catch (error) {
                vscode.window.showErrorMessage(`Better Pest: Error running command - ${error.message}`);
                console.error('Better Pest run error:', error);
            }
    }));

    disposables.push(vscode.commands.registerCommand('better-pest.run-file', async () => {
            try {
        let command;

        if (vscode.workspace.getConfiguration("better-pest").get("docker.enable")) {
            command = new DockerPestCommand({ runFile: true });
        } else if (vscode.workspace.getConfiguration("better-pest").get("ssh.enable")) {
            command = new RemotePestCommand({ runFile: true });
        } else {
            command = new PestCommand({ runFile: true });
        }

        await runCommand(command);
            } catch (error) {
                vscode.window.showErrorMessage(`Better Pest: Error running file - ${error.message}`);
                console.error('Better Pest run-file error:', error);
            }
    }));

    disposables.push(vscode.commands.registerCommand('better-pest.run-suite', async () => {
            try {
        let command;

        if (vscode.workspace.getConfiguration("better-pest").get("docker.enable")) {
            command = new DockerPestCommand({ runFullSuite: true });
        } else if (vscode.workspace.getConfiguration("better-pest").get("ssh.enable")) {
            command = new RemotePestCommand({ runFullSuite: true });
        } else {
            command = new PestCommand({ runFullSuite: true });
        }

        await runCommand(command);
            } catch (error) {
                vscode.window.showErrorMessage(`Better Pest: Error running suite - ${error.message}`);
                console.error('Better Pest run-suite error:', error);
            }
    }));

    disposables.push(vscode.commands.registerCommand('better-pest.run-previous', async () => {
            try {
        await runPreviousCommand();
            } catch (error) {
                vscode.window.showErrorMessage(`Better Pest: Error running previous command - ${error.message}`);
                console.error('Better Pest run-previous error:', error);
            }
    }));

    disposables.push(vscode.tasks.registerTaskProvider('pest', {
        provideTasks: () => {
                if (!globalCommand || !globalCommand.output) {
                    return [];
                }
            return [new vscode.Task(
                { type: "pest", task: "run" },
                2,
                "run",
                'pest',
                new vscode.ShellExecution(globalCommand.output),
                '$pest'
            )];
        }
    }));

        // Initialize test results and performance tracker early (needed for TestTreeProvider)
        let testResults = null;
        let performanceTracker = null;

        if (TestResults) {
            try {
                testResults = new TestResults();
                console.log('Better Pest: Test results tracker initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize test results:', error);
            }
        }

        if (PerformanceTracker) {
            try {
                performanceTracker = new PerformanceTracker();
                console.log('Better Pest: Performance tracker initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize performance tracker:', error);
            }
        }

        // Initialize new feature modules
        let testNotifications = null;
        let testRetry = null;
        let testSearch = null;
        let testStatistics = null;
        let testHistory = null;

        if (TestNotifications) {
            try {
                testNotifications = new TestNotifications();
                console.log('Better Pest: Test notifications initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize test notifications:', error);
            }
        }

        if (TestRetry && testResults) {
            try {
                testRetry = new TestRetry(testResults);
                console.log('Better Pest: Test retry initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize test retry:', error);
            }
        }

        if (TestSearch) {
            try {
                testSearch = new TestSearch();
                console.log('Better Pest: Test search initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize test search:', error);
            }
        }

        if (TestStatistics && testResults && performanceTracker) {
            try {
                testStatistics = new TestStatistics(testResults, performanceTracker);
                console.log('Better Pest: Test statistics initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize test statistics:', error);
            }
        }

        if (TestHistory) {
            try {
                testHistory = new TestHistory();
                console.log('Better Pest: Test history initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize test history:', error);
            }
        }

        // Register test tree provider (if available)
        if (TestTreeProvider) {
            try {
                testTreeProvider = new TestTreeProvider(testResults, performanceTracker);
                const testTreeView = vscode.window.createTreeView('better-pest.testView', {
                    treeDataProvider: testTreeProvider,
                    showCollapseAll: true
                });
                context.subscriptions.push(testTreeView);
                disposables.push(testTreeView);

                // Initialize tree view if there's already an active editor
                if (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document) {
                    const fileName = vscode.window.activeTextEditor.document.fileName;
                    if (fileName.endsWith('.php') || fileName.endsWith('.pest.php')) {
                        testTreeProvider.updateCurrentFile(fileName);
                    }
                }

                // Update tree when active editor changes
                disposables.push(vscode.window.onDidChangeActiveTextEditor(editor => {
                    if (editor && editor.document && testTreeProvider) {
                        const filePath = editor.document.fileName;
                        // Only update for PHP files
                        if (filePath.endsWith('.php') || filePath.endsWith('.pest.php')) {
                            testTreeProvider.updateCurrentFile(filePath);
                        }
                    }
                }));

                // Update tree when document is opened
                disposables.push(vscode.workspace.onDidOpenTextDocument(document => {
                    if (document && testTreeProvider && (document.fileName.endsWith('.php') || document.fileName.endsWith('.pest.php'))) {
                        if (vscode.window.activeTextEditor && vscode.window.activeTextEditor.document === document) {
                            testTreeProvider.updateCurrentFile(document.fileName);
                        }
                    }
                }));

                // Register command to refresh test tree
                disposables.push(vscode.commands.registerCommand('better-pest.refreshTestView', () => {
                    if (testTreeProvider) {
                        testTreeProvider.refresh();
                    }
                }));

                // Helper function to get file path from item
                const getFilePathFromItem = (item) => {
                    if (typeof item === 'string') {
                        return item;
                    } else if (item && item.filePath) {
                        return item.filePath;
                    } else if (item && item.resourceUri) {
                        return item.resourceUri.fsPath;
                    }
                    return null;
                };

                // Register command to run test from tree
                disposables.push(vscode.commands.registerCommand('better-pest.runTestFromTree', async (item) => {
                    try {
                        const filePath = getFilePathFromItem(item);
                        if (!filePath) {
                            vscode.window.showErrorMessage('Better Pest: Could not determine test file to run');
                            return;
                        }

                        // Open the test file
                        const document = await vscode.workspace.openTextDocument(filePath);
                        await vscode.window.showTextDocument(document);

                        // Run the test file
                        let command;
                        if (vscode.workspace.getConfiguration("better-pest").get("docker.enable")) {
                            command = new DockerPestCommand({ runFile: true });
                        } else if (vscode.workspace.getConfiguration("better-pest").get("ssh.enable")) {
                            command = new RemotePestCommand({ runFile: true });
                        } else {
                            command = new PestCommand({ runFile: true });
                        }

                        await runCommand(command);
                    } catch (error) {
                        vscode.window.showErrorMessage(`Better Pest: Error running test - ${error.message}`);
                        console.error('Better Pest run test from tree error:', error);
                    }
                }));

                // Register command to debug test from tree
                disposables.push(vscode.commands.registerCommand('better-pest.debugTestFromTree', async (item) => {
                    try {
                        const filePath = getFilePathFromItem(item);
                        if (!filePath) {
                            vscode.window.showErrorMessage('Better Pest: Could not determine test file to debug');
                            return;
                        }

                        // Open the test file
                        const document = await vscode.workspace.openTextDocument(filePath);
                        await vscode.window.showTextDocument(document);

                        const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);
                        if (!workspaceFolder) {
                            vscode.window.showErrorMessage('Better Pest: No workspace folder found');
                            return;
                        }

                        // Get the pest command
                        let pestCommand;
                        if (vscode.workspace.getConfiguration("better-pest").get("docker.enable")) {
                            const dockerCmd = new DockerPestCommand({ runFile: true });
                            pestCommand = dockerCmd.output;
                        } else if (vscode.workspace.getConfiguration("better-pest").get("ssh.enable")) {
                            const sshCmd = new RemotePestCommand({ runFile: true });
                            pestCommand = sshCmd.output;
                        } else {
                            const cmd = new PestCommand({ runFile: true });
                            pestCommand = cmd.output;
                        }

                        // Create a debug configuration for PHP/Xdebug
                        const debugConfig = {
                            type: 'php',
                            request: 'launch',
                            name: `Debug Pest: ${path.basename(filePath)}`,
                            port: 9003,
                            pathMappings: {},
                            log: false
                        };

                        // Try to start debugging session
                        const debugStarted = await vscode.debug.startDebugging(workspaceFolder, debugConfig);
                        
                        if (debugStarted) {
                            // Wait a moment for debugger to be ready, then run the test
                            setTimeout(async () => {
                                // Run the test command in terminal with Xdebug enabled
                                const terminal = vscode.window.createTerminal({
                                    name: 'Pest Debug',
                                    cwd: workspaceFolder.uri.fsPath
                                });
                                
                                // Set Xdebug mode and run pest
                                terminal.sendText(`export XDEBUG_MODE=debug && ${pestCommand}`);
                                terminal.show();
                                
                                vscode.window.showInformationMessage(
                                    'Better Pest: Debug session started. Set breakpoints and the test will stop at them.',
                                    'OK'
                                );
                            }, 500);
                        } else {
                            // Fallback: run with Xdebug environment variable
                            const terminal = vscode.window.createTerminal({
                                name: 'Pest Debug',
                                cwd: workspaceFolder.uri.fsPath
                            });
                            terminal.sendText(`XDEBUG_MODE=debug ${pestCommand}`);
                            terminal.show();
                            vscode.window.showInformationMessage(
                                'Better Pest: Running test with Xdebug. Make sure Xdebug extension is installed and configured.',
                                'OK'
                            );
                        }
                    } catch (error) {
                        vscode.window.showErrorMessage(`Better Pest: Error debugging test - ${error.message}`);
                        console.error('Better Pest debug test from tree error:', error);
                    }
                }));
            } catch (error) {
                console.warn('Better Pest: Could not initialize test tree provider:', error.message);
            }
        }

        // Register test generator CodeLens provider and status bar
        let codeLensProvider = null;
        if (TestCodeLensProvider && TestGenerator) {
            try {
                console.log('Better Pest: Initializing CodeLens provider...');
                codeLensProvider = new TestCodeLensProvider();
                const codeLensDisposable = vscode.languages.registerCodeLensProvider(
                    { language: 'php', scheme: 'file' },
                    codeLensProvider
                );
                disposables.push(codeLensDisposable);
                console.log('Better Pest: CodeLens provider registered');

                // Register generate test command
                disposables.push(vscode.commands.registerCommand('better-pest.generateTest', async (uri) => {
                    try {
                        const filePath = uri ? uri.fsPath : vscode.window.activeTextEditor?.document.fileName;
                        if (!filePath) {
                            vscode.window.showErrorMessage('Better Pest: No file selected');
                            return;
                        }

                        vscode.window.withProgress({
                            location: vscode.ProgressLocation.Notification,
                            title: 'Generating test file...',
                            cancellable: false
                        }, async (progress) => {
                            try {
                                const testFilePath = await TestGenerator.generateTestFile(filePath);
                                
                                // Open the generated test file
                                const document = await vscode.workspace.openTextDocument(testFilePath);
                                await vscode.window.showTextDocument(document);
                                
                                // Refresh code lens
                                codeLensProvider.refresh();
                                
                                vscode.window.showInformationMessage(
                                    `Better Pest: Test file generated successfully!`,
                                    'Run Test'
                                ).then(selection => {
                                    if (selection === 'Run Test') {
                                        vscode.commands.executeCommand('better-pest.run-file');
                                    }
                                });
                            } catch (error) {
                                vscode.window.showErrorMessage(`Better Pest: ${error.message}`);
                                console.error('Better Pest generate test error:', error);
                            }
                        });
                    } catch (error) {
                        vscode.window.showErrorMessage(`Better Pest: Error generating test - ${error.message}`);
                        console.error('Better Pest generate test error:', error);
                    }
                }));

                // Register view tests command
                disposables.push(vscode.commands.registerCommand('better-pest.viewTests', async (uri) => {
                    try {
                        const filePath = uri ? uri.fsPath : vscode.window.activeTextEditor?.document.fileName;
                        if (!filePath) {
                            vscode.window.showErrorMessage('Better Pest: No file selected');
                            return;
                        }

                        const allTestFiles = codeLensProvider.findAllTestFiles(filePath);
                        
                        if (allTestFiles.length === 0) {
                            vscode.window.showInformationMessage('No test files found for this file');
                            return;
                        }

                        if (allTestFiles.length === 1) {
                            // If only one test file, open it directly
                            const document = await vscode.workspace.openTextDocument(allTestFiles[0]);
                            await vscode.window.showTextDocument(document);
                        } else {
                            // If multiple test files, show quick pick
                            const items = allTestFiles.map(testPath => ({
                                label: path.basename(testPath),
                                description: path.dirname(testPath).replace(vscode.workspace.workspaceFolders[0].uri.fsPath, ''),
                                detail: testPath,
                                testPath: testPath
                            }));

                            const selected = await vscode.window.showQuickPick(items, {
                                placeHolder: `Found ${allTestFiles.length} test file(s)`
                            });

                            if (selected) {
                                const document = await vscode.workspace.openTextDocument(selected.testPath);
                                await vscode.window.showTextDocument(document);
                            }
                        }
                    } catch (error) {
                        vscode.window.showErrorMessage(`Better Pest: Error viewing tests - ${error.message}`);
                        console.error('Better Pest view tests error:', error);
                    }
                }));

                // Register add test case command
                disposables.push(vscode.commands.registerCommand('better-pest.addTestCase', async (uri) => {
                    try {
                        const filePath = uri ? uri.fsPath : vscode.window.activeTextEditor?.document.fileName;
                        if (!filePath) {
                            vscode.window.showErrorMessage('Better Pest: No file selected');
                            return;
                        }

                        vscode.window.withProgress({
                            location: vscode.ProgressLocation.Notification,
                            title: 'Adding test cases...',
                            cancellable: false
                        }, async (progress) => {
                            try {
                                const testFilePath = await TestGenerator.generateTestFile(filePath);
                                
                                // Open the test file
                                const document = await vscode.workspace.openTextDocument(testFilePath);
                                await vscode.window.showTextDocument(document);
                                
                                // Refresh code lens
                                codeLensProvider.refresh();
                                
                                vscode.window.showInformationMessage(
                                    `Better Pest: New test cases added!`,
                                    'Run Test'
                                ).then(selection => {
                                    if (selection === 'Run Test') {
                                        vscode.commands.executeCommand('better-pest.run-file');
                                    }
                                });
                            } catch (error) {
                                vscode.window.showErrorMessage(`Better Pest: ${error.message}`);
                                console.error('Better Pest add test case error:', error);
                            }
                        });
                    } catch (error) {
                        vscode.window.showErrorMessage(`Better Pest: Error adding test case - ${error.message}`);
                        console.error('Better Pest add test case error:', error);
                    }
                }));

                // Refresh code lens when files change
                disposables.push(vscode.workspace.onDidSaveTextDocument(() => {
                    codeLensProvider.refresh();
                }));
                
                // Create status bar item for Better Pest menu
                const statusBarMenu = vscode.window.createStatusBarItem(
                    vscode.StatusBarAlignment.Right,
                    100
                );
                statusBarMenu.command = 'better-pest.showMenu';
                statusBarMenu.text = '$(beaker) Better Pest';
                statusBarMenu.tooltip = 'Better Pest - Open menu';
                statusBarMenu.show();
                disposables.push(statusBarMenu);

                // Create status bar item for test generation (when viewing PHP files)
                const statusBarItem = vscode.window.createStatusBarItem(
                    vscode.StatusBarAlignment.Right,
                    99
                );
                statusBarItem.command = 'better-pest.generateTest';
                statusBarItem.tooltip = 'Generate or add test cases for this file';
                
                const updateStatusBar = () => {
                    try {
                        const editor = vscode.window.activeTextEditor;
                        if (editor && editor.document.languageId === 'php') {
                            const fileName = editor.document.fileName;
                            // Don't show in test files
                            if (!fileName.includes('Test.php') && !fileName.includes('tests/')) {
                                let testExists = false;
                                if (codeLensProvider) {
                                    const testFilePath = codeLensProvider.findTestFile(fileName);
                                    testExists = testFilePath && fs.existsSync(testFilePath);
                                }
                                statusBarItem.text = testExists 
                                    ? '$(add) Add Test Case' 
                                    : '$(beaker) Generate Test';
                                statusBarItem.command = testExists ? 'better-pest.addTestCase' : 'better-pest.generateTest';
                                statusBarItem.show();
                            } else {
                                statusBarItem.hide();
                            }
                        } else {
                            statusBarItem.hide();
                        }
                    } catch (error) {
                        console.error('Better Pest: Error updating status bar:', error);
                    }
                };
                
                // Update status bar initially and on editor changes
                updateStatusBar();
                disposables.push(statusBarItem);
                
                // Refresh code lens when active editor changes
                if (codeLensProvider) {
                    disposables.push(vscode.window.onDidChangeActiveTextEditor(() => {
                        codeLensProvider.refresh();
                        updateStatusBar();
                    }));
                }
                
                disposables.push(vscode.window.onDidChangeActiveTextEditor(() => {
                    updateStatusBar();
                }));
                
                console.log('Better Pest: CodeLens provider and status bar registered successfully');
            } catch (error) {
                console.error('Better Pest: Could not initialize test generator:', error);
                console.error('Better Pest: Error stack:', error.stack);
            }
        } else {
            console.warn('Better Pest: TestCodeLensProvider or TestGenerator not available');
            console.warn('Better Pest: TestCodeLensProvider:', !!TestCodeLensProvider);
            console.warn('Better Pest: TestGenerator:', !!TestGenerator);
            
            // Create a simple status bar item even if modules failed to load
            if (TestGenerator) {
                try {
                    const statusBarItem = vscode.window.createStatusBarItem(
                        vscode.StatusBarAlignment.Right,
                        100
                    );
                    statusBarItem.command = 'better-pest.generateTest';
                    statusBarItem.tooltip = 'Generate or add test cases for this file';
                    
                    const updateStatusBar = () => {
                        try {
                            const editor = vscode.window.activeTextEditor;
                            if (editor && editor.document.languageId === 'php') {
                                const fileName = editor.document.fileName;
                                if (!fileName.includes('Test.php') && !fileName.includes('tests/')) {
                                    statusBarItem.text = '$(beaker) Generate Test';
                                    statusBarItem.show();
                                } else {
                                    statusBarItem.hide();
                                }
                            } else {
                                statusBarItem.hide();
                            }
                        } catch (error) {
                            console.error('Better Pest: Error updating status bar:', error);
                        }
                    };
                    
                    updateStatusBar();
                    disposables.push(statusBarItem);
                    disposables.push(vscode.window.onDidChangeActiveTextEditor(() => {
                        updateStatusBar();
                    }));
                    console.log('Better Pest: Status bar item created (fallback)');
                } catch (error) {
                    console.error('Better Pest: Could not create status bar item:', error);
                }
            }
        }

        // Initialize watch mode
        let watchMode = null;
        if (WatchMode) {
            try {
                watchMode = new WatchMode();
                disposables.push(vscode.commands.registerCommand('better-pest.toggleWatchMode', () => {
                    watchMode.toggle();
                }));
                console.log('Better Pest: Watch mode initialized');
            } catch (error) {
                console.error('Better Pest: Could not initialize watch mode:', error);
            }
        }

        // Register navigation commands
        if (TestNavigator) {
            disposables.push(vscode.commands.registerCommand('better-pest.goToTest', async () => {
                const editor = vscode.window.activeTextEditor;
                if (!editor) {
                    vscode.window.showErrorMessage('No active editor');
                    return;
                }
                await TestNavigator.goToTest(editor.document.fileName);
            }));

            disposables.push(vscode.commands.registerCommand('better-pest.goToSource', async () => {
                const editor = vscode.window.activeTextEditor;
                if (!editor) {
                    vscode.window.showErrorMessage('No active editor');
                    return;
                }
                await TestNavigator.goToSource(editor.document.fileName);
            }));
            console.log('Better Pest: Navigation commands registered');
        }

        // Register test snippets
        if (TestSnippets) {
            try {
                const snippetsDisposable = TestSnippets.registerProvider();
                disposables.push(snippetsDisposable);
                console.log('Better Pest: Test snippets registered');
            } catch (error) {
                console.error('Better Pest: Could not register snippets:', error);
            }
        }

        // Register Laravel snippets
        if (LaravelSnippets && LaravelTestDetector && LaravelTestDetector.isLaravelProject()) {
            try {
                const laravelSnippetsDisposable = LaravelSnippets.registerProvider();
                disposables.push(laravelSnippetsDisposable);
                console.log('Better Pest: Laravel snippets registered');
            } catch (error) {
                console.error('Better Pest: Could not register Laravel snippets:', error);
            }
        }

        // Register CodeLens provider for test methods
        if (TestMethodCodeLensProvider) {
            try {
                const methodCodeLensProvider = new TestMethodCodeLensProvider(testResults);
                const methodCodeLensDisposable = vscode.languages.registerCodeLensProvider(
                    { language: 'php', scheme: 'file' },
                    methodCodeLensProvider
                );
                disposables.push(methodCodeLensDisposable);
                
                // Refresh when files change
                disposables.push(vscode.workspace.onDidSaveTextDocument(() => {
                    methodCodeLensProvider.refresh();
                }));
                
                console.log('Better Pest: Test method CodeLens provider registered');
            } catch (error) {
                console.error('Better Pest: Could not register method CodeLens:', error);
            }
        }

        // Register performance commands
        if (performanceTracker) {
            disposables.push(vscode.commands.registerCommand('better-pest.showSlowTests', () => {
                const slowTests = performanceTracker.getSlowTests();
                if (slowTests.length === 0) {
                    vscode.window.showInformationMessage('No slow tests found');
                    return;
                }

                const items = slowTests.slice(0, 10).map(test => ({
                    label: path.basename(test.filePath),
                    description: PerformanceTracker.formatDuration(test.averageTime),
                    filePath: test.filePath
                }));

                vscode.window.showQuickPick(items, {
                    placeHolder: 'Slow tests (sorted by average time)'
                }).then(selected => {
                    if (selected) {
                        vscode.workspace.openTextDocument(selected.filePath).then(doc => {
                            vscode.window.showTextDocument(doc);
                        });
                    }
                });
            }));
        }

        // Register test results commands
        if (testResults) {
            disposables.push(vscode.commands.registerCommand('better-pest.showFailedTests', () => {
                const failed = testResults.getFailedTests();
                if (failed.length === 0) {
                    vscode.window.showInformationMessage('No failed tests');
                    return;
                }

                const items = failed.map(test => ({
                    label: path.basename(test.filePath),
                    description: `Last run: ${new Date(test.timestamp).toLocaleTimeString()}`,
                    filePath: test.filePath
                }));

                vscode.window.showQuickPick(items, {
                    placeHolder: 'Failed tests'
                }).then(selected => {
                    if (selected) {
                        vscode.workspace.openTextDocument(selected.filePath).then(doc => {
                            vscode.window.showTextDocument(doc);
                        });
                    }
                });
            }));

            disposables.push(vscode.commands.registerCommand('better-pest.clearTestResults', () => {
                testResults.clear();
                if (testHistory) {
                    testHistory.clear();
                }
                vscode.window.showInformationMessage('Test results cleared');
            }));
        }

        // Register test search command
        if (testSearch) {
            disposables.push(vscode.commands.registerCommand('better-pest.searchTests', async () => {
                try {
                    const match = await testSearch.showQuickPick();
                    if (match) {
                        await testSearch.openAndRun(match);
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Search error - ${error.message}`);
                    console.error('Better Pest search error:', error);
                }
            }));
        }

        // Register test retry commands
        if (testRetry) {
            disposables.push(vscode.commands.registerCommand('better-pest.retryFailedTests', async () => {
                try {
                    await testRetry.retryFailedTests();
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Retry error - ${error.message}`);
                    console.error('Better Pest retry error:', error);
                }
            }));
        }

        // Register test statistics command
        if (testStatistics) {
            disposables.push(vscode.commands.registerCommand('better-pest.showStatistics', async () => {
                try {
                    await testStatistics.showDashboard();
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Statistics error - ${error.message}`);
                    console.error('Better Pest statistics error:', error);
                }
            }));
        }

        // Register test history commands
        if (testHistory) {
            disposables.push(vscode.commands.registerCommand('better-pest.showTestHistory', async () => {
                try {
                    const recent = testHistory.getRecentHistory(50);
                    if (recent.length === 0) {
                        vscode.window.showInformationMessage('No test history available');
                        return;
                    }

                    const items = recent.map(entry => ({
                        label: path.basename(entry.testPath),
                        description: `${entry.status} - ${new Date(entry.timestamp).toLocaleString()}`,
                        detail: entry.duration ? `Duration: ${PerformanceTracker.formatDuration(entry.duration)}` : undefined,
                        entry: entry
                    }));

                    const selected = await vscode.window.showQuickPick(items, {
                        placeHolder: 'Recent test executions'
                    });

                    if (selected) {
                        const document = await vscode.workspace.openTextDocument(selected.entry.testPath);
                        await vscode.window.showTextDocument(document);
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: History error - ${error.message}`);
                    console.error('Better Pest history error:', error);
                }
            }));

            disposables.push(vscode.commands.registerCommand('better-pest.showFlakyTests', async () => {
                try {
                    const flakyTests = testHistory.getFlakyTests(5, 20);
                    if (flakyTests.length === 0) {
                        vscode.window.showInformationMessage('No flaky tests found');
                        return;
                    }

                    const items = flakyTests.map(test => ({
                        label: path.basename(test.testPath),
                        description: `Flakiness: ${test.flakiness.toFixed(1)}%`,
                        detail: `${test.passed} passed, ${test.failed} failed out of ${test.total} runs`,
                        testPath: test.testPath
                    }));

                    const selected = await vscode.window.showQuickPick(items, {
                        placeHolder: `Found ${flakyTests.length} flaky test(s)`
                    });

                    if (selected) {
                        const document = await vscode.workspace.openTextDocument(selected.testPath);
                        await vscode.window.showTextDocument(document);
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Flaky tests error - ${error.message}`);
                    console.error('Better Pest flaky tests error:', error);
                }
            }));
        }

        // Register Laravel-specific commands
        if (LaravelTestDetector && LaravelTestDetector.isLaravelProject()) {
            // Generate Laravel Feature test
            disposables.push(vscode.commands.registerCommand('better-pest.generateLaravelFeatureTest', async (uri) => {
                try {
                    const filePath = uri ? uri.fsPath : vscode.window.activeTextEditor?.document.fileName;
                    if (!filePath) {
                        vscode.window.showErrorMessage('Better Pest: No file selected');
                        return;
                    }

                    vscode.window.withProgress({
                        location: vscode.ProgressLocation.Notification,
                        title: 'Generating Laravel Feature test...',
                        cancellable: false
                    }, async (progress) => {
                        try {
                            const testFilePath = await LaravelTestGenerator.generateLaravelTest(filePath, 'feature');
                            
                            const document = await vscode.workspace.openTextDocument(testFilePath);
                            await vscode.window.showTextDocument(document);
                            
                            vscode.window.showInformationMessage(
                                `Better Pest: Feature test generated!`,
                                'Run Test'
                            ).then(selection => {
                                if (selection === 'Run Test') {
                                    vscode.commands.executeCommand('better-pest.run-file');
                                }
                            });
                        } catch (error) {
                            vscode.window.showErrorMessage(`Better Pest: ${error.message}`);
                            console.error('Better Pest Laravel feature test error:', error);
                        }
                    });
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Error generating feature test - ${error.message}`);
                    console.error('Better Pest Laravel feature test error:', error);
                }
            }));

            // Generate Laravel Unit test
            disposables.push(vscode.commands.registerCommand('better-pest.generateLaravelUnitTest', async (uri) => {
                try {
                    const filePath = uri ? uri.fsPath : vscode.window.activeTextEditor?.document.fileName;
                    if (!filePath) {
                        vscode.window.showErrorMessage('Better Pest: No file selected');
                        return;
                    }

                    vscode.window.withProgress({
                        location: vscode.ProgressLocation.Notification,
                        title: 'Generating Laravel Unit test...',
                        cancellable: false
                    }, async (progress) => {
                        try {
                            const testFilePath = await LaravelTestGenerator.generateLaravelTest(filePath, 'unit');
                            
                            const document = await vscode.workspace.openTextDocument(testFilePath);
                            await vscode.window.showTextDocument(document);
                            
                            vscode.window.showInformationMessage(
                                `Better Pest: Unit test generated!`,
                                'Run Test'
                            ).then(selection => {
                                if (selection === 'Run Test') {
                                    vscode.commands.executeCommand('better-pest.run-file');
                                }
                            });
                        } catch (error) {
                            vscode.window.showErrorMessage(`Better Pest: ${error.message}`);
                            console.error('Better Pest Laravel unit test error:', error);
                        }
                    });
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Error generating unit test - ${error.message}`);
                    console.error('Better Pest Laravel unit test error:', error);
                }
            }));

            // Run Feature tests only
            disposables.push(vscode.commands.registerCommand('better-pest.runFeatureTests', async () => {
                try {
                    const workspaceFolders = vscode.workspace.workspaceFolders;
                    if (!workspaceFolders || workspaceFolders.length === 0) {
                        vscode.window.showErrorMessage('Better Pest: No workspace folder found');
                        return;
                    }

                    const rootPath = workspaceFolders[0].uri.fsPath;
                    const featureTestsPath = path.join(rootPath, 'tests', 'Feature');
                    
                    if (!fs.existsSync(featureTestsPath)) {
                        vscode.window.showWarningMessage('Better Pest: tests/Feature directory not found');
                        return;
                    }

                    let command;
                    const config = vscode.workspace.getConfiguration("better-pest");
                    
                    const pestBinary = config.get("pestBinary") || "vendor/bin/pest";
                    const commandSuffix = config.get("commandSuffix") || "";
                    const fullCommand = `${pestBinary} tests/Feature${commandSuffix}`;
                    
                    if (config.get("docker.enable")) {
                        const dockerCmd = new DockerPestCommand();
                        command = { output: `${dockerCmd.output} tests/Feature` };
                    } else if (config.get("ssh.enable")) {
                        const sshCmd = new RemotePestCommand();
                        command = { output: `${sshCmd.output} tests/Feature` };
                    } else {
                        command = { output: fullCommand };
                    }

                    setGlobalCommandInstance(command);
                    await vscode.commands.executeCommand('workbench.action.terminal.clear');
                    await vscode.commands.executeCommand('workbench.action.tasks.runTask', 'pest: run');
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Error running feature tests - ${error.message}`);
                    console.error('Better Pest run feature tests error:', error);
                }
            }));

            // Run Unit tests only
            disposables.push(vscode.commands.registerCommand('better-pest.runUnitTests', async () => {
                try {
                    const workspaceFolders = vscode.workspace.workspaceFolders;
                    if (!workspaceFolders || workspaceFolders.length === 0) {
                        vscode.window.showErrorMessage('Better Pest: No workspace folder found');
                        return;
                    }

                    const rootPath = workspaceFolders[0].uri.fsPath;
                    const unitTestsPath = path.join(rootPath, 'tests', 'Unit');
                    
                    if (!fs.existsSync(unitTestsPath)) {
                        vscode.window.showWarningMessage('Better Pest: tests/Unit directory not found');
                        return;
                    }

                    let command;
                    const config = vscode.workspace.getConfiguration("better-pest");
                    
                    const pestBinary = config.get("pestBinary") || "vendor/bin/pest";
                    const commandSuffix = config.get("commandSuffix") || "";
                    const fullCommand = `${pestBinary} tests/Unit${commandSuffix}`;
                    
                    if (config.get("docker.enable")) {
                        const dockerCmd = new DockerPestCommand();
                        command = { output: `${dockerCmd.output} tests/Unit` };
                    } else if (config.get("ssh.enable")) {
                        const sshCmd = new RemotePestCommand();
                        command = { output: `${sshCmd.output} tests/Unit` };
                    } else {
                        command = { output: fullCommand };
                    }

                    setGlobalCommandInstance(command);
                    await vscode.commands.executeCommand('workbench.action.terminal.clear');
                    await vscode.commands.executeCommand('workbench.action.tasks.runTask', 'pest: run');
                } catch (error) {
                    vscode.window.showErrorMessage(`Better Pest: Error running unit tests - ${error.message}`);
                    console.error('Better Pest run unit tests error:', error);
                }
            }));

            // Show Laravel test insights
            if (LaravelTestInsights && testResults && performanceTracker) {
                disposables.push(vscode.commands.registerCommand('better-pest.showLaravelInsights', async () => {
                    try {
                        const insights = new LaravelTestInsights(testResults, performanceTracker);
                        await insights.showInsights();
                    } catch (error) {
                        vscode.window.showErrorMessage(`Better Pest: Insights error - ${error.message}`);
                        console.error('Better Pest Laravel insights error:', error);
                    }
                }));
            }
        }

        // Register Laravel PHP Resolver commands
        if (LaravelResolver && LaravelTestDetector && LaravelTestDetector.isLaravelProject()) {
            const resolver = new LaravelResolver();
            // Initialize asynchronously
            resolver.initialize().then(() => {
                console.log('Better Pest: Laravel resolver initialized');
            }).catch(error => {
                console.error('Better Pest: Failed to initialize resolver:', error);
            });

            // Generate namespace
            disposables.push(vscode.commands.registerCommand('better-pest.generateNamespace', async () => {
                try {
                    const editor = vscode.window.activeTextEditor;
                    if (!editor) {
                        vscode.window.showErrorMessage('No active editor');
                        return;
                    }

                    const namespace = await resolver.generateNamespace(editor.document.fileName);
                    if (namespace) {
                        const text = editor.document.getText();
                        
                        // Check if namespace already exists
                        if (text.includes('namespace ')) {
                            const action = await vscode.window.showInformationMessage(
                                'Namespace already exists. Replace it?',
                                'Replace',
                                'Cancel'
                            );
                            
                            if (action === 'Replace') {
                                const edit = new vscode.WorkspaceEdit();
                                const namespaceRegex = /namespace\s+[^;]+;/;
                                const match = text.match(namespaceRegex);
                                if (match) {
                                    const range = editor.document.getWordRangeAtPosition(
                                        editor.document.positionAt(text.indexOf(match[0]))
                                    );
                                    if (range) {
                                        edit.replace(editor.document.uri, range, `namespace ${namespace};`);
                                        await vscode.workspace.applyEdit(edit);
                                    }
                                }
                            }
                        } else {
                            // Insert namespace after <?php
                            const phpTagIndex = text.indexOf('<?php');
                            if (phpTagIndex !== -1) {
                                const insertPos = text.indexOf('\n', phpTagIndex) + 1;
                                const edit = new vscode.WorkspaceEdit();
                                edit.insert(
                                    editor.document.uri,
                                    editor.document.positionAt(insertPos),
                                    `\nnamespace ${namespace};\n`
                                );
                                await vscode.workspace.applyEdit(edit);
                            }
                        }
                        
                        vscode.window.showInformationMessage(`Namespace: ${namespace}`);
                    } else {
                        vscode.window.showWarningMessage('Could not generate namespace');
                    }
                } catch (error) {
                    vscode.window.showErrorMessage(`Error: ${error.message}`);
                    console.error('Generate namespace error:', error);
                }
            }));

            // Import class
            disposables.push(vscode.commands.registerCommand('better-pest.importClass', async () => {
                try {
                    // Ensure resolver is initialized
                    if (!resolver.composerJson) {
                        await resolver.initialize();
                    }

                    const editor = vscode.window.activeTextEditor;
                    if (!editor) {
                        vscode.window.showErrorMessage('No active editor');
                        return;
                    }

                    const position = editor.selection.active;
                    await resolver.importClass(editor.document, position);
                } catch (error) {
                    vscode.window.showErrorMessage(`Error: ${error.message}`);
                    console.error('Import class error:', error);
                }
            }));

            // Import all classes
            disposables.push(vscode.commands.registerCommand('better-pest.importAllClasses', async () => {
                try {
                    // Ensure resolver is initialized
                    if (!resolver.composerJson) {
                        await resolver.initialize();
                    }

                    const editor = vscode.window.activeTextEditor;
                    if (!editor) {
                        vscode.window.showErrorMessage('No active editor');
                        return;
                    }

                    await resolver.importAllClasses(editor.document);
                } catch (error) {
                    vscode.window.showErrorMessage(`Error: ${error.message}`);
                    console.error('Import all classes error:', error);
                }
            }));

            // Sort imports
            disposables.push(vscode.commands.registerCommand('better-pest.sortImports', async () => {
                try {
                    const editor = vscode.window.activeTextEditor;
                    if (!editor) {
                        vscode.window.showErrorMessage('No active editor');
                        return;
                    }

                    await resolver.sortImports(editor.document);
                    vscode.window.showInformationMessage('Imports sorted');
                } catch (error) {
                    vscode.window.showErrorMessage(`Error: ${error.message}`);
                    console.error('Sort imports error:', error);
                }
            }));

            // Format with Laravel Pint
            disposables.push(vscode.commands.registerCommand('better-pest.formatWithPint', async () => {
                try {
                    const editor = vscode.window.activeTextEditor;
                    const filePath = editor ? editor.document.fileName : null;
                    await resolver.runPint(filePath);
                } catch (error) {
                    vscode.window.showErrorMessage(`Error: ${error.message}`);
                    console.error('Format with Pint error:', error);
                }
            }));

            // Test Pint formatting
            disposables.push(vscode.commands.registerCommand('better-pest.testPint', async () => {
                try {
                    const editor = vscode.window.activeTextEditor;
                    const filePath = editor ? editor.document.fileName : null;
                    await resolver.runPintTest(filePath);
                } catch (error) {
                    vscode.window.showErrorMessage(`Error: ${error.message}`);
                    console.error('Test Pint error:', error);
                }
            }));

            // Auto-sort on save if enabled
            const config = vscode.workspace.getConfiguration('better-pest.resolver');
            if (config.get('sortOnSave', false)) {
                disposables.push(vscode.workspace.onDidSaveTextDocument(async (document) => {
                    if (document.languageId === 'php') {
                        await resolver.sortImports(document);
                    }
                }));
            }
        }

        // Register error log monitor
        if (LaravelErrorLogMonitor && LaravelTestDetector && LaravelTestDetector.isLaravelProject()) {
            const errorLogMonitor = new LaravelErrorLogMonitor();

            disposables.push(vscode.commands.registerCommand('better-pest.startErrorLogMonitor', () => {
                errorLogMonitor.startMonitoring();
            }));

            disposables.push(vscode.commands.registerCommand('better-pest.stopErrorLogMonitor', () => {
                errorLogMonitor.stopMonitoring();
            }));

            disposables.push(vscode.commands.registerCommand('better-pest.clearErrorLogChannel', () => {
                errorLogMonitor.clearChannel();
            }));

            context.subscriptions.push({ dispose: () => errorLogMonitor.dispose() });
        }

        context.subscriptions.push(...disposables);
        
        // Verify commands are registered immediately and after a short delay
        const verifyCommands = () => {
            vscode.commands.getCommands().then(commands => {
                const pestCommands = commands.filter(cmd => cmd.startsWith('better-pest.'));
                console.log('Better Pest extension activated successfully');
                console.log('Registered commands:', pestCommands);
                
                // Check if all expected commands are registered
                const expectedCommands = ['better-pest.run', 'better-pest.run-file', 'better-pest.run-suite', 'better-pest.run-previous'];
                const missingCommands = expectedCommands.filter(cmd => !pestCommands.includes(cmd));
                if (missingCommands.length > 0) {
                    console.warn('Better Pest: Missing commands:', missingCommands);
                }
                
                // Check test generator commands
                if (pestCommands.includes('better-pest.generateTest')) {
                    console.log('Better Pest: Test generator commands registered');
                } else {
                    console.warn('Better Pest: Test generator commands NOT registered');
                }
            }).catch(error => {
                console.error('Better Pest: Error verifying commands:', error);
            });
        };
        
        verifyCommands();
        // Also verify after a short delay to catch any async registration issues
        setTimeout(verifyCommands, 100);
        
        console.log('=== Better Pest: Extension ACTIVATED successfully ===');
    } catch (error) {
        vscode.window.showErrorMessage(`Better Pest: Extension activation failed - ${error.message}`);
        console.error('=== Better Pest: Extension activation FAILED ===');
        console.error('Better Pest activation error:', error);
        console.error('Better Pest error stack:', error.stack);
    }
}

/**
 * Deactivates the Better Pest extension
 */
module.exports.deactivate = function () {
    console.log('Better Pest extension deactivated');
}

/**
 * Runs a Pest command by setting it globally and executing it as a task
 * @param {PestCommand|RemotePestCommand|DockerPestCommand} command - The command instance to run
 */
async function runCommand(command) {
    setGlobalCommandInstance(command);

    if (!vscode.window.activeTextEditor) {
        vscode.window.showErrorMessage('Better Pest: open a file to run this command');
        return;
    }

    await vscode.commands.executeCommand('workbench.action.terminal.clear');
    await vscode.commands.executeCommand('workbench.action.tasks.runTask', 'pest: run');
}

async function runPreviousCommand() {
    if (!globalCommand || !globalCommand.output) {
        vscode.window.showErrorMessage('Better Pest: no previous command to run');
        return;
    }
    await vscode.commands.executeCommand('workbench.action.terminal.clear');
    await vscode.commands.executeCommand('workbench.action.tasks.runTask', 'pest: run');
}

/**
 * Sets the global command instance for task provider and run-previous command
 * @param {PestCommand|RemotePestCommand|DockerPestCommand} commandInstance - The command instance to store
 */
function setGlobalCommandInstance(commandInstance) {
    // Store this object globally for the provideTasks, "run-previous", and for tests to assert against.
    globalCommand = commandInstance;
}

/**
 * Gets the global command instance (exposed for testing purposes)
 * @returns {PestCommand|RemotePestCommand|DockerPestCommand|null}
 */
module.exports.getGlobalCommandInstance = function () {
    return globalCommand;
}
