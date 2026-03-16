# GitHub Setup Guide

## ✅ Pre-Push Checklist

Before pushing to GitHub, verify these files are protected:

- [x] `.gitignore` created (protects sensitive files)
- [x] `backend/.env` - Contains API keys (will be ignored)
- [x] `backend/firebase-credentials.json` - Contains credentials (will be ignored)
- [x] `esp32/sketch_mar9a.ino` - Credentials removed (placeholders added)

## 🚀 Push to GitHub

### Step 1: Initialize Git Repository

```bash
cd D:\electrothon\prahar1
git init
```

### Step 2: Add All Files

```bash
git add .
```

### Step 3: Create First Commit

```bash
git commit -m "Initial commit: TamperGuard IoT Monitoring Platform"
```

### Step 4: Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `tamperguard-iot-platform` (or your choice)
3. Description: "Production-ready IoT monitoring system for PDS tamper detection"
4. Choose Public or Private
5. **DO NOT** initialize with README (you already have one)
6. Click "Create repository"

### Step 5: Link and Push

```bash
# Replace YOUR_USERNAME with your GitHub username
git remote add origin https://github.com/YOUR_USERNAME/tamperguard-iot-platform.git
git branch -M main
git push -u origin main
```

## 🔒 Security Notes

### Files That Are Protected (Not Pushed):

1. **backend/.env** - Contains:
   - Gemini API key
   - Firebase database URL
   - ESP32 IP address

2. **backend/firebase-credentials.json** - Contains:
   - Firebase service account private key
   - Client email
   - Project credentials

3. **node_modules/** - Dependencies (too large, can be reinstalled)

### Files That ARE Pushed (Safe):

1. **.env.example** - Template without actual values
2. **esp32/sketch_mar9a.ino** - Sanitized with placeholders
3. **All source code** - Backend, frontend, documentation

## 📝 After Pushing

### Update Repository Settings

1. Go to your repository on GitHub
2. Click "Settings"
3. Add topics: `iot`, `esp32`, `nodejs`, `react`, `firebase`, `tamper-detection`
4. Add description and website (if deployed)

### Add Repository Secrets (for CI/CD later)

If you want to set up automated deployment:
1. Go to Settings → Secrets and variables → Actions
2. Add secrets:
   - `GEMINI_API_KEY`
   - `FIREBASE_DATABASE_URL`
   - `FIREBASE_CREDENTIALS` (entire JSON as string)

## 🎯 Repository Features to Enable

- [x] Issues - For bug tracking
- [x] Projects - For task management
- [x] Wiki - For additional documentation
- [ ] GitHub Actions - For CI/CD (optional)

## 📊 Add Badges to README (Optional)

Add these to the top of your README.md:

```markdown
![Node.js](https://img.shields.io/badge/Node.js-18+-green)
![React](https://img.shields.io/badge/React-18-blue)
![ESP32](https://img.shields.io/badge/ESP32-Arduino-red)
![License](https://img.shields.io/badge/License-MIT-yellow)
```

## 🔄 Future Updates

To push updates:

```bash
git add .
git commit -m "Description of changes"
git push
```

## ⚠️ Important Reminders

1. **NEVER commit .env files** - They contain secrets
2. **NEVER commit firebase-credentials.json** - It has private keys
3. **Always check .gitignore** before pushing
4. **Review changes** with `git status` before committing

## 🆘 If You Accidentally Pushed Secrets

If you accidentally pushed API keys:

1. **Immediately revoke/regenerate** the exposed keys:
   - Gemini API: https://makersuite.google.com/app/apikey
   - Firebase: Generate new service account credentials

2. **Remove from Git history**:
```bash
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch backend/.env" \
  --prune-empty --tag-name-filter cat -- --all
git push origin --force --all
```

3. **Update .gitignore** and commit

## ✅ Verification

After pushing, verify on GitHub:
- [ ] No .env files visible
- [ ] No firebase-credentials.json visible
- [ ] ESP32 code has placeholders
- [ ] README displays correctly
- [ ] All folders (backend, frontend, esp32) are present

Your repository is now safe and ready to share! 🎉
