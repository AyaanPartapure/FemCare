package org.gradle.wrapper;
import java.io.*;import java.net.*;import java.nio.file.*;import java.security.*;import java.util.*;import java.util.zip.*;
/** Minimal fallback launcher for the pinned Gradle distribution. */
public class GradleWrapperMain {
 public static void main(String[] args) throws Exception {
  String url="https://services.gradle.org/distributions/gradle-8.9-bin.zip";
  boolean win=System.getProperty("os.name").toLowerCase(Locale.ROOT).contains("win");
  String home=System.getenv("GRADLE_USER_HOME"); if(home==null||home.isBlank())home=System.getProperty("user.home")+File.separator+".gradle";
  Path cache=Path.of(home,"femcare-bootstrap","8.9"), dist=cache.resolve("gradle-8.9"), exe=dist.resolve(win?"bin/gradle.bat":"bin/gradle");
  if(!Files.exists(exe)){
   Files.createDirectories(cache);Path zip=cache.resolve("gradle-8.9-bin.zip");
   System.out.println("Downloading official Gradle 8.9 distribution (first build only)...");
   try(InputStream in=new URL(url).openStream()){Files.copy(in,zip,StandardCopyOption.REPLACE_EXISTING);}
   String expected;try(InputStream in=new URL(url+".sha256").openStream()){expected=new String(in.readAllBytes(),java.nio.charset.StandardCharsets.US_ASCII).trim().split("\\s+")[0];}
   MessageDigest md=MessageDigest.getInstance("SHA-256");try(InputStream in=Files.newInputStream(zip)){byte[] buf=new byte[65536];for(int n;(n=in.read(buf))!=-1;)md.update(buf,0,n);}
   String actual=HexFormat.of().formatHex(md.digest());if(!actual.equalsIgnoreCase(expected)){Files.deleteIfExists(zip);throw new SecurityException("Gradle checksum mismatch");}
   try(ZipInputStream zin=new ZipInputStream(Files.newInputStream(zip))){for(ZipEntry e;(e=zin.getNextEntry())!=null;){Path dest=cache.resolve(e.getName()).normalize();if(!dest.startsWith(cache))throw new IOException("Unsafe zip path");if(e.isDirectory())Files.createDirectories(dest);else{Files.createDirectories(dest.getParent());Files.copy(zin,dest,StandardCopyOption.REPLACE_EXISTING);}}}
   Files.deleteIfExists(zip);
  }
  List<String> cmd=new ArrayList<>();if(win){cmd.add("cmd.exe");cmd.add("/d");cmd.add("/c");}else{exe.toFile().setExecutable(true);}
  cmd.add(exe.toString());cmd.addAll(Arrays.asList(args));System.exit(new ProcessBuilder(cmd).inheritIO().start().waitFor());
 }
}
