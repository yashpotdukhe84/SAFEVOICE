import React, { useState, useEffect } from 'react';
import { StatusBar, PermissionsAndroid, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import auth from '@react-native-firebase/auth';

import SplashScreen from './src/screens/SplashScreen';
import PermissionsScreen from './src/screens/PermissionsScreen';
import AuthNavigator from './src/navigation/AuthNavigator';
import MainNavigator from './src/navigation/MainNavigator';
import { COLORS } from './src/theme/colors';

const RootStack = createStackNavigator();

const REQUIRED_PERMISSIONS = [
  PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  PermissionsAndroid.PERMISSIONS.SEND_SMS,
  PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
];

const App = () => {
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState(null);
  const [showSplash, setShowSplash] = useState(true);
  const [allPermissionsGranted, setAllPermissionsGranted] = useState(false);
  const [permissionsChecked, setPermissionsChecked] = useState(false);

  // Auth state listener
  useEffect(() => {
    const subscriber = auth().onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      if (initializing) setInitializing(false);
    });
    return subscriber;
  }, []);

  // Splash screen timer
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // Check permissions on mount and when user changes
  useEffect(() => {
    if (user && Platform.OS === 'android') {
      checkAllPermissions();
    } else if (!user) {
      setPermissionsChecked(false);
      setAllPermissionsGranted(false);
    }
  }, [user]);

  const checkAllPermissions = async () => {
    try {
      const results = await Promise.all(
        REQUIRED_PERMISSIONS.map(p => PermissionsAndroid.check(p)),
      );
      const allGranted = results.every(r => r === true);
      setAllPermissionsGranted(allGranted);
    } catch (error) {
      console.error('Permission check error:', error);
      setAllPermissionsGranted(false);
    }
    setPermissionsChecked(true);
  };

  if (initializing || showSplash) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer
      theme={{
        dark: true,
        colors: {
          primary: COLORS.primary,
          background: COLORS.background,
          card: COLORS.card,
          text: COLORS.textPrimary,
          border: COLORS.glassBorder,
          notification: COLORS.danger,
        },
        fonts: {
          regular: {fontFamily: 'System', fontWeight: '400'},
          medium: {fontFamily: 'System', fontWeight: '500'},
          bold: {fontFamily: 'System', fontWeight: '700'},
          heavy: {fontFamily: 'System', fontWeight: '800'},
        },
      }}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          allPermissionsGranted ? (
            <RootStack.Screen name="Main" component={MainNavigator} />
          ) : (
            <>
              <RootStack.Screen name="Permissions">
                {(props) => (
                  <PermissionsScreen
                    {...props}
                    onPermissionsGranted={() => setAllPermissionsGranted(true)}
                  />
                )}
              </RootStack.Screen>
              <RootStack.Screen name="Main" component={MainNavigator} />
            </>
          )
        ) : (
          <RootStack.Screen name="Auth" component={AuthNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

export default App;
