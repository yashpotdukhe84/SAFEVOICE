const fs = require('node:fs');
const file = 'android/app/google-services.json';
if (!fs.existsSync(file)) {
  console.log('Firebase: Android configuration absent. Local mode only.');
  process.exitCode = 2;
} else {
  try {
    const config = JSON.parse(fs.readFileSync(file, 'utf8'));
    const client = config.client?.find(c => c.client_info?.android_client_info?.package_name === 'com.safevoice');
    if (!config.project_info?.project_id || !client?.client_info?.mobilesdk_app_id || !client?.api_key?.[0]?.current_key) throw Error('Missing com.safevoice client or required Firebase fields');
    console.log('Firebase: local Android config structure valid. Live sign-in still requires device verification.');
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
