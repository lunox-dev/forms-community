// lib/demo-forms/event-registration-form.ts
export const eventRegistrationForm = {
  title: "Event Registration Form",
  description: "Register for our upcoming conference with this form.",
  theme: {
    name: "Forest",
    light: {
      primary: "#16a34a",
      secondary: "#059669",
      accent: "#15803d",
      background: "#f0fdf4",
      card: "#ffffff",
      border: "#dcfce7",
      text: "#14532d",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#16a34a",
      secondary: "#10b981",
      accent: "#4ade80",
      background: "#14532d",
      card: "#166534",
      border: "#15803d",
      text: "#dcfce7",
      textSecondary: "#bbf7d0",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  pages: [
    {
      name: "Event Details",
      key: "event_details",
      sections: [
        {
          name: "Event Information",
          key: "event_info",
          description: "Information about the event you're registering for",
          fields: [
            {
              key: "event_name",
              type: "text",
              question: "Event Name",
              required: true,
              value: "Annual Tech Conference 2023",
              placeholder: "Event Name",
            },
            {
              key: "event_date",
              type: "date",
              question: "Event Date",
              required: true,
              value: "2023-10-15",
            },
            {
              key: "event_location",
              type: "text",
              question: "Event Location",
              required: true,
              value: "Convention Center, New York",
              placeholder: "Event Location",
            },
          ],
        },
      ],
    },
    {
      name: "Primary Attendee",
      key: "primary_attendee",
      sections: [
        {
          name: "Primary Contact Information",
          key: "primary_contact",
          description: "Please provide information for the primary attendee",
          fields: [
            {
              key: "full_name",
              type: "text",
              question: "Full Name",
              required: true,
              placeholder: "Enter your full name",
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
              required: true,
              placeholder: "(123) 456-7890",
              validation: {
                type: "phone",
                message: "Please enter a valid phone number",
              },
            },
            {
              key: "company",
              type: "text",
              question: "Company/Organization",
              required: true,
              placeholder: "Enter your company name",
            },
            {
              key: "job_title",
              type: "text",
              question: "Job Title",
              required: true,
              placeholder: "Enter your job title",
            },
          ],
        },
        {
          name: "Dietary Preferences",
          key: "dietary",
          description: "Please let us know about any dietary preferences or restrictions",
          fields: [
            {
              key: "dietary_restrictions",
              type: "checkbox",
              question: "Do you have any dietary restrictions?",
              required: false,
              options: {
                values: ["Vegetarian", "Vegan", "Gluten-Free", "Dairy-Free", "Nut Allergy", "Shellfish Allergy"],
              },
              otherOption: {
                include: true,
              },
            },
          ],
        },
      ],
    },
    {
      name: "Additional Attendees",
      key: "additional_attendees",
      sections: [
        {
          name: "Additional Attendee",
          key: "additional_attendee",
          description: "Please provide information for additional attendees",
          repeatable: true,
          minInstances: 0,
          maxInstances: 5,
          instanceLabel: "Attendee",
          fields: [
            {
              key: "full_name",
              type: "text",
              question: "Full Name",
              required: true,
              placeholder: "Enter attendee's full name",
            },
            {
              key: "email",
              type: "text",
              question: "Email Address",
              required: true,
              placeholder: "attendee.email@example.com",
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
              key: "company",
              type: "text",
              question: "Company/Organization",
              required: false,
              placeholder: "Enter attendee's company name",
            },
            {
              key: "job_title",
              type: "text",
              question: "Job Title",
              required: false,
              placeholder: "Enter attendee's job title",
            },
            {
              key: "dietary_restrictions",
              type: "checkbox",
              question: "Dietary Restrictions",
              required: false,
              options: {
                values: ["Vegetarian", "Vegan", "Gluten-Free", "Dairy-Free", "Nut Allergy", "Shellfish Allergy"],
              },
              otherOption: {
                include: true,
              },
            },
          ],
        },
      ],
    },
    {
      name: "Sessions & Workshops",
      key: "sessions",
      sections: [
        {
          name: "Session Selection",
          key: "session_selection",
          description: "Please select the sessions you would like to attend",
          fields: [
            {
              key: "keynote",
              type: "checkbox",
              question: "Keynote Sessions",
              required: false,
              options: {
                values: [
                  "Opening Keynote: Future of Technology",
                  "Industry Insights: Tech Trends 2023",
                  "Closing Keynote: Innovation and Beyond",
                ],
              },
            },
            {
              key: "workshops",
              type: "checkbox",
              question: "Workshops",
              required: false,
              options: {
                values: [
                  "Workshop A: Introduction to AI",
                  "Workshop B: Cloud Computing Fundamentals",
                  "Workshop C: Cybersecurity Best Practices",
                  "Workshop D: Data Analytics for Beginners",
                  "Workshop E: Advanced Machine Learning",
                ],
              },
            },
            {
              key: "panels",
              type: "checkbox",
              question: "Panel Discussions",
              required: false,
              options: {
                values: [
                  "Panel 1: Women in Tech",
                  "Panel 2: Startup Ecosystem",
                  "Panel 3: Digital Transformation",
                  "Panel 4: Future of Work",
                ],
              },
            },
          ],
        },
      ],
    },
    {
      name: "Payment & Confirmation",
      key: "payment",
      sections: [
        {
          name: "Registration Options",
          key: "registration_options",
          description: "Please select your registration package",
          fields: [
            {
              key: "package",
              type: "radio",
              question: "Registration Package",
              required: true,
              options: {
                values: [
                  "Standard Pass ($499) - Access to all keynotes and sessions",
                  "Premium Pass ($699) - Standard + workshops and networking event",
                  "VIP Pass ($999) - Premium + exclusive VIP dinner and priority seating",
                ],
              },
            },
            {
              key: "promo_code",
              type: "text",
              question: "Promo Code (if applicable)",
              required: false,
              placeholder: "Enter promo code",
            },
          ],
        },
        {
          name: "Special Accommodations",
          key: "accommodations",
          description: "Please let us know if you require any special accommodations",
          fields: [
            {
              key: "special_needs",
              type: "textarea",
              question: "Special Accommodations",
              required: false,
              placeholder: "Please describe any special accommodations you may need...",
            },
          ],
        },
        {
          name: "Terms & Conditions",
          key: "terms",
          description: "Please review and accept our terms and conditions",
          fields: [
            {
              key: "agree_terms",
              type: "checkbox",
              question: "Terms & Conditions",
              required: true,
              options: {
                values: [
                  "I agree to the terms and conditions of the event",
                  "I understand the cancellation policy",
                  "I agree to be contacted about this event",
                ],
              },
            },
          ],
        },
      ],
    },
  ],
}
