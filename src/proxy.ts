import { NextRequest, NextResponse } from "next/server"

/**
 * Har bir sahifa so‘roviga nonce asosidagi Content-Security-Policy qo‘yadi (XSS, clickjacking,
 * begona skript yuklashga qarshi). Next.js nonce’ni CSP sarlavhasidan o‘zi o‘qiydi va o‘z
 * skriptlariga qo‘shadi; buning uchun sahifalar dinamik render qilinadi (`app/layout.tsx` → `connection()`).
 *
 * `style-src 'unsafe-inline'`: Tailwind/recharts/sidebar inline `style=` atributlardan foydalanadi;
 * style orqali hujum yuzasi juda kichik, skriptlar esa qat’iy (nonce + strict-dynamic).
 */
/** Lokal ishlash manzillari — ularda hech qachon yo‘naltirilmaydi. */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+)(:\d+)?$/

export function proxy(request: NextRequest) {
  // Sayt asosiy HTTPS domendan boshqa manzil orqali (masalan http://IP:3000) ochilsa — domenga yo‘naltiramiz.
  // HTTP sahifada brauzer xavfsiz (Secure) sessiya cookie’sini saqlamaydi: aks holda har yangilashda login’ga qaytadi.
  // nginx domen orqali kelgan so‘rovni `Host: <domen>` bilan uzatadi, shuning uchun yo‘naltirish aylanib qolmaydi.
  const canonical = process.env.CANONICAL_HOST
  const host = request.headers.get("host") ?? ""
  if (canonical && host && host !== canonical && !LOCAL_HOST.test(host)) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${canonical}`)
    return NextResponse.redirect(url, 308)
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64")
  const isDev = process.env.NODE_ENV === "development"
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    // Vaflo Print — kassa kompyuteridagi chek printeri yordamchisi (faqat lokal)
    "connect-src 'self' http://127.0.0.1:17841" + (isDev ? " ws: wss:" : ""),
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ")

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set("x-nonce", nonce)
  requestHeaders.set("Content-Security-Policy", csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set("Content-Security-Policy", csp)
  return response
}

export const config = {
  matcher: [
    {
      // API rewrite, Next statikasi va ikonkalar bundan tashqari; prefetch so‘rovlarga ham kerak emas
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|logo.png|cards/|auth/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
}
