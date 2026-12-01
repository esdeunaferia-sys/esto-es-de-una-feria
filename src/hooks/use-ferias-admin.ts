import type { PostgrestError } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { supabase } from '@/supabase';
import type { Feria } from '@/types/feria';

// Pide TODAS las ferias (también las ocultas). Supabase solo las devuelve si el
// usuario logueado es admin (ver supabase/admin.sql). Devuelve la lista o un error.
export async function pedirTodasLasFerias(): Promise<{ ferias: Feria[] } | { error: string }> {
  try {
    const { data, error } = await supabase.from('ferias').select('*').order('nombre');
    if (error) return { error: error.message };
    return { ferias: (data ?? []) as Feria[] };
  } catch (err) {
    return { error: String(err) };
  }
}

// Una sola feria, por su id. Devuelve null si no existe.
export async function pedirFeria(id: string): Promise<{ feria: Feria | null } | { error: string }> {
  try {
    const { data, error } = await supabase.from('ferias').select('*').eq('id', id).maybeSingle();
    if (error) return { error: error.message };
    return { feria: data as Feria | null };
  } catch (err) {
    return { error: String(err) };
  }
}

// Los datos que se guardan desde el formulario (todo menos el id).
export type DatosFeria = Omit<Feria, 'id'>;

// Crea una feria nueva (sin `id`) o modifica una existente (con `id`).
// Devuelve el id de la feria guardada, o un mensaje de error en castellano.
export async function guardarFeria(
  datos: DatosFeria,
  id?: string,
): Promise<{ id: string } | { error: string }> {
  try {
    // `.select('id')` para saber si de verdad se guardó: si Supabase no deja
    // modificar la fila, no da error, simplemente no devuelve nada.
    const { data, error } = id
      ? await supabase.from('ferias').update(datos).eq('id', id).select('id')
      : await supabase.from('ferias').insert(datos).select('id');
    if (error) return { error: traducirError(error) };
    if (!data || data.length === 0) {
      return { error: 'No se guardó: puede que no tengas permiso o que la feria ya no exista.' };
    }
    return { id: data[0].id as string };
  } catch (err) {
    return { error: `Error de conexión: ${String(err)}` };
  }
}

// Oculta (activa = false) o vuelve a mostrar una feria, sin tocar nada más.
// Devuelve un mensaje de error, o null si salió bien.
export async function cambiarVisibilidad(id: string, activa: boolean): Promise<string | null> {
  const r = await guardarCampos(id, { activa });
  return 'error' in r ? r.error : null;
}

async function guardarCampos(
  id: string,
  campos: Partial<DatosFeria>,
): Promise<{ ok: true } | { error: string }> {
  try {
    const { data, error } = await supabase.from('ferias').update(campos).eq('id', id).select('id');
    if (error) return { error: traducirError(error) };
    if (!data || data.length === 0) return { error: 'No se guardó: puede que la feria ya no exista.' };
    return { ok: true };
  } catch (err) {
    return { error: `Error de conexión: ${String(err)}` };
  }
}

// Borra la feria de la base para siempre. Sus fotos quedan en Storage (no se borran).
// Devuelve un mensaje de error, o null si salió bien.
export async function borrarFeria(id: string): Promise<string | null> {
  try {
    // `.select('id')`: si no se borró nada (sin permiso o ya no existía), no hay error pero vuelve vacío
    const { data, error } = await supabase.from('ferias').delete().eq('id', id).select('id');
    if (error) return `No se pudo borrar: ${error.message}`;
    if (!data || data.length === 0) return 'No se borró: puede que no tengas permiso o que ya no exista.';
    return null;
  } catch (err) {
    return `Error de conexión: ${String(err)}`;
  }
}

// Los errores de la base vienen en inglés y con códigos. Los más comunes, en castellano.
function traducirError(error: PostgrestError): string {
  switch (error.code) {
    case '23505': // valor repetido en una columna única
      return 'Ya hay otra feria con ese link (slug). Cambiá el link por uno distinto.';
    case '23514': // no cumple una regla de la base (ej: formato del slug)
      return 'El link (slug) solo puede tener letras minúsculas, números y guiones. Ej: feria-de-ana';
    case '23502': {
      // falta un dato obligatorio
      const columna = error.message.match(/column "([^"]+)"/)?.[1];
      return columna ? `Falta completar: ${columna}.` : 'Falta completar un dato obligatorio.';
    }
    case '22P02': // valor que no está en la lista permitida (enum)
      return `Hay un valor que la base no acepta: ${error.message}`;
    default:
      return `No se pudo guardar: ${error.message}`;
  }
}

// La lista de ferias del administrador.
export function useFeriasAdmin() {
  const [ferias, setFerias] = useState<Feria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mismo patrón que use-ferias.ts: el estado cambia recién en el `.then`.
  useEffect(() => {
    pedirTodasLasFerias().then((r) => {
      if ('error' in r) setError(r.error);
      else setFerias(r.ferias);
      setCargando(false);
    });
  }, []);

  const recargar = async () => {
    setCargando(true);
    const r = await pedirTodasLasFerias();
    if ('error' in r) setError(r.error);
    else {
      setFerias(r.ferias);
      setError(null);
    }
    setCargando(false);
  };

  return { ferias, cargando, error, recargar };
}
