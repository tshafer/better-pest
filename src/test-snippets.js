const vscode = require('vscode');

/**
 * Test snippets provider
 */
class TestSnippets {
    /**
     * Gets Pest test snippets
     */
    static getSnippets() {
        return [
            {
                label: 'Pest: Basic Test',
                snippet: new vscode.SnippetString(
                    "it('${1:description}', function () {\n" +
                    "    ${2:// Arrange}\n" +
                    "    \n" +
                    "    ${3:// Act}\n" +
                    "    \n" +
                    "    ${4:// Assert}\n" +
                    "    expect(${5:result})->toBe(${6:expected});\n" +
                    "});"
                ),
                documentation: 'Basic Pest test structure'
            },
            {
                label: 'Pest: Test with Data Provider',
                snippet: new vscode.SnippetString(
                    "it('${1:description}', function (${2:\\$value}) {\n" +
                    "    expect(${3:\\$value})->toBe(${4:expected});\n" +
                    "})->with([\n" +
                    "    ${5:// test cases}\n" +
                    "]);"
                ),
                documentation: 'Pest test with data provider'
            },
            {
                label: 'Pest: Test Group',
                snippet: new vscode.SnippetString(
                    "describe('${1:Group Name}', function () {\n" +
                    "    it('${2:test description}', function () {\n" +
                    "        ${3:// test code}\n" +
                    "    });\n" +
                    "});"
                ),
                documentation: 'Pest test group'
            },
            {
                label: 'Pest: Before Each',
                snippet: new vscode.SnippetString(
                    "beforeEach(function () {\n" +
                    "    ${1:// setup code}\n" +
                    "});"
                ),
                documentation: 'Pest before each hook'
            },
            {
                label: 'Pest: After Each',
                snippet: new vscode.SnippetString(
                    "afterEach(function () {\n" +
                    "    ${1:// cleanup code}\n" +
                    "});"
                ),
                documentation: 'Pest after each hook'
            },
            {
                label: 'Pest: Expect Assertion',
                snippet: new vscode.SnippetString(
                    "expect(${1:value})->toBe(${2:expected});"
                ),
                documentation: 'Pest expect assertion'
            },
            {
                label: 'Pest: Expect True',
                snippet: new vscode.SnippetString(
                    "expect(${1:value})->toBeTrue();"
                ),
                documentation: 'Pest expect true assertion'
            },
            {
                label: 'Pest: Expect False',
                snippet: new vscode.SnippetString(
                    "expect(${1:value})->toBeFalse();"
                ),
                documentation: 'Pest expect false assertion'
            },
            {
                label: 'Pest: Expect Null',
                snippet: new vscode.SnippetString(
                    "expect(${1:value})->toBeNull();"
                ),
                documentation: 'Pest expect null assertion'
            },
            {
                label: 'Pest: Expect Array',
                snippet: new vscode.SnippetString(
                    "expect(${1:value})->toBeArray()->toHaveCount(${2:count});"
                ),
                documentation: 'Pest expect array assertion'
            }
        ];
    }

    /**
     * Registers snippets as completion provider
     */
    static registerProvider() {
        return vscode.languages.registerCompletionItemProvider(
            { language: 'php', scheme: 'file' },
            {
                provideCompletionItems(document, position) {
                    const linePrefix = document.lineAt(position).text.substr(0, position.character);
                    
                    // Only show snippets when typing 'test' or 'it' or 'expect'
                    if (!linePrefix.match(/\b(test|it|expect|describe|beforeEach|afterEach)\b$/i)) {
                        return [];
                    }

                    const snippets = TestSnippets.getSnippets();
                    return snippets.map(snippet => {
                        const item = new vscode.CompletionItem(
                            snippet.label,
                            vscode.CompletionItemKind.Snippet
                        );
                        item.insertText = snippet.snippet;
                        item.documentation = new vscode.MarkdownString(snippet.documentation);
                        return item;
                    });
                }
            },
            't', 'i', 'e', 'd', 'b', 'a' // Trigger characters
        );
    }
}

module.exports = TestSnippets;

