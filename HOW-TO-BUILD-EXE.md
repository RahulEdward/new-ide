# How to Build EXE - Quick Guide 🚀

## ⚠️ CURRENT STATUS

Build mein kuch TypeScript errors hain jo fix karni padegi pehle.

---

## 🔧 STEPS TO BUILD EXE

### Step 1: Fix Build Errors (Required)

Pehle yeh errors fix karo:
```
- GitContext.tsx: Missing methods
- TerminalContext.tsx: Missing methods
- Type errors in various files
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Build Application

```bash
# Build the code
npm run build
```

### Step 4: Create EXE

```bash
# For Windows only
npm run dist:win

# For all platforms
npm run dist:all
```

---

## 📦 WHERE EXE WILL BE

After successful build:

```
d:\new-ide-pm\release\
├── Custom-IDE-1.0.0-x64.exe          ← YOUR EXE HERE!
├── Custom-IDE-1.0.0-arm64.exe
└── Custom-IDE-1.0.0-x64.zip
```

---

## ⚡ QUICK FIX (Skip Errors)

Agar abhi test karna hai without fixing:

### Option 1: Run in Dev Mode
```bash
npm start
```
This will run the IDE without building EXE.

### Option 2: Skip Type Checking

Update `tsconfig.json`:
```json
{
  "compilerOptions": {
    "skipLibCheck": true,
    "noEmit": false
  }
}
```

Then:
```bash
npm run build
npm run dist:win
```

---

## 🎯 FULL BUILD PROCESS

### 1. Clean Install
```bash
# Remove old build
rm -rf dist release node_modules

# Fresh install
npm install
```

### 2. Fix Type Errors

Main errors to fix:
- `src/renderer/contexts/GitContext.tsx`
- `src/renderer/contexts/TerminalContext.tsx`

### 3. Build
```bash
npm run build
```

### 4. Package
```bash
npm run dist:win
```

### 5. Find EXE
```bash
cd release
dir *.exe
```

---

## 📊 BUILD TIME

Expected time for Windows EXE:
- Build: ~2-3 minutes
- Package: ~3-5 minutes
- **Total: ~5-8 minutes**

---

## 💾 EXE SIZE

Expected sizes:
- **Installer**: ~150 MB
- **Portable**: ~180 MB
- **Unpacked**: ~250 MB

---

## 🔍 TROUBLESHOOTING

### Error: "Cannot find module"
```bash
npm install
npm run build
```

### Error: "TypeScript errors"
```bash
# Skip type checking temporarily
npm run build -- --no-type-check
```

### Error: "electron-builder failed"
```bash
# Install electron-builder globally
npm install -g electron-builder

# Try again
npm run dist:win
```

---

## 🚀 ALTERNATIVE: PRE-BUILT VERSION

Agar build nahi ho raha, toh:

1. **Fix the errors first**
2. **Or use development mode**: `npm start`
3. **Or wait for CI/CD** to build on GitHub

---

## ✅ CHECKLIST

Before building EXE:

- [ ] All dependencies installed (`npm install`)
- [ ] No TypeScript errors (`npm run type-check`)
- [ ] Tests passing (`npm test`)
- [ ] Build successful (`npm run build`)
- [ ] Ready to package (`npm run dist:win`)

---

## 📝 CURRENT ISSUES TO FIX

1. **GitContext.tsx** - Missing methods:
   - `addRemote`
   - `removeRemote`
   - `getCommitHistory`
   - `getDiff`

2. **TerminalContext.tsx** - Missing method:
   - `kill`

3. **Other type errors** - ~190 errors total

---

## 🎯 RECOMMENDATION

**Best approach**:
1. Fix the TypeScript errors (will take ~30 mins)
2. Then build will work perfectly
3. EXE will be in `release/` folder

**Quick approach** (for testing):
1. Use `npm start` to run in dev mode
2. No EXE needed for testing
3. Fix errors later for production build

---

## 💡 TIP

Abhi ke liye development mode use karo:
```bash
npm start
```

Yeh directly IDE run karega without EXE banaye!

---

*EXE banane ke liye pehle build errors fix karo! 🔧*
