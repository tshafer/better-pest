const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

/**
 * Provides quick search functionality for tests
 */
class TestSearch {
    constructor() {
        this.testFiles = [];
        this.testMethods = [];
    }

    /**
     * Search for tests by name
     * @param {string} query - Search query
     * @returns {Promise<Array>} Array of matching tests
     */
    async searchTests(query) {
        await this.indexTests();

        const lowerQuery = query.toLowerCase();
        const matches = [];

        // Search in test files
        for (const file of this.testFiles) {
            const fileName = path.basename(file.path, '.php');
            if (fileName.toLowerCase().includes(lowerQuery)) {
                matches.push({
                    type: 'file',
                    label: fileName,
                    path: file.path,
                    description: file.path
                });
            }

            // Search in test methods
            for (const method of file.methods || []) {
                if (method.name.toLowerCase().includes(lowerQuery)) {
                    matches.push({
                        type: 'method',
                        label: method.name,
                        path: file.path,
                        description: `${fileName} → ${method.name}`,
                        method: method.name
                    });
                }
            }
        }

        return matches;
    }

    /**
     * Show quick pick for test search
     * @returns {Promise<Object|null>} Selected test or null
     */
    async showQuickPick() {
        const query = await vscode.window.showInputBox({
            placeHolder: 'Search for tests...',
            prompt: 'Enter test name or method name'
        });

        if (!query) {
            return null;
        }

        const matches = await this.searchTests(query);

        if (matches.length === 0) {
            vscode.window.showInformationMessage(`No tests found matching "${query}"`);
            return null;
        }

        const items = matches.map(match => ({
            label: match.label,
            description: match.description,
            detail: match.type === 'method' ? `Test method in ${path.basename(match.path)}` : `Test file`,
            match: match
        }));

        const selected = await vscode.window.showQuickPick(items, {
            placeHolder: `Found ${matches.length} test(s)`,
            matchOnDescription: true,
            matchOnDetail: true
        });

        return selected ? selected.match : null;
    }

    /**
     * Open and run a test from search results
     * @param {Object} testMatch - Test match from search
     */
    async openAndRun(testMatch) {
        if (!testMatch) {
            return;
        }

        // Open the test file
        const document = await vscode.workspace.openTextDocument(testMatch.path);
        await vscode.window.showTextDocument(document);

        // If it's a method, navigate to it
        if (testMatch.method) {
            const text = document.getText();
            const methodRegex = new RegExp(`(it|test)\\(['"]${testMatch.method.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`, 'i');
            const match = text.match(methodRegex);
            
            if (match) {
                const position = document.positionAt(match.index);
                const range = new vscode.Range(position, position);
                vscode.window.activeTextEditor.revealRange(range, vscode.TextEditorRevealType.InCenter);
                vscode.window.activeTextEditor.selection = new vscode.Selection(position, position);
            }
        }

        // Run the test
        if (testMatch.method) {
            // Run specific method
            vscode.commands.executeCommand('better-pest.run');
        } else {
            // Run entire file
            vscode.commands.executeCommand('better-pest.run-file');
        }
    }

    /**
     * Index all test files in the workspace
     * @returns {Promise<void>}
     */
    async indexTests() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return;
        }

        this.testFiles = [];
        this.testMethods = [];

        for (const folder of workspaceFolders) {
            const testFiles = await this.findTestFiles(folder.uri.fsPath);
            
            for (const filePath of testFiles) {
                const methods = await this.extractTestMethods(filePath);
                this.testFiles.push({
                    path: filePath,
                    methods: methods
                });
                this.testMethods.push(...methods.map(m => ({ ...m, filePath })));
            }
        }
    }

    /**
     * Find all test files in a directory
     * @param {string} rootPath - Root directory to search
     * @returns {Promise<Array<string>>} Array of test file paths
     */
    async findTestFiles(rootPath) {
        const testFiles = [];
        const testPatterns = [
            '**/tests/**/*Test.php',
            '**/tests/**/*.test.php',
            '**/tests/**/Test*.php',
            '**/*Test.php',
            '**/*.test.php'
        ];

        for (const pattern of testPatterns) {
            const files = await vscode.workspace.findFiles(
                new vscode.RelativePattern(rootPath, pattern),
                '**/node_modules/**',
                1000
            );
            testFiles.push(...files.map(f => f.fsPath));
        }

        // Remove duplicates
        return [...new Set(testFiles)];
    }

    /**
     * Extract test methods from a PHP file
     * @param {string} filePath - Path to the PHP file
     * @returns {Promise<Array>} Array of test method names
     */
    async extractTestMethods(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const methods = [];

            // Match Pest test() and it() functions
            const pestPattern = /(?:it|test)\s*\(\s*['"]([^'"]+)['"]/g;
            let match;
            while ((match = pestPattern.exec(content)) !== null) {
                methods.push({
                    name: match[1],
                    line: content.substring(0, match.index).split('\n').length - 1
                });
            }

            // Match PHPUnit test methods (testMethodName)
            const phpunitPattern = /function\s+(test\w+)\s*\(/g;
            while ((match = phpunitPattern.exec(content)) !== null) {
                methods.push({
                    name: match[1],
                    line: content.substring(0, match.index).split('\n').length - 1
                });
            }

            return methods;
        } catch (error) {
            console.error(`Error extracting test methods from ${filePath}:`, error);
            return [];
        }
    }

    /**
     * Refresh the test index
     */
    async refresh() {
        await this.indexTests();
    }
}

module.exports = TestSearch;

