import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { supabase } from '@/supabase';

// En qué situación está quien abrió /admin:
//   cargando:   todavía no sabemos (recién abre la página)
//   sin-sesion: no inició sesión → se muestra el login
//   no-admin:   inició sesión, pero su usuario no está en la tabla `admins`
//   admin:      puede gestionar las ferias
export type EstadoAdmin = 'cargando' | 'sin-sesion' | 'no-admin' | 'admin';

// Le pregunta a Supabase si el usuario logueado es admin (función `es_admin()`,
// ver supabase/admin.sql). Solo trae el dato; si algo falla, responde que no.
async function consultarSiEsAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('es_admin');
  if (error) {
    console.error('Error al chequear si es admin:', error.message);
    return false;
  }
  return data === true;
}

export function useSesionAdmin() {
  // undefined = todavía no sabemos; null = no hay sesión
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined);
  // Guardamos de qué usuario es la respuesta, por si cambia de cuenta
  const [respuestaAdmin, setRespuestaAdmin] = useState<{ userId: string; esAdmin: boolean } | null>(
    null,
  );

  // Supabase avisa cuando se inicia o se cierra la sesión (y al abrir la página,
  // con la sesión que quedó guardada en el navegador).
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nuevaSesion) => {
      setSesion(nuevaSesion);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = sesion?.user.id;
  useEffect(() => {
    if (!userId) return;
    consultarSiEsAdmin().then((esAdmin) => setRespuestaAdmin({ userId, esAdmin }));
  }, [userId]);

  let estado: EstadoAdmin;
  if (sesion === undefined) estado = 'cargando';
  else if (sesion === null) estado = 'sin-sesion';
  else if (respuestaAdmin?.userId !== sesion.user.id) estado = 'cargando';
  else estado = respuestaAdmin.esAdmin ? 'admin' : 'no-admin';

  return { estado, email: sesion?.user.email ?? null };
}

// Devuelve un mensaje de error en castellano, o null si salió bien.
export async function iniciarSesion(email: string, contrasena: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: contrasena });
  if (!error) return null;
  if (error.message.includes('Invalid login credentials')) return 'Email o contraseña incorrectos.';
  if (error.message.includes('Email not confirmed')) return 'Falta confirmar el email de este usuario.';
  return `No se pudo iniciar sesión: ${error.message}`;
}

export async function cerrarSesion() {
  await supabase.auth.signOut();
}
