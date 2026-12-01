'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

async function createClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    }
  )
}

export async function signUp(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const nom = formData.get('nom') as string
  const role = formData.get('role') as string

  const supabase = await createClient()

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  })

  if (authError || !authData.user) {
    redirect(
      `/inscription?error=${encodeURIComponent(
        authError?.message || 'Erreur lors de la création du compte'
      )}`
    )
  }

  const { error: profileError } = await supabase.from('utilisateurs').insert([
    {
      id: authData.user.id,
      email,
      nom_complet: nom,
      role,
    },
  ])

  if (profileError) {
    await supabase.auth.admin.deleteUser(authData.user.id)
    redirect(
      `/inscription?error=${encodeURIComponent(
        profileError.message || 'Erreur lors de la création du profil'
      )}`
    )
  }

  revalidatePath('/', 'layout')
  redirect('/connexion?message=Compte créé avec succès')
}

export async function signIn(formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const supabase = await createClient()

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    redirect(`/connexion?error=${encodeURIComponent(error.message)}`)
  }

  const { data: user, error: userError } = await supabase
    .from('utilisateurs')
    .select('role')
    .eq('id', data.user.id)
    .single()

  if (userError || !user) {
    redirect(`/connexion?error=Profil introuvable`)
  }

  if (user.role === 'recruteur' || user.role === 'administrateur') {
    redirect('/recruteur/tableau-de-bord')
  } else {
    redirect('/candidat/profil')
  }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/connexion')
}

export async function resetPassword(formData: FormData) {
  const email = formData.get('email') as string
  const supabase = await createClient()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/mot-de-passe-reinitialiser`,
  })

  if (error) {
    redirect(`/mot-de-passe-oublie?error=${encodeURIComponent(error.message)}`)
  }

  redirect(`/mot-de-passe-oublie?message=Un email de réinitialisation a été envoyé`)
}
