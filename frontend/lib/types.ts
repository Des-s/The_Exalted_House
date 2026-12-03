export type Page<T> = { items: T[]; page: number; size: number; total: number; totalPages: number };

export type AlbumStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type Album = {
  id: string;
  title: string;
  description: string | null;
  eventDate: string | null;
  category: string;
  coverPhoto: string | null;
  status: AlbumStatus;
  photoCount: number;
  createdAt: string;
};

export type Photo = {
  id: string;
  albumId: string;
  filename: string;
  url: string;
  thumbnailUrl: string;
  caption: string | null;
  downloadCount: number;
  favorited: boolean;
  createdAt: string;
};

export type AlbumDetail = { album: Album; photos: Photo[] };

export type DailyWordStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";

export type DailyWord = {
  id: string;
  wordDate: string;
  title: string;
  quote: string;
  bibleVerse: string;
  bibleReference: string;
  devotional: string | null;
  author: string | null;
  backgroundImage: string | null;
  status: DailyWordStatus;
  saved: boolean;
};

export type Sermon = {
  id: string;
  title: string;
  description: string | null;
  speaker: string;
  sermonDate: string;
  categoryId: number | null;
  categoryName: string | null;
  bibleReference: string | null;
  videoUrl: string | null;
  audioUrl: string | null;
  thumbnailUrl: string | null;
  notesUrl: string | null;
  published: boolean;
};

export type SermonCategory = { id: number; name: string };

export type RegistrationStatus = "REGISTERED" | "WAITLISTED" | "CANCELLED";

export type ChurchEvent = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startDate: string;
  endDate: string | null;
  registrationRequired: boolean;
  registrationLimit: number | null;
  image: string | null;
  ministryId: string | null;
  registeredCount: number;
  spotsLeft: number | null;
  myStatus: RegistrationStatus | null;
};

export type Ministry = {
  id: string;
  name: string;
  description: string | null;
  leaderName: string | null;
  meetingTime: string | null;
  image: string | null;
};

export type PrayerStatus = "PENDING" | "APPROVED" | "PRAYED_FOR" | "ARCHIVED";

export type Announcement = {
  id: string;
  title: string;
  body: string;
  status: "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
  publishAt: string | null;
  createdAt: string;
};

export type GivingCategory = { value: string; label: string };

export type Donation = {
  id: string;
  category: string;
  categoryLabel: string;
  amount: number;
  currency: string;
  paymentMethod: "MOBILE_MONEY" | "CARD" | "BANK_TRANSFER";
  reference: string;
  status: "PENDING" | "SUCCESSFUL" | "FAILED" | "REFUNDED";
  recurring: boolean;
  paidAt: string | null;
  createdAt: string;
};

export type RecurringGift = {
  id: string;
  category: string;
  categoryLabel: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string;
};

export type Notification = { id: string; title: string; body: string | null; read: boolean; createdAt: string };
