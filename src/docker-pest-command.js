const vscode = require('vscode');
const RemotePestCommand = require('./remote-pest-command');

module.exports = class DockerPestCommand extends RemotePestCommand {
    get paths() {
        const dockerPaths = this.config.get("docker.paths");
        if (!dockerPaths || typeof dockerPaths !== 'object') {
            return {};
        }

        const workspaceRoot = this._getWorkspaceRoot();
        let paths = {}; 
        for (const [localPath, remotePath] of Object.entries(dockerPaths)) {
            const expandedPath = workspaceRoot 
                ? localPath.replace('${workspaceFolder}', workspaceRoot)
                : localPath;
            paths[expandedPath] = remotePath; 
        }
        return paths;
    }

    _getWorkspaceRoot() {
        // Use the modern API instead of deprecated rootPath
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders && workspaceFolders.length > 0) {
            return workspaceFolders[0].uri.fsPath;
        }
        // Fallback to deprecated API for backwards compatibility
        return vscode.workspace.rootPath;
    }

    get dockerCommand() {
        if (this.config.get("docker.command")) {
            return this.config.get("docker.command");
        }

        const msg = "No better-pest.docker.command was specified in the settings";
        vscode.window.showErrorMessage(msg);

        throw msg;
    }

    wrapCommand(command) {
        if (!command) {
            return '';
        }

        const dockerCmd = this.dockerCommand;
        if (!dockerCmd) {
            return command;
        }

        if (vscode.workspace.getConfiguration("better-pest").get("ssh.enable")) {
            return super.wrapCommand(`${dockerCmd} ${command}`);
        }
        return `${dockerCmd} ${command}`;
    }
} 