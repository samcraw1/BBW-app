import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { supabase } from '../api/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  if (!Device.isDevice) return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!projectId || projectId === 'your-eas-project-id') return null;

  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch {
    return null;
  }
}

async function persistToken(userId: string, token: string) {
  // Stored on the users row for now; move to a dedicated `push_tokens` table
  // once multi-device support is added.
  await supabase
    .from('users')
    .update({ push_token: token })
    .eq('id', userId);
}

export function usePushNotifications(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    let mounted = true;
    (async () => {
      const token = await registerForPushNotificationsAsync();
      if (mounted && token) await persistToken(userId, token);
    })();
    return () => {
      mounted = false;
    };
  }, [userId]);
}
