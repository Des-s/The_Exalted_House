package com.exaltedhouse.config;

import com.exaltedhouse.storage.StorageService;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Serves locally stored uploads in development (when Cloudinary is not configured). */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final StorageService storage;

    public WebConfig(StorageService storage) {
        this.storage = storage;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        if (!storage.usesCloudinary()) {
            registry.addResourceHandler("/uploads/**")
                .addResourceLocations(storage.localDir().toUri().toString() + "/");
        }
    }
}
