const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const findUp = require('find-up');

/**
 * Test generator for Pest tests
 */
class TestGenerator {
    /**
     * Generates a test file for the given source file
     */
    static async generateTestFile(sourceFilePath) {
        try {
            const sourceContent = fs.readFileSync(sourceFilePath, 'utf8');
            const className = this.extractClassName(sourceContent);
            const methods = this.extractPublicMethods(sourceContent);
            
            if (!className) {
                throw new Error('Could not find a class in the source file');
            }

            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                throw new Error('No workspace folder found');
            }

            const workspaceRoot = workspaceFolders[0].uri.fsPath;
            const sourceDir = path.dirname(sourceFilePath);
            const sourceFileName = path.basename(sourceFilePath, path.extname(sourceFilePath));
            
            // Determine test file location - create tests in a 'tests' subdirectory of the source file's directory
            const testDir = path.join(sourceDir, 'tests');

            // Ensure test directory exists
            if (!fs.existsSync(testDir)) {
                fs.mkdirSync(testDir, { recursive: true });
            }

            const testFileName = `${sourceFileName}Test.php`;
            const testFilePath = path.join(testDir, testFileName);

            // Update phpunit.xml to include the new tests directory
            await this.updatePhpunitXml(sourceFilePath, testDir);

            // Check if test file already exists
            const testExists = fs.existsSync(testFilePath);
            
            if (testExists) {
                // Add new test cases to existing file
                return await this.addTestCases(testFilePath, className, methods);
            } else {
                // Create new test file
                return await this.createTestFile(testFilePath, className, methods, sourceFilePath);
            }
        } catch (error) {
            throw new Error(`Failed to generate test: ${error.message}`);
        }
    }

    /**
     * Creates a new test file
     */
    static async createTestFile(testFilePath, className, methods, sourceFilePath) {
        const namespace = this.extractNamespace(sourceFilePath);
        const useStatements = this.generateUseStatements(className, namespace);
        
        const testCases = methods.length > 0 
            ? methods.map(method => this.generateTestMethod(method, className)).join('\n\n')
            : null;

        const defaultTest = `    it('can be instantiated', function () {
        expect(new ${className}())->toBeInstanceOf(${className}::class);
    });`;

        const formattedTestCases = testCases 
            ? testCases.split('\n').map(line => '    ' + line).join('\n')
            : defaultTest;

        const testContent = `<?php

${useStatements ? useStatements + '\n' : ''}
describe('${className}', function () {
${formattedTestCases}
});
`;

        fs.writeFileSync(testFilePath, testContent, 'utf8');
        return testFilePath;
    }

    /**
     * Adds test cases to an existing test file
     */
    static async addTestCases(testFilePath, className, methods) {
        const existingContent = fs.readFileSync(testFilePath, 'utf8');
        
        // Extract existing test method names
        const existingTests = this.extractExistingTestNames(existingContent);
        
        // Find methods that don't have tests yet
        const missingTests = methods.filter(method => {
            const testName = this.getTestNameForMethod(method);
            return !existingTests.some(existing => 
                existing.toLowerCase().includes(testName.toLowerCase()) ||
                existing.toLowerCase().includes(method.toLowerCase())
            );
        });

        if (missingTests.length === 0) {
            // All methods have tests, add a generic test
            const newTest = this.generateTestMethod('newFeature', className);
            const insertPosition = existingContent.lastIndexOf('});');
            
            if (insertPosition > 0) {
                const before = existingContent.substring(0, insertPosition);
                const after = existingContent.substring(insertPosition);
                const updated = before + '\n\n' + newTest.split('\n').map(line => '    ' + line).join('\n') + '\n' + after;
                fs.writeFileSync(testFilePath, updated, 'utf8');
            } else {
                // Fallback: append
                const newContent = existingContent.replace(/\}\s*$/, '\n\n' + newTest.split('\n').map(line => '    ' + line).join('\n') + '\n}');
                fs.writeFileSync(testFilePath, newContent, 'utf8');
            }
        } else {
            // Add tests for missing methods
            const newTests = missingTests.map(method => 
                this.generateTestMethod(method, className)
            ).join('\n\n');
            
            const insertPosition = existingContent.lastIndexOf('});');
            if (insertPosition > 0) {
                const before = existingContent.substring(0, insertPosition);
                const after = existingContent.substring(insertPosition);
                const updated = before + '\n\n' + newTests.split('\n').map(line => '    ' + line).join('\n') + '\n' + after;
                fs.writeFileSync(testFilePath, updated, 'utf8');
            }
        }

        return testFilePath;
    }

    /**
     * Extracts class name from source code
     */
    static extractClassName(content) {
        // Try class first
        let match = content.match(/class\s+(\w+)/);
        if (match) return match[1];
        
        // Try trait
        match = content.match(/trait\s+(\w+)/);
        if (match) return match[1];
        
        // Try interface
        match = content.match(/interface\s+(\w+)/);
        if (match) return match[1];
        
        return null;
    }

    /**
     * Extracts namespace from file path
     */
    static extractNamespace(filePath) {
        // Try to read the file to get actual namespace
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const namespaceMatch = content.match(/namespace\s+([\w\\]+);/);
            if (namespaceMatch) {
                return namespaceMatch[1];
            }
        } catch (e) {
            // Fallback to path-based namespace
        }

        // Generate namespace from path
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders && workspaceFolders.length > 0) {
            const workspaceRoot = workspaceFolders[0].uri.fsPath;
            const relativePath = path.relative(workspaceRoot, path.dirname(filePath));
            const parts = relativePath.split(path.sep).filter(p => p && p !== '.' && p !== '');
            
            if (parts.length === 0) {
                return null;
            }
            
            // Convert path to namespace (e.g., app/Models -> App\Models)
            // Handle common Laravel/PHP project structures
            const namespaceParts = parts.map((part, index) => {
                // Capitalize first letter of each part
                return part.charAt(0).toUpperCase() + part.slice(1);
            });
            
            return namespaceParts.join('\\');
        }
        
        return null;
    }

    /**
     * Extracts public methods from source code
     */
    static extractPublicMethods(content) {
        const methods = [];
        const methodRegex = /public\s+function\s+(\w+)\s*\([^)]*\)/g;
        let match;
        
        while ((match = methodRegex.exec(content)) !== null) {
            // Skip magic methods and constructors
            if (!match[1].startsWith('__') && match[1] !== '__construct') {
                methods.push(match[1]);
            }
        }
        
        return methods;
    }

    /**
     * Generates use statements
     */
    static generateUseStatements(className, namespace) {
        if (namespace) {
            return `use ${namespace}\\${className};`;
        }
        return '';
    }

    /**
     * Generates a test method
     */
    static generateTestMethod(methodName, className) {
        const testName = this.getTestNameForMethod(methodName);
        return `it('${testName}', function () {
        // Arrange
        $instance = new ${className}();
        
        // Act & Assert
        expect($instance)->toBeInstanceOf(${className}::class);
        // TODO: Add specific test assertions for ${methodName}()
    });`;
    }

    /**
     * Gets a readable test name for a method
     */
    static getTestNameForMethod(methodName) {
        // Convert camelCase to readable text
        return methodName
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim() + ' works correctly';
    }

    /**
     * Extracts existing test names from test file
     */
    static extractExistingTestNames(content) {
        const tests = [];
        const testRegex = /(?:it|test)\s*\(['"]([^'"]+)['"]/g;
        let match;
        
        while ((match = testRegex.exec(content)) !== null) {
            tests.push(match[1]);
        }
        
        return tests;
    }

    /**
     * Updates phpunit.xml to include the new tests directory
     */
    static async updatePhpunitXml(sourceFilePath, testDir) {
        try {
            // Find phpunit.xml file
            const phpunitXml = findUp.sync(['phpunit.xml', 'phpunit.xml.dist'], { 
                cwd: sourceFilePath 
            });

            if (!phpunitXml) {
                console.warn('Better Pest: No phpunit.xml found, skipping update');
                return;
            }

            const phpunitDir = path.dirname(phpunitXml);
            const relativeTestDir = path.relative(phpunitDir, testDir);
            
            // Normalize path separators for XML
            const normalizedTestDir = relativeTestDir.replace(/\\/g, '/');

            let content = fs.readFileSync(phpunitXml, 'utf8');

            // Check if directory already exists in phpunit.xml
            if (content.includes(normalizedTestDir) || content.includes(testDir)) {
                return; // Already included
            }

            // Try to add to <testsuite> (single testsuite)
            if (content.includes('<testsuite>')) {
                // Find the testsuite tag and add directory before closing tag
                const testsuiteMatch = content.match(/(<testsuite[^>]*>)([\s\S]*?)(<\/testsuite>)/);
                if (testsuiteMatch) {
                    const before = testsuiteMatch[1];
                    const middle = testsuiteMatch[2];
                    const after = testsuiteMatch[3];
                    
                    // Check if there are already directory entries
                    if (middle.includes('<directory')) {
                        // Add after existing directory entries
                        const lastDirectoryMatch = middle.match(/(.*<directory[^>]*>.*<\/directory>[\s\S]*?)(\s*<\/testsuite>)/);
                        if (lastDirectoryMatch) {
                            const newDirectory = `        <directory suffix="Test.php">${normalizedTestDir}</directory>\n`;
                            content = content.replace(
                                testsuiteMatch[0],
                                before + middle + newDirectory + after
                            );
                        } else {
                            // Add after testsuite opening tag
                            const newDirectory = `\n        <directory suffix="Test.php">${normalizedTestDir}</directory>\n    `;
                            content = content.replace(
                                testsuiteMatch[0],
                                before + newDirectory + middle + after
                            );
                        }
                    } else {
                        // No directory entries, add one
                        const newDirectory = `\n        <directory suffix="Test.php">${normalizedTestDir}</directory>\n    `;
                        content = content.replace(
                            testsuiteMatch[0],
                            before + newDirectory + middle + after
                        );
                    }
                }
            }
            // Try to add to <testsuites> (multiple testsuites)
            else if (content.includes('<testsuites>')) {
                // Find the first testsuite and add to it
                const testsuitesMatch = content.match(/(<testsuites>)([\s\S]*?)(<\/testsuites>)/);
                if (testsuitesMatch) {
                    const before = testsuitesMatch[1];
                    const middle = testsuitesMatch[2];
                    const after = testsuitesMatch[3];
                    
                    // Try to find first testsuite
                    const firstTestsuiteMatch = middle.match(/(<testsuite[^>]*>)([\s\S]*?)(<\/testsuite>)/);
                    if (firstTestsuiteMatch) {
                        const suiteBefore = firstTestsuiteMatch[1];
                        const suiteMiddle = firstTestsuiteMatch[2];
                        const suiteAfter = firstTestsuiteMatch[3];
                        
                        // Find last directory in this testsuite
                        const directoryMatches = suiteMiddle.match(/<directory[^>]*>.*?<\/directory>/g);
                        if (directoryMatches && directoryMatches.length > 0) {
                            const lastDirectory = directoryMatches[directoryMatches.length - 1];
                            const lastIndex = suiteMiddle.lastIndexOf(lastDirectory);
                            const beforeLast = suiteMiddle.substring(0, lastIndex + lastDirectory.length);
                            const afterLast = suiteMiddle.substring(lastIndex + lastDirectory.length);
                            const newDirectory = `\n            <directory suffix="Test.php">${normalizedTestDir}</directory>`;
                            const updatedSuiteMiddle = beforeLast + newDirectory + afterLast;
                            const updatedSuite = suiteBefore + updatedSuiteMiddle + suiteAfter;
                            content = content.replace(firstTestsuiteMatch[0], updatedSuite);
                        } else {
                            // No directory entries, add one
                            const indent = suiteBefore.match(/(\s*)$/)?.[1] || '        ';
                            const newDirectory = `\n${indent}    <directory suffix="Test.php">${normalizedTestDir}</directory>`;
                            const updatedSuite = suiteBefore + newDirectory + suiteMiddle + suiteAfter;
                            content = content.replace(firstTestsuiteMatch[0], updatedSuite);
                        }
                    } else {
                        // No testsuite found, add a default one
                        const indent = before.match(/(\s*)$/)?.[1] || '    ';
                        const newTestsuite = `\n${indent}<testsuite name="Default">\n${indent}    <directory suffix="Test.php">${normalizedTestDir}</directory>\n${indent}</testsuite>`;
                        content = content.replace(
                            testsuitesMatch[0],
                            before + newTestsuite + middle + after
                        );
                    }
                }
            }
            // No testsuite found, add one
            else {
                // Find where to insert (before </phpunit>)
                const phpunitCloseMatch = content.match(/(.*)(<\/phpunit>)/s);
                if (phpunitCloseMatch) {
                    const before = phpunitCloseMatch[1];
                    const after = phpunitCloseMatch[2];
                    const indent = before.match(/(\s*)$/)[1] || '    ';
                    const newTestsuite = `\n${indent}<testsuite>\n${indent}    <directory suffix="Test.php">${normalizedTestDir}</directory>\n${indent}</testsuite>\n${indent}`;
                    content = before + newTestsuite + after;
                }
            }

            // Write updated content
            fs.writeFileSync(phpunitXml, content, 'utf8');
            console.log(`Better Pest: Updated ${phpunitXml} to include tests directory: ${normalizedTestDir}`);
        } catch (error) {
            console.warn('Better Pest: Could not update phpunit.xml:', error.message);
            // Don't throw - test generation should still work
        }
    }
}

module.exports = TestGenerator;

