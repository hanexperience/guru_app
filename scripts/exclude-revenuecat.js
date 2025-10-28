const fs = require('fs');
const path = require('path');

// --- Path Definitions ---
const settingsGradlePath = path.join(__dirname, '../android/capacitor.settings.gradle');
const buildGradlePath = path.join(__dirname, '../android/app/capacitor.build.gradle'); // <-- ADD THIS
const revenueCatPluginPath = path.join(__dirname, '../android/revenuecat-purchases-capacitor');

let modified = false;

// --- Task 1: Modify capacitor.settings.gradle by filtering out the RC line ---
try {
  if (fs.existsSync(settingsGradlePath)) {
    const fileContent = fs.readFileSync(settingsGradlePath, 'utf8');
    const lines = fileContent.split('\n');
    
    // Filter out any line that includes the revenuecat plugin
    const filteredLines = lines.filter(line => !line.includes("':revenuecat-purchases-capacitor'"));
    
    if (lines.length !== filteredLines.length) {
      const newContent = filteredLines.join('\n');
      fs.writeFileSync(settingsGradlePath, newContent, 'utf8');
      console.log('✅ Successfully removed RevenueCat include from capacitor.settings.gradle.');
      modified = true;
    } else {
      console.log('ℹ️ RevenueCat plugin include not found in capacitor.settings.gradle.');
    }
  } else {
    console.warn('⚠️ Could not find android/capacitor.settings.gradle file. Skipping modification.');
  }
} catch (error) {
  console.error('❌ Error while trying to modify capacitor.settings.gradle:', error);
}

// --- Task 2: Modify app/capacitor.build.gradle to remove the implementation line --- (ADDED THIS SECTION)
try {
  if (fs.existsSync(buildGradlePath)) {
    const fileContent = fs.readFileSync(buildGradlePath, 'utf8');
    const lines = fileContent.split('\n');

    // Filter out the implementation project line for revenuecat
    const filteredLines = lines.filter(line => !line.includes("project(':revenuecat-purchases-capacitor')"));

    if (lines.length !== filteredLines.length) {
      const newContent = filteredLines.join('\n');
      fs.writeFileSync(buildGradlePath, newContent, 'utf8');
      console.log('✅ Successfully removed RevenueCat dependency from app/capacitor.build.gradle.');
      modified = true;
    } else {
      console.log('ℹ️ RevenueCat dependency not found in app/capacitor.build.gradle.');
    }
  } else {
    console.warn('⚠️ Could not find android/app/capacitor.build.gradle file. Skipping modification.');
  }
} catch (error) {
  console.error('❌ Error while trying to modify app/capacitor.build.gradle:', error);
}

// --- Task 3: Delete the plugin folder as a final measure ---
try {
  if (fs.existsSync(revenueCatPluginPath)) {
    fs.rmSync(revenueCatPluginPath, { recursive: true, force: true });
    console.log('✅ Successfully deleted RevenueCat plugin folder from Android project.');
    modified = true;
  } else {
    console.log('ℹ️ RevenueCat plugin folder not found in Android project.');
  }
} catch (error)  {
  console.error('❌ Error while trying to delete RevenueCat plugin folder:', error);
}

if(modified) {
    console.log('\n🔥 RevenueCat exclusion script finished. Please proceed with the build.')
}