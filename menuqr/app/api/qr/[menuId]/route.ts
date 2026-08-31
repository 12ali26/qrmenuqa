import QRCode from "qrcode";
import { type NextRequest } from "next/server";

/**
 * Returns a PNG QR code that points at the public menu page.
 * Add ?download=1 to get it as a file attachment.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ menuId: string }> },
) {
  const { menuId } = await params;
  const origin = request.nextUrl.origin;
  const target = `${origin}/m/${menuId}`;

  const png = await QRCode.toBuffer(target, {
    width: 512,
    margin: 2,
    color: { dark: "#0A1E3F", light: "#FFFFFF" },
  });

  const download = request.nextUrl.searchParams.get("download");
  const headers: Record<string, string> = {
    "Content-Type": "image/png",
    "Cache-Control": "public, max-age=3600",
  };
  if (download) {
    headers["Content-Disposition"] = `attachment; filename="menuto-qr-${menuId}.png"`;
  }

  return new Response(new Uint8Array(png), { headers });
}
