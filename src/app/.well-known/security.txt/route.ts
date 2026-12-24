import { NextResponse } from "next/server";

// RFC 9116 — ponto de contacto para quem encontrar uma falha de segurança.
export const dynamic = "force-static";

const BODY = `Contact: mailto:geral@pintura360.pt
Preferred-Languages: pt, en
Canonical: https://pintura360.pt/.well-known/security.txt
Expires: 2027-12-24T00:00:00.000Z
`;

export function GET() {
  return new NextResponse(BODY, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
