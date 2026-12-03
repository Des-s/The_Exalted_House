package com.exaltedhouse.notifications;

import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/** Sends email when MAIL_HOST is configured; otherwise logs what would have been sent. */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> sender;
    private final String from;
    private final String host;

    public EmailService(ObjectProvider<JavaMailSender> sender,
                        @Value("${app.mail.from}") String from,
                        @Value("${spring.mail.host:}") String host) {
        this.sender = sender;
        this.from = from;
        this.host = host;
    }

    @Async
    public void send(String to, String subject, String text) {
        send(to, subject, text, null, null);
    }

    @Async
    public void send(String to, String subject, String text, String attachmentName, byte[] attachment) {
        JavaMailSender mail = host == null || host.isBlank() ? null : sender.getIfAvailable();
        if (mail == null || to == null || to.isBlank()) {
            log.info("[email not configured] to={} subject={}\n{}", to, subject, text);
            return;
        }
        try {
            MimeMessage msg = mail.createMimeMessage();
            MimeMessageHelper h = new MimeMessageHelper(msg, attachment != null, "UTF-8");
            h.setFrom(from);
            h.setTo(to);
            h.setSubject(subject);
            h.setText(text, false);
            if (attachment != null) h.addAttachment(attachmentName, new ByteArrayResource(attachment));
            mail.send(msg);
        } catch (Exception e) {
            log.warn("Failed to send email to {}: {}", to, e.getMessage());
        }
    }
}
