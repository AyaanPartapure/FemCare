package com.femcare.mobile;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.net.Uri;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.*;

/** Narrow, read-only, same-origin proxy for the locally bundled prototype UI.
 * No arbitrary URLs, redirects, public addresses, writes or JavascriptInterface. */
final class BridgeProxy {
    private static final int MAX_RESPONSE = 1024 * 1024;
    private static final Map<String,String> RESPONSE_HEADERS = Collections.singletonMap("Cache-Control", "no-store");
    private BridgeProxy() {}
    static WebResourceResponse error(int code, String reason, String message) {
        // All messages are constants, never user input or raw exceptions.
        return new WebResourceResponse("application/json", "UTF-8", code, reason, RESPONSE_HEADERS,
            new ByteArrayInputStream(("{\"error\":\"" + message + "\"}").getBytes(StandardCharsets.UTF_8)));
    }
    private static String header(WebResourceRequest request, String name) {
        for (Map.Entry<String,String> e : request.getRequestHeaders().entrySet()) {
            if (name.equalsIgnoreCase(e.getKey())) return e.getValue();
        }
        return "";
    }
    private static boolean validHost(String host) {
        // Exact numeric private IPv4 or loopback, with explicit port. No DNS resolution.
        if (host == null || !host.matches("(?:0|[1-9][0-9]{0,2})(?:\\.(?:0|[1-9][0-9]{0,2})){3}:[0-9]{1,5}")) return false;
        String[] pair = host.split(":"); String[] octets = pair[0].split("\\.");
        int[] ip = new int[4];
        try {
            for (int i=0;i<4;i++) { ip[i]=Integer.parseInt(octets[i]); if(ip[i]>255) return false; }
            int port=Integer.parseInt(pair[1]); if(port<1024 || port>65535) return false;
        } catch(NumberFormatException e) { return false; }
        return pair[0].equals("127.0.0.1") || ip[0]==10 || (ip[0]==172 && ip[1]>=16 && ip[1]<=31) || (ip[0]==192 && ip[1]==168);
    }
    static WebResourceResponse handle(WebResourceRequest request) {
        Uri u=request.getUrl(); String path=u.getPath(); String query=u.getEncodedQuery();
        if (!"GET".equals(request.getMethod()) || request.isForMainFrame()) return error(403,"Forbidden","Read-only app requests only");
        if (!Arrays.asList("/api/v1/status","/api/v1/latest","/api/v1/history").contains(path)) return error(404,"Not found","Unknown bridge route");
        if (query!=null && (!path.equals("/api/v1/history") || !query.matches("limit=[0-9]{1,3}"))) return error(400,"Bad request","Invalid query");
        String host=header(request,"X-FemCare-Host"), auth=header(request,"Authorization");
        if (!validHost(host)) return error(400,"Bad request","Use a private IPv4 address and port");
        if (!auth.matches("Bearer [A-Za-z0-9_-]{24,128}")) return error(401,"Unauthorized","Enter bridge token");
        HttpURLConnection connection=null;
        try {
            connection=(HttpURLConnection)new URL("http://"+host+path+(query==null?"":"?"+query)).openConnection(java.net.Proxy.NO_PROXY);
            connection.setRequestMethod("GET"); connection.setConnectTimeout(2500); connection.setReadTimeout(3500);
            connection.setInstanceFollowRedirects(false); connection.setUseCaches(false);
            connection.setRequestProperty("Authorization",auth); connection.setRequestProperty("Accept","application/json");
            int code=connection.getResponseCode();
            if (code==401) return error(401,"Unauthorized","Bridge token rejected");
            if (code!=200) return error(502,"Bad gateway","Bridge returned an unexpected response");
            String type=connection.getContentType();
            if (type==null || !type.toLowerCase(Locale.ROOT).startsWith("application/json")) return error(502,"Bad gateway","Bridge response is not JSON");
            ByteArrayOutputStream body=new ByteArrayOutputStream();
            try(InputStream in=connection.getInputStream()) {
                byte[] buf=new byte[8192]; int n;
                while((n=in.read(buf))!=-1) {
                    if(body.size()+n>MAX_RESPONSE) return error(502,"Bad gateway","Bridge response too large");
                    body.write(buf,0,n);
                }
            }
            return new WebResourceResponse("application/json","UTF-8",200,"OK",RESPONSE_HEADERS,new ByteArrayInputStream(body.toByteArray()));
        } catch (Exception e) {
            return error(503,"Unavailable","Bridge unavailable: verify address, network, and debug APK");
        } finally { if(connection!=null) connection.disconnect(); }
    }
}
