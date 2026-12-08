import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

const ADMIN_KONTEN_ROLES = new Set(['admin_konten', 'super_admin'])

export async function requireAdminKonten() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, peran, status_aktif')
    .eq('id', user.id)
    .single()

  if (!profile || profile.status_aktif !== true || !ADMIN_KONTEN_ROLES.has(profile.peran)) {
    redirect('/admin')
  }

  return { supabase, user, profile }
}

export async function requireSuperAdmin() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, peran, status_aktif')
    .eq('id', user.id)
    .single()

  if (!profile || profile.status_aktif !== true || profile.peran !== 'super_admin') {
    redirect('/admin')
  }

  return { supabase, user, profile }
}

export function slugifyText(input: string, fallbackPrefix: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return base || `${fallbackPrefix}-${Date.now()}`
}
