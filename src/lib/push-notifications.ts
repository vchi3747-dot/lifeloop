import { PushNotifications } from "@capacitor/push-notifications";
import { supabase } from "@/integrations/supabase/client";

let _registered = false;

/**
 * Register for push notifications on Android.
 * - Requests permission
 * - Registers the device with FCM
 * - Saves the token to Supabase
 * - Listens for incoming notifications
 */
export async function registerForPushNotifications(userId: string) {
  if (_registered) return;
  if (typeof window === "undefined") return;

  // Only run on native (Capacitor) platforms
  try {
    const isCapacitor = !!(window as any).Capacitor;
    if (!isCapacitor) return;
  } catch {
    return;
  }

  try {
    // Check / request permissions
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === "prompt") {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== "granted") {
      console.warn("[Push] Permission denied");
      return;
    }

    // Create Android notification channel with device default sound
    await PushNotifications.createChannel({
      id: "lyfelon_messages",
      name: "Messages",
      description: "Chat message notifications",
      importance: 5,
      visibility: 1,
      vibration: true,
    }).catch(() => {});

    // Add listeners BEFORE register() so we don't miss the registration event
    PushNotifications.addListener("registration", async (token) => {
      console.log("[Push] Token:", token.value);
      try {
        await supabase.rpc("save_fcm_token", {
          p_token: token.value,
          p_platform: "android",
        });
      } catch (e) {
        console.error("[Push] Failed to save token:", e);
      }
    });

    // Listen for incoming notifications (app in foreground)
    PushNotifications.addListener("pushNotificationReceived", (notification) => {
      console.log("[Push] Received in foreground:", notification);
      // You could show an in-app toast here if desired
    });

    // Listen for notification tap (opens app from notification)
    PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
      console.log("[Push] Action performed:", action);
      // Could navigate to chat tab, etc.
    });

    // Register with FCM
    await PushNotifications.register();
    _registered = true;
  } catch (e) {
    console.error("[Push] Registration failed:", e);
  }
}

/**
 * Remove the current device token from Supabase (call on logout).
 */
export async function unregisterPushToken() {
  try {
    const isCapacitor = !!(window as any).Capacitor;
    if (!isCapacitor) return;

    const token = await PushNotifications.getRegistration();
    if (token?.registrationId) {
      await supabase.rpc("delete_fcm_token", { p_token: token.registrationId });
    }
    PushNotifications.removeAllListeners();
    _registered = false;
  } catch {
    // silent
  }
}
