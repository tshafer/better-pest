const vscode = require('vscode');
const path = require('path');
const fs = require('fs');

/**
 * Detects Laravel test types and project structure
 */
class LaravelTestDetector {
    /**
     * Check if current workspace is a Laravel project
     * @returns {boolean}
     */
    static isLaravelProject() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return false;
        }

        const rootPath = workspaceFolders[0].uri.fsPath;
        
        // Check for Laravel indicators
        const laravelIndicators = [
            'artisan',
            'composer.json',
            'app/Http',
            'routes',
            'config/app.php'
        ];

        return laravelIndicators.some(indicator => {
            const fullPath = path.join(rootPath, indicator);
            return fs.existsSync(fullPath);
        });
    }

    /**
     * Detect test type from file path
     * @param {string} filePath - Path to test file
     * @returns {string} 'feature', 'unit', or 'unknown'
     */
    static detectTestType(filePath) {
        if (!filePath) {
            return 'unknown';
        }

        const normalizedPath = filePath.replace(/\\/g, '/');
        
        if (normalizedPath.includes('/tests/Feature/') || normalizedPath.includes('/tests/Feature\\')) {
            return 'feature';
        }
        
        if (normalizedPath.includes('/tests/Unit/') || normalizedPath.includes('/tests/Unit\\')) {
            return 'unit';
        }

        // Check file content for Laravel test patterns
        try {
            if (fs.existsSync(filePath)) {
                const content = fs.readFileSync(filePath, 'utf8');
                
                // Feature test indicators
                if (content.includes('use Tests\\TestCase') ||
                    content.includes('RefreshDatabase') ||
                    content.includes('$this->get') ||
                    content.includes('$this->post') ||
                    content.includes('$this->actingAs')) {
                    return 'feature';
                }
                
                // Unit test indicators (no database, no HTTP)
                if (!content.includes('RefreshDatabase') &&
                    !content.includes('$this->get') &&
                    !content.includes('$this->post') &&
                    content.includes('it(') || content.includes('test(')) {
                    return 'unit';
                }
            }
        } catch (error) {
            console.warn('Error detecting test type:', error);
        }

        return 'unknown';
    }

    /**
     * Get Laravel component type from file path
     * @param {string} filePath - Path to source file
     * @returns {string} Component type (Model, Controller, etc.)
     */
    static detectComponentType(filePath) {
        if (!filePath) {
            return 'unknown';
        }

        const normalizedPath = filePath.replace(/\\/g, '/');
        
        if (normalizedPath.includes('/app/Models/') || normalizedPath.includes('/Models/')) {
            return 'Model';
        }
        
        if (normalizedPath.includes('/app/Http/Controllers/') || normalizedPath.includes('/Controllers/')) {
            return 'Controller';
        }
        
        if (normalizedPath.includes('/app/Http/Requests/') || normalizedPath.includes('/Requests/')) {
            return 'Request';
        }
        
        if (normalizedPath.includes('/app/Http/Middleware/') || normalizedPath.includes('/Middleware/')) {
            return 'Middleware';
        }
        
        if (normalizedPath.includes('/app/Jobs/') || normalizedPath.includes('/Jobs/')) {
            return 'Job';
        }
        
        if (normalizedPath.includes('/app/Events/') || normalizedPath.includes('/Events/')) {
            return 'Event';
        }
        
        if (normalizedPath.includes('/app/Listeners/') || normalizedPath.includes('/Listeners/')) {
            return 'Listener';
        }
        
        if (normalizedPath.includes('/app/Mail/') || normalizedPath.includes('/Mail/')) {
            return 'Mail';
        }
        
        if (normalizedPath.includes('/app/Notifications/') || normalizedPath.includes('/Notifications/')) {
            return 'Notification';
        }
        
        if (normalizedPath.includes('/app/Services/') || normalizedPath.includes('/Services/')) {
            return 'Service';
        }
        
        if (normalizedPath.includes('/app/Actions/') || normalizedPath.includes('/Actions/')) {
            return 'Action';
        }

        return 'unknown';
    }

    /**
     * Get appropriate test directory for Laravel
     * @param {string} sourceFilePath - Path to source file
     * @param {string} testType - 'feature' or 'unit'
     * @returns {string} Test directory path
     */
    static getTestDirectory(sourceFilePath, testType = 'feature') {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return null;
        }

        const rootPath = workspaceFolders[0].uri.fsPath;
        const componentType = this.detectComponentType(sourceFilePath);
        
        // Laravel standard structure
        if (testType === 'feature') {
            return path.join(rootPath, 'tests', 'Feature');
        } else if (testType === 'unit') {
            return path.join(rootPath, 'tests', 'Unit');
        }

        // Fallback to tests directory
        return path.join(rootPath, 'tests');
    }

    /**
     * Get test file name for Laravel component
     * @param {string} sourceFilePath - Path to source file
     * @param {string} testType - 'feature' or 'unit'
     * @returns {string} Test file name
     */
    static getTestFileName(sourceFilePath, testType = 'feature') {
        const componentType = this.detectComponentType(sourceFilePath);
        const sourceFileName = path.basename(sourceFilePath, path.extname(sourceFilePath));
        
        // Laravel naming convention
        if (componentType === 'Controller') {
            return `${sourceFileName}Test.php`;
        } else if (componentType === 'Model') {
            return `${sourceFileName}Test.php`;
        } else {
            return `${sourceFileName}Test.php`;
        }
    }

    /**
     * Get all test files grouped by type
     * @returns {Promise<Object>} Object with 'feature' and 'unit' arrays
     */
    static async getTestsByType() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return { feature: [], unit: [] };
        }

        const rootPath = workspaceFolders[0].uri.fsPath;
        const testsDir = path.join(rootPath, 'tests');
        
        if (!fs.existsSync(testsDir)) {
            return { feature: [], unit: [] };
        }

        const feature = [];
        const unit = [];

        // Find Feature tests
        const featureDir = path.join(testsDir, 'Feature');
        if (fs.existsSync(featureDir)) {
            const featureFiles = await this.findTestFiles(featureDir);
            feature.push(...featureFiles);
        }

        // Find Unit tests
        const unitDir = path.join(testsDir, 'Unit');
        if (fs.existsSync(unitDir)) {
            const unitFiles = await this.findTestFiles(unitDir);
            unit.push(...unitFiles);
        }

        return { feature, unit };
    }

    /**
     * Find test files in directory
     * @param {string} dir - Directory to search
     * @returns {Promise<Array<string>>} Array of test file paths
     */
    static async findTestFiles(dir) {
        const files = [];
        
        try {
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                
                if (entry.isDirectory()) {
                    const subFiles = await this.findTestFiles(fullPath);
                    files.push(...subFiles);
                } else if (entry.isFile() && entry.name.endsWith('Test.php')) {
                    files.push(fullPath);
                }
            }
        } catch (error) {
            console.warn('Error finding test files:', error);
        }
        
        return files;
    }

    /**
     * Get tests grouped by Laravel component
     * @returns {Promise<Object>} Object with component types as keys
     */
    static async getTestsByComponent() {
        const { feature, unit } = await this.getTestsByType();
        const allTests = [...feature, ...unit];
        
        const byComponent = {};
        
        for (const testPath of allTests) {
            // Try to infer component from test file name or content
            const component = this.inferComponentFromTest(testPath);
            
            if (!byComponent[component]) {
                byComponent[component] = [];
            }
            
            byComponent[component].push(testPath);
        }
        
        return byComponent;
    }

    /**
     * Infer component type from test file
     * @param {string} testPath - Path to test file
     * @returns {string} Component type
     */
    static inferComponentFromTest(testPath) {
        const fileName = path.basename(testPath, '.php');
        
        // Remove 'Test' suffix
        const baseName = fileName.replace(/Test$/, '');
        
        // Check file content
        try {
            const content = fs.readFileSync(testPath, 'utf8');
            
            // Look for model references
            if (content.match(/User::|Product::|Order::/)) {
                return 'Model';
            }
            
            // Look for controller references
            if (content.match(/Controller|->get\(|->post\(/)) {
                return 'Controller';
            }
            
            // Look for API endpoints
            if (content.match(/\/api\//)) {
                return 'API';
            }
        } catch (error) {
            // Ignore
        }
        
        return 'Other';
    }
}

module.exports = LaravelTestDetector;

