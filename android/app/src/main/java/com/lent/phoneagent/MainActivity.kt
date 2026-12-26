package com.lent.phoneagent
import android.app.Activity;import android.os.Bundle;import android.webkit.*
import java.io.File
// Native shell: loads bundled PWA from assets; Gemma3n model file lives in filesDir/models/
// (downloaded once on Wi-Fi, ~2-3GB int4 .task) and is loaded by MediaPipe LlmInference
// with vision modality when present. No model = fast local brain + cloud image engines.
class MainActivity:Activity(){
 override fun onCreate(b:Bundle?){super.onCreate(b)
  val w=WebView(this);w.settings.javaScriptEnabled=true;w.settings.domStorageEnabled=true
  w.settings.mediaPlaybackRequiresUserGesture=false;w.webViewClient=WebViewClient()
  w.webChromeClient=WebChromeClient()
  val model=File(filesDir,"models/gemma-3n-E2B-it-int4.task")
  w.loadUrl("file:///android_asset/index.html?ondevice="+(if(model.exists())"gemma3n" else "lite"))
  setContentView(w)}}
