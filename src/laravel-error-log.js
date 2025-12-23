const vscode = require('vscode');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

/**
 * Laravel Error Log Monitor - Monitors PHP error logs with Laravel path mapping
 */
class LaravelErrorLogMonitor {
    constructor() {
        this.outputChannel = null;
        this.tailProcess = null;
        this.config = vscode.workspace.getConfiguration('better-pest.resolver');
    }

    /**
     * Start monitoring error log
     */
    startMonitoring() {
        const logFile = this.config.get('phpLogFile');
        if (!logFile) {
            vscode.window.showWarningMessage('PHP error log file not configured. Set better-pest.resolver.phpLogFile');
            return;
        }

        if (!fs.existsSync(logFile)) {
            vscode.window.showWarningMessage(`Error log file not found: ${logFile}`);
            return;
        }

        // Create output channel
        if (!this.outputChannel) {
            this.outputChannel = vscode.window.createOutputChannel('PHP Error Log');
        }
        this.outputChannel.show();
        this.outputChannel.clear();
        this.outputChannel.appendLine('Monitoring PHP error log...');
        this.outputChannel.appendLine(`File: ${logFile}`);
        this.outputChannel.appendLine('');

        // Start tailing the log file
        this.tailProcess = spawn('tail', ['-f', logFile]);

        this.tailProcess.stdout.on('data', (data) => {
            const lines = data.toString().split('\n');
            for (const line of lines) {
                if (line.trim()) {
                    this.processLogLine(line);
                }
            }
        });

        this.tailProcess.stderr.on('data', (data) => {
            this.outputChannel.appendLine(`Error: ${data.toString()}`);
        });

        this.tailProcess.on('close', (code) => {
            this.outputChannel.appendLine(`\nMonitoring stopped (code: ${code})`);
        });

        vscode.window.showInformationMessage('PHP error log monitoring started');
    }

    /**
     * Stop monitoring
     */
    stopMonitoring() {
        if (this.tailProcess) {
            this.tailProcess.kill();
            this.tailProcess = null;
            if (this.outputChannel) {
                this.outputChannel.appendLine('\nMonitoring stopped by user');
            }
            vscode.window.showInformationMessage('PHP error log monitoring stopped');
        }
    }

    /**
     * Process a log line and extract error information
     */
    processLogLine(line) {
        // Laravel error log format: [timestamp] local.ERROR: message {"file":"path","line":123}
        const laravelMatch = line.match(/\[([^\]]+)\]\s+([^.]+)\.(ERROR|CRITICAL|WARNING):\s+(.+?)(?:\s+\{"file":"([^"]+)","line":(\d+)\})?/);
        
        if (laravelMatch) {
            const [, timestamp, environment, level, message, file, lineNum] = laravelMatch;
            
            this.outputChannel.appendLine(`[${timestamp}] ${level}: ${message}`);
            
            if (file && lineNum) {
                const mappedPath = this.mapPath(file);
                const fileLink = this.createFileLink(mappedPath, parseInt(lineNum));
                this.outputChannel.appendLine(`  ${fileLink}`);
                
                // Show notification for fatal errors
                if (level === 'ERROR' || level === 'CRITICAL') {
                    this.showErrorNotification(message, mappedPath, parseInt(lineNum));
                }
            }
        } else {
            // Standard PHP error format
            const phpMatch = line.match(/PHP\s+(Fatal error|Parse error|Warning|Notice):\s+(.+?)\s+in\s+(.+?)\s+on\s+line\s+(\d+)/i);
            
            if (phpMatch) {
                const [, errorType, message, file, lineNum] = phpMatch;
                const mappedPath = this.mapPath(file);
                const fileLink = this.createFileLink(mappedPath, parseInt(lineNum));
                
                this.outputChannel.appendLine(`${errorType}: ${message}`);
                this.outputChannel.appendLine(`  ${fileLink}`);
                
                if (errorType.toLowerCase().includes('fatal') || errorType.toLowerCase().includes('parse')) {
                    this.showErrorNotification(message, mappedPath, parseInt(lineNum));
                }
            } else {
                // Just append the line as-is
                this.outputChannel.appendLine(line);
            }
        }
    }

    /**
     * Map remote path to local path (for Docker/Vagrant)
     */
    mapPath(filePath) {
        const remotePath = this.config.get('phpLogFilePathRemote');
        const localPath = this.config.get('phpLogFilePathLocal');
        
        if (remotePath && localPath && filePath.startsWith(remotePath)) {
            return filePath.replace(remotePath, localPath);
        }
        
        return filePath;
    }

    /**
     * Create clickable file link
     */
    createFileLink(filePath, lineNum) {
        const separator = this.config.get('lineNumberSeparator', '#');
        const addProtocol = this.config.get('addProtocolToLog', true);
        
        let link = filePath;
        if (addProtocol && !link.startsWith('file://')) {
            link = `file://${link}`;
        }
        
        return `${link}${separator}${lineNum}`;
    }

    /**
     * Show error notification
     */
    async showErrorNotification(message, filePath, lineNum) {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (!workspaceFolders || workspaceFolders.length === 0) {
            return;
        }

        const workspaceRoot = workspaceFolders[0].uri.fsPath;
        const fullPath = path.isAbsolute(filePath) ? filePath : path.join(workspaceRoot, filePath);
        
        if (fs.existsSync(fullPath)) {
            const fileName = path.basename(fullPath);
            const action = await vscode.window.showErrorMessage(
                `PHP Error: ${message.substring(0, 100)}`,
                'Open File'
            );

            if (action === 'Open File') {
                const document = await vscode.workspace.openTextDocument(fullPath);
                const editor = await vscode.window.showTextDocument(document);
                const position = new vscode.Position(lineNum - 1, 0);
                editor.selection = new vscode.Selection(position, position);
                editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
            }
        }
    }

    /**
     * Clear error log channel
     */
    clearChannel() {
        if (this.outputChannel) {
            this.outputChannel.clear();
        }
    }

    /**
     * Dispose resources
     */
    dispose() {
        this.stopMonitoring();
        if (this.outputChannel) {
            this.outputChannel.dispose();
            this.outputChannel = null;
        }
    }
}

module.exports = LaravelErrorLogMonitor;

