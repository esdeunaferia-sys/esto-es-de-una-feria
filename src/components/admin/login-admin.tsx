import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { iniciarSesion } from '@/hooks/use-sesion-admin';

// Formulario de ingreso al administrador (email + contraseña de Supabase Auth).
// Si sale bien no hace falta hacer nada más: useSesionAdmin se entera solo.
export function LoginAdmin() {
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const entrar = async () => {
    if (!email || !contrasena || enviando) return;
    setEnviando(true);
    setError(null);
    const mensaje = await iniciarSesion(email, contrasena);
    if (mensaje) setError(mensaje);
    setEnviando(false);
  };

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>Administrador</Text>
      <Text style={styles.subtitulo}>Esto es de una feria</Text>

      <Text style={styles.etiqueta}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onSubmitEditing={entrar}
      />

      <Text style={styles.etiqueta}>Contraseña</Text>
      <TextInput
        style={styles.input}
        value={contrasena}
        onChangeText={setContrasena}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={entrar}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity
        style={[styles.boton, (!email || !contrasena) && styles.botonApagado]}
        onPress={entrar}
        disabled={!email || !contrasena || enviando}
        accessibilityRole="button"
      >
        {enviando ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.textoBoton}>Entrar</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.08)',
  },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#2D3748', textAlign: 'center' },
  subtitulo: { fontSize: 14, color: '#718096', textAlign: 'center', marginBottom: 20 },
  etiqueta: { fontSize: 14, fontWeight: '600', color: '#4A5568', marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: '#2D3748',
    marginBottom: 14,
  },
  error: { color: '#C53030', fontSize: 14, marginBottom: 12 },
  boton: {
    backgroundColor: '#3182CE',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  botonApagado: { opacity: 0.5 },
  textoBoton: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16 },
});
