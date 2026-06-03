// app/proxy.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
  const hostname = request.headers.get('host') || ''
  const url = request.nextUrl.clone()

  // Skip proxy for admin routes entirely
  if (url.pathname.startsWith('/admin')) {
    return NextResponse.next()
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', request.nextUrl.pathname)

  if (hostname.startsWith('openbayou.local')) {
    if (url.pathname.startsWith('/post/main/')) {
      const slug = url.pathname.replace('/post/main/', '')
      return NextResponse.rewrite(new URL(`/main/${slug}`, request.url), {
        headers: requestHeaders,
      })
    }
    return NextResponse.next({ headers: requestHeaders })
  }

  if (hostname.startsWith('candlestick.local') || hostname.startsWith('bayou.local')) {
    if (url.pathname === '/') {
      return NextResponse.rewrite(new URL('/podcast', request.url), {
        headers: requestHeaders,
      })
    } else if (url.pathname.startsWith('/podcast')) {
      return NextResponse.next({ headers: requestHeaders })
    } else {
      return NextResponse.rewrite(new URL(`/podcast${url.pathname}`, request.url), {
        headers: requestHeaders,
      })
    }
  }

  return NextResponse.next({ headers: requestHeaders })
}

export const config = {
  matcher: [
    '/',
    '/((?!api|_next|admin|favicon.ico).*)',
  ],
}