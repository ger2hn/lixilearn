const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Để Metro lấy đúng bản firebase/auth cho React Native
config.resolver.unstable_enablePackageExports = false;

// Ép firebase/auth dùng bản React Native của @firebase/auth
const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'firebase/auth' && platform !== 'web') {
    return context.resolveRequest(context, '@firebase/auth', platform);
  }
  return defaultResolveRequest
    ? defaultResolveRequest(context, moduleName, platform)
    : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;

