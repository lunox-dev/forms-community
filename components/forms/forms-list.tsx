import type { FormItem } from "@/app/forms/page"
import FormCard from "./form-card"

interface FormsListProps {
  forms: FormItem[]
  onFormUpdate?: () => void
}

export default function FormsList({ forms, onFormUpdate }: FormsListProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {forms.map((form) => (
        <FormCard key={form.id} form={form} onFormUpdate={onFormUpdate} />
      ))}
    </div>
  )
}

