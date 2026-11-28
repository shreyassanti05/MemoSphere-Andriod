package expo.modules.screenobserver

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

/**
 * Visible Foreground Service required by Android 10-15 while MediaProjection is active.
 * Ensures the user always sees when screen observation is running.
 */
class ScreenCaptureForegroundService : Service() {
  companion object {
    const val CHANNEL_ID = "memosphere_screen_observer"
    const val NOTIFICATION_ID = 40922
  }

  override fun onCreate() {
    super.onCreate()
    createChannel()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("MemoSphere Screen Observer Active")
      .setContentText("Observing permitted screen frames. Open MemoSphere to stop anytime.")
      .setSmallIcon(android.R.drawable.ic_menu_view)
      .setOngoing(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(
        NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
      )
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
    return START_NOT_STICKY
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun createChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = getSystemService(NotificationManager::class.java)
      val channel = NotificationChannel(
        CHANNEL_ID,
        "MemoSphere Screen Observer",
        NotificationManager.IMPORTANCE_LOW
      )
      manager?.createNotificationChannel(channel)
    }
  }
}
