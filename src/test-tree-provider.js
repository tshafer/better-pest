const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

// Forward declaration for PerformanceTracker
let PerformanceTracker;
try {
    PerformanceTracker = require('./performance-tracker');
} catch (e) {
    // Fallback if not available
    PerformanceTracker = { formatDuration: (ms) => `${ms}ms` };
}

/**
 * Tree item representing a test file
 */
class TestFileItem extends vscode.TreeItem {
    constructor(filePath, relativePath, hasMethods = true, testResults = null, performanceTracker = null) {
        super(relativePath, hasMethods ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
        this.filePath = filePath;
        this.resourceUri = vscode.Uri.file(filePath);
        // Click to open, but we'll add a separate command for running
        this.command = {
            command: 'vscode.open',
            title: 'Open Test File',
            arguments: [this.resourceUri]
        };
        this.contextValue = 'testFile';
        this.iconPath = new vscode.ThemeIcon('file-code');
        
        // Add status indicator if available
        let tooltip = `Test file: ${relativePath}\n\nRight-click to run this test file`;
        let description = '';
        
        if (testResults) {
            const result = testResults.getResult(filePath);
            if (result) {
                const statusIcon = testResults.getStatusIcon(filePath);
                if (statusIcon) {
                    description = statusIcon;
                }
                tooltip += `\n\nStatus: ${result.status}`;
                tooltip += `\nLast run: ${new Date(result.timestamp).toLocaleString()}`;
                if (result.duration) {
                    tooltip += `\nDuration: ${result.duration}ms`;
                }
            }
        }
        
        if (performanceTracker) {
            const avgTime = performanceTracker.getAverageTime(filePath);
            if (avgTime) {
                const formatted = PerformanceTracker.formatDuration(avgTime);
                description += description ? ` • ${formatted}` : formatted;
                tooltip += `\nAverage time: ${formatted}`;
            }
        }
        
        this.description = description;
        this.tooltip = tooltip;
    }
}

/**
 * Tree item representing a test method
 */
class TestMethodItem extends vscode.TreeItem {
    constructor(methodName, filePath, lineNumber) {
        super(methodName, vscode.TreeItemCollapsibleState.None);
        this.methodName = methodName;
        this.filePath = filePath;
        this.lineNumber = lineNumber;
        this.command = {
            command: 'vscode.open',
            title: 'Open Test Method',
            arguments: [vscode.Uri.file(filePath), { selection: new vscode.Range(lineNumber, 0, lineNumber, 0) }]
        };
        this.contextValue = 'testMethod';
        this.iconPath = new vscode.ThemeIcon('symbol-method');
        this.tooltip = `Test method: ${methodName} (Line ${lineNumber + 1})`;
    }
}

/**
 * Tree data provider for Pest test files
 */
class TestTreeProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.currentFile = null;
    }

    /**
     * Refreshes the tree view
     */
    refresh() {
        this._onDidChangeTreeData.fire();
    }

    /**
     * Updates the current file and refreshes
     */
    updateCurrentFile(filePath) {
        this.currentFile = filePath;
        this.refresh();
    }

    /**
     * Gets the tree item for the given element
     */
    getTreeItem(element) {
        return element;
    }

    /**
     * Gets the children of the given element
     */
    getChildren(element) {
        if (!this.currentFile) {
            return [new vscode.TreeItem('Open a file to see related tests', vscode.TreeItemCollapsibleState.None)];
        }

        if (!element) {
            // Root level - return test files
            return this.findRelatedTestFiles();
        }

        if (element instanceof TestFileItem) {
            // Return test methods in the file
            return this.getTestMethods(element.filePath);
        }

        return [];
    }

    /**
     * Finds test files related to the current file
     */
    findRelatedTestFiles() {
        try {
            const currentFilePath = this.currentFile;
            if (!currentFilePath) {
                return [];
            }

            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                return [];
            }

            const workspaceRoot = workspaceFolders[0].uri.fsPath;
            const currentDir = path.dirname(currentFilePath);
            const currentFileName = path.basename(currentFilePath, path.extname(currentFilePath));

            // Look for tests folder in the same directory as the current file (primary location)
            const testsFolder = path.join(currentDir, 'tests');
            
            // Also check workspace root tests folder (fallback for legacy projects)
            const rootTestsFolder = path.join(workspaceRoot, 'tests');

            const testFiles = [];

            // Search in current directory's tests folder
            if (fs.existsSync(testsFolder) && fs.statSync(testsFolder).isDirectory()) {
                testFiles.push(...this.findTestFilesInDirectory(testsFolder, currentFileName, workspaceRoot));
            }

            // Search in workspace root tests folder
            if (fs.existsSync(rootTestsFolder) && fs.statSync(rootTestsFolder).isDirectory()) {
                testFiles.push(...this.findTestFilesInDirectory(rootTestsFolder, currentFileName, workspaceRoot));
            }

            // If no specific matches, show all test files in tests folder
            if (testFiles.length === 0) {
                if (fs.existsSync(testsFolder) && fs.statSync(testsFolder).isDirectory()) {
                    testFiles.push(...this.findAllTestFiles(testsFolder, workspaceRoot));
                }
                if (fs.existsSync(rootTestsFolder) && fs.statSync(rootTestsFolder).isDirectory()) {
                    testFiles.push(...this.findAllTestFiles(rootTestsFolder, workspaceRoot));
                }
            }

            return testFiles;
        } catch (error) {
            console.error('Error finding test files:', error);
            return [new vscode.TreeItem(`Error: ${error.message}`, vscode.TreeItemCollapsibleState.None)];
        }
    }

    /**
     * Finds test files in a directory that match the current file name
     */
    findTestFilesInDirectory(directory, fileName, workspaceRoot) {
        const testFiles = [];
        
        try {
            const files = fs.readdirSync(directory, { withFileTypes: true });
            
            for (const file of files) {
                if (file.isDirectory()) {
                    // Recursively search subdirectories
                    testFiles.push(...this.findTestFilesInDirectory(
                        path.join(directory, file.name),
                        fileName,
                        workspaceRoot
                    ));
                } else if (file.isFile() && this.isTestFile(file.name)) {
                    const filePath = path.join(directory, file.name);
                    const testFileName = path.basename(filePath, path.extname(filePath));
                    
                    // Check if test file name contains the source file name
                    if (testFileName.toLowerCase().includes(fileName.toLowerCase()) ||
                        fileName.toLowerCase().includes(testFileName.toLowerCase().replace('test', ''))) {
                        const relativePath = path.relative(workspaceRoot, filePath);
                        // Check if file has test methods
                        const hasMethods = this.hasTestMethods(filePath);
                        testFiles.push(new TestFileItem(filePath, relativePath, hasMethods, this.testResults, this.performanceTracker));
                    }
                }
            }
        } catch (error) {
            console.error(`Error reading directory ${directory}:`, error);
        }

        return testFiles;
    }

    /**
     * Finds all test files in a directory
     */
    findAllTestFiles(directory, workspaceRoot) {
        const testFiles = [];
        
        try {
            const files = fs.readdirSync(directory, { withFileTypes: true });
            
            for (const file of files) {
                if (file.isDirectory()) {
                    testFiles.push(...this.findAllTestFiles(path.join(directory, file.name), workspaceRoot));
                } else if (file.isFile() && this.isTestFile(file.name)) {
                    const filePath = path.join(directory, file.name);
                    const relativePath = path.relative(workspaceRoot, filePath);
                    const hasMethods = this.hasTestMethods(filePath);
                    testFiles.push(new TestFileItem(filePath, relativePath, hasMethods, this.testResults, this.performanceTracker));
                }
            }
        } catch (error) {
            console.error(`Error reading directory ${directory}:`, error);
        }

        return testFiles;
    }

    /**
     * Checks if a test file has test methods (quick check without reading full content)
     */
    hasTestMethods(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            // Quick check for test patterns
            return /(?:test|it)\s*\(/.test(content) || /function\s+test_/.test(content);
        } catch (error) {
            return false;
        }
    }

    /**
     * Checks if a file is a test file
     */
    isTestFile(fileName) {
        const ext = path.extname(fileName).toLowerCase();
        return (ext === '.php' || ext === '.pest.php') && 
               (fileName.toLowerCase().includes('test') || fileName.endsWith('Test.php'));
    }

    /**
     * Gets test methods from a test file
     */
    getTestMethods(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const methods = [];
            const lines = content.split('\n');

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                // Match Pest test syntax: test('name') or it('name')
                const testMatch = line.match(/^\s*(?:test|it)\s*\(['"]([^'"]+)['"]/);
                if (testMatch) {
                    methods.push(new TestMethodItem(testMatch[1], filePath, i));
                }
                // Also match PHPUnit style: function test_name()
                const phpunitMatch = line.match(/^\s*(?:public\s+)?function\s+(test_\w+)\s*\(/);
                if (phpunitMatch) {
                    methods.push(new TestMethodItem(phpunitMatch[1], filePath, i));
                }
            }

            if (methods.length === 0) {
                return [new vscode.TreeItem('No test methods found', vscode.TreeItemCollapsibleState.None)];
            }

            return methods;
        } catch (error) {
            console.error(`Error reading test file ${filePath}:`, error);
            return [new vscode.TreeItem(`Error: ${error.message}`, vscode.TreeItemCollapsibleState.None)];
        }
    }
}

module.exports = TestTreeProvider;

