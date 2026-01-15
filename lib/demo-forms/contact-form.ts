// lib/demo-forms/contact-form.ts
export const contactForm = {
  title: "Contact Us",
  description: "We'd love to hear from you! Fill out the form below to get in touch.",
  theme: {
    name: "Ocean",
    light: {
      primary: "#0ea5e9",
      secondary: "#6366f1",
      accent: "#0369a1",
      background: "#f0f9ff",
      card: "#ffffff",
      border: "#e0f2fe",
      text: "#0c4a6e",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#0ea5e9",
      secondary: "#818cf8",
      accent: "#38bdf8",
      background: "#0c4a6e",
      card: "#075985",
      border: "#0369a1",
      text: "#e0f2fe",
      textSecondary: "#bae6fd",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  pages: [
    {
      name: "Contact Information",
      key: "contact_info",
      sections: [
        {
          name: "Your Details",
          key: "details",
          description: "Please provide your contact information",
          fields: [
            {
              key: "name",
              type: "text",
              question: "Full Name",
              required: true,
              placeholder: "Enter your full name",
              validation: {
                type: "string",
                message: "Please enter your name",
                min: 2,
              },
            },
            {
              key: "email",
              type: "text",
              question: "Email Address",
              required: true,
              placeholder: "your.email@example.com",
              validation: {
                type: "email",
                message: "Please enter a valid email address",
              },
            },
            {
              key: "phone",
              type: "text",
              question: "Phone Number",
              required: false,
              placeholder: "(123) 456-7890",
              validation: {
                type: "phone",
                message: "Please enter a valid phone number",
              },
            },
            {
              key: "subject",
              type: "text",
              question: "Subject",
              required: true,
              placeholder: "What is this regarding?",
              validation: {
                type: "string",
                min: 5,
                max: 100,
              },
            },
            {
              key: "message",
              type: "textarea",
              question: "Message",
              required: true,
              placeholder: "Please enter your message here...",
              help: "Tell us how we can help you",
              validation: {
                type: "string",
                min: 10,
                max: 1000,
              },
            },
            {
              key: "preferred_contact",
              type: "radio",
              question: "Preferred Contact Method",
              required: true,
              options: {
                values: ["Email", "Phone", "No preference"],
              },
            },
          ],
        },
      ],
    },
  ],
}
