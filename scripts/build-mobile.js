const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// 1. CONFIGURATION
const FOLDERS_TO_HIDE = [
  'cookbook',
  'creator',
  'nutrition_dashboard',
  'recipe',
  'user',
  'admin',
];

// 🟢 DIAGNOSTIC: Check for 'src/app' vs 'app'
let appPathCandidate = path.join(__dirname, '../app');
if (!fs.existsSync(appPathCandidate)) {
  // If 'app' doesn't exist in root, check 'src/app'
  appPathCandidate = path.join(__dirname, '../src/app');
}

const APP_DIR = appPathCandidate;

// Helper to rename folders
function toggleFolders(hide) {
  if (hide) {
    console.log(`\n🔍 Looking for folders in: ${APP_DIR}`);
    
    // Check if APP_DIR exists at all
    if (!fs.existsSync(APP_DIR)) {
      console.error(`❌ CRITICAL ERROR: Could not find app directory at: ${APP_DIR}`);
      console.error(`   Please check if your app folder is inside 'src/' or in the root.`);
      process.exit(1);
    }
  }

  let hiddenCount = 0;

  FOLDERS_TO_HIDE.forEach(folder => {
    const originalPath = path.join(APP_DIR, folder);
    const hiddenPath = path.join(APP_DIR, `_${folder}`);

    if (hide) {
      if (fs.existsSync(originalPath)) {
        console.log(`🙈 Hiding: ${folder}`);
        try {
            fs.renameSync(originalPath, hiddenPath);
            hiddenCount++;
        } catch (e) {
            console.error(`   ⚠️ Failed to rename ${folder}: ${e.message}`);
        }
      } else {
        // 🟢 DIAGNOSTIC: Log if folder is missing
        console.log(`   ⚠️ Skipped (Not Found): ${folder}`);
      }
    } else {
      if (fs.existsSync(hiddenPath)) {
        console.log(`♻️  Restoring: ${folder}`);
        try {
            fs.renameSync(hiddenPath, originalPath);
        } catch (e) {
             console.error(`   ⚠️ Failed to restore ${folder}: ${e.message}`);
        }
      }
    }
  });

  if (hide && hiddenCount === 0) {
     console.log("\n⚠️ WARNING: No folders were hidden. The build will include everything.");
     console.log("   Check that the folder names in 'FOLDERS_TO_HIDE' match your actual folder names exactly.");
  }
}

// 2. EXECUTION
try {
  console.log('🚀 Starting Lean Mobile Build...');
  
  // A. Hide the folders
  toggleFolders(true);

  // B. Run Next.js Build
  // Added a clean-up step to delete .next cache to ensure previous builds don't linger
  console.log('\n🧹 Clearing .next cache to ensure clean build...');
  fs.rmSync(path.join(__dirname, '../.next'), { recursive: true, force: true });

  console.log('\n🔨 Running Next.js Build...');
  const build = spawnSync('npx', ['cross-env', 'NEXT_PUBLIC_APP_MODE=lean', 'next', 'build'], {
    stdio: 'inherit',
    shell: true,
  });

  if (build.status !== 0) {
    throw new Error('Next.js build failed.');
  }

  console.log('✅ Build Complete.');

} catch (error) {
  console.error('❌ Build Error:', error.message);
  process.exit(1);
} finally {
  // C. Restore folders
  console.log('\n🧹 Cleaning up (Restoring folders)...');
  toggleFolders(false);
}