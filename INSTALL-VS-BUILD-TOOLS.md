# Install Visual Studio Build Tools - Step by Step Guide 🔧

## 🎯 WHAT YOU NEED

Visual Studio Build Tools 2022 with:
- Desktop development with C++
- Windows 10/11 SDK

---

## 📥 STEP 1: DOWNLOAD BUILD TOOLS

### Option A: Direct Download (Recommended)
1. Go to: https://visualstudio.microsoft.com/downloads/
2. Scroll down to "Tools for Visual Studio"
3. Download **"Build Tools for Visual Studio 2022"**

### Option B: Using Chocolatey (If you have it)
```powershell
choco install visualstudio2022buildtools --package-parameters "--add Microsoft.VisualStudio.Workload.VCTools --includeRecommended --includeOptional --passive"
```

---

## 🔧 STEP 2: INSTALL BUILD TOOLS

1. **Run the installer** (vs_BuildTools.exe)

2. **Select Workloads**:
   - ✅ Check **"Desktop development with C++"**
   
3. **Individual Components** (should be auto-selected):
   - ✅ MSVC v143 - VS 2022 C++ x64/x86 build tools
   - ✅ Windows 10 SDK (10.0.19041.0 or later)
   - ✅ C++ CMake tools for Windows
   - ✅ Testing tools core features

4. **Click Install**
   - Size: ~6-8 GB
   - Time: 15-30 minutes (depending on internet speed)

---

## ⏳ STEP 3: WAIT FOR INSTALLATION

Installation progress:
```
[████████░░░░░░░░░░░░] 40% - Downloading components...
[████████████████░░░░] 80% - Installing...
[████████████████████] 100% - Complete!
```

**Don't close the installer until it says "Installation succeeded"**

---

## ✅ STEP 4: VERIFY INSTALLATION

Open **new** PowerShell/Command Prompt and run:

```powershell
# Check if cl.exe (C++ compiler) is available
where cl

# Should show path like:
# C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Tools\MSVC\14.xx.xxxxx\bin\Hostx64\x64\cl.exe
```

If you get "INFO: Could not find files", restart your computer.

---

## 🚀 STEP 5: BUILD THE EXE

After installation completes:

```bash
# Go to project directory
cd d:\new-ide-pm

# Clean install (important!)
npm install

# Build the EXE
npm run dist:win
```

---

## 📊 EXPECTED OUTPUT

```
Building...
  • electron-builder  version=24.6.4 os=10.0.19045
  • loaded configuration  file=electron-builder.yml
  • writing effective config  file=release\builder-effective-config.yaml
  • packaging       platform=win32 arch=x64 electron=27.1.3 appOutDir=release\win-unpacked
  • building        target=nsis file=release\Custom-IDE-1.0.0-x64.exe
  • building        target=portable file=release\Custom-IDE-1.0.0-x64.exe
  • building        target=zip file=release\Custom-IDE-1.0.0-x64.zip
  • building block map  blockMapFile=release\Custom-IDE-1.0.0-x64.exe.blockmap
```

---

## 📍 WHERE IS THE EXE?

After successful build:

```
d:\new-ide-pm\release\
├── Custom-IDE-1.0.0-x64.exe          ← INSTALLER (150 MB)
├── Custom-IDE-1.0.0-portable.exe     ← PORTABLE (180 MB)
├── Custom-IDE-1.0.0-x64.zip          ← ZIP ARCHIVE
└── win-unpacked\                      ← UNPACKED FILES
    └── Custom IDE.exe                 ← DIRECT EXE
```

---

## 🎯 QUICK REFERENCE

### Installation Checklist
- [ ] Download Build Tools installer
- [ ] Run installer
- [ ] Select "Desktop development with C++"
- [ ] Wait for installation (15-30 mins)
- [ ] Restart computer (recommended)
- [ ] Verify with `where cl`
- [ ] Run `npm install` in project
- [ ] Run `npm run dist:win`
- [ ] Find EXE in `release/` folder

---

## ⚠️ TROUBLESHOOTING

### Issue: "Could not find Visual Studio installation"
**Solution**: 
1. Restart computer
2. Open new terminal
3. Try again

### Issue: "Windows SDK not found"
**Solution**:
1. Re-run installer
2. Modify installation
3. Add Windows 10 SDK component

### Issue: "npm install fails"
**Solution**:
```bash
# Clear cache
npm cache clean --force

# Delete node_modules
rm -rf node_modules

# Fresh install
npm install
```

---

## 💡 ALTERNATIVE: Use Pre-built Binaries

If installation fails, you can try:

```bash
# Force use of prebuilt binaries
npm install --force

# Or set environment variable
$env:npm_config_build_from_source = "false"
npm install
```

---

## 📞 NEED HELP?

Common issues:
1. **Installer stuck**: Restart installer
2. **Disk space**: Need ~10 GB free
3. **Internet slow**: Use offline installer
4. **Permission denied**: Run as Administrator

---

## ⏱️ TIMELINE

```
Download:     5-10 minutes
Install:      15-30 minutes
Verify:       1 minute
Build EXE:    5-10 minutes
─────────────────────────────
Total:        30-60 minutes
```

---

## 🎉 AFTER INSTALLATION

Once Build Tools are installed, you can:
- ✅ Build native Node modules
- ✅ Create full-featured EXE
- ✅ Use Terminal in IDE
- ✅ Use Database features
- ✅ Build for production

---

## 📝 CURRENT STATUS

**What's Ready**:
- ✅ Code compiled successfully
- ✅ All errors fixed
- ✅ Build system configured
- ✅ Ready to package

**What's Needed**:
- ⏳ Visual Studio Build Tools
- ⏳ Windows SDK

**After Installation**:
- 🚀 Full-featured EXE ready!

---

## 🔗 USEFUL LINKS

- **Download**: https://visualstudio.microsoft.com/downloads/
- **Documentation**: https://docs.microsoft.com/en-us/visualstudio/install/
- **node-gyp Guide**: https://github.com/nodejs/node-gyp#on-windows

---

*Installation guide created: October 24, 2025*  
*Follow these steps to get your full-featured EXE!* 🚀
