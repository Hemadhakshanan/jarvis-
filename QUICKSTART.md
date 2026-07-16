# Quick Start - Jarvis Desktop App

## 🚀 Run Jarvis as a Desktop App

### Option 1: Development Mode (Testing)
```bash
npm run dev:electron
```
- Opens Jarvis in an Electron window
- Shows DevTools for debugging
- Auto-reloads on file changes

### Option 2: Packaged App (Production-like)
```bash
npm run electron:start
```
- Builds and launches as a standalone app
- Runs in system tray
- No console window

### Option 3: Create Windows Installer
```bash
npm run electron:build
```
- Creates installer and portable executables
- Location: `dist/` folder
- Install like any other Windows app

## 🔧 Enable Auto-Launch on Windows Startup

1. Run Jarvis using any method above
2. Right-click the **Jarvis icon in system tray**
3. Click **"Auto-launch on startup"**
4. ✅ Next laptop restart, Jarvis launches automatically!

## 📋 Key Changes from Original Setup

| Before | After |
|--------|-------|
| Open browser → localhost:3000 | Launch Jarvis app shortcut |
| Always visible in browser tab | Minimizes to system tray |
| Manual startup | Auto-launches on Windows boot |
| Not a "real" app | Native Windows executable |

## 📁 New Files Created
- `electron/main.ts` - App lifecycle, tray, server launcher
- `electron/preload.ts` - Secure electron bridge
- `SETUP_ELECTRON.md` - Complete setup guide (read this for details!)

## ⚙️ Commands Reference
```bash
npm run dev                # Original: web server on localhost:3000
npm run build              # Build React frontend + backend server
npm run dev:electron       # NEW: Run in dev with Electron
npm run build:electron     # NEW: Build all Electron files
npm run electron:start     # NEW: Build + launch as desktop app
npm run electron:build     # NEW: Create Windows installer
```

## ✨ Features Now Available
✅ Click tray icon to show/hide  
✅ Auto-startup on Windows boot  
✅ Runs backend server automatically  
✅ Access from Windows Start Menu  
✅ Create installer for other computers  

## 🎯 Next Steps
1. Test: `npm run electron:start`
2. Configure auto-launch via tray menu
3. (Optional) Add icon.png + tray-icon.png to assets/ folder
4. (Optional) Create installer: `npm run electron:build`

---
💡 See `SETUP_ELECTRON.md` for detailed setup & troubleshooting
