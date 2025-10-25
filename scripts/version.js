#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Get version type from command line
const versionType = process.argv[2] || 'patch'; // major, minor, patch

// Read package.json
const packagePath = path.join(__dirname, '../package.json');
const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

// Parse current version
const [major, minor, patch] = packageJson.version.split('.').map(Number);

// Calculate new version
let newVersion;
switch (versionType) {
  case 'major':
    newVersion = `${major + 1}.0.0`;
    break;
  case 'minor':
    newVersion = `${major}.${minor + 1}.0`;
    break;
  case 'patch':
  default:
    newVersion = `${major}.${minor}.${patch + 1}`;
    break;
}

console.log(`📦 Bumping version from ${packageJson.version} to ${newVersion}`);

// Update package.json
packageJson.version = newVersion;
fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\n');

// Generate changelog
const changelog = generateChangelog(packageJson.version, newVersion);
const changelogPath = path.join(__dirname, '../CHANGELOG.md');

let existingChangelog = '';
if (fs.existsSync(changelogPath)) {
  existingChangelog = fs.readFileSync(changelogPath, 'utf8');
}

const newChangelog = changelog + '\n' + existingChangelog;
fs.writeFileSync(changelogPath, newChangelog);

console.log('✅ Version updated successfully!');
console.log(`📝 Changelog updated`);

// Git operations
try {
  execSync('git add package.json CHANGELOG.md', { stdio: 'inherit' });
  execSync(`git commit -m "chore: bump version to ${newVersion}"`, { stdio: 'inherit' });
  execSync(`git tag -a v${newVersion} -m "Release v${newVersion}"`, { stdio: 'inherit' });
  
  console.log('✅ Git commit and tag created');
  console.log(`🏷️  Tag: v${newVersion}`);
  console.log('\n📤 To push changes, run:');
  console.log(`   git push origin main`);
  console.log(`   git push origin v${newVersion}`);
} catch (error) {
  console.error('❌ Git operations failed:', error.message);
  console.log('💡 You may need to commit and tag manually');
}

function generateChangelog(oldVersion, newVersion) {
  const date = new Date().toISOString().split('T')[0];
  
  // Get git commits since last version
  let commits = [];
  try {
    const gitLog = execSync(`git log v${oldVersion}..HEAD --oneline`, { encoding: 'utf8' });
    commits = gitLog.trim().split('\n').filter(Boolean);
  } catch (error) {
    console.log('⚠️  Could not get git log, using placeholder');
  }

  let changelog = `## [${newVersion}] - ${date}\n\n`;

  // Categorize commits
  const features = commits.filter(c => c.includes('feat:') || c.includes('feature:'));
  const fixes = commits.filter(c => c.includes('fix:') || c.includes('bugfix:'));
  const chores = commits.filter(c => c.includes('chore:'));
  const docs = commits.filter(c => c.includes('docs:'));

  if (features.length > 0) {
    changelog += '### ✨ Features\n\n';
    features.forEach(commit => {
      const message = commit.replace(/^[a-f0-9]+\s+/, '').replace(/^(feat|feature):\s*/i, '');
      changelog += `- ${message}\n`;
    });
    changelog += '\n';
  }

  if (fixes.length > 0) {
    changelog += '### 🐛 Bug Fixes\n\n';
    fixes.forEach(commit => {
      const message = commit.replace(/^[a-f0-9]+\s+/, '').replace(/^(fix|bugfix):\s*/i, '');
      changelog += `- ${message}\n`;
    });
    changelog += '\n';
  }

  if (docs.length > 0) {
    changelog += '### 📚 Documentation\n\n';
    docs.forEach(commit => {
      const message = commit.replace(/^[a-f0-9]+\s+/, '').replace(/^docs:\s*/i, '');
      changelog += `- ${message}\n`;
    });
    changelog += '\n';
  }

  if (chores.length > 0) {
    changelog += '### 🔧 Chores\n\n';
    chores.forEach(commit => {
      const message = commit.replace(/^[a-f0-9]+\s+/, '').replace(/^chore:\s*/i, '');
      changelog += `- ${message}\n`;
    });
    changelog += '\n';
  }

  return changelog;
}
