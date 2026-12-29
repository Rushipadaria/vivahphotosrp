import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Phone,
  Mail,
  MapPin,
  Instagram,
  Youtube,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { OFFICIAL_BUSINESS, SERVICE_NAMES } from '../config/business';

const contactSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name'),
  phone: z.string().min(6, 'Please enter a valid phone number'),
  email: z.string().email('Please enter a valid email address'),
  eventType: z.string().min(2, 'Please select or enter an event type'),
  eventDate: z.string().optional(),
  eventLocation: z.string().min(2, 'Please enter the event location'),
  message: z.string().optional(),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const initialService = searchParams.get('service') || 'Wedding Photography';
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      eventType: initialService,
    },
  });

  const onSubmit = async (values: ContactFormValues) => {
    setSubmitError(null);
    const lines = [
      'Hello Vivah Photos Bharuch,',
      'I would like to inquire about photography services.',
      '',
      `Full Name: ${values.fullName}`,
      `Phone: ${values.phone}`,
      `Email: ${values.email}`,
      `Event Type: ${values.eventType}`,
      `Event Date: ${values.eventDate || 'Not decided yet'}`,
      `Event Location: ${values.eventLocation}`,
      `Message: ${values.message || 'Please share package details and availability.'}`,
    ];
    const fallbackUrl = `https://wa.me/${OFFICIAL_BUSINESS.whatsappNumber}?text=${encodeURIComponent(
      lines.join('\n')
    )}`;

    try {
      const res = await api.post<{ success: boolean; data: { whatsappUrl: string } }>(
        '/contact',
        values
      );
      const url = res.data.data.whatsappUrl || fallbackUrl;
      setSubmittedUrl(url);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      // Save attempt failed (e.g., offline DB), still provide informative error + WhatsApp option
      setSubmitError(
        `${getApiErrorMessage(err)}. You can still send your inquiry directly via WhatsApp below.`
      );
      setSubmittedUrl(fallbackUrl);
    }
  };

  return (
    <div>
      <section className="bg-dark-charcoal py-20 text-white">
        <div className="section-container">
          <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold">
            Get in Touch
          </p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Contact & Bookings</h1>
          <p className="mt-4 max-w-2xl text-base text-white/70">
            Share your event details below. We will log your inquiry and open WhatsApp
            with your message ready to send.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="section-container grid gap-12 lg:grid-cols-12">
          {/* Official Business Contact Details */}
          <div className="space-y-6 lg:col-span-5">
            <div className="card-surface p-8">
              <h2 className="font-serif text-2xl text-charcoal">{OFFICIAL_BUSINESS.name}</h2>
              <p className="mt-1 text-xs uppercase tracking-[0.2em] text-gold">
                {OFFICIAL_BUSINESS.tagline}
              </p>

              <div className="mt-6 space-y-4 text-sm text-charcoal/80">
                <a
                  href={`tel:${OFFICIAL_BUSINESS.phone}`}
                  className="flex items-center gap-3 hover:text-gold"
                >
                  <Phone className="h-4 w-4 shrink-0 text-gold" />
                  <span>{OFFICIAL_BUSINESS.phone}</span>
                </a>
                <a
                  href={`mailto:${OFFICIAL_BUSINESS.email}`}
                  className="flex items-center gap-3 hover:text-gold"
                >
                  <Mail className="h-4 w-4 shrink-0 text-gold" />
                  <span>{OFFICIAL_BUSINESS.email}</span>
                </a>
                <a
                  href={OFFICIAL_BUSINESS.googleMaps}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-3 hover:text-gold"
                >
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-gold" />
                  <span>{OFFICIAL_BUSINESS.address}</span>
                </a>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3">
                <a
                  href={OFFICIAL_BUSINESS.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline justify-center px-3 py-2.5 text-xs"
                >
                  <Instagram className="h-4 w-4" />
                  Instagram
                </a>
                <a
                  href={OFFICIAL_BUSINESS.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline justify-center px-3 py-2.5 text-xs"
                >
                  <Youtube className="h-4 w-4" />
                  YouTube
                </a>
              </div>

              <a
                href={`https://wa.me/${OFFICIAL_BUSINESS.whatsappNumber}`}
                target="_blank"
                rel="noreferrer"
                className="btn-gold mt-3 w-full"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </div>

            <div className="card-surface p-8">
              <h3 className="font-serif text-xl text-charcoal">Service Locations</h3>
              <p className="mt-2 text-sm text-charcoal/70">
                Available for destination and commercial assignments across:
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {OFFICIAL_BUSINESS.locations.map((loc) => (
                  <span
                    key={loc}
                    className="rounded-sm bg-beige px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-charcoal"
                  >
                    {loc}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7">
            <div className="card-surface p-8 sm:p-10">
              <h2 className="font-serif text-2xl text-charcoal">Send an Inquiry</h2>
              <p className="mt-1 text-sm text-charcoal/60">
                All fields marked with * are required.
              </p>

              {submittedUrl && (
                <div className="mt-6 rounded-sm border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                    <div>
                      <p className="font-medium">
                        {submitError ? 'WhatsApp message ready' : 'Inquiry saved & WhatsApp message prepared'}
                      </p>
                      {submitError && (
                        <p className="mt-1 text-xs text-amber-800">{submitError}</p>
                      )}
                      <a
                        href={submittedUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 font-medium text-emerald-800 underline"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Open WhatsApp to send message
                      </a>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Full Name *</label>
                    <input
                      type="text"
                      {...register('fullName')}
                      className="input-field"
                      placeholder="Your full name"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="label-field">Phone Number *</label>
                    <input
                      type="tel"
                      {...register('phone')}
                      className="input-field"
                      placeholder="e.g. 9898714618"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Email *</label>
                    <input
                      type="email"
                      {...register('email')}
                      className="input-field"
                      placeholder="you@example.com"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                    )}
                  </div>
                  <div>
                    <label className="label-field">Event Type *</label>
                    <select {...register('eventType')} className="input-field">
                      {SERVICE_NAMES.map((name) => (
                        <option key={name} value={name}>
                          {name}
                        </option>
                      ))}
                      <option value="Other">Other</option>
                    </select>
                    {errors.eventType && (
                      <p className="mt-1 text-xs text-red-600">{errors.eventType.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="label-field">Event Date</label>
                    <input type="date" {...register('eventDate')} className="input-field" />
                  </div>
                  <div>
                    <label className="label-field">Event Location *</label>
                    <input
                      type="text"
                      {...register('eventLocation')}
                      className="input-field"
                      placeholder="City / Venue / Country"
                    />
                    {errors.eventLocation && (
                      <p className="mt-1 text-xs text-red-600">{errors.eventLocation.message}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="label-field">Message</label>
                  <textarea
                    rows={4}
                    {...register('message')}
                    className="input-field"
                    placeholder="Tell us about your event schedule, requirements, or questions..."
                  />
                </div>

                <button type="submit" disabled={isSubmitting} className="btn-primary w-full sm:w-auto">
                  <MessageCircle className="h-4 w-4" />
                  {isSubmitting ? 'Preparing...' : 'Submit & Open WhatsApp'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
