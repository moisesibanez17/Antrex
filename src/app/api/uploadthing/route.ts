// TODO: Implement when uploadthing + @uploadthing/next packages are installed (G4 task)
import { NextResponse } from "next/server"

export function GET() {
  return NextResponse.json({ message: "Upload endpoint not yet configured" }, { status: 503 })
}

export function POST() {
  return NextResponse.json({ message: "Upload endpoint not yet configured" }, { status: 503 })
}
