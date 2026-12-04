package expo.modules.screenobserver

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.PixelFormat
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Base64
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import kotlin.math.abs

class ScreenObserverModule : Module() {
  private val requestCode = 40921
  private var captureIntervalMs = 2500L
  private var pendingPromise: Promise? = null
  private var mediaProjection: MediaProjection? = null
  private var virtualDisplay: VirtualDisplay? = null
  private var imageReader: ImageReader? = null
  private var isCapturing = false
  private var lastFrameSignature = 0
  private val mainHandler = Handler(Looper.getMainLooper())

  private val projectionCallback = object : MediaProjection.Callback() {
    override fun onStop() {
      releaseAll("interrupted", "Stopped by Android system or user")
    }
  }

  private val frameRunnable = object : Runnable {
    override fun run() {
      if (!isCapturing) return
      grabFrameAndEmit()
      mainHandler.postDelayed(this, captureIntervalMs)
    }
  }

  private fun consumeSharedText(intent: Intent?): String? {
    if (intent == null) return null
    if (intent.action != Intent.ACTION_SEND) return null
    val mime = intent.type ?: ""
    if (!mime.startsWith("text/")) return null

    val text = intent.getStringExtra(Intent.EXTRA_TEXT)?.trim()
    val subject = intent.getStringExtra(Intent.EXTRA_SUBJECT)?.trim()
    if (text.isNullOrEmpty() && subject.isNullOrEmpty()) return null

    // Clear extras after reading so the same share does not re-trigger on reload
    intent.removeExtra(Intent.EXTRA_TEXT)
    intent.removeExtra(Intent.EXTRA_SUBJECT)
    intent.action = Intent.ACTION_MAIN

    return when {
      !subject.isNullOrEmpty() && !text.isNullOrEmpty() && !text.startsWith(subject) ->
        "$subject\n$text"
      !text.isNullOrEmpty() -> text
      else -> subject
    }
  }

  override fun definition() = ModuleDefinition {
    Name("MemoSphereScreenObserver")

    Events("onCaptureStateChange", "onFrameCaptured", "onSharedText")

    AsyncFunction("getSharedText") { promise: Promise ->
      val activity = appContext.currentActivity
      val shared = consumeSharedText(activity?.intent)
      promise.resolve(shared)
    }

    AsyncFunction("setCaptureInterval") { intervalMs: Int, promise: Promise ->
      val clamped = intervalMs.toLong().coerceIn(1500L, 30000L)
      captureIntervalMs = clamped
      if (isCapturing) {
        mainHandler.removeCallbacks(frameRunnable)
        mainHandler.postDelayed(frameRunnable, captureIntervalMs)
      }
      promise.resolve(clamped.toInt())
    }

    AsyncFunction("startCapture") { promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.resolve(mapOf("state" to "unavailable", "detail" to "No active Android activity"))
        return@AsyncFunction
      }
      val manager = activity.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
      pendingPromise = promise
      activity.startActivityForResult(manager.createScreenCaptureIntent(), requestCode)
    }

    AsyncFunction("stopCapture") { promise: Promise ->
      releaseAll("stopped", "Stopped by user")
      promise.resolve(mapOf("state" to "stopped"))
    }

    OnNewIntent { intent ->
      val shared = consumeSharedText(intent)
      if (!shared.isNullOrEmpty()) {
        sendEvent("onSharedText", mapOf("text" to shared))
      }
    }

    OnActivityResult { _, payload ->
      if (payload.requestCode != requestCode) return@OnActivityResult
      val promise = pendingPromise
      pendingPromise = null

      val data: Intent? = payload.data
      val activity = appContext.currentActivity
      if (payload.resultCode == Activity.RESULT_OK && data != null && activity != null) {
        // Android 14/15: wait until ScreenCaptureForegroundService calls startForeground() BEFORE getMediaProjection()
        ScreenCaptureForegroundService.onForegroundReady = {
          mainHandler.post {
            try {
              val manager = activity.getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
              val projection = manager.getMediaProjection(payload.resultCode, data)
              if (projection == null) {
                releaseAll("unavailable", "Failed to start MediaProjection")
                promise?.resolve(mapOf("state" to "unavailable", "detail" to "Failed to start MediaProjection"))
              } else {
                mediaProjection = projection
                projection.registerCallback(projectionCallback, mainHandler)
                setupVirtualDisplay(activity, projection)
                isCapturing = true
                lastFrameSignature = 0
                mainHandler.postDelayed(frameRunnable, 1500L)
                sendEvent("onCaptureStateChange", mapOf("state" to "started", "detail" to "Live observation active"))
                promise?.resolve(mapOf("state" to "started"))
              }
            } catch (e: Exception) {
              releaseAll("unavailable", e.message ?: "MediaProjection failed")
              promise?.resolve(mapOf("state" to "unavailable", "detail" to (e.message ?: "MediaProjection failed")))
            }
          }
        }
        startForegroundServiceCompat(activity)
      } else {
        sendEvent("onCaptureStateChange", mapOf("state" to "denied", "detail" to "User denied screen capture"))
        promise?.resolve(mapOf("state" to "denied"))
      }
    }

    OnDestroy {
      releaseAll("stopped", "App destroyed")
    }
  }

  private fun startForegroundServiceCompat(context: Context) {
    val svcIntent = Intent(context, ScreenCaptureForegroundService::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      context.startForegroundService(svcIntent)
    } else {
      context.startService(svcIntent)
    }
  }

  private fun setupVirtualDisplay(activity: Activity, projection: MediaProjection) {
    val metrics = activity.resources.displayMetrics
    val width = (metrics.widthPixels / 2).coerceAtLeast(360)
    val height = (metrics.heightPixels / 2).coerceAtLeast(640)
    val density = metrics.densityDpi

    imageReader = ImageReader.newInstance(width, height, PixelFormat.RGBA_8888, 2)
    virtualDisplay = projection.createVirtualDisplay(
      "MemoSphereObserverDisplay",
      width,
      height,
      density,
      DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
      imageReader!!.surface,
      null,
      mainHandler
    )
  }

  private fun grabFrameAndEmit() {
    val reader = imageReader ?: return
    val image = reader.acquireLatestImage() ?: return
    try {
      val plane = image.planes[0]
      val buffer = plane.buffer
      val pixelStride = plane.pixelStride
      val rowStride = plane.rowStride
      val rowPadding = rowStride - pixelStride * image.width

      val rawBitmap = Bitmap.createBitmap(
        image.width + rowPadding / pixelStride,
        image.height,
        Bitmap.Config.ARGB_8888
      )
      rawBitmap.copyPixelsFromBuffer(buffer)
      val cropped = Bitmap.createBitmap(rawBitmap, 0, 0, image.width, image.height)
      rawBitmap.recycle()

      val out = ByteArrayOutputStream()
      cropped.compress(Bitmap.CompressFormat.JPEG, 60, out)
      cropped.recycle()
      val bytes = out.toByteArray()

      val signature = bytes.size / 1024
      if (lastFrameSignature != 0 && abs(signature - lastFrameSignature) < 2) {
        return
      }
      lastFrameSignature = signature

      val b64 = Base64.encodeToString(bytes, Base64.NO_WRAP)
      sendEvent("onFrameCaptured", mapOf("base64" to b64, "mimeType" to "image/jpeg"))
    } catch (_: Exception) {
    } finally {
      image.close()
    }
  }

  private fun releaseAll(state: String, detail: String) {
    isCapturing = false
    ScreenCaptureForegroundService.onForegroundReady = null
    mainHandler.removeCallbacks(frameRunnable)
    try { virtualDisplay?.release() } catch (_: Exception) {}
    try { imageReader?.close() } catch (_: Exception) {}
    try { mediaProjection?.unregisterCallback(projectionCallback) } catch (_: Exception) {}
    try { mediaProjection?.stop() } catch (_: Exception) {}
    virtualDisplay = null
    imageReader = null
    mediaProjection = null

    try {
      val ctx = appContext.reactContext
      ctx?.stopService(Intent(ctx, ScreenCaptureForegroundService::class.java))
    } catch (_: Exception) {}

    sendEvent("onCaptureStateChange", mapOf("state" to state, "detail" to detail))
  }
}
