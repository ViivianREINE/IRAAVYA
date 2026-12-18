import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

async function ensure(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('gentle', { name: 'Gentle reminders', importance: Notifications.AndroidImportance.DEFAULT, lightColor: '#B76E79' });
    }
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** Ask "how is the pain now?" about 45 minutes after a relief method was logged without an after-score. */
export async function remindRelief(title: string, body: string, reliefId: string) {
  if (!(await ensure())) return;
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { url: `/relief?id=${reliefId}` } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 45 * 60, channelId: 'gentle' },
    });
  } catch {
    /* ignore */
  }
}

const DAILY_ID = 'iraavya-daily';
export async function setDailyReminder(on: boolean, title: string, body: string) {
  if (Platform.OS === 'web') return false;
  try {
    await Notifications.cancelScheduledNotificationAsync(DAILY_ID).catch(() => {});
    if (!on) return true;
    if (!(await ensure())) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: DAILY_ID,
      content: { title, body, data: { url: '/log' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 20, minute: 30, channelId: 'gentle' },
    });
    return true;
  } catch {
    return false;
  }
}
