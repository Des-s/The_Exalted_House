package com.exaltedhouse.storage;

import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** Single-image upload for staff: Daily Word backgrounds, sermon thumbnails, event and ministry images. */
@RestController
public class UploadController {

    private final StorageService storage;

    public UploadController(StorageService storage) {
        this.storage = storage;
    }

    @PostMapping("/api/uploads/image")
    @PreAuthorize("hasAnyRole('MEDIA','PASTOR','ADMIN')")
    public Map<String, String> upload(@RequestParam("file") MultipartFile file,
                                      @RequestParam(defaultValue = "general") String folder) {
        StoredFile f = storage.store(file, folder);
        return Map.of("url", f.url(), "thumbnailUrl", f.thumbnailUrl());
    }
}
