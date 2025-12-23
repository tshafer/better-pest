const vscode = require('vscode');

/**
 * Laravel-specific test snippets for Pest
 */
class LaravelSnippets {
    /**
     * Gets Laravel-specific test snippets
     */
    static getSnippets() {
        return [
            // HTTP Testing
            {
                label: 'Laravel: HTTP GET Request',
                snippet: new vscode.SnippetString(
                    "it('${1:description}', function () {\n" +
                    "    \$response = \$this->get('${2:/api/endpoint}');\n" +
                    "    \n" +
                    "    \$response->assertStatus(${3:200});\n" +
                    "});"
                ),
                documentation: 'Laravel HTTP GET request test'
            },
            {
                label: 'Laravel: HTTP POST Request',
                snippet: new vscode.SnippetString(
                    "it('${1:description}', function () {\n" +
                    "    \$response = \$this->post('${2:/api/endpoint}', [\n" +
                    "        ${3:// data}\n" +
                    "    ]);\n" +
                    "    \n" +
                    "    \$response->assertStatus(${4:201});\n" +
                    "});"
                ),
                documentation: 'Laravel HTTP POST request test'
            },
            {
                label: 'Laravel: HTTP PUT Request',
                snippet: new vscode.SnippetString(
                    "it('${1:description}', function () {\n" +
                    "    \$response = \$this->put('${2:/api/endpoint}', [\n" +
                    "        ${3:// data}\n" +
                    "    ]);\n" +
                    "    \n" +
                    "    \$response->assertStatus(${4:200});\n" +
                    "});"
                ),
                documentation: 'Laravel HTTP PUT request test'
            },
            {
                label: 'Laravel: HTTP DELETE Request',
                snippet: new vscode.SnippetString(
                    "it('${1:description}', function () {\n" +
                    "    \$response = \$this->delete('${2:/api/endpoint}');\n" +
                    "    \n" +
                    "    \$response->assertStatus(${3:204});\n" +
                    "});"
                ),
                documentation: 'Laravel HTTP DELETE request test'
            },
            {
                label: 'Laravel: Assert JSON Response',
                snippet: new vscode.SnippetString(
                    "\$response->assertJson([\n" +
                    "    ${1:// expected json structure}\n" +
                    "]);"
                ),
                documentation: 'Assert JSON response structure'
            },
            {
                label: 'Laravel: Assert JSON Path',
                snippet: new vscode.SnippetString(
                    "\$response->assertJsonPath('${1:path}', ${2:expected});"
                ),
                documentation: 'Assert specific JSON path value'
            },
            {
                label: 'Laravel: Assert JSON Fragment',
                snippet: new vscode.SnippetString(
                    "\$response->assertJsonFragment([\n" +
                    "    ${1:// fragment}\n" +
                    "]);"
                ),
                documentation: 'Assert JSON fragment exists'
            },
            {
                label: 'Laravel: Assert Redirect',
                snippet: new vscode.SnippetString(
                    "\$response->assertRedirect('${1:/path}');"
                ),
                documentation: 'Assert redirect response'
            },
            {
                label: 'Laravel: Assert View',
                snippet: new vscode.SnippetString(
                    "\$response->assertViewIs('${1:view.name}');"
                ),
                documentation: 'Assert view name'
            },
            {
                label: 'Laravel: Assert View Has',
                snippet: new vscode.SnippetString(
                    "\$response->assertViewHas('${1:key}', ${2:value});"
                ),
                documentation: 'Assert view has data'
            },
            
            // Database Testing
            {
                label: 'Laravel: Assert Database Has',
                snippet: new vscode.SnippetString(
                    "\$this->assertDatabaseHas('${1:table}', [\n" +
                    "    ${2:// conditions}\n" +
                    "]);"
                ),
                documentation: 'Assert database has record'
            },
            {
                label: 'Laravel: Assert Database Missing',
                snippet: new vscode.SnippetString(
                    "\$this->assertDatabaseMissing('${1:table}', [\n" +
                    "    ${2:// conditions}\n" +
                    "]);"
                ),
                documentation: 'Assert database missing record'
            },
            {
                label: 'Laravel: Assert Database Count',
                snippet: new vscode.SnippetString(
                    "\$this->assertDatabaseCount('${1:table}', ${2:count});"
                ),
                documentation: 'Assert database table count'
            },
            {
                label: 'Laravel: Assert Model Exists',
                snippet: new vscode.SnippetString(
                    "\$this->assertModelExists(${1:\\$model});"
                ),
                documentation: 'Assert model exists in database'
            },
            {
                label: 'Laravel: Assert Soft Deleted',
                snippet: new vscode.SnippetString(
                    "\$this->assertSoftDeleted('${1:table}', [\n" +
                    "    ${2:// conditions}\n" +
                    "]);"
                ),
                documentation: 'Assert soft deleted record'
            },
            
            // Factories
            {
                label: 'Laravel: Create Factory',
                snippet: new vscode.SnippetString(
                    "\$user = ${1:User}::factory()->create();"
                ),
                documentation: 'Create model using factory'
            },
            {
                label: 'Laravel: Create Factory with Attributes',
                snippet: new vscode.SnippetString(
                    "\$user = ${1:User}::factory()->create([\n" +
                    "    ${2:// attributes}\n" +
                    "]);"
                ),
                documentation: 'Create model with specific attributes'
            },
            {
                label: 'Laravel: Create Factory State',
                snippet: new vscode.SnippetString(
                    "\$user = ${1:User}::factory()->${2:state}()->create();"
                ),
                documentation: 'Create model with factory state'
            },
            {
                label: 'Laravel: Create Multiple Factory',
                snippet: new vscode.SnippetString(
                    "\$users = ${1:User}::factory()->count(${2:10})->create();"
                ),
                documentation: 'Create multiple models'
            },
            {
                label: 'Laravel: Make Factory (No Save)',
                snippet: new vscode.SnippetString(
                    "\$user = ${1:User}::factory()->make();"
                ),
                documentation: 'Make model without saving'
            },
            
            // Authentication
            {
                label: 'Laravel: Acting As User',
                snippet: new vscode.SnippetString(
                    "\$user = ${1:User}::factory()->create();\n" +
                    "\$this->actingAs(\$user);"
                ),
                documentation: 'Authenticate as user'
            },
            {
                label: 'Laravel: Assert Authenticated',
                snippet: new vscode.SnippetString(
                    "\$this->assertAuthenticated();"
                ),
                documentation: 'Assert user is authenticated'
            },
            {
                label: 'Laravel: Assert Guest',
                snippet: new vscode.SnippetString(
                    "\$this->assertGuest();"
                ),
                documentation: 'Assert user is guest'
            },
            {
                label: 'Laravel: Assert Authenticated As',
                snippet: new vscode.SnippetString(
                    "\$this->assertAuthenticatedAs(\${1:\\$user});"
                ),
                documentation: 'Assert authenticated as specific user'
            },
            
            // Events
            {
                label: 'Laravel: Fake Events',
                snippet: new vscode.SnippetString(
                    "Event::fake();\n" +
                    "\n" +
                    "${1:// test code}\n" +
                    "\n" +
                    "Event::assertDispatched(${2:EventClass}::class);"
                ),
                documentation: 'Fake and assert events'
            },
            {
                label: 'Laravel: Assert Event Dispatched',
                snippet: new vscode.SnippetString(
                    "Event::assertDispatched(${1:EventClass}::class);"
                ),
                documentation: 'Assert event was dispatched'
            },
            {
                label: 'Laravel: Assert Event Not Dispatched',
                snippet: new vscode.SnippetString(
                    "Event::assertNotDispatched(${1:EventClass}::class);"
                ),
                documentation: 'Assert event was not dispatched'
            },
            
            // Mail
            {
                label: 'Laravel: Fake Mail',
                snippet: new vscode.SnippetString(
                    "Mail::fake();\n" +
                    "\n" +
                    "${1:// test code}\n" +
                    "\n" +
                    "Mail::assertSent(${2:MailableClass}::class);"
                ),
                documentation: 'Fake and assert mail'
            },
            {
                label: 'Laravel: Assert Mail Sent',
                snippet: new vscode.SnippetString(
                    "Mail::assertSent(${1:MailableClass}::class);"
                ),
                documentation: 'Assert mail was sent'
            },
            {
                label: 'Laravel: Assert Mail Not Sent',
                snippet: new vscode.SnippetString(
                    "Mail::assertNotSent(${1:MailableClass}::class);"
                ),
                documentation: 'Assert mail was not sent'
            },
            
            // Queue
            {
                label: 'Laravel: Fake Queue',
                snippet: new vscode.SnippetString(
                    "Queue::fake();\n" +
                    "\n" +
                    "${1:// test code}\n" +
                    "\n" +
                    "Queue::assertPushed(${2:JobClass}::class);"
                ),
                documentation: 'Fake and assert queue jobs'
            },
            {
                label: 'Laravel: Assert Job Pushed',
                snippet: new vscode.SnippetString(
                    "Queue::assertPushed(${1:JobClass}::class);"
                ),
                documentation: 'Assert job was pushed'
            },
            {
                label: 'Laravel: Assert Job Not Pushed',
                snippet: new vscode.SnippetString(
                    "Queue::assertNotPushed(${1:JobClass}::class);"
                ),
                documentation: 'Assert job was not pushed'
            },
            
            // Storage
            {
                label: 'Laravel: Fake Storage',
                snippet: new vscode.SnippetString(
                    "Storage::fake('${1:disk}');\n" +
                    "\n" +
                    "${2:// test code}\n" +
                    "\n" +
                    "Storage::disk('${1:disk}')->assertExists('${3:file.jpg}');"
                ),
                documentation: 'Fake storage and assert file exists'
            },
            {
                label: 'Laravel: Assert Storage Exists',
                snippet: new vscode.SnippetString(
                    "Storage::disk('${1:disk}')->assertExists('${2:file.jpg}');"
                ),
                documentation: 'Assert file exists in storage'
            },
            {
                label: 'Laravel: Assert Storage Missing',
                snippet: new vscode.SnippetString(
                    "Storage::disk('${1:disk}')->assertMissing('${2:file.jpg}');"
                ),
                documentation: 'Assert file missing from storage'
            },
            
            // Test Traits
            {
                label: 'Laravel: Uses RefreshDatabase',
                snippet: new vscode.SnippetString(
                    "uses(RefreshDatabase::class);"
                ),
                documentation: 'Use RefreshDatabase trait'
            },
            {
                label: 'Laravel: Uses WithFaker',
                snippet: new vscode.SnippetString(
                    "uses(WithFaker::class);"
                ),
                documentation: 'Use WithFaker trait'
            },
            {
                label: 'Laravel: Uses DatabaseMigrations',
                snippet: new vscode.SnippetString(
                    "uses(DatabaseMigrations::class);"
                ),
                documentation: 'Use DatabaseMigrations trait'
            },
            {
                label: 'Laravel: Uses DatabaseTransactions',
                snippet: new vscode.SnippetString(
                    "uses(DatabaseTransactions::class);"
                ),
                documentation: 'Use DatabaseTransactions trait'
            },
            
            // API Testing
            {
                label: 'Laravel: API Test Structure',
                snippet: new vscode.SnippetString(
                    "it('${1:description}', function () {\n" +
                    "    \$user = User::factory()->create();\n" +
                    "    \n" +
                    "    \$response = \$this->actingAs(\$user)\n" +
                    "        ->getJson('/api/${2:endpoint}');\n" +
                    "    \n" +
                    "    \$response->assertStatus(200)\n" +
                    "        ->assertJsonStructure([\n" +
                    "            ${3:// structure}\n" +
                    "        ]);\n" +
                    "});"
                ),
                documentation: 'Complete API test structure'
            },
            
            // Feature Test Structure
            {
                label: 'Laravel: Feature Test Structure',
                snippet: new vscode.SnippetString(
                    "<?php\n\n" +
                    "use Tests\\TestCase;\n" +
                    "use Illuminate\\Foundation\\Testing\\RefreshDatabase;\n\n" +
                    "uses(RefreshDatabase::class);\n\n" +
                    "it('${1:description}', function () {\n" +
                    "    ${2:// Arrange}\n" +
                    "    \n" +
                    "    ${3:// Act}\n" +
                    "    \n" +
                    "    ${4:// Assert}\n" +
                    "});"
                ),
                documentation: 'Complete Feature test structure'
            },
            
            // Unit Test Structure
            {
                label: 'Laravel: Unit Test Structure',
                snippet: new vscode.SnippetString(
                    "<?php\n\n" +
                    "it('${1:description}', function () {\n" +
                    "    ${2:// Arrange}\n" +
                    "    \n" +
                    "    ${3:// Act}\n" +
                    "    \n" +
                    "    ${4:// Assert}\n" +
                    "});"
                ),
                documentation: 'Complete Unit test structure'
            }
        ];
    }

    /**
     * Registers Laravel snippets as completion provider
     */
    static registerProvider() {
        return vscode.languages.registerCompletionItemProvider(
            { language: 'php', scheme: 'file' },
            {
                provideCompletionItems(document, position) {
                    const linePrefix = document.lineAt(position).text.substr(0, position.character);
                    const text = document.getText();
                    
                    // Check if this is a Laravel project (has Laravel-specific patterns)
                    const isLaravel = text.includes('Illuminate\\') || 
                                     text.includes('use Tests\\TestCase') ||
                                     text.includes('RefreshDatabase') ||
                                     document.fileName.includes('tests/Feature') ||
                                     document.fileName.includes('tests/Unit') ||
                                     document.fileName.includes('laravel');
                    
                    if (!isLaravel) {
                        return [];
                    }
                    
                    // Trigger on various Laravel keywords
                    const triggers = [
                        'assert', 'get', 'post', 'put', 'delete', 'patch',
                        'factory', 'actingAs', 'Event', 'Mail', 'Queue', 'Storage',
                        'assertDatabase', 'assertModel', 'uses', 'RefreshDatabase',
                        'WithFaker', 'DatabaseMigrations', 'DatabaseTransactions'
                    ];
                    
                    const shouldShow = triggers.some(trigger => 
                        linePrefix.toLowerCase().includes(trigger.toLowerCase())
                    ) || linePrefix.trim().length === 0;
                    
                    if (!shouldShow) {
                        return [];
                    }

                    const snippets = LaravelSnippets.getSnippets();
                    return snippets.map(snippet => {
                        const item = new vscode.CompletionItem(
                            snippet.label,
                            vscode.CompletionItemKind.Snippet
                        );
                        item.insertText = snippet.snippet;
                        item.documentation = new vscode.MarkdownString(snippet.documentation);
                        item.detail = 'Laravel Pest Snippet';
                        return item;
                    });
                }
            },
            'a', 'g', 'p', 'd', 'f', 'E', 'M', 'Q', 'S', 'u' // Trigger characters
        );
    }
}

module.exports = LaravelSnippets;

