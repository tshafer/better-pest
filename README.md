# Better Pest

A powerful VS Code extension for running and managing [Pest](https://pestphp.com) PHP tests with an enhanced developer experience.

## 🚀 Quick Start

### Run a test method:
- Place your cursor in/on the method you want to run
- Open the command menu: `cmd+shift+p`
- Select: `Better Pest: run`
- Or use keyboard shortcut: `cmd+k cmd+r`

### Run a test file:
- Open the command menu: `cmd+shift+p`
- Select: `Better Pest: run-file`
- Or use keyboard shortcut: `cmd+k cmd+f`

### Run the entire suite:
- Open the command menu: `cmd+shift+p`
- Select: `Better Pest: run suite`

### Run the previous test:
- Open the command menu: `cmd+shift+p`
- Select: `Better Pest: run previous`
- Or use keyboard shortcut: `cmd+k cmd+p`

## ✨ Features

### 🎯 Core Testing Features
- **Color output!** - Beautiful terminal output with syntax highlighting
- **Run individual methods** - Place cursor anywhere in/on the method
- **Test failures in Problems panel** - Quick access to failing tests
- **Task-based execution** - Leverages VS Code tasks for better integration

### 📁 Test Sidebar
- **PEST TESTS view** - See all related test files in the Explorer sidebar
- **Status indicators** - Visual pass/fail status (✓, ✗) for each test
- **Performance metrics** - Execution times displayed next to test files
- **Quick actions** - Play and Debug buttons next to each test file
- **Test methods** - Expand test files to see individual test methods
- **Auto-updates** - Refreshes when you switch files

### 🔄 Quick Navigation
- **Go to Test**: `Cmd+Shift+T` - Jump from source file to its test
- **Go to Source**: `Cmd+Shift+S` - Jump from test file to source
- **Auto-generate** - Offers to create test if none exists

### ⚡ Watch Mode
- **Auto-run tests** - Automatically runs tests when files are saved
- **Toggle**: `Cmd+K Cmd+W` or Command Palette → "Better Pest: Toggle Watch Mode"
- **Configurable** - Choose what to run (file or suite) and which directories to watch

### 🧪 Test Generation
- **Generate Test** - Create test files with one click
- **CodeLens buttons** - "Generate Test" or "Add Test Case" above class/trait definitions
- **Status bar button** - Quick access in bottom-right corner
- **Smart generation** - Automatically:
  - Creates tests in `tests` subdirectory of source file
  - Updates `phpunit.xml` to include the new directory
  - Generates test cases for all public methods
  - Uses proper Pest syntax

### 📝 Test Snippets
- **Auto-complete** - Type `test`, `it`, `expect`, `describe` for snippets
- **10+ snippets** - Common Pest patterns pre-configured
- **Quick insertion** - Tab-complete to insert test code

### 📊 Test Results & Performance
- **Test history** - Tracks pass/fail status for each test
- **Performance tracking** - Monitors execution times
- **Slow test detection** - Identifies tests taking too long
- **Failed test list** - Quick access to all failed tests
- **Status indicators** - Visual feedback in sidebar

### 🎨 CodeLens Indicators
- **Run Test buttons** - Clickable buttons above each test method
- **Generate Test** - Button above class/trait definitions
- **Works with Pest and PHPUnit** - Supports both syntaxes

### 🐛 Debug Support
- **Debug button** - Run tests with Xdebug enabled
- **Breakpoint support** - Set breakpoints and debug your tests
- **Integrated debugging** - Works with PHP Debug extension

### 🔔 Test Notifications
- **Desktop notifications** - Get notified when tests complete
- **Configurable alerts** - Choose what to be notified about (success, failure, slow tests)
- **Quick actions** - Retry or view details directly from notifications
- **Smart notifications** - Only shows important information

### 🔄 Test Retry Logic
- **Auto-retry failed tests** - Automatically retry tests that fail
- **Configurable retries** - Set max retries and delay between attempts
- **Batch retry** - Retry all failed tests at once
- **Progress tracking** - See retry progress in real-time

### 🔍 Test Search
- **Quick search** - Find tests by name instantly
- **Fuzzy matching** - Search across test files and methods
- **One-click run** - Open and run tests from search results
- **Auto-indexing** - Automatically indexes all tests in workspace

### 📊 Test Statistics Dashboard
- **Visual dashboard** - Beautiful webview with test metrics
- **Pass rates** - See overall test health at a glance
- **Performance metrics** - Track execution times and trends
- **Top test files** - Identify which files have most tests
- **Auto-refresh** - Dashboard updates automatically

### 📈 Test Execution History
- **Complete history** - Track all test runs over time
- **Persistent storage** - History saved across sessions
- **Trend analysis** - See how test health changes over time
- **Execution details** - View when tests ran and their results

### 🎲 Flaky Test Detection
- **Automatic detection** - Identifies tests with inconsistent results
- **Flakiness score** - Percentage showing how unreliable a test is
- **Smart filtering** - Only shows tests with sufficient run history
- **Quick access** - Jump to flaky tests instantly

## ⌨️ Keyboard Shortcuts

```
cmd+k cmd+r     - Run test method
cmd+k cmd+f     - Run test file
cmd+k cmd+p     - Run previous test
cmd+k cmd+w     - Toggle watch mode
cmd+shift+t     - Go to test file
cmd+shift+s     - Go to source file
```

## ⚙️ Configuration

### Basic Configuration

```json
{
  "better-pest.commandSuffix": null,
  "better-pest.pestBinary": null,
  "better-pest.xmlConfigFilepath": null,
  "better-pest.suiteSuffix": null
}
```

**Options:**
- `commandSuffix` - String appended to pest command (e.g., `--stop-on-failure`)
- `pestBinary` - Custom pest binary path (e.g., `pest`, `/usr/local/bin/pest`)
- `xmlConfigFilepath` - Absolute path to PHPUnit XML config file
- `suiteSuffix` - Options appended only to 'run suite' command (e.g., `--testsuite unit --coverage`)

### Watch Mode Configuration

```json
{
  "better-pest.watch.enabled": false,
  "better-pest.watch.testFiles": false,
  "better-pest.watch.directories": [],
  "better-pest.watch.runMode": "file"
}
```

**Options:**
- `watch.enabled` - Enable watch mode on startup (default: false)
- `watch.testFiles` - Also watch test files for changes (default: false)
- `watch.directories` - Only watch files in these directories (empty = all)
- `watch.runMode` - What to run: `"file"` (related test) or `"suite"` (full suite)

### Performance Configuration

```json
{
  "better-pest.performance.slowTestThreshold": 1000
}
```

**Options:**
- `performance.slowTestThreshold` - Threshold in milliseconds for "slow" tests (default: 1000ms)

### Notifications Configuration

```json
{
  "better-pest.notifications.enabled": true,
  "better-pest.notifications.showSuccess": false,
  "better-pest.notifications.showFailure": true,
  "better-pest.notifications.showSlow": true
}
```

**Options:**
- `notifications.enabled` - Enable desktop notifications (default: true)
- `notifications.showSuccess` - Show notifications for passing tests (default: false)
- `notifications.showFailure` - Show notifications for failing tests (default: true)
- `notifications.showSlow` - Show notifications for slow tests (default: true)

### Retry Configuration

```json
{
  "better-pest.retry.maxRetries": 3,
  "better-pest.retry.retryDelay": 1000,
  "better-pest.retry.autoRetry": false
}
```

**Options:**
- `retry.maxRetries` - Maximum number of retry attempts (default: 3)
- `retry.retryDelay` - Delay in milliseconds before retrying (default: 1000ms)
- `retry.autoRetry` - Automatically retry failed tests without prompting (default: false)

### SSH Configuration (For VMs like Laravel Homestead)

```json
{
    "better-pest.ssh.enable": true,
    "better-pest.ssh.paths": {
        "/your/local/path": "/your/remote/path"
    },
    "better-pest.ssh.user": "user",
    "better-pest.ssh.host": "host",
  "better-pest.ssh.port": 22,
  "better-pest.ssh.binary": "putty -ssh",
  "better-pest.ssh.options": null,
  "better-pest.ssh.disableAllOptions": false
}
```

### Docker Configuration

```json
{
    "better-pest.docker.enable": true,
    "better-pest.docker.command": "docker exec container-name",
    "better-pest.docker.paths": {
        "/your/local/path": "/your/remote/path"
  }
}
```

**Docker Compose Example:**
```json
{
    "better-pest.docker.enable": true,
    "better-pest.docker.command": "docker-compose run --rm service-name",
    "better-pest.docker.paths": {
    "${workspaceFolder}": "/var/www/html"
  }
}
```

**Note:** You can use `${workspaceFolder}` in your local paths as a wildcard for the currently open workspace.

**Docker over SSH:**
Enable both `ssh.enable` and `docker.enable` to run Docker commands over SSH.

## 📋 Commands

All commands are available via Command Palette (`Cmd+Shift+P` → type "Better Pest"):

### Core Commands
- `Better Pest: run` - Run test method at cursor
- `Better Pest: run file` - Run current test file
- `Better Pest: run suite` - Run entire test suite
- `Better Pest: run previous` - Run last executed test

### Navigation Commands
- `Better Pest: Go to Test` - Navigate to test file
- `Better Pest: Go to Source` - Navigate to source file

### Test Generation
- `Better Pest: Generate Test` - Generate test file for current class
- `Better Pest: Add Test Case` - Add test cases to existing test file

### Watch Mode
- `Better Pest: Toggle Watch Mode` - Enable/disable auto-run on save

### Analysis Commands
- `Better Pest: Show Slow Tests` - List tests exceeding performance threshold
- `Better Pest: Show Failed Tests` - List all failed tests
- `Better Pest: Clear Test Results` - Clear test execution history
- `Better Pest: Show Statistics Dashboard` - Open visual statistics dashboard
- `Better Pest: Show Test History` - View test execution history
- `Better Pest: Show Flaky Tests` - List tests with inconsistent results

### Search & Retry Commands
- `Better Pest: Search Tests` - Quick search for tests by name
- `Better Pest: Retry Failed Tests` - Retry all failed tests automatically

### Sidebar Commands
- `Better Pest: Refresh Test View` - Refresh the test sidebar
- `Better Pest: Run Test File from Tree` - Run test from sidebar
- `Better Pest: Debug Test File from Tree` - Debug test from sidebar

## 🎯 Usage Examples

### Generating Tests

1. **Using CodeLens** (Recommended):
   - Open any PHP class file
   - Look above the `class` or `trait` keyword
   - Click "Generate Test" or "Add Test Case"

2. **Using Status Bar**:
   - Open a PHP file (not a test file)
   - Click "Generate Test" button in bottom-right corner

3. **Using Command Palette**:
   - `Cmd+Shift+P` → "Better Pest: Generate Test"

### Navigating Between Files

- From source file: `Cmd+Shift+T` → jumps to test
- From test file: `Cmd+Shift+S` → jumps to source
- If test doesn't exist, offers to generate it

### Using Watch Mode

1. Enable watch mode: `Cmd+K Cmd+W` or Command Palette
2. Edit and save any PHP file
3. Tests run automatically (based on `watch.runMode` setting)

### Viewing Test Results

- **Sidebar**: See status indicators (✓/✗) next to test files
- **Performance**: Hover over test files to see execution times
- **Failed tests**: Command Palette → "Better Pest: Show Failed Tests"
- **Slow tests**: Command Palette → "Better Pest: Show Slow Tests"
- **Statistics**: Command Palette → "Better Pest: Show Statistics Dashboard"
- **History**: Command Palette → "Better Pest: Show Test History"
- **Flaky tests**: Command Palette → "Better Pest: Show Flaky Tests"

### Searching for Tests

1. Open Command Palette: `Cmd+Shift+P`
2. Type: "Better Pest: Search Tests"
3. Enter test name or method name
4. Select from results to open and run

### Retrying Failed Tests

1. **Single test**: Click "Retry Test" in notification or use Command Palette
2. **All failed tests**: Command Palette → "Better Pest: Retry Failed Tests"
3. Configure auto-retry in settings for automatic retries

## 📂 Test File Structure

By default, tests are generated in a `tests` subdirectory of the source file:

```
src/
  Actions/
    UserAction.php          ← Source file
    tests/                  ← Auto-created
      UserActionTest.php    ← Generated test
```

The `phpunit.xml` file is automatically updated to include the new `tests` directory.

## 🔧 Advanced Features

### Test Snippets

Type these keywords in PHP files for auto-complete:
- `test` - Basic test structure
- `it` - Pest test with description
- `expect` - Assertion statements
- `describe` - Test group
- `beforeEach` / `afterEach` - Setup/teardown hooks

### CodeLens Features

- **Above classes**: "Generate Test" or "Add Test Case" buttons
- **Above test methods**: "Run Test" buttons for quick execution
- Requires "Editor: Code Lens" to be enabled in VS Code settings

### Test Sidebar Features

- **Expandable test files** - Click to see individual test methods
- **Status indicators** - Visual pass/fail status
- **Performance metrics** - Average execution times
- **Quick actions** - Play and Debug buttons
- **Context menu** - Right-click for more options

## 🐛 Troubleshooting

### Extension not activating
1. Check Developer Console: `Cmd+Shift+P` → "Developer: Toggle Developer Tools"
2. Look for "Better Pest: Extension ACTIVATING" message
3. Check for error messages

### CodeLens not showing
1. Enable CodeLens: Settings → Search "Code Lens" → Enable "Editor: Code Lens"
2. Reload VS Code window

### Tests not found
1. Check that `phpunit.xml` includes your test directories
2. Verify test files are in expected locations
3. Use "Better Pest: Refresh Test View" to refresh sidebar

### Watch mode not working
1. Toggle watch mode: `Cmd+K Cmd+W`
2. Check `better-pest.watch.enabled` setting
3. Verify file is being saved (not just edited)

## 📝 Notes

- This extension registers "tasks" to run pest, not direct commands. This enables:
  - Problem output integration
  - Color terminal output
  - Better VS Code integration

- Test results are stored in `.vscode/better-pest/test-results.json`

- The extension automatically updates `phpunit.xml` when generating tests in new directories

## 🎉 Wish List (Completed!)

✅ Handling PHP fatal and parser errors  
✅ A sidebar panel for managing tests  
✅ Re-run failures  
✅ Test generation  
✅ Watch mode  
✅ Performance tracking  
✅ Quick navigation  
✅ Test snippets  
✅ CodeLens indicators  
✅ Test notifications  
✅ Test retry logic  
✅ Test search  
✅ Statistics dashboard  
✅ Test execution history  
✅ Flaky test detection  

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is a fork of [Better PHPUnit](https://github.com/calebporzio/better-phpunit) adapted for Pest.
