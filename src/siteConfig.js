import { whatsappConfig } from './whatsappConfig'

export const brand = {
  name: 'Creative Code Hub',
  tagline: 'Where code meets creativity.',
  phone: `+${whatsappConfig.number}`,
  phoneDisplay: '+91 79918 48977',
  phoneNumbers: [
    { label: 'Primary WhatsApp', value: `+${whatsappConfig.number}`, display: '+91 79918 48977', type: 'whatsapp' },
    { label: 'Call line 2', value: '+917355639544', display: '+91 73556 39544', type: 'call' },
    { label: 'Call line 3', value: '+916393956624', display: '+91 63939 56624', type: 'call' },
  ],
  email: 'harshit.gupta@creativecodehub.co.in',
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
  { label: 'Services', href: '/services/' },
  { label: 'Projects', href: '/projects/' },
  { label: 'Products', href: '#pricing' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
]

export const services = [
  { title: 'Application Development', image: '/service-application-development.webp', imageAlt: 'Original concept of mobile apps and development modules on two smartphones', text: 'Useful web and mobile applications built around your users, workflows and the next stage of your business.', icon: 'code', href: '/application-development-lucknow/' },
  { title: 'Software Development', image: '/service-software-development.webp', imageAlt: 'Concept of a business software dashboard with operations and data visualisations', text: 'Custom software development for Indian businesses, including dashboards, client portals and tools that simplify everyday operations.', icon: 'layers', href: '/software-development-lucknow/' },
  { title: 'SEO, AEO & GEO', image: '/service-seo-aeo-geo.webp', imageAlt: 'Concept search interface with answer cards, magnifying glass and search visibility chart', text: 'Search engine optimisation (SEO), answer engine optimisation (AEO) and generative engine optimisation (GEO), with technical fixes, helpful content and local search when relevant.', icon: 'compass', href: '/seo-services-lucknow/' },
  { title: 'Business Website Development', image: '/service-business-website.webp', imageAlt: 'Concept business website displayed on a laptop', text: 'Affordable custom website design and development for small businesses across India, with mobile-first layouts and WhatsApp enquiries.', icon: 'browser', href: '/website-development-lucknow/' },
  { title: 'Landing Page Development', image: '/service-landing-page.webp', imageAlt: 'Concept landing page with a conversion funnel and call-to-action layout', text: 'Focused pages for campaigns, services and offers—with a clear path from first click to enquiry.', icon: 'layers', href: '/landing-page-design-lucknow/' },
  { title: 'E-commerce Website Development', image: '/service-ecommerce.webp', imageAlt: 'Concept online store on a laptop with products and shopping cart', text: 'E-commerce website development for Indian retailers and product brands, from WhatsApp catalogues to full online stores and checkout.', icon: 'cart', href: '/ecommerce-website-development-lucknow/' },
  { title: 'Website Redesign', image: '/service-website-redesign.webp', imageAlt: 'Concept before and after website design comparison', text: 'A sharper, more current digital presence when your existing website no longer reflects your work.', icon: 'spark', href: '/website-development-lucknow/' },
  { title: 'UI/UX Design', image: '/service-ui-ux.webp', imageAlt: 'Concept interface wireframes, prototype phone and design colour swatches', text: 'Thoughtful layouts, content hierarchy and interactions that help people understand what you do.', icon: 'design', href: '/branding-and-logo-design-lucknow/' },
  { title: 'Branding & Graphic Design', image: '/service-branding-graphic-design.webp', imageAlt: 'Concept brand identity kit with logo sketches, business cards and palette', text: 'A visual language that gives your business a consistent, memorable point of view.', icon: 'compass', href: '/branding-and-logo-design-lucknow/' },
  { title: 'Social Media Creatives', image: '/service-social-creative.webp', imageAlt: 'Concept mobile social feed and coordinated creative post designs', text: 'On-brand visual content for the places your customers already spend their attention.', icon: 'grid', href: '/social-media-marketing-lucknow/' },
  { title: 'Digital Marketing Services', image: '/service-digital-marketing.webp', imageAlt: 'Concept digital campaign dashboard, audience targeting and megaphone', text: 'SEO, performance ads and social media marketing to help businesses across India reach relevant customers.', icon: 'compass', href: '/digital-marketing-services/' },
  { title: 'Video Editing & Branding', image: '/service-video-editing.webp', imageAlt: 'Concept video editing timeline and cinematic footage on a monitor', text: 'Clearer stories, stronger edits and creative assets that help your message travel further.', icon: 'video', href: '/video-editing-services-lucknow/' },
  { title: 'YouTube Automation Services', image: '/service-youtube-automation.webp', imageAlt: 'Concept video channel production workflow with camera and editing screen', text: 'Faceless YouTube channel setup, video production and SEO-optimised publishing that scales your reach.', icon: 'video', href: '/youtube-automation-services/' },
]

export const projects = [
  { name: 'Green Vacations', category: 'Live travel web platform', year: 'Live', description: 'A searchable travel catalogue with destination, duration and budget filters, helping travellers explore trips and send enquiries.', image: '/green-vacations-catalogue.jpg', width: 1348, height: 926, alt: 'Green Vacations live travel catalogue showing trip filters and tour packages', href: 'https://www.greenvacations.co/' },
  { name: 'Caarzzy', category: 'Live Android application', year: 'Google Play', description: 'A mobile ride experience with ride history and route information. Explore the actual Android application on Google Play.', image: 'https://play-lh.googleusercontent.com/SHMAdmYBhVoAz4rEYmHRs0aB6bDpaYCALcK5b_pPZw5kr5A0NWzGP0RfUeGiknTyIIry2PZ-SbPfGJPMo4w7=w526-h296-rw', width: 165, height: 296, alt: 'Caarzzy Android app route screen', secondaryImage: 'https://play-lh.googleusercontent.com/Z-lFSVdp7_yhcDw7NpiQs7UhYiCdcdbemm4zyrpKrP5CCgrv9W8m6BA678wu3Uecepbd4VivDI9e-lchotpaD0Q=w526-h296-rw', secondaryAlt: 'Caarzzy Android app My Rides screen', app: true, href: 'https://play.google.com/store/apps/details?id=com.caarzzy.app' },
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
  { title: 'Develop', text: 'We build and test the agreed website, app or software, with responsive layouts and search-ready content where relevant.' },
  { title: 'Launch & support', text: 'We test the details, launch with care and explain the next steps for keeping your website useful.' },
]

export const pricing = [
  { title: 'Business website', price: `Starting at ${businessWebsitePrice}`, text: `A professional foundation for a business that needs to look credible online; ${businessWebsiteIncludes}.` },
  { title: 'Landing page', price: 'Custom quote', text: 'A focused page for a campaign, service, offer or one clear conversion goal.' },
  { title: 'E-commerce website', price: 'Starting at ₹5,000', text: 'Choose a WhatsApp catalogue or online checkout. Product count, payments and delivery options affect the quote.' },
  { title: 'Website redesign', price: 'Custom quote', text: 'A fresh direction for an existing site that has outgrown its first impression.' },
  { title: 'Mobile application', price: 'Custom quote', text: 'Mobile app scope based on users, features, integrations and release requirements.' },
  { title: 'Custom business software', price: 'Custom quote', text: 'Dashboards, portals and workflow tools planned around your business requirements.' },
]

export const faqs = [
  { question: "What does Creative Code Hub build, and where is it based?", answer: "Creative Code Hub builds business websites, online stores, mobile apps and custom software, and provides SEO services. Founded by Harshit Gupta on 1 April 2025, the business is based in Transport Nagar, Lucknow and works with clients across India." },
  { question: 'How much does a business website cost in India?', answer: `Business websites start from ${businessWebsitePrice}. This includes ${businessWebsiteIncludes}; the final quote depends on the number of pages, content, functionality, integrations and level of custom design required.` },
  { question: "Should I choose a landing page, a business website or an online store?", answer: "Choose a landing page for one offer, such as admissions for a course. Choose a business website if visitors need to compare services or see past work. Choose an online store if customers need to browse products and place orders." },
  { question: "What should I send for a website quote?", answer: "Send your business name, location, services or product count, and preferred launch date. Tell us what a visitor should be able to do, such as request a quote, book a slot or pay online. A link to your current site also helps." },
  { question: "Do you provide website development services across India?", answer: "Yes. Creative Code Hub is based in Lucknow and works with businesses across India. We can discuss your requirements, review designs and coordinate development remotely." },
  { question: "How long does website development take?", answer: "The timeline depends on the project scope and how quickly content and feedback are available. We will share a realistic timeline before work begins." },
  { question: "Will my website work on mobile phones?", answer: "Yes. Mobile-first layouts, comfortable tap targets and responsive testing are part of the build process." },
  { question: "Can you redesign my existing website?", answer: "Yes. Share your website address and the action customers struggle with. For example, if visitors cannot find the enquiry form on a phone, we can review the mobile layout and the steps from a service page to the form." },
  { question: "Can a customer ask about a specific service on WhatsApp?", answer: "Yes. A button on a service page can open WhatsApp with a draft message naming that service. The customer can edit it before sending." },
  { question: "How much does an e-commerce website cost at Creative Code Hub?", answer: "E-commerce websites start at ₹5,000. The quote depends on how many products you list and whether you need WhatsApp enquiries, online payments, delivery rules or other integrations." },
  { question: "What is the difference between SEO, AEO and GEO?", answer: "SEO helps people find your pages in search. AEO puts clear answers to customer questions on those pages. GEO helps AI search tools identify your business and check its claims against evidence such as published prices and live projects." },
  { question: "Do you support AEO and GEO as part of SEO?", answer: "Yes. We check whether search engines can reach your pages, answer common customer questions in plain language and match the business details in the page code to what visitors see. Search engines decide which sources to cite." },
  { question: "Can I request changes during development?", answer: "Yes. We discuss the scope and revision process before work starts so you know when to review the design and share feedback." },
  { question: "What support is available after launch?", answer: "Support depends on your agreed scope. Before launch, confirm who will update content, maintain the site and handle renewals, and which tasks will cost extra." },
]