package com.exaltedhouse.donations;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.text.NumberFormat;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/** Builds a one-page PDF receipt for a successful gift. */
final class ReceiptPdf {

    private static final Color NAVY = new Color(0x1B, 0x2A, 0x4A);
    private static final Color GOLD = new Color(0xB8, 0x86, 0x3B);

    private ReceiptPdf() {}

    static byte[] build(Donation d, String donorName, ZoneId zone) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document doc = new Document(PageSize.A5, 36, 36, 36, 36);
        PdfWriter.getInstance(doc, out);
        doc.open();

        Font title = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, NAVY);
        Font sub = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, GOLD);
        Font label = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.GRAY);
        Font value = FontFactory.getFont(FontFactory.HELVETICA, 11, Color.BLACK);
        Font amount = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 22, NAVY);

        Paragraph p = new Paragraph("THE EXALTED HOUSE", title);
        p.setAlignment(Element.ALIGN_CENTER);
        doc.add(p);
        p = new Paragraph("Giving Receipt", sub);
        p.setAlignment(Element.ALIGN_CENTER);
        p.setSpacingAfter(18);
        doc.add(p);

        NumberFormat money = NumberFormat.getNumberInstance(Locale.US);
        money.setMinimumFractionDigits(2);
        p = new Paragraph(d.getCurrency() + " " + money.format(d.getAmount()), amount);
        p.setAlignment(Element.ALIGN_CENTER);
        p.setSpacingAfter(18);
        doc.add(p);

        PdfPTable t = new PdfPTable(new float[] {2, 3});
        t.setWidthPercentage(100);
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("d MMMM yyyy, h:mm a").withZone(zone);
        row(t, "Receipt number", d.getProviderReference(), label, value);
        row(t, "Date", d.getPaidAt() == null ? "" : fmt.format(d.getPaidAt()), label, value);
        row(t, "Given by", donorName == null ? "Guest" : donorName, label, value);
        row(t, "Category", d.getCategory().label, label, value);
        row(t, "Payment method", switch (d.getPaymentMethod()) {
            case MOBILE_MONEY -> "Mobile money";
            case CARD -> "Card";
            case BANK_TRANSFER -> "Bank transfer";
        }, label, value);
        if (d.isRecurring()) row(t, "Type", "Monthly recurring gift", label, value);
        doc.add(t);

        p = new Paragraph("\n\"Every man according as he purposeth in his heart, so let him give; not grudgingly, "
            + "or of necessity: for God loveth a cheerful giver.\" — 2 Corinthians 9:7",
            FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 9, Color.DARK_GRAY));
        p.setAlignment(Element.ALIGN_CENTER);
        doc.add(p);
        p = new Paragraph("\nThank you for your generosity.", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, NAVY));
        p.setAlignment(Element.ALIGN_CENTER);
        doc.add(p);

        doc.close();
        return out.toByteArray();
    }

    private static void row(PdfPTable t, String k, String v, Font kf, Font vf) {
        PdfPCell a = new PdfPCell(new Phrase(k, kf));
        PdfPCell b = new PdfPCell(new Phrase(v, vf));
        for (PdfPCell c : new PdfPCell[] {a, b}) {
            c.setBorder(Rectangle.BOTTOM);
            c.setBorderColor(new Color(0xE5, 0xE7, 0xEB));
            c.setPadding(6);
        }
        t.addCell(a);
        t.addCell(b);
    }
}
