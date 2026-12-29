import mongoose, { Schema, Types } from 'mongoose';

// Helper for clean JSON serialization with `id` string
const toJSONConfig = {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: Record<string, unknown>) => {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
};

// 1. USERS
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    fullName: { type: String, required: true, trim: true },
    role: { type: String, enum: ['admin', 'client'], required: true },
    phone: { type: String, default: null },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
export const UserModel = mongoose.model('User', userSchema);

// 2. CLIENTS
const clientSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User', unique: true, sparse: true, default: null },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    alternatePhone: { type: String, default: null },
    address: { type: String, default: null },
    city: { type: String, default: null },
    country: { type: String, default: 'India' },
    notes: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
clientSchema.index({ email: 1 });
clientSchema.index({ phone: 1 });
export const ClientModel = mongoose.model('Client', clientSchema);

// 3. SERVICES
const serviceSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    shortDescription: { type: String, required: true },
    fullDescription: { type: String, default: null },
    iconName: { type: String, default: 'Camera' },
    category: { type: String, default: 'General' },
    coverImageUrl: { type: String, default: null },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
serviceSchema.index({ isActive: 1, displayOrder: 1 });
export const ServiceModel = mongoose.model('Service', serviceSchema);

// 4. BOOKINGS (embedded services list)
const bookingServiceSchema = new Schema(
  {
    serviceId: { type: Types.ObjectId, ref: 'Service', default: null },
    serviceName: { type: String, required: true },
    price: { type: Number, default: 0, min: 0 },
  },
  { _id: true, toJSON: toJSONConfig }
);

const bookingSchema = new Schema(
  {
    bookingCode: { type: String, required: true, unique: true },
    clientId: { type: Types.ObjectId, ref: 'Client', required: true },
    clientName: { type: String, required: true },
    contactNumber: { type: String, required: true },
    email: { type: String, required: true },
    eventType: { type: String, required: true },
    eventDate: { type: String, required: true }, // YYYY-MM-DD
    eventTime: { type: String, default: null },
    eventLocation: { type: String, required: true },
    totalAmount: { type: Number, default: 0, min: 0 },
    advanceAmount: { type: Number, default: 0, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    remainingAmount: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'paid', 'refunded'],
      default: 'pending',
    },
    bookingStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
    },
    specialInstructions: { type: String, default: null },
    services: { type: [bookingServiceSchema], default: [] },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
bookingSchema.index({ clientId: 1 });
bookingSchema.index({ eventDate: -1 });
bookingSchema.index({ bookingStatus: 1 });
export const BookingModel = mongoose.model('Booking', bookingSchema);

// 5. EVENTS
const eventSchema = new Schema(
  {
    bookingId: { type: Types.ObjectId, ref: 'Booking', required: true },
    clientId: { type: Types.ObjectId, ref: 'Client', required: true },
    title: { type: String, required: true },
    eventType: { type: String, required: true },
    eventDate: { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, default: null },
    endTime: { type: String, default: null },
    location: { type: String, required: true },
    status: {
      type: String,
      enum: ['upcoming', 'in_progress', 'completed', 'cancelled'],
      default: 'upcoming',
    },
    notes: { type: String, default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
eventSchema.index({ bookingId: 1 });
eventSchema.index({ eventDate: 1 });
export const EventModel = mongoose.model('Event', eventSchema);

// 6. TEAM MEMBERS
const teamMemberSchema = new Schema(
  {
    fullName: { type: String, required: true },
    role: {
      type: String,
      enum: ['photographer', 'videographer', 'drone_operator', 'editor', 'support_staff'],
      required: true,
    },
    phone: { type: String, default: null },
    email: { type: String, default: null },
    specialization: { type: String, default: null },
    equipmentNotes: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
export const TeamMemberModel = mongoose.model('TeamMember', teamMemberSchema);

// 7. EVENT ASSIGNMENTS
const eventAssignmentSchema = new Schema(
  {
    eventId: { type: Types.ObjectId, ref: 'Event', required: true },
    bookingId: { type: Types.ObjectId, ref: 'Booking', required: true },
    teamMemberId: { type: Types.ObjectId, ref: 'TeamMember', required: true },
    responsibility: { type: String, required: true },
    assignedDate: { type: String, required: true }, // YYYY-MM-DD
    notes: { type: String, default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
eventAssignmentSchema.index({ eventId: 1, teamMemberId: 1 }, { unique: true });
eventAssignmentSchema.index({ teamMemberId: 1, assignedDate: 1 });
export const EventAssignmentModel = mongoose.model('EventAssignment', eventAssignmentSchema);

// 8. PAYMENTS
const paymentSchema = new Schema(
  {
    bookingId: { type: Types.ObjectId, ref: 'Booking', required: true },
    clientId: { type: Types.ObjectId, ref: 'Client', required: true },
    amount: { type: Number, required: true, min: 0.01 },
    paymentType: { type: String, enum: ['advance', 'partial', 'final'], required: true },
    paymentMethod: { type: String, enum: ['cash', 'upi', 'bank_transfer', 'other'], required: true },
    paymentDate: { type: String, required: true }, // YYYY-MM-DD
    referenceNumber: { type: String, default: null },
    notes: { type: String, default: null },
    recordedBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
paymentSchema.index({ bookingId: 1 });
paymentSchema.index({ clientId: 1 });
paymentSchema.index({ paymentDate: -1 });
export const PaymentModel = mongoose.model('Payment', paymentSchema);

// 9. ALBUMS
const albumSchema = new Schema(
  {
    clientId: { type: Types.ObjectId, ref: 'Client', required: true },
    bookingId: { type: Types.ObjectId, ref: 'Booking', default: null },
    eventId: { type: Types.ObjectId, ref: 'Event', default: null },
    parentAlbumId: { type: Types.ObjectId, ref: 'Album', default: null },
    title: { type: String, required: true },
    description: { type: String, default: null },
    coverStorageKey: { type: String, default: null },
    coverMimeType: { type: String, default: null },
    allowDownloads: { type: Boolean, default: true },
    allowSelection: { type: Boolean, default: true },
    selectionStatus: { type: String, enum: ['open', 'submitted', 'reopened'], default: 'open' },
    selectionSubmittedAt: { type: Date, default: null },
    isPublished: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
albumSchema.index({ clientId: 1, isPublished: 1 });
export const AlbumModel = mongoose.model('Album', albumSchema);

// 10. MEDIA FILES
const mediaFileSchema = new Schema(
  {
    albumId: { type: Types.ObjectId, ref: 'Album', required: true },
    clientId: { type: Types.ObjectId, ref: 'Client', required: true },
    eventId: { type: Types.ObjectId, ref: 'Event', default: null },
    mediaType: { type: String, enum: ['photo', 'video'], required: true },
    originalFilename: { type: String, required: true },
    storageKey: { type: String, required: true, unique: true },
    thumbnailKey: { type: String, default: null },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true, min: 0 },
    width: { type: Number, default: null },
    height: { type: Number, default: null },
    description: { type: String, default: null },
    displayOrder: { type: Number, default: 0 },
    uploadedBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
mediaFileSchema.index({ albumId: 1, mediaType: 1 });
export const MediaFileModel = mongoose.model('MediaFile', mediaFileSchema);

// 11. PHOTO SELECTIONS
const photoSelectionSchema = new Schema(
  {
    albumId: { type: Types.ObjectId, ref: 'Album', required: true },
    mediaFileId: { type: Types.ObjectId, ref: 'MediaFile', required: true },
    clientId: { type: Types.ObjectId, ref: 'Client', required: true },
    status: { type: String, enum: ['pending', 'selected', 'rejected'], default: 'pending' },
    comment: { type: String, default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
photoSelectionSchema.index({ mediaFileId: 1, clientId: 1 }, { unique: true });
photoSelectionSchema.index({ albumId: 1, status: 1 });
export const PhotoSelectionModel = mongoose.model('PhotoSelection', photoSelectionSchema);

// 12. PORTFOLIO ITEMS
const portfolioItemSchema = new Schema(
  {
    title: { type: String, required: true },
    category: { type: String, required: true },
    description: { type: String, default: null },
    location: { type: String, default: null },
    storageKey: { type: String, required: true },
    thumbnailKey: { type: String, default: null },
    mimeType: { type: String, default: 'image/jpeg' },
    isFeatured: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
    createdBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
portfolioItemSchema.index({ isApproved: 1, category: 1, displayOrder: 1 });
export const PortfolioItemModel = mongoose.model('PortfolioItem', portfolioItemSchema);

// 13. YOUTUBE VIDEOS
const youtubeVideoSchema = new Schema(
  {
    youtubeUrl: { type: String, required: true },
    videoId: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: null },
    category: { type: String, default: null },
    isFeatured: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
youtubeVideoSchema.index({ isPublished: 1, displayOrder: 1 });
export const YouTubeVideoModel = mongoose.model('YouTubeVideo', youtubeVideoSchema);

// 14. TESTIMONIALS
const testimonialSchema = new Schema(
  {
    clientName: { type: String, required: true },
    eventType: { type: String, default: null },
    location: { type: String, default: null },
    quote: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    isPublished: { type: Boolean, default: false },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
export const TestimonialModel = mongoose.model('Testimonial', testimonialSchema);

// 15. CMS SECTIONS
const cmsSectionSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    content: { type: Schema.Types.Mixed, default: {} },
    updatedBy: { type: Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
export const CmsSectionModel = mongoose.model('CmsSection', cmsSectionSchema);

// 16. CONTACT MESSAGES
const contactMessageSchema = new Schema(
  {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    email: { type: String, required: true },
    eventType: { type: String, required: true },
    eventDate: { type: String, default: null },
    eventLocation: { type: String, required: true },
    message: { type: String, default: null },
    status: {
      type: String,
      enum: ['new', 'contacted', 'converted', 'archived'],
      default: 'new',
    },
    whatsappUrl: { type: String, default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
export const ContactMessageModel = mongoose.model('ContactMessage', contactMessageSchema);

// 17. NOTIFICATIONS
const notificationSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User', default: null },
    targetRole: { type: String, enum: ['admin', 'client', null], default: null },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['info', 'booking', 'payment', 'selection', 'album', 'contact', 'warning'],
      default: 'info',
    },
    link: { type: String, default: null },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
export const NotificationModel = mongoose.model('Notification', notificationSchema);

// 18. AUDIT LOGS
const auditLogSchema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: 'User', default: null },
    userEmail: { type: String, default: null },
    userRole: { type: String, default: null },
    action: { type: String, required: true },
    entityType: { type: String, default: null },
    entityId: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: null },
  },
  { timestamps: true, toJSON: toJSONConfig }
);
auditLogSchema.index({ createdAt: -1 });
export const AuditLogModel = mongoose.model('AuditLog', auditLogSchema);
