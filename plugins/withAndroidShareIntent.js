const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Guaranteed AndroidManifest.xml config plugin for "Share to MemoSphere".
 * Injects an exact android.intent.action.SEND (text/plain) intent-filter onto
 * MainActivity and ensures launchMode="singleTask" so OnNewIntent fires cleanly.
 */
module.exports = function withAndroidShareIntent(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const app = manifest.application && manifest.application[0];
    if (!app || !Array.isArray(app.activity)) {
      return cfg;
    }

    const mainActivity =
      app.activity.find((a) => a.$ && a.$['android:name'] === '.MainActivity') ||
      app.activity[0];

    if (!mainActivity) {
      return cfg;
    }

    mainActivity.$['android:exported'] = 'true';
    mainActivity.$['android:launchMode'] = 'singleTask';
    mainActivity['intent-filter'] = mainActivity['intent-filter'] || [];

    const alreadyAdded = mainActivity['intent-filter'].some(
      (f) =>
        Array.isArray(f.action) &&
        f.action.some((act) => act.$ && act.$['android:name'] === 'android.intent.action.SEND')
    );

    if (!alreadyAdded) {
      mainActivity['intent-filter'].push({
        action: [{ $: { 'android:name': 'android.intent.action.SEND' } }],
        category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
        data: [{ $: { 'android:mimeType': 'text/plain' } }],
      });
    }

    return cfg;
  });
};
