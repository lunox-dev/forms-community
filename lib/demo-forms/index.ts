import { contactForm } from "./contact-form"
import { dataCollectionForm } from "./data-collection-form"
import { bugReportForm } from "./bug-report-form"
import { eventRegistrationForm } from "./event-registration-form"
import { jobApplicationForm } from "./job-application-form"

export interface DemoForm {
  id: string
  name: string
  description: string
  json: any
}

export const demoForms: DemoForm[] = [
  {
    id: "contact",
    name: "Contact Form",
    description: "A simple contact form with basic fields",
    json: contactForm,
  },
  {
    id: "data-collection",
    name: "Data Collection Survey",
    description: "Comprehensive form for collecting various types of data",
    json: dataCollectionForm,
  },
  {
    id: "bug-report",
    name: "Bug Report Form",
    description: "Form for reporting software bugs with file uploads",
    json: bugReportForm,
  },
  {
    id: "event-registration",
    name: "Event Registration",
    description: "Event registration with repeatable attendee sections",
    json: eventRegistrationForm,
  },
  {
    id: "job-application",
    name: "Job Application",
    description: "Job application form with multiple pages and sections",
    json: jobApplicationForm,
  },
]

export function getDemoFormById(id: string): DemoForm | undefined {
  return demoForms.find((form) => form.id === id)
}

