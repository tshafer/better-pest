const findUp = require('find-up');
const vscode = require('vscode');
const path = require('path');

/**
 * Base class for running Pest PHP tests
 * Handles command generation, file detection, and test method filtering
 */
module.exports = class PestCommand {
    constructor(options) {
        this.runFullSuite = options !== undefined
            ? options.runFullSuite
            : false;

        this.runFile = options !== undefined
            ? options.runFile
            : false;

        this.lastOutput;
    }

    get output() {
        if (this.lastOutput) {
            return this.lastOutput;
        }

        const binary = this.binary;
        if (!binary) {
            this.lastOutput = '';
            return this.lastOutput;
        }

        let suiteSuffix = vscode.workspace.getConfiguration('better-pest').get('suiteSuffix');
        suiteSuffix = suiteSuffix ? ' '.concat(suiteSuffix) : '';

        if (this.runFullSuite) {
            this.lastOutput = `${binary}${suiteSuffix}${this.suffix}`;
        } else if (this.runFile) {
            const file = this.file;
            if (!file) {
                this.lastOutput = '';
                return this.lastOutput;
            }
            this.lastOutput = `${binary} ${file}${this.configuration}${this.suffix}`;
        } else {
            const file = this.file;
            if (!file) {
                this.lastOutput = '';
                return this.lastOutput;
            }
            this.lastOutput = `${binary} ${file}${this.filter}${this.configuration}${this.suffix}`;
        }

        return this.lastOutput;
    }

    get file() {
        if (!vscode.window.activeTextEditor) {
            return '';
        }
        return this._normalizePath(vscode.window.activeTextEditor.document.fileName);
    }

    get filter() {
        return this.method ? ` --filter /${this.method}/` : '';
    }

    get configuration() {
        let configFilepath = vscode.workspace.getConfiguration('better-pest').get('xmlConfigFilepath');
        if (configFilepath !== null) {
            return ` --configuration ${configFilepath}`;
        }
        return this.subDirectory
            ? ` --configuration ${this._normalizePath(path.join(this.subDirectory, 'phpunit.xml'))}`
            : '';
    }

    get suffix() {
        let suffix = vscode.workspace.getConfiguration('better-pest').get('commandSuffix');

        return suffix ? ' ' + suffix : ''; // Add a space before the suffix.
    }

    get windowsSuffix() {
        return process.platform === "win32"
            ? '.bat'
            : '';
    }

    get binary() {
        if (vscode.workspace.getConfiguration('better-pest').get('pestBinary')) {
            return vscode.workspace.getConfiguration('better-pest').get('pestBinary')
        }

        const workspaceRoot = this._getWorkspaceRoot();
        if (!workspaceRoot) {
            return '';
        }

        return this.subDirectory
            ? this._normalizePath(path.join(this.subDirectory, 'vendor', 'bin', 'pest'+this.windowsSuffix))
            : this._normalizePath(path.join(workspaceRoot, 'vendor', 'bin', 'pest'+this.windowsSuffix));
    }

    get subDirectory() {
        if (!vscode.window.activeTextEditor) {
            return null;
        }

        // find the closest phpunit.xml file in the project (for projects with multiple "vendor/bin/phpunit"s).
        let phpunitDotXml = findUp.sync(['phpunit.xml', 'phpunit.xml.dist'], { cwd: vscode.window.activeTextEditor.document.fileName });

        if (!phpunitDotXml) {
            return null;
        }

        const workspaceRoot = this._getWorkspaceRoot();
        if (!workspaceRoot) {
            return null;
        }

        return path.dirname(phpunitDotXml) !== workspaceRoot
            ? path.dirname(phpunitDotXml)
            : null;
    }

    get method() {
        if (!vscode.window.activeTextEditor) {
            return undefined;
        }

        let line = vscode.window.activeTextEditor.selection.active.line;
        let method;

        while (line > 0) {
            const lineText = vscode.window.activeTextEditor.document.lineAt(line).text;
            const match = lineText.match(/^\s*(?:it|test)\(([^,)]+)/m);
            if (match) {
                method = match[1];
                break;
            }
            line = line - 1;
        }

        return method;
    }

    _normalizePath(path) {
        if (!path) {
            return '';
        }
        return path
            .replace(/\\/g, '/') // Convert backslashes from windows paths to forward slashes, otherwise the shell will ignore them.
            .replace(/ /g, '\\ '); // Escape spaces.
    }

    /**
     * Gets the workspace root path using the modern API
     * Falls back to deprecated rootPath for backwards compatibility
     * @returns {string|undefined} The workspace root path or undefined if not available
     * @private
     */
    _getWorkspaceRoot() {
        // Use the modern API instead of deprecated rootPath
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders && workspaceFolders.length > 0) {
            return workspaceFolders[0].uri.fsPath;
        }
        // Fallback to deprecated API for backwards compatibility
        return vscode.workspace.rootPath;
    }
}
