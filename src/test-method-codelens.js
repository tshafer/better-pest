const vscode = require('vscode');

/**
 * CodeLens provider for test methods - shows test count and status
 */
class TestMethodCodeLensProvider {
    constructor(testResults = null) {
        this.testResults = testResults;
        this._onDidChangeCodeLenses = new vscode.EventEmitter();
        this.onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;
    }

    provideCodeLenses(document, token) {
        // Only show for PHP test files
        if (document.languageId !== 'php') {
            return [];
        }

        const fileName = document.fileName;
        if (!fileName.includes('Test.php') && !fileName.includes('tests/')) {
            return [];
        }

        const codeLenses = [];
        const text = document.getText();
        const lines = text.split('\n');

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            // Match Pest test syntax: test('name') or it('name')
            const testMatch = line.match(/^\s*(?:test|it)\s*\(['"]([^'"]+)['"]/);
            if (testMatch) {
                const range = new vscode.Range(i, 0, i, line.length);
                const testName = testMatch[1];
                
                // Create CodeLens with run command
                const codeLens = new vscode.CodeLens(range, {
                    title: '$(play) Run Test',
                    command: 'better-pest.run',
                    tooltip: `Run test: ${testName}`
                });
                
                codeLenses.push(codeLens);
            }
            
            // Match PHPUnit style: function test_name()
            const phpunitMatch = line.match(/^\s*(?:public\s+)?function\s+(test_\w+)\s*\(/);
            if (phpunitMatch) {
                const range = new vscode.Range(i, 0, i, line.length);
                const methodName = phpunitMatch[1];
                
                const codeLens = new vscode.CodeLens(range, {
                    title: '$(play) Run Test',
                    command: 'better-pest.run',
                    tooltip: `Run test: ${methodName}`
                });
                
                codeLenses.push(codeLens);
            }
        }

        return codeLenses;
    }

    resolveCodeLens(codeLens, token) {
        return codeLens;
    }

    refresh() {
        this._onDidChangeCodeLenses.fire();
    }
}

module.exports = TestMethodCodeLensProvider;

