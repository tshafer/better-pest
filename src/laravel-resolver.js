const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');
const util = require('util');

const execPromise = util.promisify(exec);

/**
 * Laravel PHP Resolver - Handles namespace resolution, imports, and code formatting
 * Inspired by vscode-php-resolver but optimized for Laravel
 */
class LaravelResolver {
    constructor() {
        this.composerJson = null;
        this.psr4Paths = {};
        this.psr0Paths = {};
        this.laravelPaths = {
            models: 'app/Models',
            controllers: 'app/Http/Controllers',
            requests: 'app/Http/Requests',
            middleware: 'app/Http/Middleware',
            jobs: 'app/Jobs',
            events: 'app/Events',
            listeners: 'app/Listeners',
            mail: 'app/Mail',
            notifications: 'app/Notifications',
            policies: 'app/Policies',
            providers: 'app/Providers',
            services: 'app/Services',
            actions: 'app/Actions',
            repositories: 'app/Repositories',
            factories: 'database/factories',
            seeders: 'database/seeders',
            migrations: 'database/migrations'
        };
    }

    /**
     * Initialize resolver by loading composer.json
     */
    async initialize() {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return false;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const composerPath = path.join(workspaceRoot, 'composer.json');

        if (!fs.existsSync(composerPath)) {
            return false;
        }

        try {
            const composerContent = fs.readFileSync(composerPath, 'utf8');
            this.composerJson = JSON.parse(composerContent);
            this.loadPsrPaths();
            return true;
        } catch (error) {
            console.error('Error loading composer.json:', error);
            return false;
        }
    }

    /**
     * Load PSR-4 and PSR-0 paths from composer.json
     */
    loadPsrPaths() {
        if (!this.composerJson) {
            return;
        }

        const autoload = this.composerJson.autoload || {};
        const autoloadDev = this.composerJson['autoload-dev'] || {};

        // PSR-4
        const psr4 = { ...autoload['psr-4'], ...autoloadDev['psr-4'] };
        for (const [namespace, paths] of Object.entries(psr4)) {
            const pathArray = Array.isArray(paths) ? paths : [paths];
            this.psr4Paths[namespace] = pathArray;
        }

        // PSR-0
        const psr0 = { ...autoload['psr-0'], ...autoloadDev['psr-0'] };
        for (const [namespace, paths] of Object.entries(psr0)) {
            const pathArray = Array.isArray(paths) ? paths : [paths];
            this.psr0Paths[namespace] = pathArray;
        }
    }

    /**
     * Generate namespace for current file based on Laravel structure
     */
    async generateNamespace(filePath) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return null;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const relativePath = path.relative(workspaceRoot, filePath);
        const dirPath = path.dirname(relativePath).replace(/\\/g, '/');

        // Check if file is in app directory (Laravel standard)
        if (dirPath.startsWith('app/')) {
            const appRelative = dirPath.replace('app/', '');
            const namespace = `App\\${appRelative.split('/').join('\\')}`;
            return namespace;
        }

        // Try to match PSR-4 paths
        for (const [namespace, paths] of Object.entries(this.psr4Paths)) {
            for (const basePath of paths) {
                const normalizedBase = basePath.replace(/\\/g, '/').replace(/\/$/, '');
                if (dirPath.startsWith(normalizedBase)) {
                    const relative = dirPath.replace(normalizedBase, '').replace(/^\//, '');
                    const namespacePath = relative ? relative.split('/').join('\\') : '';
                    return namespace + (namespacePath ? '\\' + namespacePath : '');
                }
            }
        }

        return null;
    }

    /**
     * Find class file by class name (Laravel-aware)
     */
    async findClassFile(className) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return null;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;

        // Check Laravel-specific paths first
        const laravelClass = await this.findInLaravelPaths(className, workspaceRoot);
        if (laravelClass) {
            return laravelClass;
        }

        // Check PSR-4 paths
        for (const [namespace, paths] of Object.entries(this.psr4Paths)) {
            if (className.startsWith(namespace)) {
                const relativePath = className
                    .replace(namespace, '')
                    .replace(/^\\/, '')
                    .replace(/\\/g, '/');
                
                for (const basePath of paths) {
                    const fullPath = path.join(workspaceRoot, basePath, relativePath + '.php');
                    if (fs.existsSync(fullPath)) {
                        return fullPath;
                    }
                }
            }
        }

        // Check PSR-0 paths
        for (const [namespace, paths] of Object.entries(this.psr0Paths)) {
            if (className.startsWith(namespace)) {
                const relativePath = className
                    .replace(namespace, '')
                    .replace(/^\\/, '')
                    .replace(/\\/g, '/');
                
                for (const basePath of paths) {
                    const fullPath = path.join(workspaceRoot, basePath, relativePath + '.php');
                    if (fs.existsSync(fullPath)) {
                        return fullPath;
                    }
                }
            }
        }

        // Search in vendor directory
        const vendorPath = path.join(workspaceRoot, 'vendor', className.replace(/\\/g, '/') + '.php');
        if (fs.existsSync(vendorPath)) {
            return vendorPath;
        }

        return null;
    }

    /**
     * Find class in Laravel-specific paths
     */
    async findInLaravelPaths(className, workspaceRoot) {
        const classNameOnly = className.split('\\').pop();
        
        // Check common Laravel paths
        for (const [type, basePath] of Object.entries(this.laravelPaths)) {
            const fullPath = path.join(workspaceRoot, basePath, classNameOnly + '.php');
            if (fs.existsSync(fullPath)) {
                // Verify the class name matches
                try {
                    const content = fs.readFileSync(fullPath, 'utf8');
                    if (content.includes(`class ${classNameOnly}`) || 
                        content.includes(`class ${className}`)) {
                        return fullPath;
                    }
                } catch (error) {
                    // Continue searching
                }
            }
        }

        // Search recursively in app directory
        const appPath = path.join(workspaceRoot, 'app');
        if (fs.existsSync(appPath)) {
            const found = await this.searchRecursive(appPath, classNameOnly);
            if (found) {
                return found;
            }
        }

        return null;
    }

    /**
     * Recursively search for class file
     */
    async searchRecursive(dir, className) {
        try {
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            
            for (const entry of entries) {
                const fullPath = path.join(dir, entry.name);
                
                if (entry.isDirectory() && !entry.name.startsWith('.')) {
                    const found = await this.searchRecursive(fullPath, className);
                    if (found) {
                        return found;
                    }
                } else if (entry.isFile() && entry.name === `${className}.php`) {
                    return fullPath;
                }
            }
        } catch (error) {
            // Ignore errors
        }
        
        return null;
    }

    /**
     * Extract namespace from class file
     */
    extractNamespaceFromFile(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            const match = content.match(/namespace\s+([^;]+);/);
            return match ? match[1].trim() : null;
        } catch (error) {
            return null;
        }
    }

    /**
     * Extract class name from file
     */
    extractClassNameFromFile(filePath) {
        try {
            const content = fs.readFileSync(filePath, 'utf8');
            
            // Try to find class, trait, or interface
            const classMatch = content.match(/(?:class|trait|interface)\s+(\w+)/);
            if (classMatch) {
                return classMatch[1];
            }
        } catch (error) {
            return null;
        }
        
        return null;
    }

    /**
     * Import class at cursor position
     */
    async importClass(document, position) {
        const line = document.lineAt(position.line);
        const text = line.text;
        
        // Find class name at cursor
        const wordRange = document.getWordRangeAtPosition(position, /[\w\\]+/);
        if (!wordRange) {
            return null;
        }

        const className = document.getText(wordRange);
        const classFile = await this.findClassFile(className);
        
        if (!classFile) {
            vscode.window.showWarningMessage(`Class not found: ${className}`);
            return null;
        }

        const namespace = this.extractNamespaceFromFile(classFile);
        if (!namespace) {
            vscode.window.showWarningMessage(`No namespace found in: ${classFile}`);
            return null;
        }

        const fullClassName = namespace + '\\' + className.split('\\').pop();
        
        // Add use statement
        await this.addUseStatement(document, fullClassName);
        
        return fullClassName;
    }

    /**
     * Add use statement to file
     */
    async addUseStatement(document, fullClassName) {
        const text = document.getText();
        const lines = text.split('\n');
        
        // Check if already imported
        const useRegex = new RegExp(`^use\\s+${fullClassName.replace(/\\/g, '\\\\')}\\s*;`, 'm');
        if (useRegex.test(text)) {
            vscode.window.showInformationMessage('Class already imported');
            return;
        }

        // Find insertion point (after namespace, before class)
        let insertLine = -1;
        let namespaceLine = -1;
        
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].match(/^\s*namespace\s+/)) {
                namespaceLine = i;
            }
            if (lines[i].match(/^\s*(?:use\s+|class\s+|trait\s+|interface\s+|function\s+)/)) {
                if (lines[i].match(/^\s*use\s+/)) {
                    insertLine = i + 1;
                } else if (insertLine === -1 && namespaceLine !== -1) {
                    insertLine = i;
                    break;
                }
            }
        }

        if (insertLine === -1) {
            insertLine = namespaceLine + 1;
        }

        // Insert use statement
        const useStatement = `use ${fullClassName};`;
        const edit = new vscode.WorkspaceEdit();
        edit.insert(document.uri, new vscode.Position(insertLine, 0), useStatement + '\n');
        
        await vscode.workspace.applyEdit(edit);
        
        // Auto-sort if enabled
        const config = vscode.workspace.getConfiguration('better-pest.resolver');
        if (config.get('autoSort', true)) {
            await this.sortImports(document);
        }
    }

    /**
     * Sort use statements
     */
    async sortImports(document) {
        const text = document.getText();
        const lines = text.split('\n');
        
        const useStatements = [];
        const otherLines = [];
        let inUseBlock = false;
        let useStartIndex = -1;
        let useEndIndex = -1;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const useMatch = line.match(/^\s*(use\s+[^;]+;)/);
            
            if (useMatch) {
                if (!inUseBlock) {
                    inUseBlock = true;
                    useStartIndex = i;
                }
                useStatements.push(useMatch[1].trim());
                useEndIndex = i;
            } else if (inUseBlock && line.trim() === '') {
                // Empty line in use block - keep it
                useEndIndex = i;
            } else {
                if (inUseBlock) {
                    inUseBlock = false;
                }
                if (useStartIndex === -1) {
                    otherLines.push({ line, index: i });
                }
            }
        }

        if (useStatements.length === 0) {
            return;
        }

        // Sort use statements
        const config = vscode.workspace.getConfiguration('better-pest.resolver');
        const sortAlphabetically = config.get('sortAlphabetically', false);
        
        if (sortAlphabetically) {
            useStatements.sort((a, b) => {
                const aName = a.replace(/^use\s+/, '').replace(/;.*$/, '');
                const bName = b.replace(/^use\s+/, '').replace(/;.*$/, '');
                return aName.localeCompare(bName);
            });
        } else {
            // Sort by length (shorter first)
            useStatements.sort((a, b) => a.length - b.length);
        }

        // Group by namespace (Laravel style)
        const grouped = this.groupUseStatements(useStatements);
        
        // Create edit
        const edit = new vscode.WorkspaceEdit();
        const replacement = grouped.join('\n') + '\n';
        
        if (useStartIndex !== -1 && useEndIndex !== -1) {
            const range = new vscode.Range(
                new vscode.Position(useStartIndex, 0),
                new vscode.Position(useEndIndex + 1, 0)
            );
            edit.replace(document.uri, range, replacement);
        }

        await vscode.workspace.applyEdit(edit);
    }

    /**
     * Group use statements by namespace (Laravel style)
     */
    groupUseStatements(statements) {
        const groups = {
            laravel: [],
            app: [],
            vendor: [],
            other: []
        };

        for (const statement of statements) {
            const namespace = statement.replace(/^use\s+/, '').replace(/;.*$/, '').split('\\')[0];
            
            if (namespace === 'Illuminate' || namespace === 'Laravel') {
                groups.laravel.push(statement);
            } else if (namespace === 'App') {
                groups.app.push(statement);
            } else if (namespace.includes('\\') && !namespace.startsWith('App\\')) {
                groups.vendor.push(statement);
            } else {
                groups.other.push(statement);
            }
        }

        const result = [];
        if (groups.laravel.length > 0) {
            result.push(...groups.laravel);
            if (groups.app.length > 0 || groups.vendor.length > 0 || groups.other.length > 0) {
                result.push('');
            }
        }
        if (groups.app.length > 0) {
            result.push(...groups.app);
            if (groups.vendor.length > 0 || groups.other.length > 0) {
                result.push('');
            }
        }
        if (groups.vendor.length > 0) {
            result.push(...groups.vendor);
            if (groups.other.length > 0) {
                result.push('');
            }
        }
        if (groups.other.length > 0) {
            result.push(...groups.other);
        }

        return result;
    }

    /**
     * Run Laravel Pint to format code
     */
    async runPint(filePath = null) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            vscode.window.showErrorMessage('No workspace folder found');
            return;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const config = vscode.workspace.getConfiguration('better-pest.resolver');
        const pintCommand = config.get('pintCommand', 'vendor/bin/pint');
        
        let command = pintCommand;
        if (filePath) {
            const relativePath = path.relative(workspaceRoot, filePath);
            command = `${pintCommand} ${relativePath}`;
        }

        try {
            vscode.window.showInformationMessage('Running Laravel Pint...');
            
            const { stdout, stderr } = await execPromise(command, {
                cwd: workspaceRoot
            });

            if (stderr && !stderr.includes('No syntax errors')) {
                vscode.window.showWarningMessage(`Pint: ${stderr}`);
            } else {
                vscode.window.showInformationMessage('Code formatted successfully!');
                // Reload the document
                if (filePath && vscode.window.activeTextEditor) {
                    await vscode.window.activeTextEditor.document.save();
                }
            }
        } catch (error) {
            vscode.window.showErrorMessage(`Pint error: ${error.message}`);
            console.error('Pint error:', error);
        }
    }

    /**
     * Run Laravel Pint with test option
     */
    async runPintTest(filePath = null) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const config = vscode.workspace.getConfiguration('better-pest.resolver');
        const pintCommand = config.get('pintCommand', 'vendor/bin/pint');
        
        let command = `${pintCommand} --test`;
        if (filePath) {
            const relativePath = path.relative(workspaceRoot, filePath);
            command = `${pintCommand} --test ${relativePath}`;
        }

        try {
            const { stdout, stderr } = await execPromise(command, {
                cwd: workspaceRoot
            });

            if (stdout.includes('would be modified') || stdout.includes('needs formatting')) {
                vscode.window.showWarningMessage('Code needs formatting. Run "Format with Pint" to fix.');
            } else {
                vscode.window.showInformationMessage('Code is properly formatted!');
            }
        } catch (error) {
            // Pint returns non-zero exit code when code needs formatting
            if (error.code === 1) {
                vscode.window.showWarningMessage('Code needs formatting. Run "Format with Pint" to fix.');
            } else {
                vscode.window.showErrorMessage(`Pint test error: ${error.message}`);
            }
        }
    }

    /**
     * Import all unimported classes in file
     */
    async importAllClasses(document) {
        const text = document.getText();
        const lines = text.split('\n');
        const importedClasses = new Set();
        
        // Extract already imported classes
        const useRegex = /^\s*use\s+([^;]+);/gm;
        let match;
        while ((match = useRegex.exec(text)) !== null) {
            importedClasses.add(match[1].trim());
        }

        // Find all class references
        const classReferences = [];
        const classRegex = /\b([A-Z][a-zA-Z0-9_\\]*)\b/g;
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            // Skip use statements, namespace, and comments
            if (line.match(/^\s*(use|namespace|\/\/|\*|#)/)) {
                continue;
            }
            
            let match;
            while ((match = classRegex.exec(line)) !== null) {
                const className = match[1];
                
                // Skip PHP keywords and built-in types
                const skipWords = ['String', 'Int', 'Bool', 'Array', 'Object', 'Float', 'Double', 'Null', 'True', 'False'];
                if (skipWords.includes(className)) {
                    continue;
                }
                
                // Skip if already imported
                if (importedClasses.has(className)) {
                    continue;
                }
                
                // Try to find the class
                const classFile = await this.findClassFile(className);
                if (classFile) {
                    const namespace = this.extractNamespaceFromFile(classFile);
                    if (namespace) {
                        const fullClassName = namespace + '\\' + className.split('\\').pop();
                        if (!importedClasses.has(fullClassName)) {
                            classReferences.push(fullClassName);
                            importedClasses.add(fullClassName);
                        }
                    }
                }
            }
        }

        // Import all found classes
        for (const className of classReferences) {
            await this.addUseStatement(document, className);
        }

        if (classReferences.length > 0) {
            vscode.window.showInformationMessage(`Imported ${classReferences.length} class(es)`);
        } else {
            vscode.window.showInformationMessage('No unimported classes found');
        }
    }
}

module.exports = LaravelResolver;

