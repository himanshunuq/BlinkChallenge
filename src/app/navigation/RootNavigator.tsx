import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { appColors } from '../../constants/appColors';
import { CalibrationScreen } from '../../screens/CalibrationScreen';
import { CameraSetupScreen } from '../../screens/CameraSetupScreen';
import { EyeGazeCalibrationScreen } from '../../screens/EyeGazeCalibrationScreen';
import { EyeGazeResultScreen } from '../../screens/EyeGazeResultScreen';
import { EyeGazeScreen } from '../../screens/EyeGazeScreen';
import { EyeOpennessResultScreen } from '../../screens/EyeOpennessResultScreen';
import { EyeOpennessScreen } from '../../screens/EyeOpennessScreen';
import { EyeShapeCaptureScreen } from '../../screens/EyeShapeCaptureScreen';
import { EyeShapeResultScreen } from '../../screens/EyeShapeResultScreen';
import { GameScreen } from '../../screens/GameScreen';
import { HistoryScreen } from '../../screens/HistoryScreen';
import { HomeScreen } from '../../screens/HomeScreen';
import { ResultScreen } from '../../screens/ResultScreen';
import { SettingsScreen } from '../../screens/SettingsScreen';
import { SplashScreen } from '../../screens/SplashScreen';
import { TutorialScreen } from '../../screens/TutorialScreen';
import type { RootStackParamList } from '../../types';

const Stack = createNativeStackNavigator<RootStackParamList>();

const navigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: appColors.background,
    card: appColors.surface,
    text: appColors.textPrimary,
    border: appColors.surfaceBorder,
    primary: appColors.primary,
  },
};

export const RootNavigator: React.FC = () => {
  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: appColors.background },
        }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="CameraSetup" component={CameraSetupScreen} />
        <Stack.Screen name="Calibration" component={CalibrationScreen} />
        <Stack.Screen
          name="Game"
          component={GameScreen}
          options={{ gestureEnabled: false }}
        />
        <Stack.Screen name="Result" component={ResultScreen} />
        <Stack.Screen name="History" component={HistoryScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="EyeOpenness" component={EyeOpennessScreen} />
        <Stack.Screen
          name="EyeOpennessResult"
          component={EyeOpennessResultScreen}
        />
        <Stack.Screen
          name="EyeShapeCapture"
          component={EyeShapeCaptureScreen}
        />
        <Stack.Screen
          name="EyeShapeResult"
          component={EyeShapeResultScreen}
        />
        <Stack.Screen
          name="EyeGazeCalibration"
          component={EyeGazeCalibrationScreen}
        />
        <Stack.Screen name="EyeGaze" component={EyeGazeScreen} />
        <Stack.Screen name="EyeGazeResult" component={EyeGazeResultScreen} />
        <Stack.Screen name="Tutorial" component={TutorialScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
