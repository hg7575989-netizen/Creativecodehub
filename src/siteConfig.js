import { whatsappConfig } from './whatsappConfig'

export const brand = {
  name: 'Creative Code Hub',
  tagline: 'Where code meets creativity.',
  phone: `+${whatsappConfig.number}`,
  phoneDisplay: '+91 79918 48977',
  phoneNumbers: [
    { label: 'Primary WhatsApp', value: `+${whatsappConfig.number}`, display: '+91 79918 48977', type: 'whatsapp' },
    { label: 'Call line 2', value: '+917355639544', display: '+91 73556 39544', type: 'call' },
    { label: 'Call line 3', value: '+917991848977', display: '+91 79918 48977', type: 'call' },
  ],
  email: 'graphicdesigner.harshit@gmail.com',
  whatsappNumber: whatsappConfig.number,
  whatsappMessage: whatsappConfig.defaultMessage,
  socialLinks: {
    instagram: 'https://www.instagram.com/creative_codehub?avpt=NjJlZHk4Mmx4cHV0',
    facebook: 'https://www.facebook.com/share/1Ch8L4R74Y/',
  },
}

export const businessWebsitePrice = '₹5,000'
export const businessWebsiteIncludes = 'a mobile-first, SEO-ready site with WhatsApp enquiry setup'

export const navLinks = [
  { label: 'Home', href: '#home' },
  { label: 'Services', href: '#services' },
  { label: 'Work', href: '#work' },
  { label: 'Process', href: '#process' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
]

export const services = [
  { title: 'Application Development', text: 'Useful web and mobile applications built around your users, workflows and the next stage of your business.', icon: 'code', href: '/application-development-lucknow/' },
  { title: 'Software Development', text: 'Custom software development for Indian businesses, including dashboards, client portals and tools that simplify everyday operations.', icon: 'layers', href: '/software-development-lucknow/' },
  { title: 'SEO, AEO & GEO', text: 'SEO services for businesses across India, including technical SEO, on-page improvements, useful content and local search when relevant.', icon: 'compass', href: '/seo-services-lucknow/' },
  { title: 'Business Website Development', text: 'Affordable custom website design and development for small businesses across India, with mobile-first layouts and WhatsApp enquiries.', icon: 'browser', href: '/website-development-lucknow/' },
  { title: 'Landing Page Development', text: 'Focused pages for campaigns, services and offers—with a clear path from first click to enquiry.', icon: 'layers', href: '/landing-page-design-lucknow/' },
  { title: 'E-commerce Website Development', text: 'E-commerce website development for Indian retailers and product brands, from WhatsApp catalogues to full online stores and checkout.', icon: 'cart', href: '/ecommerce-website-development-lucknow/' },
  { title: 'Website Redesign', text: 'A sharper, more current digital presence when your existing website no longer reflects your work.', icon: 'spark', href: '/website-development-lucknow/' },
  { title: 'UI/UX Design', text: 'Thoughtful layouts, content hierarchy and interactions that help people understand what you do.', icon: 'design', href: '/branding-and-logo-design-lucknow/' },
  { title: 'Branding & Graphic Design', text: 'A visual language that gives your business a consistent, memorable point of view.', icon: 'compass', href: '/branding-and-logo-design-lucknow/' },
  { title: 'Social Media Creatives', text: 'On-brand visual content for the places your customers already spend their attention.', icon: 'grid', href: '/social-media-marketing-lucknow/' },
  { title: 'Digital Marketing Services', text: 'SEO, performance ads and social media marketing to help businesses across India reach relevant customers.', icon: 'compass', href: '/digital-marketing-services/' },
  { title: 'Video Editing & Branding', text: 'Clearer stories, stronger edits and creative assets that help your message travel further.', icon: 'video', href: '/video-editing-services-lucknow/' },
  { title: 'YouTube Automation Services', text: 'Faceless YouTube channel setup, video production and SEO-optimised publishing that scales your reach.', icon: 'video', href: '/youtube-automation-services/' },
]

export const projects = [
  { name: 'Hopefully', category: 'Lead generation website', year: 'Live', description: 'Built the landing structure, trust sections and enquiry path so visitors can understand the offer and take the next step.', image: '/hopefully-mobile.jpg', width: 720, height: 358, alt: 'Hopefully website project created by Creative Code Hub', href: 'https://hopefully.in/' },
  { name: 'All World Express', category: 'Logistics system website', year: 'Live', description: 'Built a clear logistics website that turns a complex service into an easier, more dependable customer journey.', image: '/allworldexpress-mobile.jpg', width: 720, height: 358, alt: 'All World Express website project created by Creative Code Hub', href: 'https://allworldexpress.in/' },
  { name: 'Atelier / Restaurant', category: 'Demo concept', year: 'Concept', description: 'An original visual direction showing how a hospitality brand could turn atmosphere into a digital first impression.', demo: true, href: '#contact' },
]

export const values = [
  { title: 'Clarity over jargon', text: 'You should understand what is being built, what it is for and what happens next—without needing to speak developer.' },
  { title: 'Design with a job to do', text: 'Every visual decision supports trust, comprehension or action. Good-looking is the beginning, not the finish line.' },
  { title: 'A practical path forward', text: 'We scope the right next step for your business, whether that is a focused landing page or a more complete digital presence.' },
  { title: 'Support that stays human', text: 'Questions are welcome. Communication stays direct, personal and easy to follow from first call through launch.' },
]

export const processSteps = [
  { title: 'Discover', text: 'We understand your business, audience, goals and what your current digital presence needs to do better.' },
  { title: 'Plan', text: 'We define the structure, content direction, design approach and scope so the project has a clear shape.' },
  { title: 'Design', text: 'We create an attractive, user-friendly experience that feels like your business—not a copied template.' },
  { title: 'Develop', text: 'We build a responsive, functional and SEO-ready website that works beautifully across devices.' },
  { title: 'Launch & support', text: 'We test the details, launch with care and explain the next steps for keeping your website useful.' },
]

export const pricing = [
  { title: 'Business website', price: `Starting at ${businessWebsitePrice}`, text: `A professional foundation for a business that needs to look credible online; ${businessWebsiteIncludes}.` },
  { title: 'Landing page', price: 'Custom quote', text: 'A focused page for a campaign, service, offer or one clear conversion goal.' },
  { title: 'E-commerce website', price: 'Custom quote', text: 'A considered product experience scoped around your catalogue and buying journey.' },
  { title: 'Website redesign', price: 'Custom quote', text: 'A fresh direction for an existing site that has outgrown its first impression.' },
]

export const faqs = [
  { question: 'Do you support AEO and GEO as part of SEO?', answer: 'Yes. We structure useful, direct content and clear service signals for traditional search, answer engines and generative discovery while keeping technical SEO, local intent and human readability at the center.' },
  { question: 'What is the difference between SEO, AEO and GEO?', answer: 'SEO helps pages earn visibility in search results. AEO makes answers easier for search features and assistants to understand. GEO improves how a business and its services are represented across generative search experiences.' },
  { question: 'Do you provide website development services across India?', answer: 'Yes. Creative Code Hub is based in Lucknow and works with businesses across India. We can discuss your requirements, review designs and coordinate development remotely.' },
  { question: 'How much does a business website cost in India?', answer: `Business websites start from ${businessWebsitePrice}. This includes ${businessWebsiteIncludes}; the final quote depends on the number of pages, content, functionality, integrations and level of custom design required.` },
  { question: 'How long does website development take?', answer: 'The timeline depends on the project scope and how quickly content and feedback are available. We will share a realistic timeline before work begins.' },
  { question: 'Will my website work on mobile phones?', answer: 'Yes. Mobile-first layouts, comfortable tap targets and responsive testing are part of the build process.' },
  { question: 'Can you redesign my existing website?', answer: 'Yes. We can review what is working, identify what is getting in the way and create a more current, clearer experience.' },
  { question: 'Can you add WhatsApp to my website?', answer: 'Yes. We can add meaningful WhatsApp entry points with service-specific messages so enquiries start with useful context.' },
  { question: 'Do you develop e-commerce websites?', answer: 'Yes. E-commerce work is scoped around your products, catalogue, checkout requirements and the tools you already use.' },
  { question: 'Can I request changes during development?', answer: 'Yes. Feedback is part of the process. The agreed scope and revision approach will be discussed before the project starts.' },
  { question: 'Do you provide support after launch?', answer: 'Support depends on the agreed project scope. We will clearly explain what is included and what ongoing help can look like.' },
]
