package id.my.asesmenklinis;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.PermissionRequest;
import android.webkit.SafeBrowsingResponse;
import android.webkit.SslErrorHandler;
import android.net.http.SslError;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.JavascriptInterface;
import android.view.WindowManager;
import android.webkit.WebViewClient;
import android.widget.Toast;

import android.webkit.ValueCallback;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {
    private static final String APP_URL = "https://asesmenklinis.my.id/";
    private static final String APP_HOST = "asesmenklinis.my.id";
    private static final String WWW_HOST = "www.asesmenklinis.my.id";
    private static final int FILE_CHOOSER_REQUEST = 4107;
    private static final int MEDIA_PERMISSION_REQUEST = 4108;

    private WebView webView;
    private ValueCallback<Uri[]> uploadCallback;
    private PermissionRequest pendingWebPermissionRequest;
    private String[] pendingAndroidPermissions = new String[0];
    private String[] pendingWebResources = new String[0];
    private String pendingMediaOrigin = "";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Default is unprotected; the trusted web UI enables protection only for client-link views.
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
        webView = new WebView(this);
        webView.addJavascriptInterface(new ClientPrivacyBridge(), "AndroidPrivacy");
        setContentView(webView);
        configureWebView();

        if (savedInstanceState == null) {
            webView.loadUrl(APP_URL);
        } else {
            webView.restoreState(savedInstanceState);
            if (webView.getUrl() == null) webView.loadUrl(APP_URL);
        }
    }

    /** JS bridge: applies FLAG_SECURE only while a client questionnaire view is active. */
    private final class ClientPrivacyBridge {
        @JavascriptInterface
        public void setClientScreenProtection(final boolean enabled) {
            runOnUiThread(() -> {
                if (webView == null || webView.getUrl() == null) return;
                Uri current = Uri.parse(webView.getUrl());
                String host = current.getHost() == null ? "" : current.getHost().toLowerCase();
                if (!APP_HOST.equals(host) && !WWW_HOST.equals(host)) return;
                if (enabled) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            });
        }
    }

    /** Only the first-party HTTPS application origin may access WebView media devices. */
    private boolean isTrustedMediaOrigin(Uri origin) {
        if (origin == null || !"https".equalsIgnoreCase(origin.getScheme())) return false;
        String host = origin.getHost() == null ? "" : origin.getHost().toLowerCase();
        int port = origin.getPort();
        return (APP_HOST.equals(host) || WWW_HOST.equals(host)) && (port == -1 || port == 443);
    }

    private boolean isTrustedCurrentPage() {
        if (webView == null || webView.getUrl() == null) return false;
        return isTrustedMediaOrigin(Uri.parse(webView.getUrl()));
    }

    private boolean hasAndroidPermission(String permission) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
            checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private void clearPendingMediaRequest(boolean deny) {
        PermissionRequest request = pendingWebPermissionRequest;
        pendingWebPermissionRequest = null;
        pendingAndroidPermissions = new String[0];
        pendingWebResources = new String[0];
        pendingMediaOrigin = "";
        if (deny && request != null) {
            try { request.deny(); } catch (Exception ignored) {}
        }
    }

    private void finishPendingMediaRequest() {
        PermissionRequest request = pendingWebPermissionRequest;
        if (request == null) return;

        Uri requestedOrigin = Uri.parse(pendingMediaOrigin);
        boolean sameTrustedOrigin = isTrustedMediaOrigin(requestedOrigin) &&
            isTrustedCurrentPage() &&
            Uri.parse(webView.getUrl()).getHost().equalsIgnoreCase(requestedOrigin.getHost());

        boolean granted = sameTrustedOrigin;
        for (String permission : pendingAndroidPermissions) {
            if (!hasAndroidPermission(permission)) {
                granted = false;
                break;
            }
        }

        String[] resources = pendingWebResources.clone();
        clearPendingMediaRequest(false);
        if (granted && resources.length > 0) {
            // Grant only the exact camera/microphone capabilities requested by the trusted page.
            try { request.grant(resources); } catch (Exception ignored) {
                try { request.deny(); } catch (Exception ignoredAgain) {}
            }
        } else {
            try { request.deny(); } catch (Exception ignored) {}
            Toast.makeText(this, "Izin kamera/mikrofon tidak diberikan. Ubah izin aplikasi untuk menggunakan telekonseling.", Toast.LENGTH_LONG).show();
        }
    }

    private void handleWebMediaPermissionRequest(PermissionRequest request) {
        if (request == null) return;
        if (!isTrustedMediaOrigin(request.getOrigin())) {
            request.deny();
            return;
        }

        String[] resources = request.getResources();
        if (resources == null || resources.length == 0) {
            request.deny();
            return;
        }

        List<String> androidPermissions = new ArrayList<>();
        List<String> allowedResources = new ArrayList<>();
        for (String resource : resources) {
            if (PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) {
                allowedResources.add(PermissionRequest.RESOURCE_VIDEO_CAPTURE);
                if (!androidPermissions.contains(Manifest.permission.CAMERA)) {
                    androidPermissions.add(Manifest.permission.CAMERA);
                }
            } else if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) {
                allowedResources.add(PermissionRequest.RESOURCE_AUDIO_CAPTURE);
                if (!androidPermissions.contains(Manifest.permission.RECORD_AUDIO)) {
                    androidPermissions.add(Manifest.permission.RECORD_AUDIO);
                }
            } else {
                // Fail closed for display capture, MIDI, protected media, or future resource types.
                request.deny();
                return;
            }
        }

        if (pendingWebPermissionRequest != null) clearPendingMediaRequest(true);
        pendingWebPermissionRequest = request;
        pendingAndroidPermissions = androidPermissions.toArray(new String[0]);
        pendingWebResources = allowedResources.toArray(new String[0]);
        pendingMediaOrigin = request.getOrigin().toString();

        List<String> missingPermissions = new ArrayList<>();
        for (String permission : pendingAndroidPermissions) {
            if (!hasAndroidPermission(permission)) missingPermissions.add(permission);
        }
        if (missingPermissions.isEmpty()) {
            finishPendingMediaRequest();
            return;
        }

        requestPermissions(missingPermissions.toArray(new String[0]), MEDIA_PERMISSION_REQUEST);
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(false);
        settings.setAllowFileAccess(false);
        // Required by Android's system photo picker for the existing profile-photo upload flow.
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setSafeBrowsingEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase();
                String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase();

                if ("https".equals(scheme) && (APP_HOST.equals(host) || WWW_HOST.equals(host))) {
                    return false;
                }

                // Never allow cleartext HTTP or arbitrary schemes inside the trusted WebView.
                if (!"https".equals(scheme)) return true;

                // Open external HTTPS destinations outside the app's trusted origin.
                try {
                    Intent external = new Intent(Intent.ACTION_VIEW, uri);
                    startActivity(external);
                } catch (Exception ignored) {
                    Toast.makeText(MainActivity.this, "Tautan eksternal tidak dapat dibuka.", Toast.LENGTH_SHORT).show();
                }
                return true;
            }

            @Override
            public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                // Never bypass certificate errors for clinical data.
                handler.cancel();
                Toast.makeText(MainActivity.this, "Koneksi aman gagal diverifikasi. Akses dibatalkan.", Toast.LENGTH_LONG).show();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    Toast.makeText(MainActivity.this, "Halaman tidak dapat dimuat. Periksa koneksi internet lalu coba lagi.", Toast.LENGTH_LONG).show();
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                // Android WebView denies media capture by default. Ask Android first,
                // then grant only CAMERA/AUDIO_CAPTURE to the first-party HTTPS app origin.
                runOnUiThread(() -> handleWebMediaPermissionRequest(request));
            }

            @Override
            public void onPermissionRequestCanceled(PermissionRequest request) {
                if (request != null && request == pendingWebPermissionRequest) {
                    clearPendingMediaRequest(false);
                }
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (uploadCallback != null) uploadCallback.onReceiveValue(null);
                uploadCallback = callback;

                Intent picker = new Intent(Intent.ACTION_GET_CONTENT);
                picker.addCategory(Intent.CATEGORY_OPENABLE);
                picker.setType("image/*");
                try {
                    startActivityForResult(Intent.createChooser(picker, "Pilih foto profil"), FILE_CHOOSER_REQUEST);
                } catch (Exception exception) {
                    uploadCallback = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "Pemilih foto tidak tersedia.", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }
        });

        // Deliberately do not hand clinical downloads to public Downloads or external apps.
        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) ->
            Toast.makeText(this, "Unduhan dinonaktifkan untuk menjaga kerahasiaan data klinis.", Toast.LENGTH_LONG).show()
        );
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == MEDIA_PERMISSION_REQUEST) {
            // PermissionRequest may be cancelled or the page may navigate while the
            // Android system dialog is open; finishPendingMediaRequest rechecks origin
            // and every currently granted OS permission before granting WebView access.
            finishPendingMediaRequest();
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && uploadCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    List<Uri> selected = new ArrayList<>();
                    for (int i = 0; i < count; i++) {
                        Uri item = data.getClipData().getItemAt(i).getUri();
                        if (item != null && "content".equals(item.getScheme())) selected.add(item);
                    }
                    if (!selected.isEmpty()) results = selected.toArray(new Uri[0]);
                } else if (data.getData() != null && "content".equals(data.getData().getScheme())) {
                    results = new Uri[]{data.getData()};
                }
            }
            uploadCallback.onReceiveValue(results);
            uploadCallback = null;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        clearPendingMediaRequest(true);
        if (uploadCallback != null) {
            uploadCallback.onReceiveValue(null);
            uploadCallback = null;
        }
        if (webView != null) {
            webView.stopLoading();
            webView.loadUrl("about:blank");
            webView.clearHistory();
            webView.removeAllViews();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
