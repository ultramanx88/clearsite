export const siteConfig = {
  domainUnicode: 'รับรื้อถอน.site',
  domainAscii: 'xn--n3cgb9ab4db1a0duk.site',
  canonicalUrl: 'https://รับรื้อถอน.site/',
  siteName: 'รับรื้อถอน.site',
  title: 'รับรื้อถอน กรุงเทพ นนทบุรี | เช่ารถขุด U17 PC30 U55 PC120',
  description:
    'รับรื้อถอนบ้าน อาคาร ร้านค้า โกดัง โรงงาน เคลียร์พื้นที่ และเช่ารถขุดรายวัน U17 PC30 U55 PC120 บูมยาว ครอบคลุมกรุงเทพ นนทบุรี สมุทรปราการ และจังหวัดใกล้เคียง',
  businessName: 'รับรื้อถอน.site',
  phone: '08 7681 3472',
  lineUrl: 'https://line.me/ti/p/J5sglWMzNY',
  lineId: 'สแกน QR Code',
  lineQrImage: '/images/line-qr.jpeg',
  email: 'kunchit.2511982@gmail.com',
  address: '76 37 บางม่วง - บางคูลัด 15 บางใหญ่ อำเภอบางใหญ่ นนทบุรี 11140',
  serviceArea:
    'กรุงเทพ นนทบุรี สมุทรปราการ สมุทรสงคราม สมุทรสาคร ฉะเชิงเทรา นครปฐม พระนครศรีอยุธยา ชลบุรี สุพรรณบุรี สระบุรี นครนายก ปทุมธานี',
  openingHours: 'Mo-Su 00:00-23:59',
  openingHoursText: 'ติดต่อได้ 24 ชม.',
  socialLinks: [
    'https://www.youtube.com/channel/UCyJ_3XwlM8L53Xbq7AXzCLA',
    'https://www.facebook.com/kanchitbackhoerental/',
    'https://www.tiktok.com/@user2019636445604',
  ],
  socialProfiles: [
    { label: 'YouTube', url: 'https://www.youtube.com/channel/UCyJ_3XwlM8L53Xbq7AXzCLA' },
    { label: 'Facebook', url: 'https://www.facebook.com/kanchitbackhoerental/' },
    { label: 'TikTok', url: 'https://www.tiktok.com/@user2019636445604' },
  ],
  analytics: {
    googleSearchConsoleVerification: '',
    bingWebmasterVerification: '',
    ga4MeasurementId: '',
    cloudflareWebAnalyticsToken: '',
  },
};

export const hasRealPhone = !siteConfig.phone.includes('[');
export const hasRealLineUrl = siteConfig.lineUrl.startsWith('https://');

export const telHref = hasRealPhone
  ? `tel:${siteConfig.phone.replace(/[^\d+]/g, '')}`
  : '#contact';

export const lineHref = hasRealLineUrl ? siteConfig.lineUrl : '#contact';

export const mailHref = `mailto:${siteConfig.email}`;
