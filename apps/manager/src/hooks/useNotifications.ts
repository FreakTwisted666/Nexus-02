import { useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useAction } from 'convex/react';
import { api } from '../../../../convex/_generated/api';
import { createLogger } from '../utils/logger';

const logger = createLogger({ context: 'useNotifications' });

// Configure how notifications should behave when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

interface UseNotificationsResult {
  expoPushToken: string | undefined;
  notification: Notifications.Notification | undefined;
  sendPushNotification: (token: string, title: string, body: string, data?: any) => Promise<void>;
}

export const useNotifications = (): UseNotificationsResult => {
  const [expoPushToken, setExpoPushToken] = useState<string | undefined>(undefined);
  const [notification, setNotification] = useState<Notifications.Notification | undefined>(undefined);
  const notificationListener = useRef<Notifications.Subscription>();
  const responseListener = useRef<Notifications.Subscription>();
  const sendPush = useAction(api.notifications.sendPush);

  useEffect(() => {
    registerForPushNotificationsAsync().then(token => setExpoPushToken(token));

    // Listen for notifications received while app is foregrounded
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
    });

    // Listen for user interaction with notification (tap)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      logger.debug('Notification response received', { response });
      // Handle navigation or action here
    });

    return () => {
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  const sendPushNotification = async (expoPushToken: string, title: string, body: string, data: any = {}) => {
    try {
      await sendPush({
        token: expoPushToken,
        title,
        body,
        data,
      });
    } catch (error) {
      logger.error('Error sending notification', { token: expoPushToken, title }, error);
    }
  };

  return {
    expoPushToken,
    notification,
    sendPushNotification,
  };
};

async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      logger.warn('Failed to get push token for push notification (permission not granted)');
      return;
    }
    
    // Get the projectId if defined in app config
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      
    try {
        token = (await Notifications.getExpoPushTokenAsync({
            projectId,
        })).data;
        logger.info('Expo push token acquired');
    } catch (e) {
        logger.error('Error fetching push token', undefined, e);
    }
    
  } else {
    logger.warn('Must use physical device for push notifications');
  }

  return token;
}

export default useNotifications;
