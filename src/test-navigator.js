const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

/**
 * Test navigator - provides navigation between source and test files
 */
class TestNavigator {
    /**
     * Finds test file for a source file
     */
    static findTestFile(sourceFilePath) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return null;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const sourceDir = path.dirname(sourceFilePath);
        const sourceFileName = path.basename(sourceFilePath, path.extname(sourceFilePath));
        const relativePath = path.relative(workspaceRoot, sourceDir);

        // Check test locations - prioritize tests subdirectory in same folder
        const testLocations = [
            path.join(sourceDir, 'tests'), // Primary: tests subdirectory in same folder
            path.join(workspaceRoot, 'tests', relativePath.replace(/^(app|src)/, '')), // Fallback: workspace tests
            path.join(workspaceRoot, 'tests', relativePath), // Fallback: workspace tests with same structure
            path.join(path.dirname(sourceDir), 'tests', path.basename(sourceDir)) // Fallback: parent tests folder
        ];

        for (const testDir of testLocations) {
            const testFileName = `${sourceFileName}Test.php`;
            const testFilePath = path.join(testDir, testFileName);
            
            if (fs.existsSync(testFilePath)) {
                return testFilePath;
            }

            // Also check for Pest test files
            const pestTestPath = path.join(testDir, `${sourceFileName}.php`);
            if (fs.existsSync(pestTestPath)) {
                return pestTestPath;
            }
        }

        return null;
    }

    /**
     * Finds source file for a test file
     */
    static findSourceFile(testFilePath) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return null;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const testDir = path.dirname(testFilePath);
        let testFileName = path.basename(testFilePath, path.extname(testFilePath));
        
        // Remove Test suffix if present
        testFileName = testFileName.replace(/Test$/, '');
        
        const relativePath = path.relative(workspaceRoot, testDir);

        // Check common source locations
        const sourceLocations = [
            path.join(workspaceRoot, 'app', relativePath.replace(/^tests/, '')),
            path.join(workspaceRoot, 'src', relativePath.replace(/^tests/, '')),
            path.join(workspaceRoot, relativePath.replace(/^tests/, 'app')),
            path.join(workspaceRoot, relativePath.replace(/^tests/, 'src'))
        ];

        for (const sourceDir of sourceLocations) {
            const sourceFilePath = path.join(sourceDir, `${testFileName}.php`);
            
            if (fs.existsSync(sourceFilePath)) {
                return sourceFilePath;
            }
        }

        return null;
    }

    /**
     * Navigates to test file
     */
    static async goToTest(sourceFilePath) {
        const testFilePath = this.findTestFile(sourceFilePath);
        
        if (testFilePath) {
            const document = await vscode.workspace.openTextDocument(testFilePath);
            await vscode.window.showTextDocument(document);
            return true;
        } else {
            // Offer to generate test
            const action = await vscode.window.showInformationMessage(
                'No test file found. Would you like to generate one?',
                'Generate Test',
                'Cancel'
            );
            
            if (action === 'Generate Test') {
                await vscode.commands.executeCommand('better-pest.generateTest', vscode.Uri.file(sourceFilePath));
            }
            
            return false;
        }
    }

    /**
     * Navigates to source file
     */
    static async goToSource(testFilePath) {
        const sourceFilePath = this.findSourceFile(testFilePath);
        
        if (sourceFilePath) {
            const document = await vscode.workspace.openTextDocument(sourceFilePath);
            await vscode.window.showTextDocument(document);
            return true;
        } else {
            vscode.window.showWarningMessage('Could not find source file for this test');
            return false;
        }
    }
}

module.exports = TestNavigator;

