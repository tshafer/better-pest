const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

/**
 * CodeLens provider for generating tests
 */
class TestCodeLensProvider {
    constructor() {
        this._onDidChangeCodeLenses = new vscode.EventEmitter();
        this.onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;
    }

    provideCodeLenses(document, token) {
        // Only show for PHP files
        if (document.languageId !== 'php') {
            return [];
        }

        // Don't show in test files
        if (document.fileName.includes('Test.php') || document.fileName.includes('tests/')) {
            return [];
        }

        const codeLenses = [];
        const text = document.getText();
        const lines = text.split('\n');

        // Find class, trait, or interface definitions
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            // Check for class, trait, or interface definition
            const classMatch = line.match(/^\s*(?:final\s+)?(?:abstract\s+)?class\s+(\w+)/);
            const traitMatch = line.match(/^\s*trait\s+(\w+)/);
            const interfaceMatch = line.match(/^\s*interface\s+(\w+)/);
            
            if (classMatch || traitMatch || interfaceMatch) {
                const range = new vscode.Range(i, 0, i, line.length);
                
                // Check if test file exists
                const testFilePath = this.findTestFile(document.fileName);
                const testExists = testFilePath && fs.existsSync(testFilePath);
                
                // Find all related test files
                const allTestFiles = this.findAllTestFiles(document.fileName);
                
                if (testExists || allTestFiles.length > 0) {
                    // Show "View Tests" when tests exist
                    const viewTestsLens = new vscode.CodeLens(range, {
                        title: `$(eye) View Tests (${allTestFiles.length || 1})`,
                        command: 'better-pest.viewTests',
                        arguments: [document.uri],
                        tooltip: `View ${allTestFiles.length || 1} test file(s) for this class/trait/interface`
                    });
                    codeLenses.push(viewTestsLens);
                    
                    // Show "Add Test Case" option
                    const addTestLens = new vscode.CodeLens(range, {
                        title: '$(add) Add Test Case',
                        command: 'better-pest.addTestCase',
                        arguments: [document.uri],
                        tooltip: 'Click to add more test cases for this file'
                    });
                    codeLenses.push(addTestLens);
                } else {
                    // Show "Generate Test" when no tests exist
                    const generateLens = new vscode.CodeLens(range, {
                        title: '$(beaker) Generate Test',
                        command: 'better-pest.generateTest',
                        arguments: [document.uri],
                        tooltip: 'Click to generate a test file for this class/trait/interface'
                    });
                    codeLenses.push(generateLens);
                }
                
                break; // Only show one set per file
            }
        }

        return codeLenses;
    }

    resolveCodeLens(codeLens, token) {
        return codeLens;
    }

    /**
     * Finds the corresponding test file for a source file
     */
    findTestFile(sourceFilePath) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return null;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const sourceDir = path.dirname(sourceFilePath);
        const sourceFileName = path.basename(sourceFilePath, path.extname(sourceFilePath));

        // Check for tests in a 'tests' subdirectory of the source file's directory
        const testDir = path.join(sourceDir, 'tests');

        const testFileName = `${sourceFileName}Test.php`;
        return path.join(testDir, testFileName);
    }

    /**
     * Finds all test files related to a source file
     * @param {string} sourceFilePath - Path to source file
     * @returns {Array<string>} Array of test file paths
     */
    findAllTestFiles(sourceFilePath) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return [];
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const sourceDir = path.dirname(sourceFilePath);
        const sourceFileName = path.basename(sourceFilePath, path.extname(sourceFilePath));
        const testFiles = [];

        // Check multiple test locations
        const testLocations = [
            path.join(sourceDir, 'tests'), // Primary: tests subdirectory in same folder
            path.join(workspaceRoot, 'tests', 'Feature'), // Laravel Feature tests
            path.join(workspaceRoot, 'tests', 'Unit'), // Laravel Unit tests
            path.join(workspaceRoot, 'tests'), // Workspace root tests
        ];

        for (const testDir of testLocations) {
            if (!fs.existsSync(testDir)) {
                continue;
            }

            // Check for standard test file
            const testFileName = `${sourceFileName}Test.php`;
            const testFilePath = path.join(testDir, testFileName);
            if (fs.existsSync(testFilePath)) {
                testFiles.push(testFilePath);
            }

            // Check for Pest test file (without Test suffix)
            const pestTestPath = path.join(testDir, `${sourceFileName}.php`);
            if (fs.existsSync(pestTestPath) && !testFiles.includes(pestTestPath)) {
                testFiles.push(pestTestPath);
            }

            // Also search recursively for any test files matching the class name
            try {
                const files = fs.readdirSync(testDir, { recursive: true, withFileTypes: true });
                for (const file of files) {
                    if (file.isFile() && file.name.includes(sourceFileName) && 
                        (file.name.endsWith('Test.php') || file.name.endsWith('.php'))) {
                        const fullPath = path.join(testDir, file.name);
                        if (!testFiles.includes(fullPath)) {
                            testFiles.push(fullPath);
                        }
                    }
                }
            } catch (error) {
                // Ignore errors reading directory
            }
        }

        return testFiles;
    }

    refresh() {
        this._onDidChangeCodeLenses.fire();
    }
}

module.exports = TestCodeLensProvider;

