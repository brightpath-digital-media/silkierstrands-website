// SilkierStrands.com - Privacy Policy (/privacy)
// Describes what the site's code does today. Update this page when analytics,
// the signup function, browser storage or affiliate links change.
import { useEffect } from "react";
import SiteLayout from "@/components/SiteLayout";
import { updateDocumentMeta } from "@/lib/seo";

const SECTIONS: { title: string; paragraphs: string[] }[] = [
  {
    title: "Email signup",
    paragraphs: [
      "If you sign up for our email list, including from the hair quiz, the site sends your email address and your chosen or quiz-result hair type to our signup function, which passes them to Klaviyo, our email service provider.",
    ],
  },
  {
    title: "Analytics",
    paragraphs: [
      "The site uses Google Analytics. It records page views and these actions: clicking a product buy link (the product name and link address), finishing the hair quiz (the hair type result), and signing up from the quiz result (the hair type). Google Analytics uses cookies.",
      "Google Analytics also records some actions automatically: scrolling, clicks on links to other sites, file downloads, interactions with forms, video activity, and searches on the site.",
      "Google Analytics is also set to automatically collect contact details it finds on a page, including what you type into a form, such as an email address, phone number or street address. This means information you type into forms on this site may also reach Google, usually in hashed (scrambled) form.",
      "The site also loads the Ahrefs Web Analytics script, which sends information about your visit to Ahrefs.",
    ],
  },
  {
    title: "Information saved in your browser",
    paragraphs: [
      "The site uses your browser's local storage to remember your quiz result, the hair type you signed up with from the quiz, and products you recently viewed.",
      "The \"Clear My Profile\" button, shown in the footer when a quiz result is saved, removes that quiz result. Clearing this site's data in your browser settings removes the rest.",
    ],
  },
  {
    title: "Affiliate links",
    paragraphs: [
      "Product links to Amazon include our affiliate tag. If you buy through one, we may earn a commission. Once you follow a link to another site, that site's own privacy practices apply.",
    ],
  },
  {
    title: "Other services your browser contacts",
    paragraphs: [
      "The site is hosted on Netlify. Fonts are loaded from Google Fonts, and some images are loaded from third-party image servers, including Amazon's. Those services receive the usual technical details of a web request, such as your IP address and browser type.",
    ],
  },
];

export default function Privacy() {
  useEffect(() => {
    updateDocumentMeta({
      title: "Privacy Policy | SilkierStrands",
      description: "What SilkierStrands.com does with information: email signup, analytics, browser storage and affiliate links.",
      canonical: "https://silkierstrands.com/privacy",
    });
  }, []);

  return (
    <SiteLayout>
      <div className="container py-16 max-w-3xl mx-auto">
        <h1 className="font-display font-bold mb-2 leading-tight" style={{ fontSize: "clamp(2rem, 4vw, 3rem)", color: "#2C2C2C" }}>
          Privacy Policy
        </h1>
        <p className="font-body text-sm mb-8" style={{ color: "#6C6C6C" }}>Last updated January 2, 2027</p>
        {SECTIONS.map((section) => (
          <section key={section.title} className="mb-8">
            <h2 className="font-display font-bold mb-3" style={{ fontSize: "1.4rem", color: "#2C2C2C" }}>{section.title}</h2>
            {section.paragraphs.map((text) => (
              <p key={text} className="font-body leading-relaxed mb-3" style={{ color: "#2C2C2C" }}>{text}</p>
            ))}
          </section>
        ))}
        <h2 className="font-display font-bold mb-3" style={{ fontSize: "1.4rem", color: "#2C2C2C" }}>Contact</h2>
        <p className="font-body leading-relaxed" style={{ color: "#2C2C2C" }}>
          Questions about this page: <a className="underline" href="mailto:hello@silkierstrands.com">hello@silkierstrands.com</a>
        </p>
      </div>
    </SiteLayout>
  );
}
