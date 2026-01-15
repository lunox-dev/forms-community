// app/explore/page.tsx

"use client"

import { Construction } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function ExplorePage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="max-w-md w-full text-center p-6 shadow-lg border-2 border-dashed border-primary">
        <CardHeader className="flex flex-col items-center space-y-2">
          <Construction className="h-10 w-10 text-primary" />
          <CardTitle className="text-2xl font-bold">Explore Page Under Construction</CardTitle>
        </CardHeader>
        <CardContent className="text-muted-foreground space-y-4">
          <p>
             Rome wasn’t built in a day… and neither was this page.
          </p>
          <p>
            We’re still crafting something awesome for you to explore.  
            In the meantime, go grab a coffee ☕ — we’ll be here when you get back!
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
