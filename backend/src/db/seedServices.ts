import { connectDatabase, disconnectDatabase } from '../config/database';
import { ServiceModel } from '../models';
import { logger } from '../utils/logger';
import { slugify } from '../utils/helpers';

const INITIAL_SERVICES = [
  { title: 'Wedding Photography', category: 'Wedding', icon: 'Camera', desc: 'Timeless editorial and candid wedding coverage capturing every ritual, emotion, and celebration.' },
  { title: 'Pre-Wedding Photography', category: 'Wedding', icon: 'Heart', desc: 'Creative couple storytelling across scenic destinations in India, Canada, and the United Kingdom.' },
  { title: 'Cinematic Wedding Films', category: 'Wedding', icon: 'Film', desc: 'Emotion-driven wedding films crafted with cinema cameras, gimbals, and thoughtful sound design.' },
  { title: 'Traditional Photography', category: 'Wedding', icon: 'Aperture', desc: 'Complete documentary coverage of family moments, rituals, portraits, and formal group photographs.' },
  { title: 'Traditional Videography', category: 'Wedding', icon: 'Video', desc: 'Full-length ceremonial videography preserving every vow, blessing, and celebration.' },
  { title: 'Live Videography & Live Streaming', category: 'Live', icon: 'Radio', desc: 'In-house multi-camera live video production setup with professional cables, switchers, and streaming.' },
  { title: 'Drone Photography', category: 'Aerial', icon: 'Plane', desc: 'Licensed aerial stills and sweeping cinematic drone perspectives for venues, events, and sites.' },
  { title: 'Aerial Photography', category: 'Aerial', icon: 'Compass', desc: 'High-resolution elevated photography for grand celebrations, architecture, and industrial complexes.' },
  { title: 'Underwater Photography', category: 'Specialty', icon: 'Waves', desc: 'Specialized underwater creative shoots with dedicated waterproof cinema and photography housings.' },
  { title: 'Industrial Photography', category: 'Industrial', icon: 'Factory', desc: 'Precision industrial imagery showcasing plants, machinery, infrastructure, and operations.' },
  { title: 'Chemical Industry Photography', category: 'Industrial', icon: 'FlaskConical', desc: 'Safety-compliant photography for chemical facilities, reactors, laboratories, and processes.' },
  { title: 'Manufacturing Industry Photography', category: 'Industrial', icon: 'Cog', desc: 'Detailed manufacturing floor, assembly line, and quality-control visual documentation.' },
  { title: 'Trading Industry Photography', category: 'Industrial', icon: 'Package', desc: 'Professional visual assets for warehouses, logistics, export operations, and trading firms.' },
  { title: 'Automotive Photography', category: 'Industrial', icon: 'Car', desc: 'Sharp automotive lighting and composition for showrooms, manufacturing plants, and launches.' },
  { title: 'Corporate Photography', category: 'Corporate', icon: 'Briefcase', desc: 'Executive portraits, conferences, annual meets, and brand imagery for modern enterprises.' },
  { title: 'Government Photography', category: 'Corporate', icon: 'Landmark', desc: 'Formal documentation for government inaugurations, public events, and official assignments.' },
  { title: 'Product Photography', category: 'Commercial', icon: 'ShoppingBag', desc: 'Studio-grade product visuals crafted for catalogs, e-commerce, packaging, and campaigns.' },
  { title: 'Maternity Photography', category: 'Family', icon: 'Sparkles', desc: 'Graceful, warm maternity portraits celebrating the beauty of motherhood.' },
  { title: 'Baby Photography', category: 'Family', icon: 'Baby', desc: 'Gentle, memorable newborn and infant photography sessions in a calm environment.' },
  { title: 'Baby Shower Photography', category: 'Family', icon: 'Gift', desc: 'Joyful candid and traditional coverage of baby shower ceremonies and family gatherings.' },
  { title: 'Birthday Photography', category: 'Family', icon: 'Cake', desc: 'Vibrant coverage for milestone birthdays, family parties, and celebrations.' },
  { title: 'Panorama Photography', category: 'Specialty', icon: 'Maximize2', desc: 'Expansive ultra-wide panoramic imagery capturing grand venues and industrial landscapes.' },
];

async function seedServices() {
  await connectDatabase();
  try {
    for (let i = 0; i < INITIAL_SERVICES.length; i++) {
      const s = INITIAL_SERVICES[i];
      await ServiceModel.updateOne(
        { slug: slugify(s.title) },
        {
          $setOnInsert: {
            slug: slugify(s.title),
            title: s.title,
            shortDescription: s.desc,
            iconName: s.icon,
            category: s.category,
            displayOrder: i + 1,
            isActive: true,
          },
        },
        { upsert: true }
      );
    }
    logger.info({ count: INITIAL_SERVICES.length }, 'Official services seeded in MongoDB');
  } finally {
    await disconnectDatabase();
  }
}

seedServices().catch((err) => {
  logger.error({ err }, 'Service seeding failed');
  process.exit(1);
});
