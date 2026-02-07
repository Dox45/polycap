// import { createServerClient } from '@supabase/ssr'
// import { NextResponse, type NextRequest } from 'next/server'

// export async function middleware(request: NextRequest) {
//   let supabaseResponse = NextResponse.next({
//     request,
//   })

//   const supabase = createServerClient(
//     process.env.NEXT_PUBLIC_SUPABASE_URL!,
//     process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
//     {
//       cookies: {
//         getAll() {
//           return request.cookies.getAll()
//         },
//         setAll(cookiesToSet) {
//           cookiesToSet.forEach(({ name, value, options }) =>
//             request.cookies.set(name, value)
//           )
//           supabaseResponse = NextResponse.next({
//             request,
//           })
//           cookiesToSet.forEach(({ name, value, options }) =>
//             supabaseResponse.cookies.set(name, value, options)
//           )
//         },
//       },
//     }
//   )

//   const {
//     data: { user },
//   } = await supabase.auth.getUser()

//   // Protect admin routes
//   if (request.nextUrl.pathname.startsWith('/admin') && user) {
//     const { data: profile } = await supabase
//       .from('profiles')
//       .select('is_admin')
//       .eq('id', user.id)
//       .single()

//     if (!profile?.is_admin) {
//       return NextResponse.redirect(new URL('/markets', request.url))
//     }
//   }

//   // Redirect authenticated users away from auth pages
//   if (user && request.nextUrl.pathname.startsWith('/login')) {
//     return NextResponse.redirect(new URL('/markets', request.url))
//   }

//   // Redirect unauthenticated users to login
//   if (
//     !user &&
//     !request.nextUrl.pathname.startsWith('/login') &&
//     !request.nextUrl.pathname.startsWith('/auth') &&
//     request.nextUrl.pathname !== '/'
//   ) {
//     return NextResponse.redirect(new URL('/login', request.url))
//   }

//   return supabaseResponse
// }

// export const config = {
//   matcher: [
//     '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
//   ],
// }



import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // Public routes that don't require authentication
  const publicRoutes = ['/tos', '/privacy', '/', '/markets', '/market', '/leaderboard', '/api/payments/webhook']
  const pathname = request.nextUrl.pathname

  // Check if route is public
  // Support both exact match and prefix match (e.g. /market/[id])
  const isPublicRoute = publicRoutes.some(route => pathname === route || pathname.startsWith(route + '/')) || publicRoutes.includes(pathname)
  const isAuthRoute = pathname.startsWith('/login') || pathname.startsWith('/auth')

  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Allow public routes without authentication
  if (isPublicRoute) {
    return supabaseResponse
  }

  // Protect admin routes
  if (pathname.startsWith('/admin') && user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single()

    if (!profile?.is_admin) {
      return NextResponse.redirect(new URL('/markets', request.url))
    }
  }

  // Redirect authenticated users away from auth pages
  if (user && isAuthRoute) {
    return NextResponse.redirect(new URL('/markets', request.url))
  }

  // Redirect unauthenticated users to login (except public routes)
  if (!user && !isAuthRoute && !isPublicRoute) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}