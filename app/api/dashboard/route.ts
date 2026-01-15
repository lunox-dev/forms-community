import { NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { db } from "@/lib/db"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const userId = session.user.id

    // Get total forms count
    const formsCount = await db.form.count({
      where: {
        userId,
        status: {
          not: "archived",
        },
      },
    })

    // Get total responses count
    const responsesCount = await db.formResponse.count({
      where: {
        form: {
          userId,
        },
      },
    })

    // Get recent forms
    const recentForms = await db.form.findMany({
      where: {
        userId,
        status: {
          not: "archived",
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 5,
      select: {
        id: true,
        title: true,
        description: true,
        status: true,
        url: true,
        updatedAt: true,
        _count: {
          select: {
            responses: true,
          },
        },
        permissions: {
          select: {
            permission: true,
          },
        },
      },
    })

    // Format the forms data
    const formattedForms = recentForms.map((form) => ({
      id: form.id,
      title: form.title,
      description: form.description,
      status: form.status,
      url: form.url,
      lastSaved: form.updatedAt.toISOString(),
      responseCount: form._count.responses,
      permissions: form.permissions.map((p) => p.permission),
    }))

    return NextResponse.json({
      formsCount,
      responsesCount,
      recentForms: formattedForms,
    })
  } catch (error) {
    console.error("[DASHBOARD_GET]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}

