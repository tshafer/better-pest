const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const LaravelTestDetector = require('./laravel-test-detector');

/**
 * Generates Laravel-specific test files (Feature and Unit tests)
 */
class LaravelTestGenerator {
    /**
     * Generate a Laravel test file
     * @param {string} sourceFilePath - Path to source file
     * @param {string} testType - 'feature' or 'unit'
     * @returns {Promise<string>} Path to generated test file
     */
    static async generateLaravelTest(sourceFilePath, testType = 'feature') {
        try {
            if (!LaravelTestDetector.isLaravelProject()) {
                throw new Error('Not a Laravel project');
            }

            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                throw new Error('No workspace folder found');
            }

            const workspaceRoot = workspaceFolders[0].uri.fsPath;
            const componentType = LaravelTestDetector.detectComponentType(sourceFilePath);
            const sourceFileName = path.basename(sourceFilePath, path.extname(sourceFilePath));
            
            // Get test directory based on type
            const testDir = LaravelTestDetector.getTestDirectory(sourceFilePath, testType);
            if (!testDir) {
                throw new Error('Could not determine test directory');
            }

            // Ensure test directory exists
            if (!fs.existsSync(testDir)) {
                fs.mkdirSync(testDir, { recursive: true });
            }

            const testFileName = LaravelTestDetector.getTestFileName(sourceFilePath, testType);
            const testFilePath = path.join(testDir, testFileName);

            // Check if test file already exists
            if (fs.existsSync(testFilePath)) {
                throw new Error(`Test file already exists: ${testFilePath}`);
            }

            // Generate test content based on type
            const testContent = testType === 'feature' 
                ? this.generateFeatureTest(sourceFileName, componentType, sourceFilePath)
                : this.generateUnitTest(sourceFileName, componentType, sourceFilePath);

            // Write test file
            fs.writeFileSync(testFilePath, testContent, 'utf8');

            return testFilePath;
        } catch (error) {
            throw new Error(`Failed to generate Laravel test: ${error.message}`);
        }
    }

    /**
     * Generate Feature test content
     */
    static generateFeatureTest(className, componentType, sourceFilePath) {
        const namespace = this.extractNamespace(sourceFilePath);
        const useStatements = this.generateLaravelUseStatements(componentType);
        
        let testContent = `<?php

use Tests\\TestCase;
use Illuminate\\Foundation\\Testing\\RefreshDatabase;

uses(RefreshDatabase::class);

`;

        // Generate test cases based on component type
        if (componentType === 'Controller') {
            testContent += this.generateControllerTests(className);
        } else if (componentType === 'Model') {
            testContent += this.generateModelFeatureTests(className);
        } else {
            testContent += this.generateGenericFeatureTest(className);
        }

        return testContent;
    }

    /**
     * Generate Unit test content
     */
    static generateUnitTest(className, componentType, sourceFilePath) {
        const namespace = this.extractNamespace(sourceFilePath);
        const useStatements = this.generateLaravelUseStatements(componentType);
        
        let testContent = `<?php

`;

        if (componentType === 'Model') {
            testContent += this.generateModelUnitTests(className);
        } else if (componentType === 'Service' || componentType === 'Action') {
            testContent += this.generateServiceTests(className);
        } else {
            testContent += this.generateGenericUnitTest(className);
        }

        return testContent;
    }

    /**
     * Generate controller test cases
     */
    static generateControllerTests(className) {
        return `it('can display index page', function () {
    \$user = User::factory()->create();
    
    \$response = \$this->actingAs(\$user)
        ->get(route('` + '${1:route.name}' + `'));
    
    \$response->assertStatus(200);
});

it('can store a new resource', function () {
    \$user = User::factory()->create();
    
    \$response = \$this->actingAs(\$user)
        ->post(route('` + '${2:route.store}' + `'), [
            ` + '${3:// data}' + `
        ]);
    
    \$response->assertRedirect();
    \$this->assertDatabaseHas('` + '${4:table}' + `', [
        ` + '${5:// conditions}' + `
    ]);
});

it('can update a resource', function () {
    \$user = User::factory()->create();
    \$` + '${6:resource}' + ` = ` + '${7:Resource}' + `::factory()->create();
    
    \$response = \$this->actingAs(\$user)
        ->put(route('` + '${8:route.update}' + `', \$` + '${6:resource}' + `), [
            ` + '${9:// data}' + `
        ]);
    
    \$response->assertRedirect();
});

it('can delete a resource', function () {
    \$user = User::factory()->create();
    \$` + '${10:resource}' + ` = ` + '${11:Resource}' + `::factory()->create();
    
    \$response = \$this->actingAs(\$user)
        ->delete(route('` + '${12:route.destroy}' + `', \$` + '${10:resource}' + `));
    
    \$response->assertRedirect();
    \$this->assertDatabaseMissing('` + '${13:table}' + `', [
        'id' => \$` + '${10:resource}' + `->id
    ]);
});
`;
    }

    /**
     * Generate model feature tests
     */
    static generateModelFeatureTests(className) {
        return `it('can create a ` + '${1:model}' + `', function () {
    \$` + '${2:model}' + ` = ` + '${3:Model}' + `::factory()->create([
        ` + '${4:// attributes}' + `
    ]);
    
    \$this->assertModelExists(\$` + '${2:model}' + `);
});

it('can update a ` + '${1:model}' + `', function () {
    \$` + '${2:model}' + ` = ` + '${3:Model}' + `::factory()->create();
    
    \$` + '${2:model}' + `->update([
        ` + '${5:// attributes}' + `
    ]);
    
    \$this->assertDatabaseHas('` + '${6:table}' + `', [
        'id' => \$` + '${2:model}' + `->id,
        ` + '${7:// conditions}' + `
    ]);
});

it('can delete a ` + '${1:model}' + `', function () {
    \$` + '${2:model}' + ` = ` + '${3:Model}' + `::factory()->create();
    
    \$` + '${2:model}' + `->delete();
    
    \$this->assertDatabaseMissing('` + '${6:table}' + `', [
        'id' => \$` + '${2:model}' + `->id
    ]);
});
`;
    }

    /**
     * Generate model unit tests
     */
    static generateModelUnitTests(className) {
        return `it('has correct fillable attributes', function () {
    \$` + '${1:model}' + ` = new ` + '${2:Model}' + `();
    
    expect(\$` + '${1:model}' + `->getFillable())->toBeArray();
});

it('has correct relationships', function () {
    \$` + '${1:model}' + ` = ` + '${2:Model}' + `::factory()->create();
    
    ` + '${3:// test relationships}' + `
});

it('has correct casts', function () {
    \$` + '${1:model}' + ` = ` + '${2:Model}' + `::factory()->create();
    
    expect(\$` + '${1:model}' + `->getCasts())->toBeArray();
});
`;
    }

    /**
     * Generate service/action tests
     */
    static generateServiceTests(className) {
        return `it('can execute ` + '${1:method}' + `', function () {
    ` + '${2:// Arrange}' + `
    
    ` + '${3:// Act}' + `
    
    ` + '${4:// Assert}' + `
    expect(` + '${5:result}' + `)->toBe(` + '${6:expected}' + `);
});

it('handles errors correctly', function () {
    ` + '${7:// Arrange}' + `
    
    ` + '${8:// Act & Assert}' + `
    expect(fn() => ` + '${9:code}' + `)->toThrow(` + '${10:Exception}' + `::class);
});
`;
    }

    /**
     * Generate generic feature test
     */
    static generateGenericFeatureTest(className) {
        return `it('can perform ` + '${1:action}' + `', function () {
    \$user = User::factory()->create();
    
    \$response = \$this->actingAs(\$user)
        ->get('` + '${2:/endpoint}' + `');
    
    \$response->assertStatus(200);
});
`;
    }

    /**
     * Generate generic unit test
     */
    static generateGenericUnitTest(className) {
        return `it('can ` + '${1:perform action}' + `', function () {
    ` + '${2:// Arrange}' + `
    
    ` + '${3:// Act}' + `
    
    ` + '${4:// Assert}' + `
    expect(` + '${5:result}' + `)->toBe(` + '${6:expected}' + `);
});
`;
    }

    /**
     * Generate Laravel use statements
     */
    static generateLaravelUseStatements(componentType) {
        const uses = ['use Tests\\TestCase;'];
        
        if (componentType === 'Controller' || componentType === 'Model') {
            uses.push('use Illuminate\\Foundation\\Testing\\RefreshDatabase;');
        }
        
        return uses.join('\n');
    }

    /**
     * Extract namespace from file
     */
    static extractNamespace(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const match = content.match(/namespace\s+([^;]+);/);
            return match ? match[1].trim() : null;
        } catch (error) {
            return null;
        }
    }
}

module.exports = LaravelTestGenerator;

