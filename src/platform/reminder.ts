import * as Notifications from 'expo-notifications';
import { elapsedMilliseconds } from '../core/timer';
import type { Timer } from '../core/timer';
const identifier='tymfelt-25-minute-reminder';
Notifications.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})});
export async function requestReminder() {
  const permissions=await Notifications.requestPermissionsAsync();
  if(!permissions.granted) throw new Error('Enable notifications for Tymfelt in iPhone Settings to use reminders.');
}
// Serialize replacements so an older schedule cannot finish after a pause or stop.
let queue = Promise.resolve();
export function syncReminder(timer:Timer|null,enabled:boolean,target:number) {
  const operation = queue.then(()=>replaceReminder(timer,enabled,target));
  queue = operation.catch(()=>undefined);
  return operation;
}
async function replaceReminder(timer:Timer|null,enabled:boolean,target:number) {
  await Notifications.cancelScheduledNotificationAsync(identifier);
  if(!enabled||!timer||timer.runningSince===null)return;
  const remaining=target-elapsedMilliseconds(timer,Date.now());
  if(remaining<=0)return;
  await Notifications.scheduleNotificationAsync({identifier,content:{title:'A moment to check in',body:'You’ve been tracking for 25 minutes. Keep going, pause, or log your activity.',sound:true},trigger:{type:Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,seconds:Math.max(1,Math.ceil(remaining/1000)),repeats:false}});
}
