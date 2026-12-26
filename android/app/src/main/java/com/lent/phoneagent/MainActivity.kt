package com.lent.phoneagent
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

// Native shell + AUTO-UPDATE: checks GitHub version.json on open, on resume (>1h),
// and every 6h while open; downloads the new APK in background, verifies sha256
// against the GitHub release digest + package/version, then prompts 1-tap install.
// Same package + stable signing key => Android updates in place, data preserved.
// (Android requires the user to confirm sideload installs; silent install is not
// possible for a non-system app, so 1 tap on Install is the floor.)
class MainActivity : Activity() {
    private lateinit var web: WebView
    private val handler = Handler(Looper.getMainLooper())
    private var checking = false
    private val periodic = object : Runnable {
        override fun run() { checkForUpdate(false); handler.postDelayed(this, PERIODIC_MS) }
    }

    companion object {
        const val VERSION_URL = "https://raw.githubusercontent.com/lentjay-AI-tech/phone-agent/main/version.json"
        const val RELEASE_API = "https://api.github.com/repos/lentjay-AI-tech/phone-agent/releases/tags/latest-apk"
        const val PERIODIC_MS = 6L * 60 * 60 * 1000
        const val RESUME_MIN_MS = 60L * 60 * 1000
    }

    inner class UpdateBridge {
        @JavascriptInterface fun checkNow(manual: Boolean) { runOnUiThread { checkForUpdate(manual) } }
        @JavascriptInterface fun setAutoUpdate(on: Boolean) {
            getSharedPreferences("update", MODE_PRIVATE).edit().putBoolean("auto", on).apply()
        }
        @JavascriptInterface fun getVersion(): String = currentVersionName() + " (" + currentVersionCode() + ")"
    }

    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        web = WebView(this)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.mediaPlaybackRequiresUserGesture = false
        web.webViewClient = WebViewClient()
        web.webChromeClient = WebChromeClient()
        web.addJavascriptInterface(UpdateBridge(), "AndroidUpdate")
        val model = File(filesDir, "models/gemma-3n-E2B-it-int4.task")
        web.loadUrl("file:///android_asset/index.html?ondevice=" + (if (model.exists()) "gemma3n" else "lite"))
        setContentView(web)
        handler.postDelayed({ checkForUpdate(false) }, 3000)
        handler.postDelayed(periodic, PERIODIC_MS)
    }

    override fun onResume() {
        super.onResume()
        val last = getSharedPreferences("update", MODE_PRIVATE).getLong("lastCheck", 0)
        if (System.currentTimeMillis() - last > RESUME_MIN_MS) checkForUpdate(false)
    }

    override fun onDestroy() { handler.removeCallbacks(periodic); super.onDestroy() }

    private fun autoOn() = getSharedPreferences("update", MODE_PRIVATE).getBoolean("auto", true)
    private fun currentVersionCode(): Long =
        if (Build.VERSION.SDK_INT >= 28) packageManager.getPackageInfo(packageName, 0).longVersionCode
        else @Suppress("DEPRECATION") packageManager.getPackageInfo(packageName, 0).versionCode.toLong()
    private fun currentVersionName(): String = packageManager.getPackageInfo(packageName, 0).versionName ?: "?"

    private fun fetchText(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = 15000; c.readTimeout = 30000
        c.setRequestProperty("Accept", "application/json")
        c.setRequestProperty("User-Agent", "PhoneAgent-Updater")
        return c.inputStream.bufferedReader().use { it.readText() }
    }

    private fun fetchVersion(): String {
        try { return fetchText(VERSION_URL + "?t=" + System.currentTimeMillis()) }
        catch (e: Exception) {
            // raw CDN hiccup fallback: GitHub contents API (raw media type)
            val c = URL("https://api.github.com/repos/lentjay-AI-tech/phone-agent/contents/version.json?ref=main")
                .openConnection() as HttpURLConnection
            c.connectTimeout = 15000; c.readTimeout = 30000
            c.setRequestProperty("Accept", "application/vnd.github.raw+json")
            c.setRequestProperty("User-Agent", "PhoneAgent-Updater")
            return c.inputStream.bufferedReader().use { it.readText() }
        }
    }

    fun checkForUpdate(manual: Boolean) {
        if (checking) return
        if (!manual && !autoOn()) return
        checking = true
        Thread {
            try {
                val j = JSONObject(fetchVersion())
                val remoteCode = j.getLong("versionCode")
                val remoteName = j.optString("versionName", remoteCode.toString())
                val apkUrl = j.getString("apkUrl")
                val notes = j.optString("notes", "")
                getSharedPreferences("update", MODE_PRIVATE).edit()
                    .putLong("lastCheck", System.currentTimeMillis()).apply()
                val skipped = getSharedPreferences("update", MODE_PRIVATE).getLong("skipped", -1)
                if (remoteCode <= currentVersionCode()) {
                    if (manual) toast("✅ Up to date — v" + currentVersionName())
                    return@Thread
                }
                if (!manual && remoteCode == skipped) return@Thread
                // Auto-download in background, verify, then prompt.
                val apk = downloadApk(apkUrl, remoteCode)
                verifyApk(apk, remoteCode)
                runOnUiThread { promptInstall(apk, remoteName, notes) }
            } catch (e: Exception) {
                if (manual) toast("Update check failed: " + (e.message ?: "offline"))
            } finally { checking = false }
        }.start()
    }

    private fun downloadApk(url: String, code: Long): File {
        val dir = File(cacheDir, "updates"); dir.mkdirs()
        val out = File(dir, "phone-agent-$code.apk")
        val tmp = File(dir, "phone-agent-$code.part")
        var u = URL(url); var hops = 0
        while (true) {
            val c = u.openConnection() as HttpURLConnection
            c.instanceFollowRedirects = false
            c.connectTimeout = 20000; c.readTimeout = 120000
            c.setRequestProperty("User-Agent", "PhoneAgent-Updater")
            val loc = c.getHeaderField("Location")
            if (c.responseCode in 300..399 && loc != null && hops++ < 6) { u = URL(u, loc); continue }
            if (c.responseCode != 200) throw Exception("download HTTP " + c.responseCode)
            c.inputStream.use { input -> tmp.outputStream().use { input.copyTo(it) } }
            break
        }
        if (tmp.length() < 500_000) throw Exception("download too small")
        if (out.exists()) out.delete()
        if (!tmp.renameTo(out)) throw Exception("save failed")
        return out
    }

    private fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { s -> val buf = ByteArray(65536); while (true) { val n = s.read(buf); if (n < 0) break; md.update(buf, 0, n) } }
        return md.digest().joinToString("") { "%02x".format(it) }
    }

    private fun verifyApk(apk: File, remoteCode: Long) {
        // Integrity: sha256 must match the GitHub release asset digest when present.
        try {
            val rel = JSONObject(fetchText(RELEASE_API))
            val assets = rel.optJSONArray("assets")
            if (assets != null) for (i in 0 until assets.length()) {
                val a = assets.getJSONObject(i)
                val digest = a.optString("digest", "")
                if (digest.startsWith("sha256:") && a.optString("name").endsWith(".apk")) {
                    if (sha256(apk) != digest.removePrefix("sha256:").lowercase())
                        throw Exception("sha256 mismatch — download discarded")
                }
            }
        } catch (e: Exception) {
            if ((e.message ?: "").contains("sha256 mismatch")) { apk.delete(); throw e }
            // digest endpoint unreachable: fall through to package/version check below
        }
        @Suppress("DEPRECATION")
        val info = packageManager.getPackageArchiveInfo(apk.absolutePath, PackageManager.GET_SIGNING_CERTIFICATES)
            ?: throw Exception("not a valid APK")
        if (info.packageName != packageName) throw Exception("wrong package")
        val code = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode
                   else @Suppress("DEPRECATION") info.versionCode.toLong()
        if (code != remoteCode) throw Exception("version mismatch ($code != $remoteCode)")
    }

    private fun signatureMatches(apk: File): Boolean {
        return try {
            @Suppress("DEPRECATION")
            val flags = PackageManager.GET_SIGNING_CERTIFICATES
            val installed = packageManager.getPackageInfo(packageName, flags).signingInfo
            val archive = packageManager.getPackageArchiveInfo(apk.absolutePath, flags)?.signingInfo
            if (installed == null || archive == null) return false
            val a = installed.apkContentsSigners.map { sha256Bytes(it.toByteArray()) }.toSet()
            val b = archive.apkContentsSigners.map { sha256Bytes(it.toByteArray()) }.toSet()
            a == b
        } catch (e: Exception) { false }
    }
    private fun sha256Bytes(b: ByteArray) =
        MessageDigest.getInstance("SHA-256").digest(b).joinToString("") { "%02x".format(it) }

    private fun promptInstall(apk: File, remoteName: String, notes: String) {
        if (isFinishing) return
        val sameSig = signatureMatches(apk)
        val msg = StringBuilder("Phone Agent v$remoteName is downloaded and verified.\n")
        if (notes.isNotEmpty()) msg.append("\n").append(notes).append("\n")
        if (sameSig) msg.append("\nTap Install — updates in place, personas/memory kept.")
        else msg.append("\n⚠ One-time signing change: Android will ask to uninstall the old copy first, which erases on-phone memory/personas. Export a memory backup FIRST (🧠 Memory → Export), install, then Import it back. Every update after this one installs in place.")
        val dlg = AlertDialog.Builder(this)
            .setTitle("⬆ Update ready — v$remoteName")
            .setMessage(msg.toString())
            .setPositiveButton("Install update") { _, _ -> installApk(apk) }
            .setNegativeButton("Later", null)
            .setNeutralButton("Skip this version") { _, _ ->
                val code = apk.name.removePrefix("phone-agent-").removeSuffix(".apk").toLongOrNull() ?: -1
                getSharedPreferences("update", MODE_PRIVATE).edit().putLong("skipped", code).apply()
            }
        if (!sameSig) dlg.setNeutralButton("Export backup first") { _, _ ->
            web.evaluateJavascript("exportMemory()", null)
            toast("Backup exported — then tap ⬆ Updates to install")
        }
        dlg.show()
    }

    private fun installApk(apk: File) {
        if (Build.VERSION.SDK_INT >= 26 && !packageManager.canRequestPackageInstalls()) {
            toast("Allow installs from Phone Agent, then tap ⬆ Updates again")
            startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:$packageName")))
            return
        }
        val uri = FileProvider.getUriForFile(this, "$packageName.fileprovider", apk)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        startActivity(intent)
    }

    private fun toast(t: String) = runOnUiThread { Toast.makeText(this, t, Toast.LENGTH_LONG).show() }
}
