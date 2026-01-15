// lib/demo-forms/data-collection-form.ts
export const dataCollectionForm = {
  title: "Data Collection Survey",
  description: "Help us gather important information with this comprehensive survey.",
  theme: {
    name: "Sunset",
    light: {
      primary: "#f97316",
      secondary: "#ec4899",
      accent: "#ea580c",
      background: "#fff7ed",
      card: "#ffffff",
      border: "#ffedd5",
      text: "#7c2d12",
      textSecondary: "#64748b",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#f97316",
      secondary: "#ec4899",
      accent: "#fb923c",
      background: "#431407",
      card: "#7c2d12",
      border: "#9a3412",
      text: "#ffedd5",
      textSecondary: "#fed7aa",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  pages: [
    {
      name: "Personal Information",
      key: "personal_info",
      sections: [
        {
          name: "Basic Details",
          key: "basic_details",
          description: "Please provide your basic information",
          fields: [
            {
              key: "full_name",
              type: "text",
              question: "Full Name",
              required: true,
              placeholder: "Enter your full name",
            },
            {
              key: "dob",
              type: "date",
              question: "Date of Birth",
              required: true,
            },
            {
              key: "gender",
              type: "radio",
              question: "Gender",
              required: true,
              options: {
                values: ["Male", "Female", "Non-binary", "Prefer not to say"],
              },
              otherOption: {
                include: true,
              },
            },
            {
              key: "email",
              type: "text",
              question: "Email Address",
              required: true,
              validation: {
                type: "email",
              },
            },
          ],
        },
        {
          name: "Address Information",
          key: "address",
          description: "Please provide your address details",
          fields: [
            {
              key: "street",
              type: "text",
              question: "Street Address",
              required: true,
            },
            {
              key: "city",
              type: "text",
              question: "City",
              required: true,
            },
            {
              key: "state",
              type: "text",
              question: "State/Province",
              required: true,
            },
            {
              key: "zip",
              type: "text",
              question: "ZIP/Postal Code",
              required: true,
            },
            {
              key: "country",
              type: "text",
              question: "Country",
              required: true,
            },
          ],
        },
      ],
    },
    {
      name: "Preferences",
      key: "preferences",
      sections: [
        {
          name: "Interests",
          key: "interests",
          description: "Tell us about your interests",
          fields: [
            {
              key: "hobbies",
              type: "checkbox",
              question: "What are your hobbies?",
              required: false,
              options: {
                values: ["Reading", "Sports", "Music", "Travel", "Cooking", "Gaming", "Art", "Technology"],
              },
              otherOption: {
                include: true,
              },
            },
            {
              key: "favorite_color",
              type: "text",
              question: "What is your favorite color?",
              required: false,
            },
            {
              key: "music_genres",
              type: "checkbox",
              question: "What music genres do you enjoy?",
              required: false,
              options: {
                values: ["Rock", "Pop", "Hip Hop", "Jazz", "Classical", "Electronic", "Country", "R&B"],
              },
            },
          ],
        },
        {
          name: "Communication Preferences",
          key: "communication",
          description: "How would you like us to communicate with you?",
          fields: [
            {
              key: "contact_method",
              type: "radio",
              question: "Preferred contact method",
              required: true,
              options: {
                values: ["Email", "Phone", "SMS", "Mail"],
              },
            },
            {
              key: "frequency",
              type: "radio",
              question: "How often would you like to receive updates?",
              required: true,
              options: {
                values: ["Daily", "Weekly", "Monthly", "Quarterly", "Never"],
              },
            },
            {
              key: "topics",
              type: "checkbox",
              question: "What topics are you interested in?",
              required: false,
              options: {
                values: ["News", "Product Updates", "Events", "Promotions", "Industry Trends"],
              },
            },
          ],
        },
      ],
    },
    {
      name: "Additional Information",
      key: "additional",
      sections: [
        {
          name: "Feedback",
          key: "feedback",
          description: "Please provide any additional feedback",
          fields: [
            {
              key: "comments",
              type: "textarea",
              question: "Additional Comments",
              required: false,
              placeholder: "Please share any additional thoughts or feedback",
              richText: true,
            },
            {
              key: "satisfaction",
              type: "radio",
              question: "How satisfied are you with our service?",
              required: false,
              options: {
                values: ["Very Satisfied", "Satisfied", "Neutral", "Dissatisfied", "Very Dissatisfied"],
              },
            },
            {
              key: "referral",
              type: "text",
              question: "How did you hear about us?",
              required: false,
            },
          ],
        },
      ],
    },
  ],
}
