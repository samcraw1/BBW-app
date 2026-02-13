import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { OnboardingStackParamList } from '../types';

// Lazy imports — these will be created by the onboarding agent
import { OnboardingNameScreen } from '../screens/Onboarding/OnboardingNameScreen';
import { OnboardingBirthdayScreen } from '../screens/Onboarding/OnboardingBirthdayScreen';
import { OnboardingGenderScreen } from '../screens/Onboarding/OnboardingGenderScreen';
import { OnboardingPhotosScreen } from '../screens/Onboarding/OnboardingPhotosScreen';
import { OnboardingBodyTypeScreen } from '../screens/Onboarding/OnboardingBodyTypeScreen';
import { OnboardingBioScreen } from '../screens/Onboarding/OnboardingBioScreen';
import { OnboardingPromptsScreen } from '../screens/Onboarding/OnboardingPromptsScreen';
import { OnboardingLookingForScreen } from '../screens/Onboarding/OnboardingLookingForScreen';
import { OnboardingPreferencesScreen } from '../screens/Onboarding/OnboardingPreferencesScreen';
import { OnboardingLocationScreen } from '../screens/Onboarding/OnboardingLocationScreen';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        gestureEnabled: false,
      }}
    >
      <Stack.Screen name="OnboardingName" component={OnboardingNameScreen} />
      <Stack.Screen name="OnboardingBirthday" component={OnboardingBirthdayScreen} />
      <Stack.Screen name="OnboardingGender" component={OnboardingGenderScreen} />
      <Stack.Screen name="OnboardingPhotos" component={OnboardingPhotosScreen} />
      <Stack.Screen name="OnboardingBodyType" component={OnboardingBodyTypeScreen} />
      <Stack.Screen name="OnboardingBio" component={OnboardingBioScreen} />
      <Stack.Screen name="OnboardingPrompts" component={OnboardingPromptsScreen} />
      <Stack.Screen name="OnboardingLookingFor" component={OnboardingLookingForScreen} />
      <Stack.Screen name="OnboardingPreferences" component={OnboardingPreferencesScreen} />
      <Stack.Screen name="OnboardingLocation" component={OnboardingLocationScreen} />
    </Stack.Navigator>
  );
}
