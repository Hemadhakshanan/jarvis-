# Jarvis AI Assistant - Electron Desktop App Setup

## Overview
Jarvis has been converted from a web app running on localhost:3000 to a standalone **Electron desktop application** that:
- ✅ Launches automatically when you start your laptop
- ✅ Runs in the system tray
- ✅ Can be hidden/shown with a single click
- ✅ Automatically starts the backend server
- ✅ Available as a Windows installer

## Installation

### Prerequisites
- Node.js 16+ (already installed)
- npm (already installed)

### Build Instructions

1. **Build the Electron app**
   ```bash
   npm run build:electron
   ```
   This creates the compiled Electron files in the `dist/electron/` directory.

2. **Run in development mode**
   ```bash
   npm run dev:electron
   ```
   This will:
   - Compile TypeScript
   - Launch the Electron window
   - Open DevTools for debugging

## Features

### Auto-Startup
- Right-click the system tray icon (Jarvis in your taskbar)
- Click "Auto-launch on startup" to enable
- Next time you restart, Jarvis will automatically launch!

### System Tray
- Click the tray icon to show/hide the window
- Right-click for options menu:
  - Show Jarvis
  - Enable/disable auto-launch on startup
  - Exit application

### Packaging (Create Installer)
```bash
npm run electron:build
```
This creates:
- **Installer** (`Jarvis AI Assistant Setup.exe`) - Full installer with start menu shortcuts
- **Portable** (`Jarvis AI Assistant-1.0.0.exe`) - Standalone executable, no installation needed

The installers are in the `dist` folder under the installer subdirectory.

## File Structure
```
project/
├── electron/
│   ├── main.ts           # Electron main process (app lifecycle, tray, server)
│   └── preload.ts        # Preload script (secure IPC bridge)
├── src/                  # React components (unchanged)
├── server.ts             # Express server (unchanged)
├── dist/
│   ├── electron/         # Compiled Electron files
│   ├── server.cjs        # Compiled Express server
│   └── assets/           # React build output
└── assets/               # Icons (needs to be added)
```

## Important Notes

### Icons
The app looks for icons at:
- `assets/icon.png` - Main window icon
- `assets/tray-icon.png` - System tray icon

**Currently:** These are optional. The app will run without them, but for a polished look, add PNG files to the `assets/` folder.

**Recommended sizes:**
- Window icon: 256x256 px
- Tray icon: 16x16 or 32x32 px

### Environment Variables
Make sure your `.env` file has:
```
GEMINI_API_KEY=your_api_key_here
```

The Electron app loads this automatically.

### Troubleshooting

#### "Cannot find module 'electron'"
Run: `npm install`

#### "Port 3000 already in use"
The app will fail if port 3000 is busy. Kill existing Node processes:
```powershell
# PowerShell
Get-Process | Where-Object {$_.ProcessName -eq 'node'} | Stop-Process -Force
```

#### Auto-launch not working
- On Windows 10/11, the app adds itself to the startup folder
- Check: `C:\Users\YourUsername\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Startup`
- You might need admin rights the first time

## Next Steps

1. **Add icons** - Replace the placeholder icon paths with actual PNG files
2. **Customize** - Edit `electron/main.ts` for custom behavior
3. **Build installer** - Run `npm run electron:build` when ready to distribute
4. **Test** - Run `npm run electron:start` to test the complete package

## Common Commands

| Command | What it does |
|---------|-------------|
| `npm run dev` | Run web server on localhost:3000 (original way) |
| `npm run dev:electron` | Run Electron app in dev mode with auto-reload |
| `npm run build:electron` | Build all files for production |
| `npm run electron:start` | Build and run as Electron app |
| `npm run electron:build` | Create Windows installer + portable exe |

## Auto-Launch Details

### How it works:
1. App detects Windows and uses Registry to add startup entry
2. Windows launches the app on next boot
3. App hides in system tray on startup
4. You can toggle this via the tray menu

### Registry location (Windows):
```
HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run
Value: Jarvis AI Assistant
Data: C:\path\to\Jarvis AI Assistant.exe
```

## Support
If you encounter issues:
1. Check the console for errors: `npm run dev:electron` (DevTools will be open)
2. Ensure `.env` has your GEMINI_API_KEY
3. Make sure port 3000 is available
4. Check Windows Defender/Antivirus isn't blocking the app
