// lib/demo-forms/bug-report-form.ts
export const bugReportForm = {
  title: "Bug Report Form",
  description: "Help us improve our software by reporting any bugs you encounter.",
  theme: {
    name: "Default",
    light: {
      primary: "#8cc739",
      secondary: "#0070f3",
      accent: "#044507",
      background: "#ffffff",
      card: "#ffffff",
      border: "#e2e8f0",
      text: "#1a202c",
      textSecondary: "#718096",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
    dark: {
      primary: "#8cc739",
      secondary: "#3b82f6",
      accent: "#84cc16",
      background: "#1a202c",
      card: "#2d3748",
      border: "#4a5568",
      text: "#f7fafc",
      textSecondary: "#a0aec0",
      buttonText: "#ffffff",
      success: "#10b981",
      warning: "#f59e0b",
      destructive: "#ef4444",
    },
  },
  pages: [
    {
      name: "Bug Details",
      key: "bug_details",
      sections: [
        {
          name: "Reporter Information",
          key: "reporter",
          description: "Please provide your contact information",
          fields: [
            {
              key: "name",
              type: "text",
              question: "Your Name",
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
          ],
        },
        {
          name: "Bug Information",
          key: "bug_info",
          description: "Please provide details about the bug",
          fields: [
            {
              key: "title",
              type: "text",
              question: "Bug Title",
              required: true,
              placeholder: "Brief description of the issue",
              validation: {
                type: "string",
                min: 5,
                max: 100,
              },
            },
            {
              key: "product",
              type: "radio",
              question: "Product",
              required: true,
              options: {
                values: ["Web App", "Mobile App", "Desktop App", "API", "Other"],
              },
            },
            {
              key: "version",
              type: "text",
              question: "Product Version",
              required: true,
              placeholder: "e.g., 1.2.3",
            },
            {
              key: "severity",
              type: "radio",
              question: "Bug Severity",
              required: true,
              options: {
                values: ["Critical", "High", "Medium", "Low", "Cosmetic"],
              },
            },
            {
              key: "reproducibility",
              type: "radio",
              question: "How reproducible is this bug?",
              required: true,
              options: {
                values: ["Always", "Sometimes", "Rarely", "Unable to reproduce"],
              },
            },
            {
              key: "description",
              type: "textarea",
              question: "Bug Description",
              required: true,
              placeholder: "Please describe the bug in detail...",
              help: "Include what happened and what you expected to happen",
              richText: true,
              validation: {
                type: "string",
                min: 20,
              },
            },
            {
              key: "steps",
              type: "textarea",
              question: "Steps to Reproduce",
              required: true,
              placeholder: "1. Go to...\n2. Click on...\n3. Observe that...",
              help: "Please provide detailed steps to reproduce the issue",
              validation: {
                type: "string",
                min: 10,
              },
            },
          ],
        },
        {
          name: "Environment",
          key: "environment",
          description: "Please provide information about your environment",
          fields: [
            {
              key: "os",
              type: "radio",
              question: "Operating System",
              required: true,
              options: {
                values: ["Windows", "macOS", "Linux", "iOS", "Android", "Other"],
              },
              otherOption: {
                include: true,
              },
            },
            {
              key: "browser",
              type: "radio",
              question: "Browser (if applicable)",
              required: false,
              options: {
                values: ["Chrome", "Firefox", "Safari", "Edge", "Opera", "Other", "Not Applicable"],
              },
              otherOption: {
                include: true,
              },
            },
            {
              key: "device",
              type: "text",
              question: "Device Model (if applicable)",
              required: false,
              placeholder: "e.g., iPhone 13, Dell XPS 15",
            },
          ],
        },
        {
          name: "Attachments",
          key: "attachments",
          description: "Please provide any relevant files or screenshots",
          fields: [
            {
              key: "screenshots",
              type: "file",
              question: "Screenshots",
              required: false,
              help: "Please attach screenshots showing the bug",
              validation: {
                type: "file",
                fileTypes: [".jpg", ".jpeg", ".png", ".gif"],
                maxSizeMB: 5,
              },
            },
            {
              key: "logs",
              type: "file",
              question: "Log Files",
              required: false,
              help: "Please attach any relevant log files",
              validation: {
                type: "file",
                fileTypes: [".txt", ".log", ".json"],
                maxSizeMB: 10,
              },
            },
          ],
        },
        {
          name: "Additional Information",
          key: "additional",
          description: "Please provide any additional information that might be helpful",
          fields: [
            {
              key: "additional_info",
              type: "textarea",
              question: "Additional Information",
              required: false,
              placeholder: "Any other details that might help us resolve this issue...",
              richText: true,
            },
          ],
        },
      ],
    },
  ],
}
