# Better Pest - Feature Guide

## 🚀 Quick Start

After reloading VS Code, here's where to find all the new features:

## 📍 Where to Find Features

### 1. **Watch Mode** ⚡
- **Toggle**: Press `Cmd+K Cmd+W` or Command Palette → "Better Pest: Toggle Watch Mode"
- **What it does**: Automatically runs tests when you save files
- **Status**: Check status bar for watch mode indicator

### 2. **Quick Navigation** 🔄
- **Go to Test**: `Cmd+Shift+T` (from source file)
- **Go to Source**: `Cmd+Shift+S` (from test file)
- **What it does**: Instantly jump between source and test files

### 3. **Test Sidebar** 📁
- **Location**: Explorer sidebar → "PEST TESTS" section
- **Features**:
  - Shows all related test files
  - Status indicators (✓ pass, ✗ fail)
  - Performance metrics (execution times)
  - Play/Debug buttons next to each test
  - Right-click for more options

### 4. **Test Snippets** 📝
- **How to use**: Type `test`, `it`, `expect`, `describe` in PHP files
- **What you get**: Auto-complete suggestions for Pest syntax
- **Examples**: Basic test, data provider, before/after hooks

### 5. **CodeLens Indicators** 👁️
- **Location**: Above class/trait definitions in PHP files
- **What you see**: 
  - "Generate Test" button (if no test exists)
  - "Add Test Case" button (if test exists)
- **Also**: "Run Test" buttons above each test method

### 6. **Status Bar** 📊
- **Location**: Bottom-right corner of VS Code
- **What you see**: 
  - "Generate Test" button when viewing PHP files
  - Watch mode status

### 7. **Commands** 🎯
Open Command Palette (`Cmd+Shift+P`) and type "Better Pest":
- `Better Pest: Toggle Watch Mode`
- `Better Pest: Go to Test`
- `Better Pest: Go to Source`
- `Better Pest: Show Slow Tests`
- `Better Pest: Show Failed Tests`
- `Better Pest: Clear Test Results`

## 🔍 How to Verify Everything Works

1. **Open Developer Console**:
   - `Cmd+Shift+P` → "Developer: Toggle Developer Tools"
   - Look for messages starting with "Better Pest:"

2. **Check for these messages**:
   - `=== Better Pest: Extension ACTIVATING ===`
   - `Better Pest: Feature modules loaded successfully`
   - `Better Pest: Extension ACTIVATED successfully ===`

3. **Test Navigation**:
   - Open any PHP class file
   - Press `Cmd+Shift+T` → should jump to test file
   - Press `Cmd+Shift+S` → should jump back to source

4. **Test Sidebar**:
   - Open a PHP file
   - Look in Explorer sidebar for "PEST TESTS" section
   - Should show related test files

5. **CodeLens**:
   - Open a PHP class file
   - Look above the `class` or `trait` keyword
   - Should see "Generate Test" or "Add Test Case" button

6. **Status Bar**:
   - Open a PHP file (not a test file)
   - Look at bottom-right corner
   - Should see "Generate Test" button

## ⚙️ Configuration

Add to your VS Code settings (`.vscode/settings.json`):

```json
{
  "better-pest.watch.enabled": false,
  "better-pest.watch.testFiles": false,
  "better-pest.watch.runMode": "file",
  "better-pest.performance.slowTestThreshold": 1000
}
```

## 🐛 Troubleshooting

If you don't see features:

1. **Reload VS Code**: `Cmd+Shift+P` → "Developer: Reload Window"
2. **Check Console**: Look for error messages in Developer Tools
3. **Verify Extension**: Make sure Better Pest is enabled
4. **Check File Type**: Some features only work with PHP files

## 📝 Notes

- CodeLens requires "Editor: Code Lens" to be enabled in VS Code settings
- Watch mode is off by default (toggle to enable)
- Test results are stored in `.vscode/better-pest/test-results.json`

