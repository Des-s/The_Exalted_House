/**
 * Church details shown across the public site.
 *
 * TODO (Phase 0 – requirements): every value marked "PLACEHOLDER" must be replaced with
 * the church's real information before launch.
 */
export const church = {
  name: "The Exalted House",
  tagline: "A community growing in faith, serving with purpose, and living for Christ.",
  motto: {
    text:
      "But in the last days it shall come to pass, that the mountain of the house of the LORD shall be established in the top of the mountains, and it shall be exalted above the hills; and people shall flow unto it.",
    reference: "Micah 4:1",
  },
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  // PLACEHOLDER contact details
  address: "Church address (PLACEHOLDER)",
  city: "City, Ghana",
  mapUrl: "https://maps.google.com/?q=Ghana",
  phone: "+233 00 000 0000",
  email: "info@theexaltedhouse.org",
  social: [
    { label: "YouTube", href: "https://youtube.com" },
    { label: "Facebook", href: "https://facebook.com" },
    { label: "Instagram", href: "https://instagram.com" },
  ],

  /** Weekly services. day: 0 = Sunday ... 6 = Saturday. Times are church local time (Ghana, GMT). PLACEHOLDER */
  services: [
    { name: "Sunday Worship Service", day: 0, time: "09:00", durationMinutes: 150, location: "Main Auditorium" },
    { name: "Midweek Bible Study", day: 3, time: "18:30", durationMinutes: 90, location: "Main Auditorium" },
    { name: "Friday Prayer Meeting", day: 5, time: "18:30", durationMinutes: 90, location: "Main Auditorium" },
  ],
  /** Minutes east of UTC for church local time. Ghana is GMT all year. */
  utcOffsetMinutes: 0,

  // PLACEHOLDER story, mission, beliefs and leadership
  story:
    "The Exalted House began as a small gathering of believers with a shared hunger for God's presence and a burden for our city. Over the years God has grown us into a family that worships together, studies the Word together, and serves our community together. Our name comes from Micah 4:1: we believe the house of the Lord is to be lifted up, and that people will come to it.",
  mission:
    "To raise a people who know God, grow in His Word, and carry His love into every part of life and community.",
  vision:
    "A house where Christ is exalted, lives are transformed, and people from every walk of life find a home.",
  beliefs: [
    { title: "The Bible", text: "We believe the Bible is the inspired, authoritative Word of God." },
    { title: "God", text: "We believe in one God, eternally existing as Father, Son, and Holy Spirit." },
    { title: "Jesus Christ", text: "We believe Jesus is the Son of God, who died for our sins and rose again." },
    { title: "Salvation", text: "We believe salvation is by grace through faith in Jesus Christ alone." },
    { title: "The Holy Spirit", text: "We believe the Holy Spirit lives in believers and empowers them for life and service." },
    { title: "The Church", text: "We believe the Church is the body of Christ, called to worship, fellowship, and mission." },
  ],
  leadership: [
    { name: "Senior Pastor (PLACEHOLDER)", role: "Senior Pastor", bio: "Leads the church in vision, teaching, and pastoral care.", image: null as string | null },
    { name: "Associate Pastor (PLACEHOLDER)", role: "Associate Pastor", bio: "Oversees discipleship, small groups, and ministries.", image: null as string | null },
    { name: "Church Administrator (PLACEHOLDER)", role: "Administrator", bio: "Keeps the church's operations running smoothly.", image: null as string | null },
  ],
};

export type Service = (typeof church.services)[number];

/** The next occurrence of any weekly service (or the one happening right now). */
export function nextService(now = new Date()): { service: Service; start: Date; live: boolean } {
  const offset = church.utcOffsetMinutes * 60_000;
  const local = new Date(now.getTime() + offset); // church wall-clock time, read with getUTC*()
  let best: { service: Service; start: Date; live: boolean } | null = null;
  for (const s of church.services) {
    const [h, m] = s.time.split(":").map(Number);
    for (let add = 0; add <= 7; add++) {
      const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + add, h, m));
      if (d.getUTCDay() !== s.day) continue;
      const start = new Date(d.getTime() - offset);
      const end = new Date(start.getTime() + s.durationMinutes * 60_000);
      if (end <= now) continue;
      const live = start <= now;
      if (!best || start < best.start) best = { service: s, start, live };
      break;
    }
  }
  return best!;
}

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function formatTime(t: string) {
  const [h, m] = t.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`;
}
