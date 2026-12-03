package com.exaltedhouse.storage;

import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/**
 * Stores images in Cloudinary when CLOUDINARY_URL is set; otherwise on local disk (development).
 * Every upload passes: extension check -> MIME check -> content (magic bytes) check -> size check.
 */
@Service
public class StorageService {

    private static final Logger log = LoggerFactory.getLogger(StorageService.class);
    private static final Set<String> EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");
    private static final Set<String> MIME_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final long MAX_BYTES = 15L * 1024 * 1024;

    public enum Tier { ORIGINAL, HIGH, OPTIMIZED }

    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final Path localDir;
    private final String publicBaseUrl;
    private final RestClient http = RestClient.create();

    public StorageService(@Value("${app.storage.cloudinary-url}") String cloudinaryUrl,
                          @Value("${app.storage.local-dir}") String localDir,
                          @Value("${app.public-base-url}") String publicBaseUrl) {
        if (cloudinaryUrl != null && !cloudinaryUrl.isBlank()) {
            URI uri = URI.create(cloudinaryUrl.trim());
            String[] creds = uri.getUserInfo().split(":", 2);
            this.apiKey = creds[0];
            this.apiSecret = creds[1];
            this.cloudName = uri.getHost();
        } else {
            this.apiKey = null;
            this.apiSecret = null;
            this.cloudName = null;
        }
        this.localDir = Path.of(localDir).toAbsolutePath().normalize();
        this.publicBaseUrl = publicBaseUrl.replaceAll("/+$", "");
    }

    public boolean usesCloudinary() { return cloudName != null; }

    public Path localDir() { return localDir; }

    public StoredFile store(MultipartFile file, String folder) {
        String ext = validate(file);
        try {
            return usesCloudinary() ? uploadToCloudinary(file, folder) : storeLocally(file, folder, ext);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Could not store the file", e);
        }
    }

    public void delete(String publicId) {
        if (publicId == null || publicId.isBlank()) return;
        try {
            if (usesCloudinary()) {
                long ts = Instant.now().getEpochSecond();
                MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
                form.add("public_id", publicId);
                form.add("timestamp", String.valueOf(ts));
                form.add("api_key", apiKey);
                form.add("signature", sign(Map.of("public_id", publicId, "timestamp", String.valueOf(ts))));
                http.post().uri("https://api.cloudinary.com/v1_1/{c}/image/destroy", cloudName)
                    .contentType(MediaType.MULTIPART_FORM_DATA).body(form).retrieve().toBodilessEntity();
            } else {
                Path p = localDir.resolve(publicId).normalize();
                if (p.startsWith(localDir)) Files.deleteIfExists(p);
            }
        } catch (Exception e) {
            log.warn("Could not delete stored file {}: {}", publicId, e.getMessage());
        }
    }

    /** URL for a download tier. Cloudinary renders smaller copies on the fly; local files have one size. */
    public String downloadUrl(String url, Tier tier) {
        if (!url.contains("res.cloudinary.com") || !url.contains("/upload/")) return url;
        String t = switch (tier) {
            case ORIGINAL -> "fl_attachment";
            case HIGH -> "c_limit,w_2048,q_90,fl_attachment";
            case OPTIMIZED -> "c_limit,w_1280,q_auto:eco,f_jpg,fl_attachment";
        };
        return url.replaceFirst("/upload/", "/upload/" + t + "/");
    }

    private String validate(MultipartFile file) {
        if (file == null || file.isEmpty()) throw bad("The file is empty");
        String name = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        int dot = name.lastIndexOf('.');
        String ext = dot < 0 ? "" : name.substring(dot + 1).toLowerCase(Locale.ROOT);
        if (!EXTENSIONS.contains(ext)) throw bad("Only JPG, PNG and WebP images are allowed");
        if (file.getContentType() == null || !MIME_TYPES.contains(file.getContentType().toLowerCase(Locale.ROOT))) {
            throw bad("Only JPG, PNG and WebP images are allowed");
        }
        if (file.getSize() > MAX_BYTES) throw bad("Images must be 15 MB or smaller");
        try (InputStream in = file.getInputStream()) {
            byte[] head = in.readNBytes(12);
            if (!looksLikeImage(head)) throw bad("The file is not a valid image");
        } catch (IOException e) {
            throw bad("Could not read the file");
        }
        return ext.equals("jpeg") ? "jpg" : ext;
    }

    private static boolean looksLikeImage(byte[] h) {
        if (h.length >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) return true; // JPEG
        if (h.length >= 8 && (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') return true;   // PNG
        return h.length >= 12 && h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
            && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P';                                       // WebP
    }

    private StoredFile storeLocally(MultipartFile file, String folder, String ext) throws IOException {
        String safeFolder = folder.replaceAll("[^a-zA-Z0-9_-]", "");
        String relative = safeFolder + "/" + UUID.randomUUID() + "." + ext;
        Path target = localDir.resolve(relative).normalize();
        Files.createDirectories(target.getParent());
        try (InputStream in = file.getInputStream()) {
            Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
        }
        String url = publicBaseUrl + "/uploads/" + relative;
        return new StoredFile(url, url, relative, file.getOriginalFilename());
    }

    private StoredFile uploadToCloudinary(MultipartFile file, String folder) throws IOException {
        long ts = Instant.now().getEpochSecond();
        String fullFolder = "exalted-house/" + folder;
        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", new ByteArrayResource(file.getBytes()) {
            @Override public String getFilename() { return file.getOriginalFilename(); }
        });
        form.add("api_key", apiKey);
        form.add("timestamp", String.valueOf(ts));
        form.add("folder", fullFolder);
        form.add("signature", sign(Map.of("folder", fullFolder, "timestamp", String.valueOf(ts))));
        JsonNode res = http.post().uri("https://api.cloudinary.com/v1_1/{c}/image/upload", cloudName)
            .contentType(MediaType.MULTIPART_FORM_DATA).body(form).retrieve().body(JsonNode.class);
        if (res == null || !res.hasNonNull("secure_url")) throw new IOException("Cloudinary returned no URL");
        String url = res.get("secure_url").asText();
        String thumb = url.replaceFirst("/upload/", "/upload/c_fill,g_auto,w_600,h_600,q_auto,f_auto/");
        return new StoredFile(url, thumb, res.get("public_id").asText(), file.getOriginalFilename());
    }

    private String sign(Map<String, String> params) {
        StringBuilder sb = new StringBuilder();
        new TreeMap<>(params).forEach((k, v) -> {
            if (!sb.isEmpty()) sb.append('&');
            sb.append(k).append('=').append(v);
        });
        sb.append(apiSecret);
        try {
            return HexFormat.of().formatHex(
                MessageDigest.getInstance("SHA-1").digest(sb.toString().getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static ResponseStatusException bad(String msg) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, msg);
    }
}
