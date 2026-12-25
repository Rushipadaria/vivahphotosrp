export const OFFICIAL_INFO = {
  businessName: 'Vivah Photos Bharuch',
  tagline: 'Capturing Your Beautiful Moments',
  phone: '9898714618',
  phoneTel: '+919898714618',
  whatsappNumber: '919898714618',
  email: 'vivahphotosrp@gmail.com',
  instagram: 'https://www.instagram.com/vivah_photos_bharuch/',
  youtube: 'https://www.youtube.com/@vivahphotosrp',
  googleMaps: 'https://maps.app.goo.gl/XqFMnRJ92HLWizyt7',
  address:
    '105, Bhrugu Manzil Shopping, Railway Station Rd, opp. S T Depot, Old Town, Bharuch, Gujarat 392001',
  locations: ['India', 'Canada', 'United Kingdom'],
};

export const OFFICIAL_ABOUT_PARAGRAPHS = [
  'I have been a professional photographer since 1989. I graduated with a degree in Fine Arts in the same year and subsequently started my own business in Bharuch, a small town in Gujarat.',
  'In the past, we used film roll cameras, but technology has since advanced, and it became necessary for all of us to adapt to the changes. I upgraded my equipment and realized the importance of leveraging technology to enhance our work in every aspect.',
  'I introduced various firsts in Bharuch, such as the first digital camera, the first Jimmy Jib crane, the first live video setup, the first drone camera, and the first mirrorless camera.',
  'Today, I work as a freelance photographer in India, Canada, and the United Kingdom, servicing a wide range of industries. I specialize in chemical industry photography, manufacturing industry photography, trading industry photography, and automotive industry photography. Additionally, I have expertise in wedding photography, pre-wedding photography, maternity photography, child photography, and product photography.',
  'Furthermore, I have my own live videography production setup equipped with various cables and instruments. I offer services in aerial photography, underwater photography, industrial photography, panorama photography, pre-wedding photography, wedding photography, corporate photography, government photography, baby shower photography, birthday photography, and various other types of photography, all under one roof.',
];

export const OFFICIAL_SERVICES_LIST = [
  'Wedding Photography',
  'Pre-Wedding Photography',
  'Cinematic Wedding Films',
  'Traditional Photography',
  'Traditional Videography',
  'Live Videography & Live Streaming',
  'Drone Photography',
  'Aerial Photography',
  'Underwater Photography',
  'Industrial Photography',
  'Chemical Industry Photography',
  'Manufacturing Industry Photography',
  'Trading Industry Photography',
  'Automotive Photography',
  'Corporate Photography',
  'Government Photography',
  'Product Photography',
  'Maternity Photography',
  'Baby Photography',
  'Baby Shower Photography',
  'Birthday Photography',
  'Panorama Photography',
];

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}
